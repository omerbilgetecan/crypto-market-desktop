import { useEffect, useId, useRef } from 'react';

// Seçili düğmenin arkasındaki su damlası. Konumunu ve boyunu kapsayıcıdaki index'inci düğmeden alır.
// Hareket yönündeki iki uç ayrı yaylara bağlı: öndeki sert, arkadaki yumuşak. Aradaki fark damlayı uzatır,
// hacim korunduğu için gövde incelir, kuyruk da hızla orantılı daralır.
const LEAD = { k: 250, c: 24 };
const TRAIL = { k: 105, c: 16 };
const IDLE_FRAME_MS = 32; // dururken 30 fps yeter
const ARC = 7; // köşe başına nokta
const SIDE = 6; // kenar başına ara nokta

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Yuvarlak köşeli dikdörtgenin çevresindeki noktalar ve dışa bakan normalleri.
function outline(x, y, w, h, r) {
  const pts = [];
  const corners = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
  corners.forEach(([cx, cy, from], i) => {
    for (let j = 0; j < ARC; j++) {
      const a = ((from + (j * 90) / (ARC - 1)) * Math.PI) / 180;
      const nx = Math.cos(a), ny = Math.sin(a);
      pts.push([cx + nx * r, cy + ny * r, nx, ny]);
    }
    const [px, py, nx, ny] = pts[pts.length - 1];
    const [qcx, qcy] = corners[(i + 1) % 4];
    const qx = qcx + nx * r, qy = qcy + ny * r;
    for (let j = 1; j < SIDE; j++) pts.push([px + ((qx - px) * j) / SIDE, py + ((qy - py) * j) / SIDE, nx, ny]);
  });
  return pts;
}

// Kapalı Catmull-Rom eğrisi.
function toPath(p) {
  const n = p.length, f = (v) => v.toFixed(2);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}

