import { useEffect, useRef } from 'react';
import { createWater, displacementMap } from './ripple.js';

// Zaman çizelgesi (ms). Panelin solması CSS'te (.auth.leaving), 350 ms sürer.
const COIN_AT = 220;
const FALL = 820;
const IMPACT = COIN_AT + FALL;
const WAVE = 1900;
const END = IMPACT + WAVE;

const BTC = 'M18.011 10.432c.249-1.684-1.026-2.582-2.783-3.192l.57-2.27-1.388-.345-.553 2.214-1.107-.265.561-2.23L11.924 4l-.57 2.278-.882-.209v-.008L8.556 5.58l-.37 1.483s1.027.242 1.011.25c.562.144.658.513.642.801l-.642 2.599.145.048-.153-.032-.906 3.633c-.064.169-.241.425-.633.32.015.025-1.003-.24-1.003-.24l-.69 1.58 1.805.449.986.257-.577 2.302 1.387.344.562-2.277 1.114.288-.569 2.27 1.387.345.57-2.302c2.365.449 4.146.273 4.892-1.869.602-1.724-.032-2.71-1.275-3.368.906-.2 1.588-.802 1.764-2.03zm-3.168 4.443c-.425 1.725-3.328.786-4.266.561l.762-3.055c.938.24 3.954.698 3.504 2.486zm.425-4.467c-.385 1.564-2.807.77-3.585.578l.69-2.768c.786.193 3.304.562 2.895 2.19';

// Kalınlık için arka arkaya dizilen diskler; ön ve arka yüzde logo var.
const EDGE = [-6, -4, -2, 0, 2, 4, 6];

// Sıçrayan damlalar: açı (derece), uzaklık (px), boy (px), havada kalma (ms)
const DROPS = [
  [-168, 150, 13, 560], [-131, 205, 9, 660], [-97, 140, 15, 520], [-58, 190, 10, 640], [-22, 165, 13, 580],
  [19, 215, 9, 690], [57, 150, 14, 540], [102, 185, 10, 620], [143, 170, 12, 600],
];

const easeOut = (p, k) => 1 - (1 - p) ** k;

function Face({ back }) {
  return (
    <svg className={`intro-face${back ? ' back' : ''}`} viewBox="0 0 24 24">
      <defs>
        <radialGradient id="btc-gold" cx="0.34" cy="0.26" r="0.95">
          <stop offset="0" stopColor="#FFD489" />
          <stop offset="0.42" stopColor="#F9A02F" />
          <stop offset="1" stopColor="#D87308" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="12" fill="url(#btc-gold)" />
      <circle cx="12" cy="12" r="10.7" fill="none" stroke="#FFE3B0" strokeOpacity="0.75" strokeWidth="0.4" />
      <path d={BTC} fill="#fff" />
    </svg>
  );
}

