import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from './Chart.jsx';
import CoinIcon from './CoinIcon.jsx';
import Icon from './icons.jsx';
import Trade from './Trade.jsx';
import { COINS, EXTERNAL_COIN, EXTERNAL_STALE_S } from './coins.js';
import { fmt, pct } from './format.js';

const SPARK = 40;

function Spark({ hist }) {
  const seg = hist.slice(-SPARK);
  if (seg.length < 2) return <svg className="spark" viewBox="0 0 76 22" aria-hidden="true" />;
  const prices = seg.map((h) => h.p);
  const lo = Math.min(...prices), span = Math.max(...prices) - lo;
  const pts = prices
    .map((v, i) => `${((i * 76) / (SPARK - 1)).toFixed(1)},${(span ? 20 - ((v - lo) / span) * 18 : 14).toFixed(1)}`)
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

// Kartların sağındaki süs çizgileri; veri göstermez.
const DECO = [
  'M2 46C14 40 20 22 30 26S52 20 62 12 78 4 88 2',
  'M2 46C16 38 22 36 32 24S52 26 64 20 78 6 88 2',
  'M2 46C12 38 18 24 28 26S46 12 60 8 78 14 88 20',
  'M2 46C12 38 20 26 32 28S50 6 64 10 76 6 88 18',
];

function Tile({ icon, label, value, note, dot, deco }) {
  return (
    <div className="tile">
      <span className="tile-ico"><Icon name={icon} size={25} /></span>
      <div className="tile-body">
        <span className="lbl">{label}</span>
        <span className="val">{dot != null && <span className={`dot ${dot}`} />}{value}</span>
        <span className="note">{note}</span>
      </div>
      <svg className="deco" viewBox="0 0 90 48" aria-hidden="true">
        <path className="fill" d={`${DECO[deco]}V48H2Z`} />
        <path className="line" d={DECO[deco]} />
      </svg>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <Icon name={icon} size={22} />
      <div><dt>{label}</dt><dd>{value}</dd></div>
    </div>
  );
}

export default function Market({
  data, coins, status, statusLabel, statusDot, now, user, favOnly, favorites, onToggleFavorite,
  selected, onSelect, query, onQuery, sort, onSort, onBalance, onFill,
}) {
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.filter((c) => c.name.toLowerCase().includes(q) && (!favOnly || favorites.includes(c.name)));
    const sorters = {
      list: (a, b) => a.idx - b.idx,
      chg: (a, b) => (b.s?.change ?? -Infinity) - (a.s?.change ?? -Infinity),
      px: (a, b) => (b.s?.last ?? -Infinity) - (a.s?.last ?? -Infinity),
      name: (a, b) => a.name.localeCompare(b.name, 'tr'),
    };
    return list.sort(sorters[sort]);
  }, [data, query, sort, favOnly, favorites]);

  // Yeni coin seçilince sağ sütun başa dönsün; yoksa ad ve fiyat görünmeden kalabiliyor.
  const side = useRef(null);
  useEffect(() => { side.current?.scrollTo(0, 0); }, [selected]);

  const cur = data.find((c) => c.name === selected);
  const lastDataAt = Math.max(0, ...COINS.map((n) => coins[n].hist.at(-1)?.t ?? 0));
  const sinceData = lastDataAt ? Math.max(0, Math.round((now - lastDataAt) / 1000)) : null;
  const streaming = COINS.filter((n) => coins[n].hist.length).length;

  const connected = status.state === 'up';
  const ext = coins[EXTERNAL_COIN];
  const extAge = ext.lastChange ? Math.max(0, Math.round((now - ext.lastChange) / 1000)) : null;
  const extStale = connected && extAge != null && extAge >= EXTERNAL_STALE_S;

  const isExt = cur.name === EXTERNAL_COIN;
  const badge = isExt ? (extStale ? ['stale', 'Bayat veri · SOAP'] : ['live', 'Gerçek veri · SOAP']) : ['', 'Simülasyon'];
  const falling = cur.s != null && cur.s.change < 0;
  const isFav = favorites.includes(cur.name);

  return (
    <>
      {status.state === 'down' && (
        <div className="banner" role="alert">
          Servise ulaşılamıyor. Go servisinin çalıştığından emin ol, bağlantı her 2 saniyede bir yeniden denenir.
          <span className="mono"> {status.detail}</span>
        </div>
      )}

      <section className="tiles" aria-label="Bağlantı durumu">
        <Tile deco={0} icon="link" label="gRPC bağlantısı" dot={statusDot} value={statusLabel} note="GetCoinPrice, StreamCoinPrice" />
        <Tile deco={1} icon="trend" label="Açık akışlar" value={`${streaming} / ${COINS.length}`} note="Coin başına bir StreamCoinPrice" />
        <Tile deco={2} icon="clock" label="Son veri" value={sinceData == null ? '—' : `${sinceData} sn`} note="Sunucu saniyede bir fiyat yollar" />
        <Tile
          deco={3} icon="bolt" label="SOAP · Polkadot"
          dot={!connected ? 'idle' : extStale ? 'bad' : ''}
          value={!connected ? 'Bilinmiyor' : extStale ? 'Yanıt yok' : 'Çalışıyor'}
          note={extAge == null ? 'Binance DOTUSDT' : `Fiyat ${extAge} sn önce değişti`}
        />
      </section>

      <div className="main">
        <section className="board" aria-label="Coin listesi">
          <div className="tools">
            <label className="search">
              <Icon name="search" size={19} />
              <input
                id="q" type="search" placeholder="Coin ara..." aria-label="Coin ara" autoComplete="off"
                value={query} onChange={(e) => onQuery(e.target.value)}
              />
            </label>
            <span className="select">
              <select id="sort" aria-label="Sıralama" value={sort} onChange={(e) => onSort(e.target.value)}>
                <option value="list">Liste sırası</option>
                <option value="chg">Değişim (yüksekten)</option>
                <option value="px">Fiyat (yüksekten)</option>
                <option value="name">Ad (A-Z)</option>
              </select>
              <Icon name="chevron" size={16} />
            </span>
          </div>
          <div className="cols" aria-hidden="true"><span>Coin</span><span>Son 40 sn</span><span>Fiyat</span><span>Değişim</span></div>
          <ul className="list">
            {rows.map((c) => (
              <li key={c.name}>
                <button
                  type="button" className="row"
                  aria-current={c.name === selected ? 'true' : 'false'}
                  onClick={() => onSelect(c.name)}
                >
                  <span className="nm">
                    <CoinIcon name={c.name} />
                    <span className="nm-text">{c.name}</span>
                    {c.name === EXTERNAL_COIN && (
                      <span className={`tag${extStale ? ' stale' : ''}`}>{extStale ? 'Bayat' : 'SOAP'}</span>
                    )}
                    {!favOnly && favorites.includes(c.name) && (
                      <span className="fav-mark" title="Favori"><Icon name="star" size={13} filled /></span>
                    )}
                  </span>
                  <Spark hist={c.hist} />
                  <Price value={c.s?.last} />
                  <span className={`chg ${c.s && c.s.change < 0 ? 'down' : 'up'}`}>{pct(c.s?.change)}</span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length === 0 && (
            <div className="empty">
              {favOnly && favorites.length === 0
                ? 'Henüz favorin yok. Bir coin seçip adının yanındaki yıldıza bas.'
                : 'Aramayla eşleşen coin yok.'}
            </div>
          )}
        </section>

        <aside className="side" ref={side}>
          <section className="panel detail" aria-label="Seçili coin">
            <div className="d-head">
              <CoinIcon name={cur.name} size={50} />
              <h2 className="d-name">{cur.name}</h2>
              <button
                type="button" className={`star${isFav ? ' on' : ''}`} aria-pressed={isFav}
                aria-label={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                title={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                onClick={() => onToggleFavorite(cur.name)}
              >
                <Icon name="star" size={19} filled={isFav} />
              </button>
              <span className={`badge ${badge[0]}`}>{badge[1]}</span>
            </div>
            <div className="d-price">
              <span className="big">{fmt(cur.s?.last)}</span>
              <span className={`chg ${falling ? 'down' : 'up'}`}>
                {cur.s && cur.s.change !== 0 && <Icon name={falling ? 'down' : 'up'} size={17} />}
                {pct(cur.s?.change)}
              </span>
            </div>
            <Chart hist={cur.hist} />
            <dl className="stats">
              <Stat icon="trophy" label="En yüksek" value={fmt(cur.s?.hi)} />
              <Stat icon="down" label="En düşük" value={fmt(cur.s?.lo)} />
              <Stat icon="play" label="İlk değer" value={fmt(cur.s?.first)} />
              <Stat icon="chart" label="Aralık" value={cur.s ? `${(cur.s.range * 100).toFixed(2).replace('.', ',')}%` : '—'} />
            </dl>
            <div className="src">
              <Icon name="info" size={19} />
              <p>
                {isExt
                  ? extStale
                    ? `Fiyat ${extAge} saniyedir değişmedi. SOAP adapter Binance'e ulaşamıyor olabilir, veritabanına da bu eski değer yazılır.`
                    : 'Kaynak: Binance DOTUSDT. Go servisi SOAP adapter üzerinden 5 saniyede bir okur.'
                  : 'Kaynak: servis içi simülasyon. Fiyat 600 ms\'de bir yaklaşık yüzde 1 sapmayla rastgele değişir.'}
              </p>
            </div>
          </section>

          <Trade name={cur.name} price={cur.s?.last} balance={user.balance} onBalance={onBalance} onFill={onFill} />
        </aside>
      </div>
    </>
  );
}
