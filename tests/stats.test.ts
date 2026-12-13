import { describe, expect, it, vi } from 'vitest';
import {
  calcCurrentStreak, getDayProgress, isCompleted, isScheduled, summarizePeriod,
} from '../src/stats';
import { addDays, getDaysInMonth, getDayOfWeek, getTodayDate, getYesterdayDate } from '../src/utils';
import type { Habit, HabitEntry } from '../src/types';

const reading: Habit = {
  id: 'reading', name: 'Чтение', color: '#555CC4', order: 0, archived: false,
  type: 'boolean', createdAt: '2024-02-26', weekDays: [0, 2, 4],
};
const water: Habit = {
  ...reading, id: 'water', name: 'Вода', type: 'numeric', targetValue: 8,
  weekDays: [0, 1, 2, 3, 4, 5, 6],
};

function entry(habit: Habit, date: string, value = 1): HabitEntry {
  return { id: habit.id + date, habitId: habit.id, date, value, createdAt: date + 'T12:00:00Z' };
}

function entries(...items: HabitEntry[]) {
  return new Map(items.map(item => [item.habitId + '|' + item.date, item]));
}

describe('Локальные даты', () => {
  it('считает сегодня и вчера у местной полуночи на границе года', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2025, 0, 1, 0, 5));
      expect(getTodayDate()).toBe('2025-01-01');
      expect(getYesterdayDate()).toBe('2024-12-31');
    } finally {
      vi.useRealTimers();
    }
  });

  it('учитывает 29 февраля при переходе между месяцами в обе стороны', () => {
    expect(getDaysInMonth(2023, 1)).toHaveLength(28);
    expect(getDaysInMonth(2024, 1)).toHaveLength(29);
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('считает понедельник первым днём недели, воскресенье последним', () => {
    expect(getDayOfWeek('2024-02-26')).toBe(0);
    expect(getDayOfWeek('2024-03-03')).toBe(6);
  });
});

describe('Расписание и достижение цели', () => {
  it('не включает дни до создания и дни вне расписания', () => {
    expect(isScheduled(reading, '2024-02-23')).toBe(false);
    expect(isScheduled(reading, '2024-02-26')).toBe(true);
    expect(isScheduled(reading, '2024-02-27')).toBe(false);
  });

  it('засчитывает числовую цель начиная с восьмой порции', () => {
    expect(isCompleted(water, undefined)).toBe(false);
    expect(isCompleted(water, entry(water, '2024-02-26', 7))).toBe(false);
    expect(isCompleted(water, entry(water, '2024-02-26', 8))).toBe(true);
    expect(isCompleted(water, entry(water, '2024-02-26', 9))).toBe(true);
  });

  it('применяет новые правила с даты изменения и сохраняет оба прошлых периода', () => {
    const changed: Habit = {
      ...water, weekDays: [4],
      history: [
        { until: '2024-02-28', type: 'boolean', weekDays: [0] },
        { until: '2024-03-01', type: 'numeric', weekDays: [2], targetValue: 5 },
      ],
    };
    const log = entries(
      entry(changed, '2024-02-26'), entry(changed, '2024-02-28', 5), entry(changed, '2024-03-01', 5),
    );
    expect(summarizePeriod([changed], log, '2024-02-26', '2024-03-01')).toEqual({
      planned: 3, completed: 2, perfectDays: 2, bestStreak: 2,
    });
  });
});

describe('Прогресс и серии', () => {
  it('учитывает только отметки нужного дня и привычки из плана', () => {
    const log = entries(
      entry(reading, '2024-02-26'), entry(reading, '2024-02-27'), entry(water, '2024-02-27', 8),
    );
    expect(getDayProgress([reading, water], log, '2024-02-26')).toEqual({ planned: 2, completed: 1 });
    expect(getDayProgress([reading, water], log, '2024-02-27')).toEqual({ planned: 1, completed: 1 });
    expect(summarizePeriod([reading, water], log, '2024-02-26', '2024-02-27')).toEqual({
      planned: 3, completed: 2, perfectDays: 1, bestStreak: 1,
    });
  });

  it('сохраняет серию через выходные, но прерывает её после пропуска по плану', () => {
    const log = entries(entry(reading, '2024-02-28'), entry(reading, '2024-03-01'));
    expect(calcCurrentStreak(reading, log, '2024-03-03')).toBe(2);
    expect(calcCurrentStreak(reading, log, '2024-03-04')).toBe(2);
    expect(calcCurrentStreak(reading, log, '2024-03-05')).toBe(0);
    expect(summarizePeriod([reading], log, '2024-02-28', '2024-03-05')).toEqual({
      planned: 3, completed: 2, perfectDays: 2, bestStreak: 2,
    });
  });
});
