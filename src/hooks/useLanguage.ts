import { useEffect, useState } from 'react';
import type { Language } from '../types/games';

const LANG_KEY = 'vz_games_lang';

export function useLanguage() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'id' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'id';
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'id' ? 'en' : 'id'));

  return { lang, setLang, toggleLang };
}
