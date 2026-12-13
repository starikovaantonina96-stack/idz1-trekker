import { useApp } from '../context';

type Tab = 'today' | 'stats' | 'settings';

interface Props {
  active: Tab;
  onLogout: () => void;
  onChange: (tab: Tab) => void;
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'today',    label: 'Сегодня' },
  { id: 'stats',    label: 'Статистика' },
  { id: 'settings', label: 'Привычки' },
];

export default function TopNav({ active, onChange, onLogout }: Props) {
  const { saving } = useApp();
  return (
    <nav className="top-nav">
      <div className="top-nav__inner">
        <span className="top-nav__logo">Трекер привычек</span>
        <div className="top-nav__tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              className={`nav-tab${active === t.id ? ' nav-tab--active' : ''}`}
              onClick={() => onChange(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button className="btn btn--ghost btn--sm logout-button" disabled={saving} onClick={onLogout}>Выйти</button>
      </div>
    </nav>
  );
}
