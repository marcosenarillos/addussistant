import { useCallback, useEffect, useState } from 'react';
import { BRAND_LOGO_DARK_SRC, BRAND_LOGO_LIGHT_SRC } from '../components/BrandLogo';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'addussistant_theme';

function resolveInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage read errors
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const iconHref = theme === 'dark' ? BRAND_LOGO_DARK_SRC : BRAND_LOGO_LIGHT_SRC;
    const favicon = document.getElementById('app-favicon') as HTMLLinkElement | null;
    if (favicon) favicon.href = iconHref;
    const touchIcon = document.getElementById('app-touch-icon') as HTMLLinkElement | null;
    if (touchIcon) touchIcon.href = iconHref;
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;

    function handleSystemChange(e: MediaQueryListEvent) {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (!stored) {
          setTheme(e.matches ? 'dark' : 'light');
        }
      } catch {
        // Ignore storage errors
      }
    }

    media.addEventListener('change', handleSystemChange);
    return () => media.removeEventListener('change', handleSystemChange);
  }, []);

  const setThemeMode = useCallback((next: ThemeMode) => {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  return { theme, setTheme: setThemeMode, toggleTheme };
}
