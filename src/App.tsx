import { useState } from 'react';
import { AppProvider, useApp } from './context';
import type { Profile } from './db';
import Auth from './pages/Auth';
import TopNav from './components/TopNav';
import Today from './pages/Today';
import Stats from './pages/Stats';
import Settings from './pages/Settings';

type Tab = 'today' | 'stats' | 'settings';

function AppInner({ onLogout }: { onLogout: () => void }) {
  const { saveError, clearSaveError, retryLastAction } = useApp();
  const [tab, setTab] = useState<Tab>('today');

  return (
    <>
      <TopNav onLogout={onLogout} active={tab} onChange={setTab} />

      {saveError && (
        <div className="error-banner" role="alert">
          <span>{saveError}</span>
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
  const [profile, setProfile] = useState<Profile | null>(null);
  if (!profile) return <Auth onLogin={setProfile} />;
  return (
    <AppProvider profile={profile}>
      <AppInner onLogout={() => setProfile(null)} />
    </AppProvider>
  );
}
