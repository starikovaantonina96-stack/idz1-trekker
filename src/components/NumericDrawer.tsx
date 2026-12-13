import { useState } from 'react';
import Modal from './Modal';
import type { Habit, HabitEntry } from '../types';

interface Props {
  habit: Habit;
  entry: HabitEntry | undefined;
  onSave: (value: number) => Promise<boolean>;
  onClose: () => void;
}

export default function NumericDrawer({ habit, entry, onSave, onClose }: Props) {
  const [input, setInput] = useState(String(entry?.value ?? 0));
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const value = Number(input);
  const valid = input !== '' && Number.isFinite(value) && value >= 0;
  const target = habit.targetValue ?? 1;
  const unit = habit.unit ?? '';

  const change = (delta: number) => setInput(String(Math.max(0, (valid ? value : 0) + delta)));

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setSaveFailed(false);
    const saved = await onSave(value);
    setSaving(false);
    if (saved) onClose();
    else setSaveFailed(true);
  };

  return (
    <Modal
      title={habit.name}
      onClose={() => { if (!saving) onClose(); }}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>Отмена</button>
          <button className="btn btn--primary" onClick={save} disabled={!valid || saving}>
            {saving ? 'Сохраняем…' : saveFailed ? 'Повторить' : 'Сохранить'}
          </button>
        </>
      }
    >
      {saveFailed && <p className="form-error" role="alert">Не сохранилось. Введённое значение осталось в форме.</p>}
      <div className="numeric-drawer__value">
        <div className="numeric-drawer__big" style={{ color: habit.color }}>{valid ? value : '–'}</div>
        <div className="numeric-drawer__of">из {target} {unit}</div>
      </div>

      <div className="numeric-drawer__controls">
        <button className="btn-stepper" onClick={() => change(-1)} disabled={saving || !valid || value <= 0} aria-label="Уменьшить">−</button>
        <input
          className="numeric-drawer__input"
          type="number"
          min={0}
          step="any"
          value={input}
          disabled={saving}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') void save(); }}
          aria-label="Значение"
        />
        <button className="btn-stepper" onClick={() => change(1)} disabled={saving} aria-label="Увеличить">+</button>
      </div>
    </Modal>
  );
}
