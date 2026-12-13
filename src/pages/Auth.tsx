import { useState } from 'react';

interface Props {
  onLogin: () => void;
}

export default function Auth({ onLogin }: Props) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password.trim()) {
      setError('Введите логин и пароль');
      return;
    }
    onLogin();
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card__title">Трекер привычек</div>
        <div className="auth-card__subtitle">Выработайте полезные привычки</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Логин</label>
            <input
              className="form-input"
              value={login}
              onChange={e => { setLogin(e.target.value); setError(''); }}
              placeholder="user"
              autoFocus
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Пароль</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(''); }}
              placeholder="••••••"
              autoComplete="current-password"
            />
          </div>

          {error && <div className="form-error mt-2">{error}</div>}

          <button className="btn btn--primary mt-4" style={{ width: '100%' }} type="submit">
            Войти
          </button>
        </form>

        <div className="auth-note">Демо-версия: принимается любой логин и пароль</div>
      </div>
    </div>
  );
}
