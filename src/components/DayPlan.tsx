import type { Habit } from '../types';

export default function DayPlan({ habits }: { habits: Habit[] }) {
  if (habits.length === 0) return <p>Нет запланированных привычек</p>;

  return (
    <ul className="week-habits">
      {habits.map(habit => (
        <li key={habit.id} className="week-habit">
          <span className="week-habit__name">
            <span className="week-habit__dot" style={{ backgroundColor: habit.color }} aria-hidden="true" />
            {habit.name}
          </span>
          {habit.type === 'numeric' && (
            <span>Цель: {habit.targetValue ?? 1} {habit.unit}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
