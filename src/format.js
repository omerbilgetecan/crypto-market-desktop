const cache = {};

export function fmt(p) {
  if (p == null) return '—';
  const d = p >= 1 ? 2 : p >= 0.01 ? 4 : 7;
  cache[d] ??= new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  return cache[d].format(p);
}

const pctFmt = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'always',
});

export function pct(x) {
  return x == null ? '—' : `${pctFmt.format(x * 100)}%`;
}

const moneyFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(x) {
  return x == null ? '—' : `${moneyFmt.format(x)} ₺`;
}
