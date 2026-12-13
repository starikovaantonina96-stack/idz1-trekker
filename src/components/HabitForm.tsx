import { useId, useRef, useState } from 'react';
import Modal from './Modal';
import { useApp } from '../context';
import type { Habit, WeekDay, HabitType } from '../types';
import { HABIT_COLORS, PRESET_HABITS, WEEK_DAY_LABELS } from '../constants';
import { nanoid, getTodayDate } from '../utils';

interface Props {
  initial?: Habit;
  onSave: (habit: Habit) => Promise<boolean>;
  onClose: () => void;
  nextOrder: number;
}

type FormState = {
  name: string;
  color: string;
  type: HabitType;
  targetValue: string;
  unit: string;
  weekDays: WeekDay[];
  reminderTime: string;
};

export default function HabitForm({ initial, onSave, onClose, nextOrder }: Props) {
  const isEdit = !!initial;
  const { habits } = useApp();
  const [draftId] = useState(nanoid);
  const nameId = useId();
  const targetId = useId();
  const inFlight = useRef(false);
  const [confirmedName, setConfirmedName] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    name: initial?.name ?? '',
    color: initial?.color ?? HABIT_COLORS[0].value,
    type: initial?.type ?? 'boolean',
    targetValue: initial?.targetValue?.toString() ?? '1',
    unit: initial?.unit ?? '',
    weekDays: initial?.weekDays ?? [0, 1, 2, 3, 4, 5, 6],
    reminderTime: initial?.reminderTime ?? '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const set = <K extends keyof FormState>(key: K, val: FormState[K]) =>
    setForm(f => ({ ...f, [key]: val }));

  const toggleDay = (d: WeekDay) => {
    setForm(f => ({
      ...f,
      weekDays: f.weekDays.includes(d)
        ? f.weekDays.filter(x => x !== d)
        : [...f.weekDays, d].sort((a, b) => a - b) as WeekDay[],
    }));
  };

  const applyPreset = (p: typeof PRESET_HABITS[number]) => {
    setForm(f => ({
      ...f,
      name: p.name,
      color: p.color,
      type: p.type,
      targetValue: p.targetValue?.toString() ?? '1',
      unit: p.unit ?? '',
    }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = 'Введите название';
    if (form.weekDays.length === 0) e.weekDays = 'Выберите хотя бы один день';
    if (form.type === 'numeric') {
      const n = Number(form.targetValue);
      if (!Number.isFinite(n) || n <= 0) e.targetValue = 'Введите целевое значение больше 0';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const normalizedName = form.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
  const hasSameName = !isEdit && habits.some(habit => !habit.archived &&
    habit.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru') === normalizedName);
  const confirmDuplicate = hasSameName && confirmedName === normalizedName;

  const handleSave = async () => {
    if (inFlight.current || !validate()) return;
    if (hasSameName && !confirmDuplicate) {
      setConfirmedName(normalizedName);
      return;
    }
    inFlight.current = true;
    setSaveFailed(false);
    const habit: Habit = {
      id: initial?.id ?? draftId,
      name: form.name.trim(),
      color: form.color,
      order: initial?.order ?? nextOrder,
      type: form.type,
      targetValue: form.type === 'numeric' ? Number(form.targetValue) : undefined,
      unit: form.type === 'numeric' ? form.unit.trim() || undefined : undefined,
      weekDays: form.weekDays,
      reminderTime: form.reminderTime || undefined,
      createdAt: initial?.createdAt ?? getTodayDate(),
      archived: initial?.archived ?? false,
    };
    setSaving(true);
    const saved = await onSave(habit);
    inFlight.current = false;
    setSaving(false);
    if (saved) onClose();
    else setSaveFailed(true);
  };

  return (
    <Modal
      title={isEdit ? 'Редактировать привычку' : 'Новая привычка'}
      onClose={() => { if (!saving) onClose(); }}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>Отмена</button>
          <button className="btn btn--primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Сохраняем…' : saveFailed ? 'Повторить' : isEdit ? 'Сохранить' : confirmDuplicate ? 'Создать отдельную' : 'Добавить'}
          </button>
        </>
      }
    >
      {saveFailed && <p className="form-error" role="alert">Не сохранилось. Введённые данные остались в форме.</p>}
      {hasSameName && (
        <p className="schedule-notice" role="status">
          Активная привычка с таким названием уже есть. Чтобы изменить её расписание, откройте «Привычки».
          {confirmDuplicate && ' Нажмите «Создать отдельную», если нужны обе привычки.'}
        </p>
      )}
      {!isEdit && (
        <>
          <div className="section-label">Быстрый выбор</div>
          <div className="presets-grid">
            {PRESET_HABITS.map(p => (
              <button
                key={p.name}
                className={`preset-chip${form.name === p.name ? ' preset-chip--selected' : ''}`}
                onClick={() => applyPreset(p)}
              >
                <span className="preset-dot" style={{ background: p.color }} />
                {p.name}
              </button>
            ))}
          </div>
          <hr className="divider" />
        </>
      )}

      <div className="form-group">
        <label className="form-label" htmlFor={nameId}>Название</label>
        <input
          id={nameId}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${nameId}-error` : undefined}
          className={`form-input${errors.name ? ' form-input--error' : ''}`}
          value={form.name}
          onChange={e => set('name', e.target.value)}
          placeholder="Например: Пить воду"
          autoFocus={!isEdit}
        />
        {errors.name && <div id={`${nameId}-error`} className="form-error">{errors.name}</div>}
      </div>

      <div className="form-group">
        <label className="form-label">Цвет</label>
        <div className="color-picker">
          {HABIT_COLORS.map(c => (
            <button
              key={c.value}
              className={`color-swatch${form.color === c.value ? ' color-swatch--selected' : ''}`}
              style={{ background: c.value }}
              onClick={() => set('color', c.value)}
              aria-label={c.name}
              title={c.name}
            />
          ))}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Тип отметки</label>
        <div className="type-selector">
          {(['boolean', 'numeric'] as HabitType[]).map(t => (
            <button
              key={t}
              className={`type-option${form.type === t ? ' type-option--selected' : ''}`}
              onClick={() => set('type', t)}
            >
              {t === 'boolean' ? 'Да / нет' : 'Числовая'}
            </button>
          ))}
        </div>
      </div>

      {form.type === 'numeric' && (
        <div className="form-group">
          <label className="form-label" htmlFor={targetId}>Цель</label>
          <div className="numeric-row">
            <div>
              <input
                id={targetId}
                aria-invalid={!!errors.targetValue}
                aria-describedby={errors.targetValue ? `${targetId}-error` : undefined}
                className={`form-input${errors.targetValue ? ' form-input--error' : ''}`}
                type="number"
                min={1}
                value={form.targetValue}
                onChange={e => set('targetValue', e.target.value)}
                placeholder="8"
              />
              {errors.targetValue && <div id={`${targetId}-error`} className="form-error">{errors.targetValue}</div>}
            </div>
            <input
              className="form-input"
              value={form.unit}
              onChange={e => set('unit', e.target.value)}
              placeholder="стак., км, мин."
            />
          </div>
        </div>
      )}

      <div className="form-group repeat-group">
        <span className="form-label">Повторение по дням недели</span>
        <div className="repeat-presets">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => set('weekDays', [0, 1, 2, 3, 4, 5, 6])}>Каждый день</button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => set('weekDays', [0, 1, 2, 3, 4])}>По будням</button>
        </div>
        <div className="weekday-picker">
          {WEEK_DAY_LABELS.map((label, i) => (
            <button
              key={i}
              className={`weekday-btn${form.weekDays.includes(i as WeekDay) ? ' weekday-btn--selected' : ''}`}
              onClick={() => toggleDay(i as WeekDay)}
              aria-label={label}
              aria-pressed={form.weekDays.includes(i as WeekDay)}
            >
              {label}
            </button>
          ))}
        </div>
        {isEdit && <p className="page-subtitle">Изменения повторения действуют с сегодняшнего дня.</p>}
        {errors.weekDays && <div className="form-error">{errors.weekDays}</div>}
      </div>

      <div className="form-group">
        <label className="form-label">Напоминание (необязательно)</label>
        <input
          className="form-input"
          type="time"
          value={form.reminderTime}
          onChange={e => set('reminderTime', e.target.value)}
        />
      </div>
    </Modal>
  );
}
