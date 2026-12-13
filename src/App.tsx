import { useState } from 'react';
import { AppProvider, useApp } from './context';
import TopNav from './components/TopNav';
import Auth from './pages/Auth';
import Today from './pages/Today';
import Stats from './pages/Stats';
import Settings from './pages/Settings';

type Tab = 'today' | 'stats' | 'settings';

const SESSION_KEY = 'trekker_session';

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
  const [loggedIn, setLoggedIn] = useState(() => !!sessionStorage.getItem(SESSION_KEY));

  const handleLogin = () => {
    sessionStorage.setItem(SESSION_KEY, '1');
    setLoggedIn(true);
  };

  if (!loggedIn) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
