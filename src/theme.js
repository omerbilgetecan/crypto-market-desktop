import { useCallback, useEffect, useState } from 'react';

const KEY = 'theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

export const THEMES = { light: 'Açık', dark: 'Koyu', system: 'Sistem' };

function read() {
  try {
    const t = localStorage.getItem(KEY);
    return t in THEMES ? t : 'light';
  } catch { return 'light'; }
}

const isDark = (theme) => theme === 'dark' || (theme === 'system' && media.matches);

function apply(theme) {
  document.documentElement.dataset.theme = isDark(theme) ? 'dark' : 'light';
  window.desktop?.setTheme(theme); // pencere başlığı da aynı temayı kullansın
}

apply(read());

export function useTheme() {
  const [theme, setThemeState] = useState(read);
  const [dark, setDark] = useState(() => isDark(theme));

  useEffect(() => {
    const sync = () => { apply(theme); setDark(isDark(theme)); };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [theme]);

  const setTheme = useCallback((next) => {
    try { localStorage.setItem(KEY, next); } catch { /* kalıcı olmasa da tema değişir */ }
    setThemeState(next);
  }, []);

  return { theme, dark, setTheme };
}
