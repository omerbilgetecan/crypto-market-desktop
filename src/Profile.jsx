import { useCallback, useEffect, useState } from 'react';
import CoinIcon from './CoinIcon.jsx';
import Fills from './Fills.jsx';
import { fmt, money } from './format.js';
import { qtyFmt } from './Trade.jsx';

const shareFmt = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

export default function Profile({ user, prices, fills, onBalance, onPick }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await window.trade.portfolio();
      if (res.ok) {
        setData(res);
        setError('');
        if (res.balance != null) onBalance(res.balance);
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError(`Portföy okunamadı: ${err?.message || err}`);
    } finally {
      setLoading(false);
    }
  }, [onBalance]);

  // Açılışta ve her işlemden sonra yeniden oku.
  useEffect(() => { load(); }, [load, fills.length]);

  const rows = (data?.assets ?? []).map((a) => {
    const price = prices[a.name] ?? null;
    return { ...a, price, value: price != null ? a.amount * price : null };
  });
  const known = rows.filter((r) => r.value != null);
  const invested = known.reduce((sum, r) => sum + r.value, 0);
  const missing = rows.length - known.length;
  const balance = data?.balance ?? user.balance;
  const total = balance + invested;
  rows.sort((a, b) => (b.value ?? -1) - (a.value ?? -1));

  return (
    <div className="page">
      <section className="panel prof-head">
        <div className="avatar" aria-hidden="true">{user.username.slice(0, 1).toLocaleUpperCase('tr-TR')}</div>
        <div className="prof-id">
          <h2 className="d-name">{user.username}</h2>
          <span className="mono note">Kullanıcı no: {user.userid}</span>
        </div>
        <button type="button" className="chip" onClick={load} disabled={loading}>
          {loading ? 'Yenileniyor…' : 'Yenile'}
        </button>
      </section>

      <section className="tiles" aria-label="Hesap özeti">
        <div className="tile plain">
          <span className="lbl">Toplam varlık</span>
          <span className="val">{money(total)}</span>
          <span className="note">Nakit + coinlerin anlık değeri</span>
        </div>
        <div className="tile plain">
          <span className="lbl">Nakit bakiye</span>
          <span className="val">{money(balance)}</span>
          <span className="note">Kullanılabilir</span>
        </div>
        <div className="tile plain">
          <span className="lbl">Coin değeri</span>
          <span className="val">{money(invested)}</span>
          <span className="note">{missing ? `${missing} coinin fiyatı bekleniyor` : 'Canlı fiyatlarla'}</span>
        </div>
        <div className="tile plain">
          <span className="lbl">Farklı coin</span>
          <span className="val">{rows.length}</span>
          <span className="note">Portföydeki</span>
        </div>
      </section>

      {error && <div className="banner" role="alert">{error}</div>}

      <section className="board pf" aria-label="Portföy">
        <div className="pf-cols" aria-hidden="true">
          <span>Coin</span><span>Miktar</span><span>Fiyat</span><span>Değer</span><span>Pay</span>
        </div>
        {rows.length === 0 ? (
          <div className="empty">
            {data ? 'Portföyün boş. Piyasa ekranından coin alabilirsin.' : loading ? 'Yükleniyor…' : '—'}
          </div>
        ) : (
          <ul className="list">
            {rows.map((r) => (
              <li key={r.name}>
                <button type="button" className="pf-row" onClick={() => onPick(r.name)} title="Piyasada aç">
                  <span className="nm"><CoinIcon name={r.name} /><span className="nm-text">{r.name}</span></span>
                  <span className="mono">{qtyFmt.format(r.amount)}</span>
                  <span className="mono">{fmt(r.price)}</span>
                  <span className="mono">{money(r.value)}</span>
                  <span className="mono muted">{r.value != null && total > 0 ? shareFmt.format(r.value / total) : '—'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {fills.length > 0 && <Fills fills={fills} />}
    </div>
  );
}
