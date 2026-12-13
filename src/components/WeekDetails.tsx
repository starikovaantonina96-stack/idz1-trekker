import { habitForDate, isCompleted, isScheduled } from '../stats';
import type { Habit, HabitEntry } from '../types';
import { addDays, formatDisplayDate } from '../utils';

interface Props {
  habits: Habit[];
  entries: Map<string, HabitEntry>;
  end: string;
  today: string;
  onPrevious?: () => void;
  onNext?: () => void;
}

export default function WeekDetails({ habits, entries, end, today, onPrevious, onNext }: Props) {
  const dates = Array.from({ length: 7 }, (_, index) => addDays(end, index - 6));

  return (
    <section className="calendar" aria-label="Привычки по дням недели">
      <div className="calendar__header">
        <button className="btn btn--ghost btn--sm" aria-label="Предыдущая неделя" disabled={!onPrevious} onClick={onPrevious}>‹</button>
        <h2 className="calendar__month" aria-live="polite">{end === today ? 'Последние 7 дней' : 'Привычки за неделю'}</h2>
        <button className="btn btn--ghost btn--sm" aria-label="Следующая неделя" disabled={!onNext} onClick={onNext}>›</button>
      </div>
      <ol className="week-days">
        {dates.map(date => {
          const items = habits.filter(habit => isScheduled(habit, date)).map(habit => {
            const entry = entries.get(`${habit.id}|${date}`);
            return { habit: habitForDate(habit, date), entry, done: isCompleted(habit, entry) };
          });
          const completed = items.filter(item => item.done).length;

          return (
            <li key={date} className={`week-day${date === today ? ' week-day--today' : ''}`}>
              <div className="week-day__header">
                <h3>{date === today ? 'Сегодня, ' : ''}<time dateTime={date}>{formatDisplayDate(date)}</time></h3>
                {items.length > 0 && <span>{completed} из {items.length} выполнено</span>}
              </div>
              {items.length === 0 ? <p className="week-day__empty">Нет запланированных привычек</p> : (
                <ul className="week-habits">
                  {items.map(({ habit, entry, done }) => (
                    <li key={habit.id} className="week-habit">
                      <span className="week-habit__name">
                        <span className="week-habit__dot" style={{ backgroundColor: habit.color }} aria-hidden="true" />
                        {habit.name}
                      </span>
                      {habit.type === 'numeric' && <span>{entry?.value ?? 0} / {habit.targetValue ?? 1} {habit.unit}</span>}
                      <span className={`week-habit__status cal-day--${done ? 'done' : 'missed'}`}>
                        {done ? 'Выполнено' : 'Не завершено'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
