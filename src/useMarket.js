import { useEffect, useState } from 'react';

export const HISTORY = 120; // saniyede bir fiyat gelir, yaklaşık 2 dakika

export function useMarket(names) {
  const [coins, setCoins] = useState(() =>
    Object.fromEntries(names.map((n) => [n, { hist: [], lastChange: 0 }])),
  );
  const [status, setStatus] = useState({ state: 'connecting', detail: '' });
  const [events, setEvents] = useState([]);
  const [address, setAddress] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const addEvent = (kind, text, t = Date.now()) =>
      setEvents((prev) => [{ kind, text, t }, ...prev].slice(0, 50));

    // Sunucu tüm coinlerin fiyatını aynı anda yollar; her biri için ayrı çizim yapmamak için topluca işle.
    let queue = [], flushTimer = 0;
    const flush = () => {
      const batch = queue;
      queue = []; flushTimer = 0;
      setCoins((prev) => {
        const next = { ...prev };
        for (const { name, price, t } of batch) {
          const c = next[name];
          if (!c) continue;
          const last = c.hist[c.hist.length - 1];
          const hist = c.hist.length >= HISTORY ? c.hist.slice(1) : c.hist.slice();
          hist.push({ t, p: price });
          next[name] = { hist, lastChange: !last || last.p !== price ? t : c.lastChange };
        }
        return next;
      });
    };
    const offPrice = window.market.onPrice((msg) => {
      queue.push(msg);
      flushTimer ||= setTimeout(flush, 40);
    });

    const offStatus = window.market.onStatus((s) => {
      setStatus(s);
      if (s.state === 'up') addEvent('ok', 'Servise bağlandı, fiyat akışı geliyor', s.t);
      else if (s.state === 'down') addEvent('warn', `Bağlantı yok: ${s.detail}`, s.t);
    });

    // Durum yalnızca değişince yollanır; çıkıp yeniden girince mevcut durumu sormak gerekir.
    window.market.getStatus().then((s) => setStatus((prev) => (prev.state === 'connecting' ? s : prev)));

    window.market.subscribe(names).then((info) => {
      setAddress(info.address);
      addEvent('info', `${names.length} coin için StreamCoinPrice açıldı (${info.address})`);
    });

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { offPrice(); offStatus(); clearInterval(timer); clearTimeout(flushTimer); };
  }, [names]);

  return { coins, status, events, address, now };
}
