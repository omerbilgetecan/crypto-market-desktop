import { useEffect, useState } from 'react';
import Droplet from './Droplet.jsx';

const MODES = { login: 'Giriş yap', register: 'Kayıt ol' };

export default function Auth({ onAuth, waiting, leaving }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [sending, setBusy] = useState(false);
  const busy = sending || waiting || leaving;
  const [address, setAddress] = useState('');

  useEffect(() => {
    window.auth?.getAddress().then(setAddress).catch(() => {});
  }, []);

  function switchMode(next) {
    setMode(next);
    setError('');
    setPassword('');
    setPassword2('');
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const name = username.trim();
    if (!name || !password) return setError('Kullanıcı adı ve şifre zorunlu.');
    if (mode === 'register' && password !== password2) return setError('Şifreler eşleşmiyor.');

    setBusy(true);
    setError('');
    try {
      const res = await window.auth[mode](name, password);
      if (res.ok) onAuth({ userid: res.userid, username: res.username, balance: res.balance });
      else setError(res.error);
    } catch {
      setError('Beklenmeyen bir hata oluştu.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`auth${leaving ? ' leaving' : ''}`} inert={leaving}>
      <div className="auth-card">
        <div>
          <h1>Piyasa Ekranı</h1>
          <p className="sub">Devam etmek için hesabına giriş yap.</p>
        </div>

        <div className="tabs" role="tablist" aria-label="Giriş veya kayıt">
          <Droplet index={Object.keys(MODES).indexOf(mode)} />
          {Object.entries(MODES).map(([key, label]) => (
            <button
              key={key} type="button" role="tab"
              aria-selected={mode === key ? 'true' : 'false'}
              onClick={() => switchMode(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <form className="auth-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="u">Kullanıcı adı</label>
            <input
              id="u" autoComplete="username" autoFocus
              value={username} onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="p">Şifre</label>
            <input
              id="p" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className={`collapse${mode === 'register' ? ' open' : ''}`} inert={mode !== 'register'}>
            <div className="field">
              <label htmlFor="p2">Şifre (tekrar)</label>
              <input
                id="p2" type="password" autoComplete="new-password"
                value={password2} onChange={(e) => setPassword2(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="auth-err" role="alert">{error}</p>}

          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Bekleniyor…' : MODES[mode]}
          </button>
          <div className={`collapse${mode === 'register' ? ' open' : ''}`} inert={mode !== 'register'}>
            <p className="auth-hint">Yeni hesaplar 20 ₺ başlangıç bakiyesiyle açılır.</p>
          </div>
        </form>

        {address && <p className="auth-hint mono">Kimlik servisi: {address}</p>}
      </div>
    </main>
  );
}
