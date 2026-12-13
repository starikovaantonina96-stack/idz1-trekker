import { useState } from 'react';
import { openProfile, ProfileError, type Profile } from '../db';

export default function Auth({ onLogin }: { onLogin: (profile: Profile) => void }) {
  const [create, setCreate] = useState(false);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      onLogin(await openProfile(login, password, create ? 'create' : 'login'));
    } catch (err) {
      setError(err instanceof ProfileError ? err.message : 'Не удалось открыть хранилище. Проверьте разрешения браузера и свободное место.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <svg className="auth-icon" viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="currentColor"/>
          <path d="M13 24l7 7 15-15" stroke="white" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <h1>Трекер привычек</h1>
        <p>{create ? 'Придумайте логин и отдельный пароль для трекера.' : 'Войдите в свой профиль или создайте новый.'}</p>
        <form onSubmit={submit}>
          <div className="form-group">
            <label htmlFor="login" className="form-label">Логин</label>
            <input id="login" autoComplete="username" className="form-input" value={login}
              maxLength={40} disabled={busy} onChange={e => { setLogin(e.target.value); setError(''); }} />
          </div>
          <div className="form-group">
            <label htmlFor="password" className="form-label">Пароль</label>
            <input id="password" className="form-input" type="password" value={password}
              autoComplete={create ? 'new-password' : 'current-password'} disabled={busy}
              placeholder={create ? 'Не менее 8 символов' : ''}
              onChange={e => { setPassword(e.target.value); setError(''); }} />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Открываем…' : create ? 'Создать и войти' : 'Войти'}
          </button>
          <button type="button" className="btn btn--outline" disabled={busy}
            onClick={() => { setCreate(!create); setPassword(''); setError(''); }}>
            {create ? 'У меня есть профиль' : 'Создать профиль'}
          </button>
        </form>
        <p className="auth-note">Записи хранятся только в этом браузере по этому адресу. Синхронизации и восстановления пароля нет. В приватном режиме записи исчезнут после закрытия всех приватных окон.</p>
      </section>
    </main>
  );
}
