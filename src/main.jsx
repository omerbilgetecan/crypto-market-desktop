import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/roboto';
import '@fontsource-variable/roboto-mono';
import '@fontsource-variable/source-serif-4/opsz.css';
import './styles.css';
import './theme.js';
import App from './App.jsx';
import Auth from './Auth.jsx';
import Backdrop from './Backdrop.jsx';
import Intro from './Intro.jsx';

// Servis token dönmediği için oturum yalnızca bellekte tutulur; uygulama kapanınca biter.
function Root() {
  const [user, setUser] = useState(null);
  const [phase, setPhase] = useState('auth'); // auth -> warm (ana ekran arkada ilk kez çizilir) -> intro (animasyon) -> app
  const stage = useRef(null);
  const reveal = useRef(null);
  const onBalance = useCallback((balance) => setUser((u) => (u ? { ...u, balance } : u)), []);

  // Ana ekranın ilk çizimi ekran kartını birkaç yüz ms meşgul edebiliyor. Animasyon takılmasın diye
  // kareler düzene girene kadar (en çok 900 ms) düğme "Bekleniyor…" durumunda kalır.
  useEffect(() => {
    if (phase !== 'warm') return undefined;
    const start = performance.now();
    let last = start, frames = 0, steady = 0, raf = 0;
    const tick = () => {
      const now = performance.now();
      steady = now - last < 25 ? steady + 1 : 0;
      last = now;
      frames += 1;
      if ((frames > 5 && steady >= 4) || now - start > 900) setPhase('intro');
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const onDone = useCallback(() => setPhase('app'), []);

  return (
    <>
      <div ref={stage} className={`stage${phase === 'app' ? '' : ' intro-on'}`}>
        <Backdrop />
        {/* Uygulama animasyon sırasında arkada açılır; su dalgası geldiğinde fiyatlar akıyor olur. */}
        {user && (
          <div ref={reveal} className="reveal" inert={phase !== 'app'}>
            <App
              user={user}
              onBalance={onBalance}
              onLogout={() => { window.auth.logout(); setUser(null); setPhase('auth'); }}
            />
          </div>
        )}
      </div>
      {phase !== 'app' && <Auth waiting={phase === 'warm'} leaving={phase === 'intro'} onAuth={(u) => { setUser(u); setPhase('warm'); }} />}
      {phase !== 'app' && <Intro playing={phase === 'intro'} stage={stage} reveal={reveal} onDone={onDone} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
