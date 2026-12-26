import { useCallback, useState } from 'react';

// Serviste favori kavramı yok; liste bu bilgisayarda, kullanıcı başına saklanır.
export function useFavorites(userid) {
  const key = `favorites:${userid}`;
  const [favorites, setFavorites] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem(key));
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  });

  const toggle = useCallback((name) => {
    setFavorites((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* yalnızca bu oturumda kalır */ }
      return next;
    });
  }, [key]);

  return [favorites, toggle];
}
