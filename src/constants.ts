import type { HabitType } from './types';

export const HABIT_COLORS = [
  { name: 'Индиго',     value: '#555CC4' },
  { name: 'Синий',      value: '#5A81F7' },
  { name: 'Мята',       value: '#6DD0A3' },
  { name: 'Розовый',    value: '#FF1358' },
  { name: 'Жёлтый',    value: '#FFC247' },
  { name: 'Голубой',    value: '#54CBF6' },
  { name: 'Бирюзовый',  value: '#28E6D5' },
  { name: 'Фиолетовый', value: '#7859EF' },
];

export interface PresetHabit {
  name: string;
  color: string;
  type: HabitType;
  targetValue?: number;
  unit?: string;
}

export const PRESET_HABITS: PresetHabit[] = [
  { name: 'Пить воду',          color: '#54CBF6', type: 'numeric', targetValue: 8,  unit: 'стак.' },
  { name: 'Спорт',              color: '#6DD0A3', type: 'boolean' },
  { name: 'Чтение',             color: '#5A81F7', type: 'boolean' },
  { name: 'Медитация',          color: '#7859EF', type: 'boolean' },
  { name: 'Сон до 23:00',       color: '#555CC4', type: 'boolean' },
  { name: 'Прогулка',           color: '#28E6D5', type: 'boolean' },
  { name: 'Витамины',           color: '#FFC247', type: 'boolean' },
  { name: 'Дневник',            color: '#FF1358', type: 'boolean' },
  { name: 'Без сахара',         color: '#6DD0A3', type: 'boolean' },
  { name: 'Языковая практика',  color: '#5A81F7', type: 'boolean' },
];

export const WEEK_DAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export const MONTH_NAMES = [
  'Январь','Февраль','Март','Апрель','Май','Июнь',
  'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь',
];
