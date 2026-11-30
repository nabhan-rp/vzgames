import { useEffect, useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { ORIENTATION_BANNER_I18N } from '../../data/allGamesI18n';
import type { BuiltinGameKey, GameLanguage } from '../../types/games';

/**
 * Games with wide horizontal boards/canvases that play significantly more
 * comfortably in landscape mode on narrow portrait mobile phones.
 */
export const LANDSCAPE_RECOMMENDED_KEYS = new Set<BuiltinGameKey>([
  'solitaire-santai',
  'pemecah-bata',
  'neon-orbit',
  'tts-mini',
  'ranjau-logika',
  'benteng-nusantara',
  'duel-kartu-strategi',
  'dam-taktis',
  'congklak-nusantara',
  'mahjong-santuy',
  'perang-armada-laut',
  'gomoku-lima-baris',
]);

interface MobileOrientationBannerProps {
  builtinKey?: BuiltinGameKey;
  lang: GameLanguage;
}

export function MobileOrientationBanner({ builtinKey, lang }: MobileOrientationBannerProps) {
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);
  const [dismissedForKey, setDismissedForKey] = useState<string | null>(null);

  const needsLandscape = Boolean(builtinKey && LANDSCAPE_RECOMMENDED_KEYS.has(builtinKey));

  useEffect(() => {
    if (!needsLandscape || typeof window === 'undefined') {
      setIsMobilePortrait(false);
      return;
    }

    const evaluate = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsMobilePortrait(w < 768 && h > w);
    };

    evaluate();
    window.addEventListener('resize', evaluate);
    window.addEventListener('orientationchange', evaluate);
    return () => {
      window.removeEventListener('resize', evaluate);
      window.removeEventListener('orientationchange', evaluate);
    };
  }, [needsLandscape]);

  if (!needsLandscape || !isMobilePortrait || dismissedForKey === builtinKey) {
    return null;
  }

  const copy = ORIENTATION_BANNER_I18N[lang] || ORIENTATION_BANNER_I18N.id;

  return (
    <div
      role="status"
      dir={lang === 'ar' ? 'rtl' : undefined}
      data-testid="mobile-landscape-banner"
      className={`mt-4 px-3.5 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100 flex items-start justify-between gap-3 ${
        lang === 'ar' ? 'font-arabic' : ''
      }`}
    >
      <div className="flex items-start gap-2.5 text-xs leading-relaxed">
        <RotateCw className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <span className="text-amber-900 dark:text-amber-100 font-medium">{copy.text}</span>
      </div>

      <button
        type="button"
        onClick={() => setDismissedForKey(builtinKey ?? null)}
        aria-label={copy.dismiss}
        className="p-1 rounded-md text-amber-800 dark:text-amber-200 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
