import { fmt } from './format.js';

const W = 640, H = 240, PL = 8, PR = 74, PT = 12, PB = 24;

export default function Chart({ hist }) {
  if (hist.length < 2) {
    return <div className="chart-wait">Fiyat akışı bekleniyor…</div>;
  }
  const n = hist.length;
  const prices = hist.map((h) => h.p);
  const hi = Math.max(...prices), lo = Math.min(...prices);
  const pad = (hi - lo) * 0.1 || hi * 0.001;
  const ymin = lo - pad, ymax = hi + pad;
  const X = (i) => PL + (i * (W - PL - PR)) / (n - 1);
  const Y = (v) => PT + (1 - (v - ymin) / (ymax - ymin)) * (H - PT - PB);
  const pts = prices.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
  const up = prices[n - 1] >= prices[0];
  const color = up ? 'var(--up)' : 'var(--down)';
  const lastT = hist[n - 1].t;
  const ago = (i) => `-${Math.round((lastT - hist[i].t) / 1000)} sn`;
  const ticks = [
    [0, ago(0), 'start'],
    [Math.round((n - 1) / 3), ago(Math.round((n - 1) / 3)), 'middle'],
    [Math.round(((n - 1) * 2) / 3), ago(Math.round(((n - 1) * 2) / 3)), 'middle'],
    [n - 1, 'şimdi', 'end'],
  ];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Son fiyat grafiği">
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[ymax, (ymax + ymin) / 2, ymin].map((v) => (
        <g key={v}>
          <line className="grid" x1={PL} x2={W - PR} y1={Y(v)} y2={Y(v)} />
          <text x={W - PR + 6} y={Y(v) + 3}>{fmt(v)}</text>
        </g>
      ))}
      <path
        d={`M${pts.join('L')}L${X(n - 1).toFixed(1)},${H - PB}L${X(0).toFixed(1)},${H - PB}Z`}
        fill="url(#area)"
      />
      <polyline className="ln" stroke={color} points={pts.join(' ')} />
      <circle cx={X(n - 1)} cy={Y(prices[n - 1])} r="3.5" fill={color} />
      {ticks.map(([i, label, anchor]) => (
        <text key={i} x={X(i)} y={H - 6} textAnchor={anchor}>{label}</text>
      ))}
    </svg>
  );
}
