import { useState } from 'react';
import { useApp } from '../context';
import DayPlan from '../components/DayPlan';
import HabitCard from '../components/HabitCard';
import HabitForm from '../components/HabitForm';
import NumericDrawer from '../components/NumericDrawer';
import { getTodayDate, getYesterdayDate, formatDisplayDate, addDays } from '../utils';
import { habitForDate, isCompleted, isScheduled } from '../stats';
import type { Habit } from '../types';

export default function Today() {
  const { habits, entries, addHabit, loading, toggleBooleanEntry, setNumericEntry, addPortion } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [drawerHabit, setDrawerHabit] = useState<Habit | null>(null);
  const [planDate, setPlanDate] = useState<string | null>(null);
  const [drawerDate, setDrawerDate] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  const today = getTodayDate();
  const yesterday = getYesterdayDate();
  const viewedPlanDate = planDate && planDate < yesterday ? yesterday : planDate;
  const habitsOn = (date: string) => habits
    .filter(habit => !habit.archived && isScheduled(habit, date))
    .sort((a, b) => a.order - b.order)
    .map(habit => habitForDate(habit, date));
  const getEntry = (habitId: string, date: string) =>
    entries.find(entry => entry.habitId === habitId && entry.date === date);

  const todayHabits = habitsOn(today);
  const remaining = todayHabits.filter(habit => !isCompleted(habit, getEntry(habit.id, today)));
  const completed = todayHabits.filter(habit => isCompleted(habit, getEntry(habit.id, today)));
  const nextOrder = habits.length === 0 ? 0 : Math.max(...habits.map(habit => habit.order)) + 1;

  const changePlanDate = (date: string) => {
    if (date && date >= yesterday) setPlanDate(date);
  };

  const renderCards = (items: Habit[], date: string) => (
    <div className="habits-grid">
      {items.map(habit => (
        <HabitCard
          key={habit.id}
          habit={habit}
          entry={getEntry(habit.id, date)}
          onToggle={() => toggleBooleanEntry(habit.id, date)}
          onAddPortion={() => addPortion(habit.id, date, 1)}
          onOpenDrawer={() => {
            setDrawerDate(date);
            setDrawerHabit(habit);
          }}
        />
      ))}
    </div>
  );

  const handleSave = (h: Habit) => {
    return addHabit(h).then(saved => {
      if (saved) {
        const savedToday = getTodayDate();
        const schedule = { ...h, createdAt: savedToday };
        let nextDay = savedToday;
        while (!isScheduled(schedule, nextDay)) nextDay = addDays(nextDay, 1);
        setScheduleNotice(nextDay === savedToday ? null :
          `«${h.name}» сохранена. Следующий день по расписанию – ${formatDisplayDate(nextDay)}. Изменить дни можно в разделе «Привычки».`);
      }
      return saved;
    });
  };

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Сегодня</h1>
          <p className="page-subtitle">{formatDisplayDate(today)}</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowForm(true)} disabled={loading}>
          + Добавить привычку
        </button>
      </div>

      <p className="storage-note">Привычки и отметки сохраняются в этом браузере.</p>

      {scheduleNotice && <p className="schedule-notice" role="status">{scheduleNotice}</p>}

      {todayHabits.length > 0 && (
        <div className="today-progress">
          <p aria-live="polite"><strong>{completed.length} из {todayHabits.length}</strong> выполнено</p>
          <progress aria-label="Выполнение привычек за сегодня" value={completed.length} max={todayHabits.length} />
        </div>
      )}

      <section className="today-section" aria-labelledby="today-remaining">
        <h2 id="today-remaining">Осталось сегодня</h2>
        {remaining.length > 0 ? renderCards(remaining, today) : (
          <p className="today-section__message">
            {loading ? 'Загружаем привычки…'
              : todayHabits.length > 0 ? 'Все привычки на сегодня выполнены'
              : habits.some(habit => !habit.archived) ? 'На сегодня нет запланированных привычек'
              : 'Добавьте первую привычку, чтобы начать'}
          </p>
        )}
      </section>

      {completed.length > 0 && (
        <section className="today-section" aria-labelledby="today-completed">
          <h2 id="today-completed">Выполнено сегодня</h2>
          {renderCards(completed, today)}
        </section>
      )}

      <div className="other-days">
        <button
          className="btn btn--outline"
          type="button"
          aria-expanded={viewedPlanDate !== null}
          aria-controls="other-days-plan"
          onClick={() => setPlanDate(viewedPlanDate ? null : addDays(today, 1))}
        >
          План на другие дни
        </button>
        <section id="other-days-plan" className="calendar day-plan" hidden={!viewedPlanDate} aria-label="План на другие дни">
          {viewedPlanDate && (
            <>
              <div className="calendar__header">
                <h2>{viewedPlanDate === yesterday ? 'Вчера, ' : ''}{formatDisplayDate(viewedPlanDate)}</h2>
                <div className="date-nav">
                  <button className="date-nav__btn" aria-label="Предыдущий день" disabled={viewedPlanDate === yesterday}
                    onClick={() => changePlanDate(viewedPlanDate === addDays(today, 1) ? yesterday : addDays(viewedPlanDate, -1))}>‹</button>
                  <input type="date" className="day-picker" aria-label="Дата плана" min={yesterday}
                    value={viewedPlanDate} onChange={event => changePlanDate(event.target.value)} />
                  <button className="date-nav__btn" aria-label="Следующий день"
                    onClick={() => changePlanDate(viewedPlanDate === yesterday ? addDays(today, 1) : addDays(viewedPlanDate, 1))}>›</button>
                </div>
              </div>
              {viewedPlanDate === yesterday && habitsOn(yesterday).length > 0
                ? renderCards(habitsOn(yesterday), yesterday)
                : <DayPlan habits={habitsOn(viewedPlanDate)} />}
            </>
          )}
        </section>
      </div>

      {showForm && (
        <HabitForm
          onSave={handleSave}
          onClose={() => setShowForm(false)}
          nextOrder={nextOrder}
        />
      )}

      {drawerHabit && drawerDate && (
        <NumericDrawer
          habit={drawerHabit}
          entry={getEntry(drawerHabit.id, drawerDate)}
          onSave={v => setNumericEntry(drawerHabit.id, drawerDate, v)}
          onClose={() => setDrawerHabit(null)}
        />
      )}
    </main>
  );
}
