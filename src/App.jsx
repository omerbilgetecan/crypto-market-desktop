import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from './Chart.jsx';
import Trade, { qtyFmt } from './Trade.jsx';
import Profile from './Profile.jsx';
import { COINS, EXTERNAL_COIN, EXTERNAL_STALE_S } from './coins.js';
import { fmt, money, pct } from './format.js';
import { useMarket } from './useMarket.js';

const SPARK = 40;

function stats(hist) {
  if (!hist.length) return null;
  const last = hist[hist.length - 1].p, first = hist[0].p;
  const prices = hist.map((h) => h.p);
  const hi = Math.max(...prices), lo = Math.min(...prices);
  return { last, first, hi, lo, change: (last - first) / first, range: (hi - lo) / lo };
}

function Spark({ hist }) {
  const seg = hist.slice(-SPARK);
  if (seg.length < 2) return <svg className="spark" viewBox="0 0 76 22" aria-hidden="true" />;
  const prices = seg.map((h) => h.p);
  const lo = Math.min(...prices), span = Math.max(...prices) - lo || 1;
  const pts = prices
    .map((v, i) => `${((i * 76) / (SPARK - 1)).toFixed(1)},${(20 - ((v - lo) / span) * 18).toFixed(1)}`)
    .join(' ');
  return (
    <svg className="spark" viewBox="0 0 76 22" aria-hidden="true">
      <polyline className={prices[prices.length - 1] >= prices[0] ? 'u' : 'd'} points={pts} />
    </svg>
  );
}

function Price({ value }) {
  const prev = useRef(value);
  const [dir, setDir] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (prev.current != null && value != null && value !== prev.current) {
      setDir(value > prev.current ? 1 : -1);
      setTick((t) => t + 1);
    }
    prev.current = value;
  }, [value]);
  // key değişince animasyon baştan oynar
  return <span key={tick} className={`px${dir > 0 ? ' fu' : dir < 0 ? ' fd' : ''}`}>{fmt(value)}</span>;
}

