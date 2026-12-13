import { useState } from 'react';
import { AppProvider, useApp } from './context';
import TopNav from './components/TopNav';
import Today from './pages/Today';
import Stats from './pages/Stats';
import Settings from './pages/Settings';

type Tab = 'today' | 'stats' | 'settings';

function AppInner() {
  const { saveError, clearSaveError, retryLastAction } = useApp();
  const [tab, setTab] = useState<Tab>('today');

  return (
    <>
      <TopNav active={tab} onChange={setTab} />

      {saveError && (
        <div className="error-banner">
          <span>Ошибка сохранения: {saveError}</span>
          <button className="btn btn--ghost btn--sm" onClick={retryLastAction}>
            Повторить
          </button>
          <button className="error-banner__close" onClick={clearSaveError} aria-label="Закрыть">
            ✕
          </button>
        </div>
      )}

      {tab === 'today' && <Today />}
      {tab === 'stats' && <Stats />}
      {tab === 'settings' && <Settings />}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
