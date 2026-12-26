import { fmt } from './format.js';
import { qtyFmt } from './Trade.jsx';

export default function Fills({ fills }) {
  return (
    <section className="panel">
      <h2>Bu oturumdaki işlemler</h2>
      {fills.length === 0 ? (
        <p className="auth-hint">Henüz işlem yok. Yaptığın alım ve satımlar burada listelenir.</p>
      ) : (
        <ol className="log">
          {fills.map((f) => (
            <li key={f.t}>
              <time>{new Date(f.t).toLocaleTimeString('tr-TR')}</time>
              <span>
                <span className={f.side === 'buy' ? 'up' : 'down'}>{f.side === 'buy' ? 'AL' : 'SAT'}</span>
                {' '}{qtyFmt.format(f.qty)} {f.name} @ {fmt(f.price)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
