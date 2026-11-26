import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types/games';

const THEME_KEY = 'vz_games_theme';
const SENIOR_KEY = 'vz_games_senior_mode';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'system';
  });

  const [seniorMode, setSeniorMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SENIOR_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', isDark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SENIOR_KEY, String(seniorMode));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('senior-mode', seniorMode);
  }, [seniorMode]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const currentlyDark = document.documentElement.classList.contains('dark');
      if (prev === 'system') return currentlyDark ? 'light' : 'dark';
      return prev === 'dark' ? 'light' : 'dark';
    });
  };

  return { theme, setTheme, toggleTheme, seniorMode, setSeniorMode };
}
