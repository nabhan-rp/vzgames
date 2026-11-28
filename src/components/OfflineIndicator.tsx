import { CloudUpload, RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Language } from '../types/games';
import type { LeaderboardSyncState } from '../utils/leaderboardSyncService';

interface OfflineIndicatorProps {
  lang: Language;
  hasBottomNav: boolean;
  syncState?: LeaderboardSyncState;
  onSyncNow?: () => void;
}

export function OfflineIndicator({
  lang,
  hasBottomNav,
  syncState,
  onSyncNow,
}: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  const pendingCount = syncState?.pendingCount ?? 0;
  const isSyncing = Boolean(syncState?.isSyncing);
  const lastError = syncState?.lastError ?? null;

  if (!isOnline) {
    return (
      <div
        role="status"
        data-testid="offline-indicator"
        className={`fixed left-3 right-3 sm:left-4 sm:right-auto z-40 max-w-md rounded-xl bg-amber-950/95 text-amber-100 border border-amber-700/70 px-3.5 py-2.5 text-xs font-medium shadow-lg flex items-center gap-2.5 ${
          hasBottomNav ? 'bottom-[74px] md:bottom-4' : 'bottom-4'
        }`}
      >
        <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
        <div className="min-w-0">
          <span>
            {lang === 'id'
              ? 'Mode Offline Aktif — 96 mini-game bawaan tetap bisa dimainkan tanpa internet.'
              : 'Offline Mode — All 96 built-in mini-games remain playable offline.'}
          </span>
          {pendingCount > 0 && (
            <span className="ml-1.5 font-mono tabular-nums text-amber-200">
              ·{' '}
              {lang === 'id'
                ? `${pendingCount} skor menunggu sinkron`
                : `${pendingCount} cached score${pendingCount > 1 ? 's' : ''} queued`}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (pendingCount > 0 || isSyncing || lastError) {
    return (
      <div
        role="status"
        data-testid="leaderboard-sync-toast"
        className={`fixed left-3 right-3 sm:left-4 sm:right-auto z-40 max-w-md rounded-xl bg-white dark:bg-[#13161C] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-[#2A3040] px-3.5 py-2.5 text-xs font-medium shadow-lg flex items-center justify-between gap-3 ${
          hasBottomNav ? 'bottom-[74px] md:bottom-4' : 'bottom-4'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CloudUpload className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="truncate">
            {isSyncing
              ? lang === 'id'
                ? 'Menyinkronkan skor offline ke papan skor...'
                : 'Syncing cached offline scores...'
              : lastError
              ? lastError
              : lang === 'id'
              ? `${pendingCount} skor offline siap disinkronkan`
              : `${pendingCount} offline score${pendingCount > 1 ? 's' : ''} pending sync`}
          </span>
        </div>

        {onSyncNow && !isSyncing && (
          <button
            type="button"
            data-testid="offline-bar-sync-btn"
            onClick={onSyncNow}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Sinkronkan' : 'Sync Now'}</span>
          </button>
        )}
      </div>
    );
  }

  return null;
}
