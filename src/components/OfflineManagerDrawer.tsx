import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  HardDrive,
  Loader2,
  Pause,
  Play,
  SlidersHorizontal,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type { GameRecord, Language } from '../types/games';
import {
  formatBytes,
  type OfflineAutoPauseReason,
  type OfflineSyncMode,
} from '../utils/offlineCachePolicy';
import { offlineCacheService } from '../utils/offlineCacheService';

interface OfflineManagerDrawerProps {
  isOpen: boolean;
  lang: Language;
  games: GameRecord[];
  onClose: () => void;
  onOpenFullPage: () => void;
  onPlayMiniGame: (game: GameRecord) => void;
}

export function describeAutoPauseReason(
  reason: OfflineAutoPauseReason,
  lang: Language
): string | null {
  if (!reason) return null;
  const map: Record<Exclude<OfflineAutoPauseReason, null>, { id: string; en: string }> = {
    playing: {
      id: 'Antrean ditahan otomatis sementara Anda bermain agar FPS tetap mulus.',
      en: 'Queue automatically paused while playing to keep gameplay smooth.',
    },
    save_data: {
      id: 'Dijeda otomatis karena mode Hemat Data browser sedang aktif.',
      en: 'Auto-paused because browser Data Saver mode is enabled.',
    },
    slow_network: {
      id: 'Dijeda otomatis karena koneksi terdeteksi lambat (2G).',
      en: 'Auto-paused on slow network (2G).',
    },
    cellular: {
      id: 'Dijeda otomatis karena opsi Hanya Wi-Fi aktif pada jaringan seluler.',
      en: 'Auto-paused because Wi-Fi-only mode is enabled on cellular.',
    },
    offline: {
      id: 'Perangkat sedang offline — antrean lanjut otomatis saat terhubung kembali.',
      en: 'Device is offline — queue will resume automatically once back online.',
    },
    quota_limit: {
      id: 'Batas kuota aman tercapai. Naikkan kuota atau hapus sebagian cache di pengaturan.',
      en: 'Safe storage quota reached. Increase quota or remove cached games in settings.',
    },
  };
  return map[reason][lang];
}

