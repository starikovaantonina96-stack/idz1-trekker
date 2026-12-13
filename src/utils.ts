export function getTodayDate(): string {
  return formatDate(new Date());
}

export function getYesterdayDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDate(d);
}

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Возвращает 0=Пн … 6=Вс для строки YYYY-MM-DD */
export function getDayOfWeek(dateStr: string): number {
  const d = new Date(dateStr + 'T12:00:00');
  const jsDay = d.getDay(); // 0=Sun
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function formatDisplayDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function nanoid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

/** Добавляет offset дней к строке YYYY-MM-DD */
export function addDays(dateStr: string, offset: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + offset);
  return formatDate(d);
}

/** Возвращает строки YYYY-MM-DD для всех дней месяца */
export function getDaysInMonth(year: number, month: number): string[] {
  const days: string[] = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) {
    days.push(formatDate(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}
