import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { ProfileError, type Diary, type Profile } from './db';
import type { Habit, HabitEntry } from './types';
import { getTodayDate, nanoid } from './utils';

type Change = (data: Diary) => Diary;

interface AppActions {
  addHabit: (data: Habit) => Promise<boolean>;
  updateHabit: (habit: Habit, banner?: boolean) => Promise<boolean>;
  archiveHabit: (id: string) => Promise<boolean>;
  deleteHabit: (id: string) => Promise<boolean>;
  toggleBooleanEntry: (habitId: string, date: string) => Promise<boolean>;
  setNumericEntry: (habitId: string, date: string, value: number) => Promise<boolean>;
  addPortion: (habitId: string, date: string, portion: number) => Promise<boolean>;
  saveError: string | null;
  clearSaveError: () => void;
  retryLastAction: () => void;
  saving: boolean;
}

const AppContext = createContext<(Diary & AppActions) | null>(null);

export function AppProvider({ profile, children }: { profile: Profile; children: ReactNode }) {
  const [diary, setDiary] = useState(profile.initial);
  const [saveError, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const retry = useRef<Change | null>(null);
  const current = useRef(diary);
  const pending = useRef<Promise<unknown>>(Promise.resolve());

  function clearSaveError() {
    retry.current = null;
    setError(null);
  }

  // У каждого открытого профиля своя очередь. Следующая операция видит только
  // подтверждённые записи, в том числе при нескольких быстрых нажатиях «+».
  function change(action: Change, banner = true) {
    setSaving(true);
    const result = pending.current.then(async () => {
      try {
        const next = action(current.current);
        await profile.save(next);
        current.current = next;
        setDiary(next);
        clearSaveError();
        return true;
      } catch (error) {
        if (banner || error instanceof ProfileError) {
          retry.current = action;
          setError(error instanceof ProfileError ? error.message : 'Не удалось сохранить изменения.');
        }
        return false;
      } finally {
        if (pending.current === result) setSaving(false);
      }
    });
    pending.current = result;
    return result;
  }

  function retryLastAction() {
    const action = retry.current;
    clearSaveError();
    if (action) void change(action);
  }

  function addHabit(data: Habit) {
    return change(d => {
      const order = d.habits.reduce((m, h) => Math.max(m, h.order), -1) + 1;
      const habit = { ...data, createdAt: getTodayDate(), order };
      return { ...d, habits: [...d.habits.filter(h => h.id !== habit.id), habit] };
    }, false);
  }

  function updateHabit(habit: Habit, banner = false) {
    return change(d => {
      const previous = d.habits.find(h => h.id === habit.id);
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
      return { ...d, habits: d.habits.map(h => h.id === habit.id ? updated : h) };
    }, banner);
  }

  function archiveHabit(id: string) {
    return change(d => ({ ...d, habits: d.habits.map(h => h.id === id ? { ...h, archived: true } : h) }));
  }

  function deleteHabit(id: string) {
    return change(d => ({
      habits: d.habits.filter(h => h.id !== id),
      entries: d.entries.filter(e => e.habitId !== id),
    }));
  }

  function record(habitId: string, date: string, compute: (value: number) => number, banner = true) {
    return change(d => {
      if (!d.habits.some(h => h.id === habitId)) throw new Error('Привычка удалена');
      const matches = (e: HabitEntry) => e.habitId === habitId && e.date === date;
      const previous = d.entries.find(matches);
      const value = compute(previous?.value ?? 0);
      if (!Number.isFinite(value) || value < 0) throw new Error('Некорректное значение');
      const entries = d.entries.filter(e => !matches(e));
      if (value > 0) entries.push({
        id: previous?.id ?? nanoid(), habitId, date, value,
        createdAt: previous?.createdAt ?? new Date().toISOString(),
      });
      return { ...d, entries };
    }, banner);
  }

  return (
    <AppContext.Provider value={{
      ...diary, saveError, saving, addHabit, updateHabit, archiveHabit, deleteHabit,
      toggleBooleanEntry: (id, date) => record(id, date, value => value ? 0 : 1),
      setNumericEntry: (id, date, value) => record(id, date, () => value, false),
      addPortion: (id, date, portion) => record(id, date, value => value + portion),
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
