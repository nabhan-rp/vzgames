import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Language } from '../types/games';

interface OfflineIndicatorProps {
  lang: Language;
  hasBottomNav: boolean;
}

export function OfflineIndicator({ lang, hasBottomNav }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className={`fixed left-3 right-3 sm:left-4 sm:right-auto z-40 max-w-md rounded-xl bg-amber-950/95 text-amber-100 border border-amber-700/70 px-3.5 py-2.5 text-xs font-medium shadow-lg flex items-center gap-2.5 ${
        hasBottomNav ? 'bottom-[74px] md:bottom-4' : 'bottom-4'
      }`}
    >
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
      <span>
        {lang === 'id'
          ? 'Mode Offline Aktif — 76 mini-game bawaan tetap bisa dimainkan tanpa internet.'
          : 'Offline Mode — All 76 built-in mini-games remain playable offline.'}
      </span>
    </div>
  );
}
