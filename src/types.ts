export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Пн, 6=Вс

export type HabitType = 'boolean' | 'numeric';

export interface HabitRules {
  weekDays: WeekDay[];
  type: HabitType;
  targetValue?: number;
  unit?: string;
}

export interface Habit extends HabitRules {
  id: string;
  name: string;
  color: string;
  order: number;
  history?: (HabitRules & { until: string })[];
  reminderTime?: string; // HH:MM
  createdAt: string;    // YYYY-MM-DD
  archived: boolean;
}

export interface HabitEntry {
  id: string;
  habitId: string;
  date: string;   // YYYY-MM-DD
  value: number;  // для boolean всегда 1; для numeric — суммарное значение за день
  createdAt: string;
}
