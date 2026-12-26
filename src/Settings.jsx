import { useEffect, useState } from 'react';
import Droplet from './Droplet.jsx';
import { THEMES } from './theme.js';

export default function Settings({ theme, onTheme, address, statusLabel }) {
  const [authAddress, setAuthAddress] = useState('');
  useEffect(() => {
    window.auth?.getAddress().then(setAuthAddress).catch(() => {});
  }, []);

  return (
    <div className="page two">
      <section className="panel">
        <h2>Görünüm</h2>
        <div className="tabs three" role="radiogroup" aria-label="Tema">
          <Droplet index={Object.keys(THEMES).indexOf(theme)} />
          {Object.entries(THEMES).map(([key, label]) => (
            <button key={key} type="button" role="radio" aria-checked={theme === key} onClick={() => onTheme(key)}>
              {label}
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Bağlantılar</h2>
        <dl className="kv">
          <div><dt>Fiyat servisi (gRPC)</dt><dd className="mono">{address || '…'}</dd></div>
          <div><dt>Durum</dt><dd>{statusLabel}</dd></div>
          <div><dt>Kimlik servisi</dt><dd className="mono">{authAddress || '…'}</dd></div>
        </dl>
        <p className="auth-hint">
          Adresler uygulama açılırken <span className="mono">MARKET_ADDR</span> ve <span className="mono">AUTH_ADDR</span> ortam
          değişkenlerinden okunur.
        </p>
      </section>
    </div>
  );
}
