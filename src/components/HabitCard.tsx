import type { Habit, HabitEntry } from '../types';
import { isCompleted } from '../stats';

interface Props {
  habit: Habit;
  entry: HabitEntry | undefined;
  onToggle: () => void;
  onAddPortion: () => void;
  onOpenDrawer: () => void;
}

function CheckIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export default function HabitCard({ habit, entry, onToggle, onAddPortion, onOpenDrawer }: Props) {
  const done = isCompleted(habit, entry);
  const color = habit.color;

  if (habit.type === 'boolean') {
    return (
      <div className="habit-card" style={{ '--habit-color': color } as React.CSSProperties}>
        <div className="habit-card__info">
          <div className="habit-card__name">{habit.name}</div>
          <div className="habit-card__meta">да / нет</div>
        </div>
        <button
          className={`habit-bar${done ? ' habit-bar--done' : ''}`}
          style={{ '--habit-color': color } as React.CSSProperties}
          onClick={onToggle}
          aria-label={done ? 'Снять отметку' : 'Выполнить'}
          aria-pressed={done}
          tabIndex={0}
        >
          {done && <CheckIcon />}
        </button>
      </div>
    );
  }

  // Числовая привычка
  const current = entry?.value ?? 0;
  const target = habit.targetValue ?? 1;
  const unit = habit.unit ?? '';

  return (
    <div className="habit-card" style={{ '--habit-color': color } as React.CSSProperties}>
      <div className="habit-card__info">
        <div className="habit-card__name">{habit.name}</div>
        <div className="habit-card__meta">
          <div className="numeric-controls">
            <button
              type="button"
              className="numeric-controls__progress"
              onClick={onOpenDrawer}
              aria-label={`Ввести значение: ${current} из ${target} ${unit}`}
            >
              {current} / {target} {unit}
            </button>
            <button
              className="btn-portion"
              style={{ '--habit-color': color } as React.CSSProperties}
              onClick={onAddPortion}
              aria-label={`Добавить 1 ${unit}`.trim()}
              title={`Добавить 1 ${unit}`.trim()}
            >
              <PlusIcon />
            </button>
          </div>
        </div>
      </div>
      <button
        className={`habit-bar${done ? ' habit-bar--done' : ''}`}
        style={{ '--habit-color': color } as React.CSSProperties}
        onClick={onOpenDrawer}
        aria-label={`Изменить значение: ${habit.name}`}
        aria-haspopup="dialog"
        tabIndex={0}
      >
        {done && <CheckIcon />}
      </button>
    </div>
  );
}
