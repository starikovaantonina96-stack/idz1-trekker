import {
  createContext, useContext, useEffect, useState, useCallback, useRef,
  type ReactNode,
} from 'react';
import type { Habit, HabitEntry } from './types';
import * as db from './db';
import { nanoid, getTodayDate } from './utils';

interface AppState {
  habits: Habit[];
  entries: HabitEntry[];
  loading: boolean;
  saveError: string | null;
}

interface AppActions {
  addHabit: (data: Habit) => Promise<boolean>;
  updateHabit: (habit: Habit) => Promise<boolean>;
  archiveHabit: (id: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleBooleanEntry: (habitId: string, date: string) => Promise<void>;
  setNumericEntry: (habitId: string, date: string, value: number) => Promise<boolean>;
  addPortion: (habitId: string, date: string, portion: number) => Promise<void>;
  clearSaveError: () => void;
  retryLastAction: () => Promise<void>;
}

const AppContext = createContext<(AppState & AppActions) | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    habits: [],
    entries: [],
    loading: true,
    saveError: null,
  });

  // Последнее действие для повторного запуска при ошибке
  const [lastAction, setLastAction] = useState<(() => Promise<void>) | null>(null);

  const pending = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    Promise.all([db.getAllHabits(), db.getAllEntries()])
      .then(([habits, entries]) => {
        setState(s => ({ ...s, habits, entries, loading: false }));
      })
      .catch(() => setState(s => ({ ...s, loading: false })));
  }, []);

  const withError = useCallback((action: () => Promise<void>, showBanner = true) => {
    const result = pending.current.then(async () => {
      try {
        await action();
        return true;
      } catch {
        if (showBanner) {
          setLastAction(() => action);
          setState(s => ({ ...s, saveError: 'Не сохранилось' }));
        }
        return false;
      }
    });
    pending.current = result;
    return result;
  }, []);

  const addHabit = useCallback(async (data: Habit) => {
    return withError(async () => {
      const maxOrder = state.habits.reduce((m, h) => Math.max(m, h.order), -1);
      const habit: Habit = {
        ...data,
        createdAt: getTodayDate(),
        order: maxOrder + 1,
      };
      await db.putHabit(habit);
      setState(s => ({ ...s, habits: [...s.habits.filter(existing => existing.id !== habit.id), habit] }));
    }, false);
  }, [state.habits, withError]);

  const updateHabit = useCallback(async (habit: Habit) => {
    return withError(async () => {
      const previous = (await db.getAllHabits()).find(existing => existing.id === habit.id);
      if (!previous) throw new Error('Привычка не найдена');
      const today = getTodayDate();
      const rulesChanged = previous.type !== habit.type || previous.targetValue !== habit.targetValue
        || previous.unit !== habit.unit || previous.weekDays.join() !== habit.weekDays.join();
      const history = previous.history ?? [];
      const updated = { ...habit, history };
      if (rulesChanged && previous.createdAt < today && history[history.length - 1]?.until !== today) {
        updated.history = [...history, {
          until: today, weekDays: previous.weekDays, type: previous.type,
          targetValue: previous.targetValue, unit: previous.unit,
        }];
      }
      await db.putHabit(updated);
      setState(s => ({ ...s, habits: s.habits.map(h => h.id === updated.id ? updated : h) }));
    }, false);
  }, [withError]);

  const archiveHabit = useCallback(async (id: string) => {
    const habit = state.habits.find(h => h.id === id);
    if (!habit) return;
    await withError(async () => {
      const archived = { ...habit, archived: true };
      await db.putHabit(archived);
      setState(s => ({ ...s, habits: s.habits.map(h => h.id === id ? archived : h) }));
    });
  }, [state.habits, withError]);

  const deleteHabit = useCallback(async (id: string) => {
    await withError(async () => {
      await db.removeHabit(id);
      setState(s => ({
        ...s,
        habits: s.habits.filter(h => h.id !== id),
        entries: s.entries.filter(e => e.habitId !== id),
      }));
    });
  }, [withError]);

  const toggleBooleanEntry = useCallback(async (habitId: string, date: string) => {
    await withError(async () => {
      const existing = await db.getEntry(habitId, date);
      if (existing) {
        await db.removeEntry(existing.id);
        setState(s => ({ ...s, entries: s.entries.filter(e => e.id !== existing.id) }));
      } else {
        const entry: HabitEntry = { id: nanoid(), habitId, date, value: 1, createdAt: new Date().toISOString() };
        await db.putEntry(entry);
        setState(s => ({ ...s, entries: [...s.entries, entry] }));
      }
    });
  }, [withError]);

  const saveNumericEntry = useCallback((habitId: string, date: string, getValue: (current: number) => number, showBanner: boolean) => {
    return withError(async () => {
      const existing = await db.getEntry(habitId, date);
      const value = getValue(existing?.value ?? 0);
      if (!Number.isFinite(value) || value < 0) throw new Error('Некорректное значение');
      if (value <= 0) {
        if (existing) {
          await db.removeEntry(existing.id);
          setState(s => ({ ...s, entries: s.entries.filter(e => e.id !== existing.id) }));
        }
        return;
      }
      if (existing) {
        const updated = { ...existing, value };
        await db.putEntry(updated);
        setState(s => ({ ...s, entries: s.entries.map(e => e.id === existing.id ? updated : e) }));
      } else {
        const entry: HabitEntry = { id: nanoid(), habitId, date, value, createdAt: new Date().toISOString() };
        await db.putEntry(entry);
        setState(s => ({ ...s, entries: [...s.entries, entry] }));
      }
    }, showBanner);
  }, [withError]);

  const setNumericEntry = useCallback((habitId: string, date: string, value: number) =>
    saveNumericEntry(habitId, date, () => value, false), [saveNumericEntry]);

  const addPortion = useCallback(async (habitId: string, date: string, portion: number) => {
    await saveNumericEntry(habitId, date, current => current + portion, true);
  }, [saveNumericEntry]);

  const clearSaveError = useCallback(() => {
    setState(s => ({ ...s, saveError: null }));
  }, []);

  const retryLastAction = useCallback(async () => {
    if (!lastAction) return;
    setState(s => ({ ...s, saveError: null }));
    await withError(lastAction);
  }, [lastAction, withError]);

  return (
    <AppContext.Provider value={{
      ...state,
      addHabit, updateHabit, archiveHabit, deleteHabit,
      toggleBooleanEntry, setNumericEntry, addPortion,
      clearSaveError, retryLastAction,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