// Giriş ekranı beklerken bağlanır ve ağır hazırlığı (harita, WebGL) o sırada yapar; playing ile oynar.
export default function Intro({ playing, stage, reveal, onDone }) {
  const canvas = useRef(null);
  const coin = useRef(null);
  const spin = useRef(null);
  const shadow = useRef(null);
  const drops = useRef(null);
  const map = useRef(null);
  const disp = useRef(null);
  const water = useRef(null);

  useEffect(() => {
    map.current.setAttribute('href', displacementMap());
    water.current = createWater(canvas.current);
    // İlk çizim ekran kartında derleme yaptırır; onu da şimdiden, görünmez bir dalgayla yap.
    water.current?.([[0, 0, 2, 0.001]], window.innerWidth, window.innerHeight, false);
    // Kırılma filtresi de öyle: giriş ekranının durağan arka planında etkisiz halde bekler.
    const el = stage.current;
    el.style.filter = 'url(#water)';
    return () => { el.style.filter = ''; };
  }, [stage]);

  useEffect(() => {
    if (!playing) return undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const fade = reveal.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 150, fill: 'both' });
      fade.onfinish = onDone;
      return () => { fade.onfinish = null; fade.cancel(); };
    }

    const revealEl = reveal.current;
    const dark = document.documentElement.dataset.theme === 'dark';

    const fallEase = 'cubic-bezier(.4, .1, .85, .6)';
    const sinkAt = FALL / (FALL + 420);
    const anims = [
      coin.current.animate([
        { transform: 'translateY(calc(-50vh - 190px)) scale(2.7)', opacity: 1, easing: fallEase },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: sinkAt, easing: 'cubic-bezier(.2, .7, .4, 1)' },
        { transform: 'translateY(0) scale(.5)', opacity: 0 },
      ], { duration: FALL + 420, delay: COIN_AT, fill: 'both' }),
      spin.current.animate([
        { transform: 'rotateX(-560deg) rotateY(-50deg) rotateZ(-24deg)' },
        { transform: 'rotateX(16deg) rotateY(-10deg) rotateZ(-8deg)', offset: sinkAt },
        { transform: 'rotateX(48deg) rotateY(14deg) rotateZ(4deg)' },
      ], { duration: FALL + 420, delay: COIN_AT, fill: 'both' }),
      shadow.current.animate([
        { transform: 'scale(2.6)', opacity: 0, easing: fallEase },
        { transform: 'scale(.9)', opacity: 0.5, offset: sinkAt },
        { transform: 'scale(.6)', opacity: 0 },
      ], { duration: FALL + 420, delay: COIN_AT, fill: 'both' }),
      ...DROPS.map(([deg, dist, , air], i) => {
        const x = Math.cos((deg * Math.PI) / 180) * dist, y = Math.sin((deg * Math.PI) / 180) * dist;
        // Yukarıdan bakıldığı için damla yükselirken büyür, düşerken küçülür.
        return drops.current.children[i].animate([
          { transform: 'translate(0, 0) scale(.3)', opacity: 0 },
          { transform: `translate(${x * 0.12}px, ${y * 0.12}px) scale(.8)`, opacity: 1, offset: 0.1 },
          { transform: `translate(${x * 0.55}px, ${y * 0.55}px) scale(1.7)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 1, offset: 0.97 },
          { transform: `translate(${x}px, ${y}px) scale(0)`, opacity: 0 },
        ], { duration: air, delay: IMPACT - 10, fill: 'both' });
      }),
    ];

    const start = performance.now();
    let raf = 0;
    let done = false;

    function refract(cx, cy, R, scale) {
      map.current.setAttribute('x', cx - R);
      map.current.setAttribute('y', cy - R);
      map.current.setAttribute('width', 2 * R);
      map.current.setAttribute('height', 2 * R);
      disp.current.setAttribute('scale', scale);
    }

    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      onDone();
    }

    function frame() {
      const t = performance.now() - start - IMPACT;
      if (t >= WAVE) { finish(); return; }
      if (t >= 0) {
        const w = window.innerWidth, h = window.innerHeight, cx = w / 2, cy = h / 2;
        const p = t / WAVE;
        const far = Math.hypot(cx, cy);
        const R = 24 + far * 1.75 * easeOut(p, 1.3);
        const fade = (1 - p) ** 1.5;

        // Kırılma: harita dalgayla birlikte büyür, şiddeti giderek azalır.
        refract(cx, cy, R, 95 * fade * Math.min(1, t / 90));

        // Ana ekran, dalganın ön kenarının hemen arkasından merkezden dışa açılır.
        const edge = Math.max(0, R * 0.96 - 40);
        const mask = `radial-gradient(circle at ${cx}px ${cy}px, #000 ${edge * 0.45}px, transparent ${edge}px)`;
        revealEl.style.maskImage = edge * 0.45 < far ? mask : 'none';
        revealEl.style.opacity = Math.max(0.002, Math.min(1, t / 520));

        if (water.current) {
          const waves = [[cx, cy, R, 1.25 * fade]];
          const t2 = t - 240; // çöken suyun geri tepmesiyle ikinci, daha zayıf dalga
          if (t2 > 0) waves.push([cx, cy, 20 + far * 1.1 * easeOut(t2 / WAVE, 1.3), 0.55 * fade]);
          for (const [deg, dist, size, air] of DROPS) {
            const td = (t - air) / 620;
            if (td <= 0 || td >= 1) continue;
            const a = (deg * Math.PI) / 180;
            waves.push([cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 6 + size * 6.5 * easeOut(td, 2), 0.6 * (1 - td)]);
          }
          water.current(waves, w, h, dark);
        }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // Beklemek istemeyen tıklayarak veya bir tuşla geçebilir.
    const skipFrom = start + 300; // girişe basılan tıklama/Enter sayılmasın
    const skip = () => { if (performance.now() > skipFrom) finish(); };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);

    return () => {
      done = true;
      cancelAnimationFrame(raf);
      anims.forEach((a) => a.cancel());
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      revealEl.style.maskImage = '';
      revealEl.style.opacity = '';
    };
  }, [playing, reveal, onDone]);

  return (
    <div className={`intro${playing ? ' playing' : ''}`} aria-hidden="true">
      <svg width="0" height="0">
        <filter id="water" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feFlood floodColor="rgb(128,128,128)" result="flat" />
          <feImage ref={map} preserveAspectRatio="none" result="ring" />
          <feMerge result="map"><feMergeNode in="flat" /><feMergeNode in="ring" /></feMerge>
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <canvas ref={canvas} />
      <div className="intro-center">
        <div className="intro-shadow" ref={shadow} />
        <div className="intro-coin" ref={coin}>
          <div className="intro-spin" ref={spin}>
            {EDGE.map((z) => <i key={z} style={{ transform: `translateZ(${z}px)` }} />)}
            <Face />
            <Face back />
          </div>
        </div>
        <div ref={drops}>
          {DROPS.map(([deg, , size]) => (
            <b key={deg} style={{ width: size, height: size, margin: -size / 2 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
