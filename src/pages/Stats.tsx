import { useState } from 'react';
import { useApp } from '../context';
import CalendarGrid from '../components/CalendarGrid';
import WeekDetails from '../components/WeekDetails';
import MonthOverview from '../components/MonthOverview';
import { getTodayDate, addDays, formatDate } from '../utils';
import { summarizePeriod, calcCurrentStreak } from '../stats';

type Period = 'week' | 'month' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Неделя',
  month: 'Месяц',
  all: 'Всё время',
};

const displayDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('ru-RU');

export default function Stats() {
  const { habits, entries } = useApp();
  const today = getTodayDate();
  const [monthStart, setMonthStart] = useState(() => `${today.slice(0, 7)}-01`);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedHabitId, setSelectedHabitId] = useState('all');
  const [period, setPeriod] = useState<Period>('month');

  const activeHabits = habits.filter(habit => !habit.archived);
  const selectedHabit = activeHabits.find(habit => habit.id === selectedHabitId);
  const visibleHabits = selectedHabit ? [selectedHabit] : activeHabits;
  const firstDate = visibleHabits.reduce((first, habit) => habit.createdAt < first ? habit.createdAt : first, today);
  const [year, monthNumber] = monthStart.split('-').map(Number);
  const month = monthNumber - 1;
  const monthEnd = formatDate(new Date(year, month + 1, 0));
  const previousMonth = formatDate(new Date(year, month - 1, 1));
  const nextMonth = formatDate(new Date(year, month + 1, 1));

  const weekEnd = addDays(today, -7 * weekOffset);
  const from = period === 'week' ? addDays(weekEnd, -6) : period === 'month' ? monthStart : firstDate;
  const to = period === 'week' ? weekEnd : period === 'month' && monthEnd < today ? monthEnd : today;
  const isFutureMonth = period === 'month' && from > today;
  const entryMap = new Map(entries.map(entry => [`${entry.habitId}|${entry.date}`, entry]));
  const summary = summarizePeriod(visibleHabits, entryMap, from, to);

  const changePeriod = (value: Period) => {
    setPeriod(value);
    setWeekOffset(0);
    setMonthStart(`${today.slice(0, 7)}-01`);
  };

  return (
    <main className="page">
      <div className="page-header">
        <h1 className="page-title">Статистика</h1>
      </div>

      <div className="stats-controls">
        <select
          className="form-select"
          aria-label="Привычка"
          value={selectedHabit?.id ?? 'all'}
          onChange={event => {
            setSelectedHabitId(event.target.value);
            setWeekOffset(0);
            setMonthStart(`${today.slice(0, 7)}-01`);
          }}
        >
          <option value="all">Все привычки</option>
          {activeHabits.map(habit => (
            <option key={habit.id} value={habit.id}>{habit.name}</option>
          ))}
        </select>

        <div className="period-tabs" aria-label="Период">
          {(Object.keys(PERIOD_LABELS) as Period[]).map(value => (
            <button
              key={value}
              className={`period-tab${period === value ? ' period-tab--active' : ''}`}
              aria-pressed={period === value}
              onClick={() => changePeriod(value)}
            >
              {PERIOD_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      {activeHabits.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__title">Нет данных</div>
          <div className="empty-state__text">Добавьте привычки на странице «Сегодня»</div>
        </div>
      ) : (
        <div className="stats-layout">
          <div className="stats-calendar">
            {period === 'week' && (
              <WeekDetails
                habits={visibleHabits}
                entries={entryMap}
                end={weekEnd}
                today={today}
                onPrevious={addDays(weekEnd, -7) >= firstDate ? () => setWeekOffset(offset => offset + 1) : undefined}
                onNext={weekOffset > 0 ? () => setWeekOffset(offset => offset - 1) : undefined}
              />
            )}
            {period === 'month' && (
              <CalendarGrid
                key={monthStart}
                habits={visibleHabits}
                entries={entryMap}
                year={year}
                month={month}
                today={today}
                from={from}
                to={to}
                onPrevMonth={previousMonth.slice(0, 7) >= firstDate.slice(0, 7)
                  ? () => setMonthStart(previousMonth) : undefined}
                onNextMonth={() => setMonthStart(nextMonth)}
              />
            )}
            {period === 'all' && (
              <MonthOverview
                from={firstDate}
                today={today}
                habits={visibleHabits}
                entries={entryMap}
                onSelect={start => {
                  setMonthStart(start);
                  setPeriod('month');
                }}
              />
            )}
          </div>

          <div className="stat-cards">
            {isFutureMonth ? (
              <div className="stat-card">Выберите дату в календаре, чтобы посмотреть запланированные привычки.</div>
            ) : <>
            <p className="page-subtitle">{displayDate(from)} – {displayDate(to)}</p>
            <div className="stat-card">
              <div className="stat-card__label">Выполнение за период</div>
              <div className="stat-card__value">
                {summary.planned ? `${Math.round(summary.completed / summary.planned * 100)}%` : '–'}
              </div>
              <div className="stat-card__unit">
                {summary.planned ? `${summary.completed} из ${summary.planned} выполнено` : 'Нет запланированных привычек'}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Лучшая серия за период</div>
              <div className="stat-card__value">{summary.bestStreak}</div>
              <div className="stat-card__unit">запланированных дней подряд</div>
            </div>
            {selectedHabit && (
              <div className="stat-card">
                <div className="stat-card__label">Текущая серия на сегодня</div>
                <div className="stat-card__value">{calcCurrentStreak(selectedHabit, entryMap, today)}</div>
                <div className="stat-card__unit">запланированных дней подряд</div>
              </div>
            )}
            {!selectedHabit && (
              <div className="stat-card">
                <div className="stat-card__label">Идеальных дней за период</div>
                <div className="stat-card__value">{summary.perfectDays}</div>
              </div>
            )}
            </>}
          </div>
        </div>
      )}
    </main>
  );
}
