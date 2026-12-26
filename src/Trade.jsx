import { useEffect, useState } from 'react';
import Icon from './icons.jsx';
import { fmt, money } from './format.js';

// crypto-market-service URL'deki coin adını çözmediği için adında boşluk olan coinler işlem görmüyor.
export const tradable = (name) => !/\s/.test(name);

const qtyFmt = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 8 });

function parseAmount(text) {
  const n = Number(String(text).trim().replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

export default function Trade({ name, price, balance, onBalance, onFill }) {
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { kind: 'ok' | 'err', text }

  useEffect(() => { setAmount(''); setMsg(null); }, [name]);

  const qty = parseAmount(amount);
  const valid = qty > 0;
  const total = valid && price != null ? qty * price : null;
  const canTrade = tradable(name) && price != null;
  const overBudget = total != null && balance != null && total > balance;

  function fillMax() {
    if (price == null || !balance) return;
    // Fiyat istek anında biraz değişebilir; küçük bir pay bırak.
    const max = Math.floor(((balance * 0.995) / price) * 1e6) / 1e6;
    setAmount(String(max).replace('.', ','));
  }

  // Adım, bakiyeyle alınabilecek miktarın yaklaşık onda biri: BTC'de 0,0001, Avalanche'da 0,1 gibi.
  function nudge(dir) {
    const max = balance > 0 && price > 0 ? balance / price : 10;
    const exp = Math.min(6, Math.max(-6, Math.floor(Math.log10(max)) - 1));
    const next = Math.max(0, (qty || 0) + dir * 10 ** exp);
    const digits = Math.max(0, -exp, (String(amount).split(/[.,]/)[1] ?? '').length);
    setAmount(next > 0 ? String(Number(next.toFixed(digits))).replace('.', ',') : '');
  }

  async function run(side) {
    if (busy || !valid || !canTrade) return;
    setBusy(true);
    setMsg(null);
    if (!window.trade) {
      setMsg({ kind: 'err', text: 'Al/sat köprüsü yüklenmemiş. Uygulamayı kapatıp yeniden başlat (npm run dev).' });
      setBusy(false);
      return;
    }
    try {
      const res = await window.trade[side](name, qty);
      if (res.ok) {
        if (res.balance != null) onBalance(res.balance);
        onFill({ side, name, qty, price, t: Date.now() });
        setMsg({ kind: 'ok', text: `${qtyFmt.format(qty)} ${name} ${side === 'buy' ? 'alındı' : 'satıldı'}.` });
        setAmount('');
      } else {
        setMsg({ kind: 'err', text: res.error });
      }
    } catch (err) {
      setMsg({ kind: 'err', text: `Beklenmeyen hata: ${err?.message || err}` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel trade" aria-label={`${name} al sat`}>
      <h2>Al / Sat</h2>
      {!tradable(name) ? (
        <p className="auth-hint">
          Bu coin şu an işlem görmüyor: servis adında boşluk olan coinlerin adını çözemiyor.
        </p>
      ) : (
        <>
          <div className="field">
            <label htmlFor="amt">Miktar (<span lang="en">{name}</span>)</label>
            <div className="amt-row">
              <div className="stepper">
                <input
                  id="amt" inputMode="decimal" autoComplete="off" placeholder="0"
                  value={amount} onChange={(e) => setAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') run('buy');
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      nudge(e.key === 'ArrowUp' ? 1 : -1);
                    }
                  }}
                />
                <span className="steps">
                  <button type="button" tabIndex={-1} aria-label="Artır" onClick={() => nudge(1)}><Icon name="chevronUp" size={14} /></button>
                  <button type="button" tabIndex={-1} aria-label="Azalt" onClick={() => nudge(-1)}><Icon name="chevron" size={14} /></button>
                </span>
              </div>
              <button type="button" className="btn primary" onClick={fillMax} disabled={price == null || !balance}>
                Maks.
              </button>
            </div>
          </div>
          <dl className="trade-sum">
            <div><dt>Birim fiyat</dt><dd className="mono">{fmt(price)}</dd></div>
            <div><dt>Tahmini tutar</dt><dd className={`mono${overBudget ? ' down' : ''}`}>{money(total)}</dd></div>
          </dl>
          <div className="trade-btns">
            <button type="button" className="btn buy" disabled={busy || !valid || !canTrade} onClick={() => run('buy')}>
              {busy ? '…' : 'Al'}
            </button>
            <button type="button" className="btn sell" disabled={busy || !valid || !canTrade} onClick={() => run('sell')}>
              {busy ? '…' : 'Sat'}
            </button>
          </div>
          {price == null && <p className="auth-hint">Fiyat bekleniyor…</p>}
          {msg && <p className={msg.kind === 'ok' ? 'trade-ok' : 'auth-err'} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
          <p className="auth-hint">İşlem, sunucunun o anki fiyatıyla gerçekleşir; tutar biraz farklı olabilir.</p>
        </>
      )}
    </section>
  );
}

export { qtyFmt };