export default function App({ user, onBalance, onLogout }) {
  const [fills, setFills] = useState([]);
  const [view, setView] = useState('market');
  const { coins, status, events, address, now } = useMarket(COINS);
  const [selected, setSelected] = useState(EXTERNAL_COIN);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('list');

  const data = useMemo(
    () => COINS.map((name, idx) => ({ name, idx, hist: coins[name].hist, s: stats(coins[name].hist) })),
    [coins],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.filter((c) => c.name.toLowerCase().includes(q));
    const sorters = {
      list: (a, b) => a.idx - b.idx,
      chg: (a, b) => (b.s?.change ?? -Infinity) - (a.s?.change ?? -Infinity),
      px: (a, b) => (b.s?.last ?? -Infinity) - (a.s?.last ?? -Infinity),
      name: (a, b) => a.name.localeCompare(b.name, 'tr'),
    };
    return list.sort(sorters[sort]);
  }, [data, query, sort]);

  const cur = data.find((c) => c.name === selected);
  const lastPrices = useMemo(() => Object.fromEntries(data.map((c) => [c.name, c.s?.last ?? null])), [data]);
  const lastDataAt = Math.max(0, ...COINS.map((n) => coins[n].hist.at(-1)?.t ?? 0));
  const sinceData = lastDataAt ? Math.max(0, Math.round((now - lastDataAt) / 1000)) : null;
  const streaming = COINS.filter((n) => coins[n].hist.length).length;

  const ext = coins[EXTERNAL_COIN];
  const extAge = ext.lastChange ? Math.round((now - ext.lastChange) / 1000) : null;
  const extStale = status.state === 'up' && extAge != null && extAge >= EXTERNAL_STALE_S;

  const connected = status.state === 'up';
  const gLabel = status.state === 'up' ? 'Bağlı' : status.state === 'down' ? 'Bağlantı yok' : 'Bağlanıyor';
  const gDot = status.state === 'up' ? '' : status.state === 'down' ? ' bad' : ' idle';

  const isExt = cur.name === EXTERNAL_COIN;
  const badge = isExt ? (extStale ? ['stale', 'Bayat veri · SOAP'] : ['live', 'Gerçek veri · SOAP']) : ['', 'Simülasyon'];

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <h1>Piyasa Ekranı</h1>
          <p className="sub">crypto-market-service fiyatları, canlı akış</p>
        </div>
        <div className="top-actions">
          <span className="pill mono">{address || '…'}</span>
          <button
            type="button" className="btn"
            onClick={() => setView((v) => (v === 'profile' ? 'market' : 'profile'))}
          >
            {view === 'profile' ? 'Piyasa' : 'Profil'}
          </button>
          <div className="acct" aria-label="Hesap">
            <span className="acct-name">{user.username}</span>
            <span className="acct-bal mono" title="Bakiye">{money(user.balance)}</span>
          </div>
          <button type="button" className="btn" onClick={onLogout}>Çıkış</button>
        </div>
      </header>

      {view === 'profile' ? (
        <Profile
          user={user}
          prices={lastPrices}
          fills={fills}
          onBalance={onBalance}
          onPick={(name) => { setSelected(name); setView('market'); }}
        />
      ) : (
        <>
      {status.state === 'down' && (
        <div className="banner" role="alert">
          Servise ulaşılamıyor. Go servisinin çalıştığından emin ol, bağlantı her 2 saniyede bir yeniden denenir.
          <span className="mono"> {status.detail}</span>
        </div>
      )}

      <section className="pipe" aria-label="Bağlantı durumu">
        <div>
          <span className="lbl">gRPC bağlantısı</span>
          <span className="val"><span className={`dot${gDot}`} />{gLabel}</span>
          <span className="note">GetCoinPrice, StreamCoinPrice</span>
        </div>
        <div>
          <span className="lbl">Açık akışlar</span>
          <span className="val mono">{streaming} / {COINS.length}</span>
          <span className="note">Coin başına bir StreamCoinPrice</span>
        </div>
        <div>
          <span className="lbl">Son veri</span>
          <span className="val mono">{sinceData == null ? '—' : `${sinceData} sn`}</span>
          <span className="note">Sunucu saniyede bir fiyat yollar</span>
        </div>
        <div>
          <span className="lbl">SOAP · Polkadot</span>
          <span className="val">
            <span className={`dot${!connected ? ' idle' : extStale ? ' bad' : ''}`} />
            {!connected ? 'Bilinmiyor' : extStale ? 'Yanıt yok' : 'Çalışıyor'}
          </span>
          <span className="note">
            {extAge == null ? 'Binance DOTUSDT' : `Fiyat ${extAge} sn önce değişti`}
          </span>
        </div>
      </section>

      <div className="main">
        <section className="board" aria-label="Coin listesi">
          <div className="tools">
            <input
              id="q" type="search" placeholder="Coin ara" aria-label="Coin ara" autoComplete="off"
              value={query} onChange={(e) => setQuery(e.target.value)}
            />
            <select id="sort" aria-label="Sıralama" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="list">Liste sırası</option>
              <option value="chg">Değişim (yüksekten)</option>
              <option value="px">Fiyat (yüksekten)</option>
              <option value="name">Ad (A-Z)</option>
            </select>
          </div>
          <div className="cols" aria-hidden="true"><span>Coin</span><span>Son 40 sn</span><span>Fiyat</span><span>Değişim</span></div>
          <ul className="list">
            {rows.map((c) => (
              <li key={c.name}>
                <button
                  type="button" className="row"
                  aria-current={c.name === selected ? 'true' : 'false'}
                  onClick={() => setSelected(c.name)}
                >
                  <span className="nm">
                    <span>{c.name}</span>
                    {c.name === EXTERNAL_COIN && (
                      <span className={`tag${extStale ? ' stale' : ''}`}>{extStale ? 'Bayat' : 'SOAP'}</span>
                    )}
                  </span>
                  <Spark hist={c.hist} />
                  <Price value={c.s?.last} />
                  <span className={`chg ${c.s && c.s.change < 0 ? 'down' : 'up'}`}>{pct(c.s?.change)}</span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length === 0 && <div className="empty">Aramayla eşleşen coin yok.</div>}
        </section>

        <aside className="side">
          <section className="panel" aria-label="Seçili coin">
            <div className="d-head">
              <h2 className="d-name">{cur.name}</h2>
              <span className={`badge ${badge[0]}`}>{badge[1]}</span>
            </div>
            <div className="d-price">
              <span className="big">{fmt(cur.s?.last)}</span>
              <span className={`chg ${cur.s && cur.s.change < 0 ? 'down' : 'up'}`}>{pct(cur.s?.change)}</span>
            </div>
            <Chart hist={cur.hist} />
            <dl className="stats">
              <div><dt>En yüksek</dt><dd>{fmt(cur.s?.hi)}</dd></div>
              <div><dt>En düşük</dt><dd>{fmt(cur.s?.lo)}</dd></div>
              <div><dt>İlk değer</dt><dd>{fmt(cur.s?.first)}</dd></div>
              <div>
                <dt>Aralık</dt>
                <dd>{cur.s ? `${(cur.s.range * 100).toFixed(2).replace('.', ',')}%` : '—'}</dd>
              </div>
            </dl>
            <p className="src">
              {isExt
                ? extStale
                  ? `Fiyat ${extAge} saniyedir değişmedi. SOAP adapter Binance'e ulaşamıyor olabilir, veritabanına da bu eski değer yazılır.`
                  : "Kaynak: Binance DOTUSDT. Go servisi SOAP adapter üzerinden 5 saniyede bir okur."
                : 'Kaynak: servis içi simülasyon. Fiyat 600 ms\'de bir yaklaşık yüzde 1 sapmayla rastgele değişir.'}
            </p>
          </section>

          <Trade
            name={cur.name}
            price={cur.s?.last}
            balance={user.balance}
            onBalance={onBalance}
            onFill={(f) => setFills((prev) => [f, ...prev].slice(0, 20))}
          />

          {fills.length > 0 && (
            <section className="panel">
              <h2>Bu oturumdaki işlemler</h2>
              <ol className="log fills">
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
            </section>
          )}

          <section className="panel">
            <h2>Bağlantı günlüğü</h2>
            <ol className="log">
              {events.length === 0 && <li><span className="info">Henüz olay yok</span></li>}
              {events.map((e, i) => (
                <li key={`${e.t}-${i}`}>
                  <time>{new Date(e.t).toLocaleTimeString('tr-TR')}</time>
                  <span className={e.kind}>{e.text}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
        </>
      )}
    </div>
  );
}