export default function Droplet({ index, axis = 'x', hidden = false, radius = 999 }) {
  const id = useId().replace(/[^\w-]/g, '');
  const svg = useRef(null);
  const body = useRef(null);
  const rim = useRef(null);
  const glint = useRef(null);
  const spark = useRef(null);
  const props = useRef({ index, hidden });
  const wake = useRef(() => {});

  useEffect(() => {
    const box = svg.current.parentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const vertical = axis === 'y';
    let target = null; // { a, b: eksen boyunca iki uç; o, t: diğer eksende başlangıç ve kalınlık }
    let a = 0, b = 0, va = 0, vb = 0, stir = 0;
    let raf = 0, last = 0, drawn = 0;

    const measure = () => {
      const el = box.querySelectorAll('button')[props.current.index];
      if (!el || !el.offsetWidth) return null;
      const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = el;
      return vertical ? { a: y, b: y + h, o: x, t: w } : { a: x, b: x + w, o: y, t: h };
    };
    const snap = () => {
      target = measure();
      if (!target) return;
      ({ a, b } = target);
      va = vb = stir = 0;
      draw(0);
    };

    function draw(time) {
      const rest = target.b - target.a, len = b - a;
      const stretch = len / rest;
      const speed = (va + vb) / 2;
      // Hacim korunumu + varıştan sonra sönen kabarıp çökme
      const thick = target.t * clamp(stretch ** -0.55, 0.52, 1.07) * (1 + 0.035 * stir * Math.sin(time * 15));
      const mid = target.o + target.t / 2;
      const taper = clamp(speed / 900, -0.62, 0.62) * clamp((stretch - 1) * 2.2, 0, 1);
      const r = Math.min(radius, thick / 2, len / 2);
      const pts = vertical ? outline(mid - thick / 2, a, thick, len, r) : outline(a, mid - thick / 2, len, thick, r);
      const small = Math.min(rest, target.t);
      const amp = calm.matches ? 0 : clamp(small * 0.02, 0.7, 1.5);
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const p = pts[i], s = (i / n) * 2 * Math.PI;
        const wave = amp * (0.6 * Math.sin(2 * s + time * 1.5) + 0.4 * Math.sin(3 * s - time * 2.1))
          + amp * 1.5 * stir * Math.sin(4 * s - time * 11);
        p[0] += p[2] * wave;
        p[1] += p[3] * wave;
        // Kuyruk daralması: hareketin tersi uca doğru ortaya yaklaş
        const along = vertical ? 1 : 0, across = 1 - along;
        const u = clamp((p[along] - a) / len, 0, 1);
        const tail = taper > 0 ? 1 - u : u;
        p[across] = mid + (p[across] - mid) * (1 - Math.abs(taper) * tail * tail * (3 - 2 * tail));
      }
      const d = toPath(pts);
      body.current.setAttribute('d', d);
      rim.current.setAttribute('d', d);

      // Parlama damlanın sol üstünde durur, yüzeyle birlikte hafifçe oynar.
      const left = vertical ? mid - thick / 2 : a, top = vertical ? a : mid - thick / 2;
      const w = vertical ? thick : len, h = vertical ? len : thick;
      const sway = calm.matches ? 0 : Math.sin(time * 1.5);
      const fade = 1 - Math.abs(taper) * 1.3;
      const gx = left + Math.min(w * 0.23, 17) + sway * 0.8, gy = top + Math.min(h * 0.2, 11) + sway * 0.4;
      glint.current.setAttribute('transform', `translate(${gx.toFixed(2)} ${gy.toFixed(2)}) rotate(${vertical ? -32 : -14}) scale(${vertical ? 1 : 0.8})`);
      glint.current.style.opacity = fade;
      spark.current.setAttribute('transform', `translate(${(left + w - Math.min(w * 0.17, 13) - sway * 0.6).toFixed(2)} ${(top + h - Math.min(h * 0.2, 11)).toFixed(2)})`);
      spark.current.style.opacity = fade;
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.034, (now - last) / 1000);
      const still = stir < 0.02 && Math.abs(va) + Math.abs(vb) < 2 && Math.abs(a - target.a) + Math.abs(b - target.b) < 0.2;
      if (still) {
        if (props.current.hidden) { cancelAnimationFrame(raf); raf = 0; return; }
        if (now - drawn < IDLE_FRAME_MS) return;
      }
      last = now; drawn = now;
      const forward = target.a + target.b > a + b;
      const ka = forward ? TRAIL : LEAD, kb = forward ? LEAD : TRAIL;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        va += (ka.k * (target.a - a) - ka.c * va) * h;
        vb += (kb.k * (target.b - b) - kb.c * vb) * h;
        a += va * h;
        b += vb * h;
      }
      const min = (target.b - target.a) * 0.72; // uçlar birbirini geçmesin
      if (b - a < min) { const m = (a + b) / 2; a = m - min / 2; b = m + min / 2; }
      stir = Math.max(stir * Math.exp(-dt * 3.4), clamp(Math.abs(va + vb) / 900, 0, 1));
      draw(now / 1000);
    }

    wake.current = () => {
      const next = measure();
      if (!next) return;
      if (!target || calm.matches) { snap(); if (calm.matches) return; }
      target = next;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };

    snap();
    wake.current();
    const ro = new ResizeObserver(() => {
      const next = measure();
      if (!next) return;
      const same = target && ['a', 'b', 'o', 't'].every((key) => Math.abs(next[key] - target[key]) < 0.5);
      if (!same) { snap(); wake.current(); }
    });
    ro.observe(box);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); wake.current = () => {}; };
  }, [axis, radius]);

  useEffect(() => {
    props.current = { index, hidden };
    wake.current();
  }, [index, hidden]);

  return (
    <svg ref={svg} className={`droplet${hidden ? ' gone' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}f`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--drop-1)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--drop-2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--drop-3)' }} />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--drop-rim)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--drop-edge)' }} />
          <stop offset="1" style={{ stopColor: 'var(--drop-rim)' }} />
        </linearGradient>
      </defs>
      <path ref={body} fill={`url(#${id}f)`} />
      <path ref={rim} fill="none" stroke={`url(#${id}r)`} strokeWidth="1.3" />
      <ellipse ref={glint} className="glint" rx="7.5" ry="2.6" />
      <circle ref={spark} className="glint" r="1.5" />
    </svg>
  );
}