export function OfflineManagerDrawer({
  isOpen,
  lang,
  games,
  onClose,
  onOpenFullPage,
  onPlayMiniGame,
}: OfflineManagerDrawerProps) {
  const snap = useOfflineCache();

  const gameBySlug = useMemo(
    () => new Map(games.map((g) => [g.slug, g])),
    [games]
  );

  const cachedList = useMemo(() => {
    return Object.values(snap.metaBySlug)
      .filter((m) => m.status === 'cached')
      .sort((a, b) => (b.cachedAt || '').localeCompare(a.cachedAt || ''))
      .slice(0, 8);
  }, [snap.metaBySlug]);

  if (!isOpen) return null;

  const pendingTotal = snap.queue.length + snap.activeSlugs.length;
  const maxQuotaBytes = snap.config.maxQuotaMb * 1024 * 1024;
  const quotaPct = Math.min(100, Math.round((snap.estimatedCachedBytes / Math.max(1, maxQuotaBytes)) * 100));
  const sessionPct =
    snap.sessionTotalQueued > 0
      ? Math.min(100, Math.round((snap.sessionCompleted / snap.sessionTotalQueued) * 100))
      : 0;
  const autoPauseText = describeAutoPauseReason(snap.autoPauseReason, lang);
  const activeGameTitle =
    snap.activeSlugs.length > 0
      ? gameBySlug.get(snap.activeSlugs[0])?.title || snap.activeSlugs[0]
      : null;

  const quickModes: { id: OfflineSyncMode; title: string; sub: string }[] = [
    {
      id: 'manual',
      title: lang === 'id' ? 'Manual (Inti Portal)' : 'Manual (App Shell)',
      sub: lang === 'id' ? 'Pilih sendiri game yang diunduh' : 'Download only games you choose',
    },
    {
      id: 'played_only',
      title: lang === 'id' ? 'Otomatis Dimainkan' : 'Auto-Cache Played',
      sub: lang === 'id' ? 'Simpan game yang pernah dibuka' : 'Keep games you play offline',
    },
    {
      id: 'smart_sync',
      title: lang === 'id' ? 'Smart Sync Bertahap' : 'Smart Drip Sync',
      sub:
        lang === 'id'
          ? '5 game populer pilihan + sering dimainkan'
          : '5 popular picks + frequently played',
    },
    {
      id: 'all_progressive',
      title: lang === 'id' ? 'Semua Game (Bertahap)' : 'All Games (Gradual)',
      sub:
        lang === 'id'
          ? 'Bawaan + komunitas & game baru berbatas kuota'
          : 'Built-in + community & new titles within quota',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'id' ? 'Drawer Manajer Offline' : 'Offline Manager Drawer'}
      data-testid="offline-manager-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md h-full bg-white dark:bg-[#13161C] border-l border-slate-200 dark:border-[#232732] flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#232732] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              {lang === 'id' ? 'Manajer Offline' : 'Offline Manager'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {snap.cachedTotalCount}/{snap.totalCacheableCount}{' '}
              {lang === 'id' ? 'game tersimpan' : 'cached'} · {formatBytes(snap.estimatedCachedBytes)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'id' ? 'Tutup drawer' : 'Close drawer'}
            data-testid="offline-drawer-close"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1C212D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Storage Quota Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>{lang === 'id' ? 'Kuota Cache Aman' : 'Safe Cache Quota'}</span>
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {formatBytes(snap.estimatedCachedBytes)} / {snap.config.maxQuotaMb} MB ({quotaPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-[#1E232F] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  quotaPct >= 90 ? 'bg-amber-500' : 'bg-blue-600 dark:bg-blue-500'
                }`}
                style={{ width: `${Math.max(quotaPct > 0 ? 3 : 0, quotaPct)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {lang === 'id' ? 'Bawaan' : 'Built-in'}: {snap.cachedBuiltinCount} ·{' '}
              {lang === 'id' ? 'Komunitas' : 'Community'}: {snap.cachedCommunityCount}
              {!snap.network.isOnline && (
                <>
                  {' '}
                  · <span className="text-amber-600 dark:text-amber-400">Offline</span>
                </>
              )}
            </p>
          </div>

          {/* Active Queue Status */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#232732] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Antrean Sinkronisasi Bertahap' : 'Progressive Sync Queue'}
              </span>
              <span
                data-testid="offline-drawer-queue-count"
                className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400"
              >
                {pendingTotal > 0
                  ? `${snap.sessionCompleted}/${Math.max(snap.sessionTotalQueued, pendingTotal)}`
                  : lang === 'id'
                  ? 'Idle'
                  : 'Idle'}
              </span>
            </div>

            {autoPauseText && (
              <div
                data-testid="offline-drawer-autopause-note"
                className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
              >
                {snap.autoPauseReason === 'offline' ? (
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{autoPauseText}</span>
              </div>
            )}

            {pendingTotal > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    {snap.isPausedManual || snap.autoPauseReason ? (
                      <Pause className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
                    )}
                    <span className="truncate">
                      {activeGameTitle
                        ? `${lang === 'id' ? 'Mengunduh' : 'Caching'}: ${activeGameTitle}`
                        : snap.isPausedManual
                        ? lang === 'id'
                          ? `Antrean dijeda (${pendingTotal} menunggu)`
                          : `Queue paused (${pendingTotal} waiting)`
                        : lang === 'id'
                        ? `${pendingTotal} game menunggu giliran bertahap`
                        : `${pendingTotal} games waiting in gradual queue`}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {sessionPct}%
                  </span>
                </div>

                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#1E232F] overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.max(4, sessionPct)}%` }}
                  />
                </div>

                <div className="flex items-center gap-2">
                  {snap.isPausedManual ? (
                    <button
                      type="button"
                      data-testid="offline-drawer-resume-btn"
                      onClick={() => offlineCacheService.resumeQueue()}
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Lanjutkan' : 'Resume'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="offline-drawer-pause-btn"
                      onClick={() => offlineCacheService.pauseQueue()}
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-700 dark:text-slate-200 hover:border-amber-500 text-xs font-semibold cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Jeda Antrean' : 'Pause Queue'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="offline-drawer-clear-queue-btn"
                    onClick={() => offlineCacheService.clearPendingQueue()}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-400 text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'id' ? 'Batal Antrean' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Tidak ada unduhan latar belakang yang berjalan. Kunjungan portal tetap ringan tanpa beban cache massal.'
                  : 'No background downloads running. Portal browsing stays fast with zero mass precaching.'}
              </p>
            )}
          </div>

          {/* Quick Sync Profile Switcher */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#232732] space-y-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Profil Sinkronisasi Cepat' : 'Quick Sync Profile'}
            </div>
            <div className="space-y-1.5">
              {quickModes.map((m) => {
                const active = snap.config.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`offline-drawer-mode-${m.id}`}
                    aria-pressed={active}
                    onClick={() => offlineCacheService.updateConfig({ mode: m.id })}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-[#343C4F] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{m.title}</span>
                      {active && (
                        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          {lang === 'id' ? 'Aktif' : 'Active'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {m.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recently Cached Games */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#232732] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Game Tersimpan Terbaru' : 'Recently Cached Games'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {snap.cachedTotalCount} {lang === 'id' ? 'total' : 'total'}
              </span>
            </div>

            {cachedList.length === 0 ? (
              <div className="py-5 text-center space-y-2 border border-dashed border-slate-200 dark:border-[#262C3B] rounded-lg px-3">
                <Download className="w-4 h-4 mx-auto text-slate-400" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id'
                    ? 'Belum ada game diunduh offline. Klik tombol Unduh di kartu game mana saja atau pilih Smart Sync.'
                    : 'No games cached offline yet. Tap Download on any game card or enable Smart Sync.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-[#1E232F]">
                {cachedList.map((meta) => {
                  const game = gameBySlug.get(meta.slug);
                  return (
                    <li
                      key={meta.slug}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (game) {
                              onClose();
                              onPlayMiniGame(game);
                            }
                          }}
                          className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block text-left cursor-pointer"
                        >
                          {game?.title || meta.slug}
                        </button>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{formatBytes(meta.estimatedBytes)}</span>
                          <span>·</span>
                          <span>
                            {meta.kind === 'builtin'
                              ? lang === 'id'
                                ? 'Bawaan'
                                : 'Built-in'
                              : lang === 'id'
                              ? 'Komunitas'
                              : 'Community'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void offlineCacheService.removeGameCache(meta.slug);
                        }}
                        aria-label={
                          lang === 'id'
                            ? `Hapus cache ${game?.title || meta.slug}`
                            : `Remove cached ${game?.title || meta.slug}`
                        }
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Sticky Footer Action to Dedicated /offline Page */}
        <div className="p-4 border-t border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#0E1117] pb-safe">
          <button
            type="button"
            data-testid="offline-drawer-open-fullpage"
            onClick={() => {
              onClose();
              onOpenFullPage();
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              {lang === 'id'
                ? 'Buka Pengaturan Lengkap & Katalog (/offline)'
                : 'Open Full Offline Settings & Catalog (/offline)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
