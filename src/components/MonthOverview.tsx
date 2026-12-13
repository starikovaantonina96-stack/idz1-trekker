import { summarizePeriod } from '../stats';
import type { Habit, HabitEntry } from '../types';
import { formatDate } from '../utils';

interface Props {
  from: string;
  today: string;
  habits: Habit[];
  entries: Map<string, HabitEntry>;
  onSelect: (month: string) => void;
}

const monthLabel = new Intl.DateTimeFormat('ru-RU', { year: 'numeric', month: 'long' });

export default function MonthOverview({ from, today, habits, entries, onSelect }: Props) {
  const [firstYear, firstMonth] = from.split('-').map(Number);
  const [lastYear, lastMonth] = today.split('-').map(Number);
  const months = Array.from({ length: (lastYear - firstYear) * 12 + lastMonth - firstMonth + 1 }, (_, index) => {
    const date = new Date(lastYear, lastMonth - 1 - index, 1);
    const start = formatDate(date);
    const end = formatDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
    return {
      start,
      label: monthLabel.format(date),
      totals: summarizePeriod(habits, entries, start, end < today ? end : today),
    };
  });

  return (
    <section className="calendar" aria-label="Сводка по месяцам">
      <h2 className="calendar__month">Сводка по месяцам</h2>
      <ul className="month-overview">
        {months.map(({ start, label, totals }) => (
          <li key={start}>
            <button className="month-overview__button" onClick={() => onSelect(start)}>
              <span className="month-overview__label">{label}</span>
              <span>{totals.planned ? `${totals.completed} из ${totals.planned} выполнено` : 'Нет запланированных привычек'}</span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
