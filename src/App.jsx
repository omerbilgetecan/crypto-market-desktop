import { useEffect, useMemo, useRef, useState } from 'react';
import Droplet from './Droplet.jsx';
import History from './History.jsx';
import Icon from './icons.jsx';
import Market from './Market.jsx';
import Profile from './Profile.jsx';
import Settings from './Settings.jsx';
import { COINS, EXTERNAL_COIN } from './coins.js';
import { money } from './format.js';
import { useTheme } from './theme.js';
import { useFavorites } from './useFavorites.js';
import { useMarket } from './useMarket.js';

const NAV = [
  ['market', 'Piyasa', 'chart'],
  ['favorites', 'Favoriler', 'star'],
  ['history', 'Geçmiş', 'clock'],
  ['settings', 'Ayarlar', 'gear'],
];

const TITLES = {
  market: ['Piyasa Ekranı', 'Kripto piyasasının anlık görünümü'],
  favorites: ['Favoriler', 'Yıldızladığın coinler'],
  history: ['Geçmiş', 'Bu oturumdaki işlemler ve bağlantı olayları'],
  settings: ['Ayarlar', 'Görünüm ve bağlantılar'],
  profile: ['Profil', 'Bakiyen ve portföyün'],
};

const STATUS = { up: ['Bağlı', ''], down: ['Bağlantı yok', 'bad'], connecting: ['Bağlanıyor', 'idle'] };

function stats(hist) {
  if (!hist.length) return null;
  const last = hist[hist.length - 1].p, first = hist[0].p;
  const prices = hist.map((h) => h.p);
  const hi = Math.max(...prices), lo = Math.min(...prices);
  return { last, first, hi, lo, change: (last - first) / first, range: (hi - lo) / lo };
}

const prettyAddress = (a) => a.replace(/^localhost(?=:)/, 'Localhost').replace(/:(\d+)$/, ' : $1');

function Account({ user, onGo }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (view) => { setOpen(false); onGo(view); };

  return (
    <div className="acct" ref={box}>
      <button type="button" className="chip acct-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="acct-text">
          <span className="acct-name">{user.username}</span>
          <span className="acct-bal" title="Bakiye">{money(user.balance)}</span>
        </span>
        <Icon name="chevron" size={15} />
      </button>
      {open && (
        <div className="menu">
          <p>Kullanıcı no: {user.userid}</p>
          <button type="button" onClick={() => go('profile')}><Icon name="wallet" size={17} />Portföyüm</button>
          <button type="button" onClick={() => go('history')}><Icon name="clock" size={17} />İşlemlerim</button>
          <button type="button" onClick={() => go('settings')}><Icon name="gear" size={17} />Ayarlar</button>
        </div>
      )}
    </div>
  );
}

export default function App({ user, onBalance, onLogout }) {
  const [fills, setFills] = useState([]);
  const [view, setView] = useState('market');
  const { coins, status, events, address, now } = useMarket(COINS);
  const [selected, setSelected] = useState(EXTERNAL_COIN);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('list');
  const [favorites, toggleFavorite] = useFavorites(user.userid);
  const { theme, dark, setTheme } = useTheme();

  const data = useMemo(
    () => COINS.map((name, idx) => ({ name, idx, hist: coins[name].hist, s: stats(coins[name].hist) })),
    [coins],
  );
  const lastPrices = useMemo(() => Object.fromEntries(data.map((c) => [c.name, c.s?.last ?? null])), [data]);

  function go(next) {
    if (next === 'favorites' && favorites.length && !favorites.includes(selected)) {
      setSelected(COINS.find((n) => favorites.includes(n)) ?? selected);
    }
    setView(next);
  }

  // Profil menüde yok; o açıkken damla son yerinde solar.
  const navIndex = NAV.findIndex(([key]) => key === view);
  const lastNav = useRef(0);
  useEffect(() => { if (navIndex >= 0) lastNav.current = navIndex; }, [navIndex]);

  const [statusLabel, statusDot] = STATUS[status.state] ?? STATUS.connecting;
  const [title, subtitle] = TITLES[view];

  return (
    <div className="shell">
      <nav className="nav" aria-label="Ana menü">
        <Droplet axis="y" radius={27} index={navIndex < 0 ? lastNav.current : navIndex} hidden={navIndex < 0} />
        {NAV.map(([key, label, icon]) => (
          <button key={key} type="button" className="nav-item" aria-current={view === key ? 'page' : undefined} onClick={() => go(key)}>
            <Icon name={icon} size={25} />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button" className="theme-btn"
          aria-label={dark ? 'Açık temaya geç' : 'Koyu temaya geç'} title={dark ? 'Açık temaya geç' : 'Koyu temaya geç'}
          onClick={() => setTheme(dark ? 'light' : 'dark')}
        >
          <Icon name={dark ? 'moon' : 'sun'} size={20} />
        </button>
      </nav>

      <div className="content">
        <header className="top">
          <div>
            <h1>{title}</h1>
            <p className="sub">{subtitle}</p>
          </div>
          <div className="top-actions">
            <span className="chip" title={`gRPC: ${statusLabel}`}>
              <span className={`dot ${statusDot}`} />{address ? prettyAddress(address) : '…'}
            </span>
            <button type="button" className="chip hot" onClick={() => go('profile')}>Profil</button>
            <Account user={user} onGo={go} />
            <button type="button" className="chip" onClick={onLogout}>Çıkış<Icon name="exit" size={17} /></button>
          </div>
        </header>

        {(view === 'market' || view === 'favorites') && (
          <Market
            data={data} coins={coins} status={status} statusLabel={statusLabel} statusDot={statusDot} now={now} user={user}
            favOnly={view === 'favorites'} favorites={favorites} onToggleFavorite={toggleFavorite}
            selected={selected} onSelect={setSelected} query={query} onQuery={setQuery} sort={sort} onSort={setSort}
            onBalance={onBalance} onFill={(f) => setFills((prev) => [f, ...prev].slice(0, 100))}
          />
        )}
        {view === 'history' && <History fills={fills} events={events} />}
        {view === 'settings' && <Settings theme={theme} onTheme={setTheme} address={address} statusLabel={statusLabel} />}
        {view === 'profile' && (
          <Profile
            user={user} prices={lastPrices} fills={fills} onBalance={onBalance}
            onPick={(name) => { setSelected(name); setView('market'); }}
          />
        )}
      </div>
    </div>
  );
}
