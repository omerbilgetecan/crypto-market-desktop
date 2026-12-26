import { useEffect, useRef, useState } from 'react';
import { fmt } from './format.js';

const H = 160, PL = 2, PR = 58, PT = 6, PB = 26;

// SVG'yi kutunun gerçek genişliğinde çizer; böylece yazılar pencereyle birlikte ölçeklenmez.
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(420);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

export default function Chart({ hist }) {
  const [ref, W] = useWidth();
  return (
    <div className="chart-box" ref={ref} style={{ height: H }}>
      {hist.length < 2 ? <div className="chart-wait">Fiyat akışı bekleniyor…</div> : <Plot hist={hist} W={W} />}
    </div>
  );
}

function Plot({ hist, W }) {
  const n = hist.length;
  const prices = hist.map((h) => h.p);
  const hi = Math.max(...prices), lo = Math.min(...prices);
  const pad = (hi - lo) * 0.1 || hi * 0.001;
  const ymin = lo - pad, ymax = hi + pad;
  const X = (i) => PL + (i * (W - PL - PR)) / (n - 1);
  const Y = (v) => PT + (1 - (v - ymin) / (ymax - ymin)) * (H - PT - PB);
  const pts = prices.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
  const lastT = hist[n - 1].t;
  const ago = (i) => `-${Math.round((lastT - hist[i].t) / 1000)} sn`;
  const third = Math.round((n - 1) / 3), twoThirds = Math.round(((n - 1) * 2) / 3);
  const ticks = [[0, ago(0), 'start'], [n - 1, 'Şimdi', 'end']];
  // İlk saniyelerde ara etiketler üst üste biner; yeterli nokta gelene kadar gösterme.
  if (n >= 7) ticks.splice(1, 0, [third, ago(third), 'middle'], [twoThirds, ago(twoThirds), 'middle']);

  return (
    <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Son fiyat grafiği">
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      {[ymax, (ymax + ymin) / 2, ymin].map((v, i) => (
        <g key={i}>
          <line className="grid" x1={PL} x2={W - PR} y1={Y(v)} y2={Y(v)} />
          <text x={W} y={Y(v) + 4} textAnchor="end">{fmt(v)}</text>
        </g>
      ))}
      <path d={`M${pts.join('L')}L${X(n - 1).toFixed(1)},${H - PB}L${X(0).toFixed(1)},${H - PB}Z`} fill="url(#area)" />
      <polyline className="ln" points={pts.join(' ')} />
      <circle className="end" cx={X(n - 1)} cy={Y(prices[n - 1])} r="3.5" />
      {ticks.map(([i, label, anchor]) => (
        <text key={i} x={X(i)} y={H - 6} textAnchor={anchor}>{label}</text>
      ))}
    </svg>
  );
}
