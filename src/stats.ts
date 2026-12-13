import type { Habit, HabitEntry } from './types';
import { getDayOfWeek, addDays } from './utils';
import type { WeekDay } from './types';

export function habitForDate(habit: Habit, date: string): Habit {
  const previous = habit.history?.find(rules => date < rules.until);
  return previous ? { ...habit, ...previous } : habit;
}

export function isCompleted(habit: Habit, entry: HabitEntry | undefined): boolean {
  if (!entry) return false;
  habit = habitForDate(habit, entry.date);
  if (habit.type === 'boolean') return entry.value >= 1;
  return entry.value >= (habit.targetValue ?? 1);
}

export function isScheduled(habit: Habit, date: string): boolean {
  return date >= habit.createdAt && habitForDate(habit, date).weekDays.includes(getDayOfWeek(date) as WeekDay);
}

export function getDayProgress(habits: Habit[], entries: Map<string, HabitEntry>, date: string) {
  const scheduled = habits.filter(habit => isScheduled(habit, date));
  const completed = scheduled.filter(habit => isCompleted(habit, entries.get(`${habit.id}|${date}`))).length;
  return { planned: scheduled.length, completed };
}

export function summarizePeriod(habits: Habit[], entries: Map<string, HabitEntry>, from: string, to: string) {
  let planned = 0;
  let completed = 0;
  let perfectDays = 0;
  let bestStreak = 0;
  const streaks = new Map<string, number>();
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const day = getDayProgress(habits, entries, date);
    planned += day.planned;
    completed += day.completed;
    if (day.planned > 0 && day.completed === day.planned) perfectDays++;
    for (const habit of habits) {
      if (!isScheduled(habit, date)) continue;
      const streak = isCompleted(habit, entries.get(`${habit.id}|${date}`))
        ? (streaks.get(habit.id) ?? 0) + 1
        : 0;
      streaks.set(habit.id, streak);
      bestStreak = Math.max(bestStreak, streak);
    }
  }
  return { planned, completed, perfectDays, bestStreak };
}

export function calcCurrentStreak(habit: Habit, entries: Map<string, HabitEntry>, today: string): number {
  let streak = 0;
  for (let date = today; date >= habit.createdAt; date = addDays(date, -1)) {
    if (!isScheduled(habit, date)) continue;
    if (isCompleted(habit, entries.get(`${habit.id}|${date}`))) streak++;
    else if (date !== today) break;
  }
  return streak;
}
