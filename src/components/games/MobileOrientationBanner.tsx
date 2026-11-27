import { useEffect, useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import type { BuiltinGameKey, Language } from '../../types/games';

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
  lang: Language;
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

  return (
    <div
      role="status"
      data-testid="mobile-landscape-banner"
      className="mt-4 px-3.5 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 text-xs leading-relaxed">
        <RotateCw className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <div>
          <strong className="font-semibold block">
            {lang === 'id'
              ? 'Tips Layar HP: Aktifkan Mode Rotasi Horizontal (Landscape)'
              : 'Mobile Tip: Enable Auto-Rotate & Switch to Landscape Mode'}
          </strong>
          <span className="text-amber-900/90 dark:text-amber-200/90">
            {lang === 'id'
              ? 'Game ini memiliki papan lebar. Putar ponsel Anda menyamping agar kartu, tombol, dan arena tampil lebih lega.'
              : 'This game uses a wide board. Turn your phone sideways for larger controls and a clearer arena.'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissedForKey(builtinKey ?? null)}
        aria-label={lang === 'id' ? 'Tutup pemberitahuan rotasi' : 'Dismiss rotation tip'}
        className="p-1 rounded-md text-amber-800 dark:text-amber-200 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
