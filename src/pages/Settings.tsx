import { useState } from 'react';
import { useApp } from '../context';
import HabitForm from '../components/HabitForm';
import Modal from '../components/Modal';
import type { Habit } from '../types';
import { WEEK_DAY_LABELS } from '../constants';

export default function Settings() {
  const { habits, entries, addHabit, updateHabit, archiveHabit, deleteHabit } = useApp();
  const [editHabit, setEditHabit] = useState<Habit | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Habit | null>(null);
  const [showForm, setShowForm] = useState(false);

  const active = habits.filter(h => !h.archived).sort((a, b) => a.order - b.order);
  const archived = habits.filter(h => h.archived).sort((a, b) => a.name.localeCompare(b.name));

  const nextOrder = habits.length === 0 ? 0 : Math.max(...habits.map(h => h.order)) + 1;

  const weekdaySummary = (habit: Habit) => {
    if (habit.weekDays.length === 7) return 'Каждый день';
    if (habit.weekDays.join() === '0,1,2,3,4') return 'По будням';
    if (habit.weekDays.length === 0) return 'Не запланировано';
    return habit.weekDays.map(d => WEEK_DAY_LABELS[d]).join(', ');
  };

  const typeSummary = (habit: Habit) =>
    habit.type === 'boolean'
      ? 'да / нет'
      : `числовая · цель ${habit.targetValue} ${habit.unit ?? ''}`.trim();

  const HabitRow = ({ habit }: { habit: Habit }) => (
    <div
      className={`habits-list__item${habit.archived ? ' habits-list__item--archived' : ''}`}
      style={{ '--habit-color': habit.color } as React.CSSProperties}
    >
      <div className="habits-list__info">
        <div className="habits-list__name">{habit.name}</div>
        <div className="habits-list__meta">
          {typeSummary(habit)} · {weekdaySummary(habit)}
          {' · Дней с отметками: '}{entries.filter(entry => entry.habitId === habit.id).length}
        </div>
      </div>
      <div className="habits-list__actions">
        {habit.archived ? (
          <button
            className="btn btn--outline btn--sm"
            onClick={() => updateHabit({ ...habit, archived: false }, true)}
          >
            Восстановить
          </button>
        ) : (
          <>
            <button className="btn btn--ghost btn--sm" onClick={() => setEditHabit(habit)}>
              Изменить
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => archiveHabit(habit.id)}>
              Архив
            </button>
          </>
        )}
        <button className="btn btn--danger btn--sm" onClick={() => setConfirmDelete(habit)}>
          Удалить
        </button>
      </div>
    </div>
  );

  return (
    <main className="page">
      <div className="page-header">
        <div className="page-title">Привычки</div>
        <button className="btn btn--primary" onClick={() => setShowForm(true)}>
          + Добавить привычку
        </button>
      </div>

      {active.length === 0 && archived.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">⚙️</div>
          <div className="empty-state__title">Нет привычек</div>
          <div className="empty-state__text">Добавьте первую привычку, чтобы начать</div>
          <button className="btn btn--primary" onClick={() => setShowForm(true)}>
            + Добавить привычку
          </button>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <>
              <div className="section-label">Активные ({active.length})</div>
              <div className="habits-list">
                {active.map(h => <HabitRow key={h.id} habit={h} />)}
              </div>
            </>
          )}

          {archived.length > 0 && (
            <>
              <div className="section-label" style={{ marginTop: '24px' }}>
                Архив ({archived.length})
              </div>
              <div className="habits-list">
                {archived.map(h => <HabitRow key={h.id} habit={h} />)}
              </div>
            </>
          )}
        </>
      )}

      {showForm && (
        <HabitForm
          onSave={addHabit}
          onClose={() => setShowForm(false)}
          nextOrder={nextOrder}
        />
      )}

      {editHabit && (
        <HabitForm
          initial={editHabit}
          onSave={h => updateHabit(h)}
          onClose={() => setEditHabit(null)}
          nextOrder={nextOrder}
        />
      )}

      {confirmDelete && (
        <Modal
          title="Удалить привычку?"
          onClose={() => setConfirmDelete(null)}
          footer={
            <>
              <button className="btn btn--ghost" onClick={() => setConfirmDelete(null)}>
                Отмена
              </button>
              <button
                className="btn btn--danger"
                onClick={() => { deleteHabit(confirmDelete.id); setConfirmDelete(null); }}
              >
                Удалить
              </button>
            </>
          }
        >
          <p>
            Привычка <strong>«{confirmDelete.name}»</strong> и вся её история будут удалены
            безвозвратно.
          </p>
        </Modal>
      )}
    </main>
  );
}
