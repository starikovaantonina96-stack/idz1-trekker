import { useState } from 'react';
import DayPlan from './DayPlan';
import type { Habit, HabitEntry } from '../types';
import { getDayOfWeek, getDaysInMonth, formatDisplayDate } from '../utils';
import { getDayProgress, habitForDate, isScheduled } from '../stats';
import { WEEK_DAY_LABELS, MONTH_NAMES } from '../constants';

interface Props {
  habits: Habit[];
  entries: Map<string, HabitEntry>;
  year: number;
  month: number;
  today: string;
  from: string;
  to: string;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
}

const STATUS_LABELS = {
  done: 'Выполнено',
  missed: 'Не завершено',
  neutral: 'Без оценки',
};

export default function CalendarGrid({ habits, entries, year, month, today, from, to, onPrevMonth, onNextMonth }: Props) {
  const days = getDaysInMonth(year, month);
  const [selectedDate, setSelectedDate] = useState(() => days.includes(today) ? today : days[0]);
  const plan = habits.filter(habit => isScheduled(habit, selectedDate)).map(habit => habitForDate(habit, selectedDate));
  const firstDay = getDayOfWeek(days[0]);

  return (
    <div className="calendar">
      <div className="calendar__header">
        <button className="btn btn--ghost btn--sm" aria-label="Предыдущий месяц" onClick={onPrevMonth} disabled={!onPrevMonth}>‹</button>
        <span className="calendar__month" aria-live="polite">{MONTH_NAMES[month]} {year}</span>
        <button className="btn btn--ghost btn--sm" aria-label="Следующий месяц" onClick={onNextMonth} disabled={!onNextMonth}>›</button>
      </div>

      <div className="calendar__grid">
        {WEEK_DAY_LABELS.map(day => (
          <div key={day} className="calendar__weekday">{day}</div>
        ))}
        {Array.from({ length: firstDay }, (_, i) => (
          <div key={i} className="cal-day--empty" aria-hidden="true" />
        ))}
        {days.map(date => {
          const { planned, completed } = getDayProgress(habits, entries, date);
          const inPeriod = date >= from && date <= to && date <= today;
          const showCount = inPeriod && planned > 0;
          const status = !showCount ? 'neutral' : completed === planned ? 'done' : 'missed';
          const count = `${completed}/${planned}`;
          const detail = date > today ? `Запланировано привычек: ${planned}`
            : !inPeriod ? 'Вне периода'
            : !planned ? 'Нет запланированных привычек'
            : `${STATUS_LABELS[status]}, ${completed} из ${planned}`;
          const label = `${formatDisplayDate(date)}${date === today ? ' (сегодня)' : ''} – ${detail}`;

          return (
            <button key={date} type="button"
              className={`cal-day cal-day--${status}${date === today ? ' cal-day--today-marker' : ''}`}
              aria-pressed={date === selectedDate}
              onClick={() => setSelectedDate(date)}
              title={label}
            >
              <span className="calendar__sr-only">{label}</span>
              <span aria-hidden="true">{Number(date.slice(8))}</span>
              {showCount && <small aria-hidden="true">{count}</small>}
              {date > today && planned > 0 && <small aria-hidden="true"><span className="cal-day__prefix">В плане: </span>{planned}</small>}
            </button>
          );
        })}
      </div>

      <ul className="calendar__legend" aria-label="Обозначения календаря">
        {(['done', 'missed', 'neutral'] as const).map(status => (
          <li key={status}>
            <span className={`calendar__swatch cal-day--${status}`} aria-hidden="true" />
            {STATUS_LABELS[status]}
          </li>
        ))}
      </ul>

      <section className="day-plan calendar__day-plan" aria-label="Привычки на выбранную дату">
        <h2>План на {formatDisplayDate(selectedDate)}</h2>
        <DayPlan habits={plan} />
      </section>
    </div>
  );
}
