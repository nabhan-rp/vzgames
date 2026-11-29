import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  HardDrive,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type { GameCategory, GameRecord, Language } from '../types/games';
import { GAME_CATEGORY_LIST } from '../utils/gameRecordMapper';
import {
  DEFAULT_SMART_POPULAR_SLUGS,
  MAX_SMART_POPULAR_PICKS,
  estimateGameBytes,
  formatBytes,
  isCacheablePortalGame,
  type OfflineSyncMode,
} from '../utils/offlineCachePolicy';
import { offlineCacheService } from '../utils/offlineCacheService';
import { describeAutoPauseReason } from './OfflineManagerDrawer';

interface OfflineManagerPageViewProps {
  lang: Language;
  games: GameRecord[];
  onPlayMiniGame: (game: GameRecord) => void;
}

type TableStatusFilter = 'all' | 'cached' | 'not_cached' | 'queued' | 'builtin' | 'community';

const QUOTA_PRESETS_MB = [25, 50, 100, 250, 500] as const;
const COMMUNITY_CAP_PRESETS = [25, 150, 500, 0] as const; // 0 = unlimited within quota
const BATCH_SIZE_OPTIONS: (1 | 2 | 3)[] = [1, 2, 3];
const BATCH_DELAY_OPTIONS = [
  { ms: 500, labelId: '0,5 dtk (Cepat)', labelEn: '0.5s (Fast)' },
  { ms: 1500, labelId: '1,5 dtk (Seimbang)', labelEn: '1.5s (Balanced)' },
  { ms: 3000, labelId: '3 dtk (Hemat CPU)', labelEn: '3s (Gentle)' },
  { ms: 5000, labelId: '5 dtk (Ultra Ringan)', labelEn: '5s (Ultra Light)' },
];

export function OfflineManagerPageView({
  lang,
  games,
  onPlayMiniGame,
}: OfflineManagerPageViewProps) {
  const t = getCopy(lang);
  const snap = useOfflineCache();

  const [statusFilter, setStatusFilter] = useState<TableStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GameCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSlugs, setSelectedSlugs] = useState<Record<string, boolean>>({});
  const [smartPickSearch, setSmartPickSearch] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const cacheableGames = useMemo(
    () => games.filter(isCacheablePortalGame),
    [games]
  );

  const gameBySlug = useMemo(
    () => new Map(cacheableGames.map((g) => [g.slug, g])),
    [cacheableGames]
  );

  const categoryStats = useMemo(() => {
    return GAME_CATEGORY_LIST.map((cat) => {
      const items = cacheableGames.filter((g) => g.category === cat);
      let cached = 0;
      let queued = 0;
      let totalBytes = 0;
      for (const g of items) {
        const meta = snap.metaBySlug[g.slug];
        totalBytes += meta?.estimatedBytes || estimateGameBytes(g);
        if (meta?.status === 'cached') cached += 1;
        else if (meta?.status === 'queued' || meta?.status === 'downloading') queued += 1;
      }
      return {
        category: cat,
        total: items.length,
        cached,
        queued,
        totalBytes,
      };
    });
  }, [cacheableGames, snap.metaBySlug]);

  const mostPlayedGames = useMemo(() => {
    return cacheableGames
      .filter((g) => (snap.metaBySlug[g.slug]?.playCount ?? 0) > 0)
      .sort((a, b) => {
        const ma = snap.metaBySlug[a.slug];
        const mb = snap.metaBySlug[b.slug];
        return (mb?.playCount ?? 0) - (ma?.playCount ?? 0);
      })
      .slice(0, 6);
  }, [cacheableGames, snap.metaBySlug]);

  const smartPickCandidates = useMemo(() => {
    const q = smartPickSearch.trim().toLowerCase();
    if (!q) return [];
    const currentSet = new Set(snap.config.smartPopularSlugs);
    return cacheableGames
      .filter(
        (g) =>
          !currentSet.has(g.slug) &&
          `${g.title} ${g.slug} ${g.subtitle}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [cacheableGames, smartPickSearch, snap.config.smartPopularSlugs]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cacheableGames.filter((g) => {
      const meta = snap.metaBySlug[g.slug];
      const st = meta?.status ?? 'not_cached';
      if (statusFilter === 'cached' && st !== 'cached') return false;
      if (statusFilter === 'not_cached' && st !== 'not_cached' && st !== 'error') return false;
      if (statusFilter === 'queued' && st !== 'queued' && st !== 'downloading') return false;
      if (statusFilter === 'builtin' && !g.builtinKey) return false;
      if (statusFilter === 'community' && Boolean(g.builtinKey)) return false;
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (q) {
        const hay = `${g.title} ${g.slug} ${g.authorName} ${g.subtitle}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [cacheableGames, snap.metaBySlug, statusFilter, categoryFilter, searchQuery]);

  const selectedVisibleSlugs = useMemo(
    () => filteredGames.filter((g) => selectedSlugs[g.slug]).map((g) => g.slug),
    [filteredGames, selectedSlugs]
  );

  const allVisibleSelected =
    filteredGames.length > 0 && selectedVisibleSlugs.length === filteredGames.length;

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedSlugs((prev) => {
        const next = { ...prev };
        for (const g of filteredGames) delete next[g.slug];
        return next;
      });
    } else {
      setSelectedSlugs((prev) => {
        const next = { ...prev };
        for (const g of filteredGames) next[g.slug] = true;
        return next;
      });
    }
  };

  const pendingTotal = snap.queue.length + snap.activeSlugs.length;
  const maxQuotaBytes = snap.config.maxQuotaMb * 1024 * 1024;
  const quotaPct = Math.min(
    100,
    Math.round((snap.estimatedCachedBytes / Math.max(1, maxQuotaBytes)) * 100)
  );
  const autoPauseText = describeAutoPauseReason(snap.autoPauseReason, lang);

  const syncProfiles: {
    id: OfflineSyncMode;
    title: string;
    desc: string;
    detail: string;
  }[] = [
    {
      id: 'manual',
      title: lang === 'id' ? '1. Manual — Inti Portal Saja' : '1. Manual — App Shell Only',
      desc:
        lang === 'id'
          ? 'Default teringan. Kunjungan awal hanya menyimpan kerangka portal tanpa unduh game massal.'
          : 'Lightest default. First visit caches only the core portal shell with zero bulk game downloads.',
      detail:
        lang === 'id'
          ? 'Anda bebas memilih game satu per satu atau per kategori.'
          : 'Choose individual games or categories whenever you want.',
    },
    {
      id: 'played_only',
      title: lang === 'id' ? '2. Otomatis Game Dimainkan' : '2. Auto-Cache Played Games',
      desc:
        lang === 'id'
          ? 'Setiap mini-game yang pernah Anda buka otomatis disimpan ke cache agar bisa dimainkan ulang tanpa internet.'
          : 'Every mini-game you open is saved automatically so you can replay it offline later.',
      detail:
        lang === 'id'
          ? 'Hemat kuota karena hanya menyimpan judul yang benar-benar dimainkan.'
          : 'Quota-friendly because only titles you actually play are cached.',
    },
    {
      id: 'smart_sync',
      title: lang === 'id' ? '3. Smart Sync Bertahap' : '3. Smart Gradual Sync',
      desc:
        lang === 'id'
          ? 'Menyinkronkan 5 game populer pilihan Anda ditambah game yang paling sering dimainkan secara bertahap.'
          : 'Gradually caches your 5 chosen popular titles plus your most frequently played games.',
      detail:
        lang === 'id'
          ? 'Kustomisasi 5 game unggulan langsung di panel bawah.'
          : 'Customize your 5 priority picks right below.',
    },
    {
      id: 'all_progressive',
      title: lang === 'id' ? '4. Semua Game — Bertahap' : '4. All Games — Progressive',
      desc:
        lang === 'id'
          ? 'Mengunduh semua 96 game bawaan + game komunitas secara perlahan di latar belakang berbatas kuota aman.'
          : 'Drip-syncs all 96 built-in games plus community uploads slowly in the background within safe quota.',
      detail:
        lang === 'id'
          ? 'Otomatis ikut antrekan game baru yang terbit tanpa membuat situs lemot.'
          : 'Automatically queues newly published titles without lagging the site.',
    },
  ];

  const handleAddSmartPick = (slug: string) => {
    if (snap.config.smartPopularSlugs.length >= MAX_SMART_POPULAR_PICKS) return;
    if (snap.config.smartPopularSlugs.includes(slug)) return;
    offlineCacheService.updateConfig({
      smartPopularSlugs: [...snap.config.smartPopularSlugs, slug],
    });
    setSmartPickSearch('');
  };

  const handleRemoveSmartPick = (slug: string) => {
    offlineCacheService.updateConfig({
      smartPopularSlugs: snap.config.smartPopularSlugs.filter((s) => s !== slug),
    });
  };

  return (
    <div
      data-testid="offline-manager-page"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10 min-w-0"
    >
      {/* Page Header & Top Action Strip */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232732]">
        <div className="space-y-1.5 min-w-0">
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            games.vz.gay/offline · {lang === 'id' ? 'Sinkronisasi Bertahap & Selektif' : 'Selective Progressive Sync'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {lang === 'id'
              ? 'Manajer Offline & Pengaturan Cache'
              : 'Offline Manager & Cache Configuration'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {lang === 'id'
              ? 'Kontrol penuh atas game /play/* yang disimpan di perangkat Anda. Inti portal selalu ringan saat pertama dibuka; game bawaan maupun ribuan game komunitas diunduh bertahap sesuai pilihan dan batas kuota aman.'
              : 'Full control over /play/* games stored on this device. The portal shell stays instant on first visit while built-in and community titles sync gradually within your safe quota.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pendingTotal > 0 && (
            <button
              type="button"
              data-testid="offline-page-toggle-pause"
              onClick={() =>
                snap.isPausedManual
                  ? offlineCacheService.resumeQueue()
                  : offlineCacheService.pauseQueue()
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer whitespace-nowrap"
            >
              {snap.isPausedManual ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>
                {snap.isPausedManual
                  ? lang === 'id'
                    ? 'Lanjutkan Antrean'
                    : 'Resume Queue'
                  : lang === 'id'
                  ? 'Jeda Antrean'
                  : 'Pause Queue'}
              </span>
            </button>
          )}

          {snap.config.mode !== 'manual' && (
            <button
              type="button"
              data-testid="offline-page-sync-profile"
              onClick={() => offlineCacheService.syncProfileNow()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Jalankan Profil Sekarang' : 'Run Profile Sync'}</span>
            </button>
          )}

          {confirmClearAll ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                data-testid="offline-page-confirm-clear-all"
                onClick={() => {
                  void offlineCacheService.clearAllGameCaches();
                  setConfirmClearAll(false);
                }}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {lang === 'id' ? 'Ya, Kosongkan Semua' : 'Confirm Clear All'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="offline-page-clear-all-btn"
              disabled={snap.cachedTotalCount === 0 && pendingTotal === 0}
              onClick={() => setConfirmClearAll(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-rose-600 dark:text-rose-400 hover:border-rose-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Kosongkan Cache Game' : 'Clear Game Cache'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Section 1: Storage Health & Live Queue KPI Strip */}
      <section aria-label={lang === 'id' ? 'Ringkasan penyimpanan offline' : 'Offline storage summary'} className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-[#232732] rounded-xl bg-white dark:bg-[#13161C] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#232732]">
          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Game Tersimpan Offline' : 'Cached Offline Games'}
            </div>
            <div
              data-testid="offline-kpi-cached-count"
              className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white"
            >
              {snap.cachedTotalCount}{' '}
              <span className="text-sm font-normal text-slate-400">/ {snap.totalCacheableCount}</span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {lang === 'id' ? 'Bawaan' : 'Built-in'} {snap.cachedBuiltinCount} ·{' '}
              {lang === 'id' ? 'Komunitas' : 'Community'} {snap.cachedCommunityCount}
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Ruang Cache vs Batas Aman' : 'Cache Used vs Safe Cap'}
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatBytes(snap.estimatedCachedBytes)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {lang === 'id' ? 'Batas' : 'Cap'}: {snap.config.maxQuotaMb} MB ({quotaPct}%)
              {snap.deviceStorageQuotaBytes
                ? ` · ${lang === 'id' ? 'Perangkat' : 'Device'} ${formatBytes(snap.deviceStorageQuotaBytes)}`
                : ''}
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Antrean Bertahap' : 'Progressive Queue'}
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {pendingTotal}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {snap.isPausedManual
                ? lang === 'id'
                  ? 'Dijeda manual'
                  : 'Paused manually'
                : snap.autoPauseReason
                ? lang === 'id'
                  ? 'Ditahan otomatis'
                  : 'Auto-paused'
                : pendingTotal > 0
                ? lang === 'id'
                  ? `Batch ${snap.config.batchSize} · jeda ${(snap.config.batchDelayMs / 1000).toFixed(1)}d`
                  : `Batch ${snap.config.batchSize} · ${(snap.config.batchDelayMs / 1000).toFixed(1)}s delay`
                : lang === 'id'
                ? 'Senggang (tanpa beban)'
                : 'Idle (zero load)'}
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Kondisi Jaringan' : 'Network Posture'}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {snap.network.isOnline ? 'Online' : 'Offline'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {snap.network.saveData
                ? lang === 'id'
                  ? 'Hemat Data: Aktif'
                  : 'Save-Data: On'
                : lang === 'id'
                ? 'Hemat Data: Nonaktif'
                : 'Save-Data: Off'}
              {snap.network.effectiveType ? ` · ${snap.network.effectiveType.toUpperCase()}` : ''}
            </div>
          </div>
        </div>

        {/* Quota Progress Bar + Auto-Pause Banner */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                {lang === 'id'
                  ? 'Pemakaian batas kuota aman untuk cache game (di luar inti portal)'
                  : 'Safe quota utilization for cached games (excluding core portal shell)'}
              </span>
            </span>
            <span className="font-mono tabular-nums">{quotaPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1E232F] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                quotaPct >= 90 ? 'bg-amber-500' : 'bg-blue-600 dark:bg-blue-500'
              }`}
              style={{ width: `${Math.max(quotaPct > 0 ? 2 : 0, quotaPct)}%` }}
            />
          </div>

          {(autoPauseText || snap.skippedByQuotaCount > 0 || snap.skippedByCommunityCapCount > 0) && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                {snap.autoPauseReason === 'offline' ? (
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>
                  {autoPauseText ||
                    (lang === 'id'
                      ? `Perlindungan kuota aktif: ${snap.skippedByQuotaCount} game dilewati karena batas MB dan ${snap.skippedByCommunityCapCount} game komunitas dibatasi sesuai batas jumlah.`
                      : `Quota guard active: ${snap.skippedByQuotaCount} skipped by MB cap and ${snap.skippedByCommunityCapCount} community games capped.`)}
                </span>
              </div>
              {pendingTotal > 0 && (
                <button
                  type="button"
                  onClick={() => offlineCacheService.clearPendingQueue()}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  {lang === 'id' ? 'Bersihkan antrean' : 'Clear queue'}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: 4 Sync Profiles + Smart Sync 5-Pick Customizer */}
      <section className="space-y-5 pt-6 border-t border-slate-200 dark:border-[#232732]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Profil Sinkronisasi Offline' : 'Offline Synchronization Profile'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'id'
              ? 'Pilih perilaku unduhan offline yang paling nyaman untuk perangkat dan kuota internet Anda.'
              : 'Choose the offline caching behavior that best fits your device and data plan.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {syncProfiles.map((profile) => {
            const active = snap.config.mode === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                data-testid={`offline-profile-${profile.id}`}
                aria-pressed={active}
                onClick={() => offlineCacheService.updateConfig({ mode: profile.id })}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] hover:border-slate-300 dark:hover:border-[#343C4F]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {profile.title}
                  </span>
                  {active && (
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {lang === 'id' ? 'Aktif' : 'Active'}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {profile.desc}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {profile.detail}
                </p>
              </button>
            );
          })}
        </div>

        {/* Smart Sync 5-Pick Customizer + Most Played */}
        <div
          data-testid="smart-sync-customizer"
          className="p-5 rounded-xl border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'id'
                    ? `5 Game Populer Pilihan Smart Sync (${snap.config.smartPopularSlugs.length}/${MAX_SMART_POPULAR_PICKS})`
                    : `Smart Sync 5 Popular Picks (${snap.config.smartPopularSlugs.length}/${MAX_SMART_POPULAR_PICKS})`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id'
                    ? 'Diprioritaskan paling awal saat Smart Sync aktif.'
                    : 'Prioritized first whenever Smart Sync mode is active.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  offlineCacheService.updateConfig({
                    smartPopularSlugs: [...DEFAULT_SMART_POPULAR_SLUGS],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Reset 5 Default' : 'Reset Default'}</span>
              </button>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-[#1E232F]">
              {snap.config.smartPopularSlugs.map((slug, idx) => {
                const g = gameBySlug.get(slug);
                const meta = snap.metaBySlug[slug];
                return (
                  <li
                    key={slug}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono text-slate-400 tabular-nums w-4">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {g?.title || slug}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        ·{' '}
                        {meta?.status === 'cached'
                          ? lang === 'id'
                            ? 'Tersimpan'
                            : 'Cached'
                          : lang === 'id'
                          ? 'Belum disimpan'
                          : 'Not cached'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSmartPick(slug)}
                      aria-label={`Remove ${g?.title || slug}`}
                      className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>

            {snap.config.smartPopularSlugs.length < MAX_SMART_POPULAR_PICKS && (
              <div className="space-y-2 pt-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={smartPickSearch}
                    onChange={(e) => setSmartPickSearch(e.target.value)}
                    placeholder={
                      lang === 'id'
                        ? 'Cari game untuk ditambahkan ke 5 pilihan Smart Sync...'
                        : 'Search a game to add to Smart Sync picks...'
                    }
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-slate-900 dark:text-white"
                  />
                </div>
                {smartPickCandidates.length > 0 && (
                  <div className="border border-slate-200 dark:border-[#2A3040] rounded-lg divide-y divide-slate-100 dark:divide-[#1E232F]">
                    {smartPickCandidates.map((cand) => (
                      <button
                        key={cand.slug}
                        type="button"
                        onClick={() => handleAddSmartPick(cand.slug)}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-[#1C212D] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                          {cand.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold shrink-0">
                          <Plus className="w-3 h-3" />
                          <span>{lang === 'id' ? 'Tambah' : 'Add'}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 lg:border-l lg:border-slate-200 lg:dark:border-[#232732] lg:pl-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'id'
                  ? 'Game Sering Anda Mainkan (Sinyal Smart Sync)'
                  : 'Your Frequently Played Games (Smart Sync Signal)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Tercatat lokal di perangkat ini untuk memprioritaskan sinkronisasi otomatis.'
                  : 'Tracked locally on this device to prioritize automatic offline caching.'}
              </p>
            </div>

            {mostPlayedGames.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                {lang === 'id'
                  ? 'Belum ada riwayat main lokal. Mainkan beberapa mini-game dan daftar favorit otomatis muncul di sini.'
                  : 'No local play history yet. Play a few mini-games and your frequent titles will appear here automatically.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-[#1E232F]">
                {mostPlayedGames.map((g) => {
                  const meta = snap.metaBySlug[g.slug];
                  return (
                    <li
                      key={g.slug}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {g.title}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {meta?.playCount ?? 0}x {lang === 'id' ? 'main' : 'plays'} ·{' '}
                        {meta?.status === 'cached'
                          ? lang === 'id'
                            ? 'Offline siap'
                            : 'Cached'
                          : lang === 'id'
                          ? 'Belum'
                          : 'Pending'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Queue Engine & Quota Protection Settings */}
      <section className="space-y-5 pt-6 border-t border-slate-200 dark:border-[#232732]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'id'
              ? 'Konfigurasi Kecepatan Bertahap & Perlindungan Kuota'
              : 'Progressive Speed & Quota Guard Settings'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'id'
              ? 'Atur seberapa pelan antrean berjalan serta batas aman agar ribuan game komunitas tetap terkendali.'
              : 'Tune batch pacing and safe caps so thousands of community uploads never overwhelm your device.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Numeric & Pacing Selectors */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] space-y-5">
            {/* Safe Quota Cap */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'id' ? 'Batas Kuota Cache Aman' : 'Safe Cache Quota Cap'}
                </span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                  {snap.config.maxQuotaMb} MB
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUOTA_PRESETS_MB.map((mb) => (
                  <button
                    key={mb}
                    type="button"
                    data-testid={`offline-quota-${mb}`}
                    aria-pressed={snap.config.maxQuotaMb === mb}
                    onClick={() => offlineCacheService.updateConfig({ maxQuotaMb: mb })}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border font-mono text-xs font-semibold tabular-nums cursor-pointer ${
                      snap.config.maxQuotaMb === mb
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 hover:border-blue-500'
                    }`}
                  >
                    {mb} MB
                  </button>
                ))}
              </div>
            </div>

            {/* Community Games Cap */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-[#1E232F]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'id'
                    ? 'Batas Game Komunitas (Mode Semua)'
                    : 'Community Games Cap (All Mode)'}
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {snap.config.maxCommunityGames === 0
                    ? lang === 'id'
                      ? 'Ikut batas MB'
                      : 'By MB cap'
                    : `${snap.config.maxCommunityGames} ${lang === 'id' ? 'game' : 'games'}`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMMUNITY_CAP_PRESETS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    aria-pressed={snap.config.maxCommunityGames === cap}
                    onClick={() => offlineCacheService.updateConfig({ maxCommunityGames: cap })}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      snap.config.maxCommunityGames === cap
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 hover:border-blue-500'
                    }`}
                  >
                    {cap === 0
                      ? lang === 'id'
                        ? 'Batas MB Saja'
                        : 'MB Cap Only'
                      : `${cap} ${lang === 'id' ? 'game' : 'games'}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Batch Size & Delay */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-[#1E232F]">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">
                  {lang === 'id' ? 'Ukuran Batch Bertahap' : 'Progressive Batch Size'}
                </span>
                <div className="flex items-center gap-1.5">
                  {BATCH_SIZE_OPTIONS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      aria-pressed={snap.config.batchSize === sz}
                      onClick={() => offlineCacheService.updateConfig({ batchSize: sz })}
                      className={`flex-1 min-h-[36px] rounded-lg border font-mono text-xs font-semibold tabular-nums cursor-pointer ${
                        snap.config.batchSize === sz
                          ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                          : 'border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-300 hover:border-blue-500'
                      }`}
                    >
                      {sz}/siklus
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="offline-batch-delay"
                  className="text-xs font-semibold text-slate-800 dark:text-slate-100 block"
                >
                  {lang === 'id' ? 'Jeda Antar Siklus' : 'Delay Between Cycles'}
                </label>
                <select
                  id="offline-batch-delay"
                  value={snap.config.batchDelayMs}
                  onChange={(e) =>
                    offlineCacheService.updateConfig({ batchDelayMs: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  {BATCH_DELAY_OPTIONS.map((opt) => (
                    <option key={opt.ms} value={opt.ms}>
                      {lang === 'id' ? opt.labelId : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 5 Smart Protection Toggles */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] divide-y divide-slate-100 dark:divide-[#1E232F]">
            {[
              {
                key: 'autoCacheOnPlay' as const,
                title:
                  lang === 'id'
                    ? 'Otomatis simpan game yang baru saja dimainkan'
                    : 'Auto-cache recently played games',
                desc:
                  lang === 'id'
                    ? 'Setiap game /play/* yang Anda mainkan langsung tersimpan agar siap offline.'
                    : 'Any /play/* game you play is cached automatically for offline replay.',
              },
              {
                key: 'adaptiveThrottleWhilePlaying' as const,
                title:
                  lang === 'id'
                    ? 'Pelambatan adaptif saat sedang bermain game'
                    : 'Adaptive throttle during active gameplay',
                desc:
                  lang === 'id'
                    ? 'Menjeda antrean latar belakang selama berada di arena permainan agar FPS tetap maksimal.'
                    : 'Pauses background queue downloads while playing inside a game arena.',
              },
              {
                key: 'respectDataSaver' as const,
                title:
                  lang === 'id'
                    ? 'Jeda otomatis saat mode Hemat Data / koneksi 2G'
                    : 'Auto-pause on Data Saver / 2G network',
                desc:
                  lang === 'id'
                    ? 'Menghormati pengaturan Save-Data browser dan jaringan seluler lambat.'
                    : 'Respects browser Save-Data header and slow mobile links.',
              },
              {
                key: 'wifiOnlyWhenDetectable' as const,
                title:
                  lang === 'id'
                    ? 'Hanya sinkronkan lewat Wi-Fi (bila terdeteksi)'
                    : 'Sync over Wi-Fi only (when detectable)',
                desc:
                  lang === 'id'
                    ? 'Menahan antrean otomatis jika browser mendeteksi koneksi seluler.'
                    : 'Holds background sync automatically when cellular connection is reported.',
              },
              {
                key: 'autoQueueNewGames' as const,
                title:
                  lang === 'id'
                    ? 'Otomatis antrekan game baru (mode Semua Game)'
                    : 'Auto-queue newly published games (All Mode)',
                desc:
                  lang === 'id'
                    ? 'Jika ada game baru ditambahkan ke katalog, langsung masuk antrean bertahap.'
                    : 'Automatically appends new catalog additions to the gradual sync queue.',
              },
            ].map((toggle) => {
              const checked = snap.config[toggle.key];
              return (
                <label
                  key={toggle.key}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {toggle.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {toggle.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    data-testid={`offline-toggle-${toggle.key}`}
                    checked={checked}
                    onChange={(e) =>
                      offlineCacheService.updateConfig({ [toggle.key]: e.target.checked })
                    }
                    className="mt-1 w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Batch Download & Clear Per Category (11 Categories) */}
      <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-[#232732]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Unduh Massal Per Kategori' : 'Batch Download by Category'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'id'
              ? 'Masukkan satu kategori sekaligus ke antrean bertahap, atau bersihkan cache kategori tertentu.'
              : 'Queue an entire genre incrementally or clear cached games for a specific category.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categoryStats.map((item) => {
            const allCached = item.total > 0 && item.cached === item.total;
            return (
              <div
                key={item.category}
                data-testid={`offline-category-${item.category}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {t.hub.categories[item.category]}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {item.cached}/{item.total} {lang === 'id' ? 'offline' : 'cached'} ·{' '}
                    {formatBytes(item.totalBytes)}
                    {item.queued > 0 ? ` · ${item.queued} ${lang === 'id' ? 'antre' : 'queued'}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!allCached ? (
                    <button
                      type="button"
                      data-testid={`offline-category-download-${item.category}`}
                      onClick={() => offlineCacheService.queueCategory(item.category)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Unduh' : 'Download'}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 px-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Lengkap' : 'Done'}</span>
                    </span>
                  )}
                  {item.cached > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        void offlineCacheService.removeCategoryCache(item.category);
                      }}
                      aria-label={`${lang === 'id' ? 'Hapus cache kategori' : 'Clear category'} ${t.hub.categories[item.category]}`}
                      className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 5: Per-Game Multi-Select Catalog Table */}
      <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-[#232732]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Kelola Cache Per Game (/play/*)' : 'Manage Cache Per Game (/play/*)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'id'
                ? 'Centang beberapa game untuk unduh atau hapus massal. Game mandiri *.game.vz.gay dikelola terpisah di host masing-masing.'
                : 'Select multiple games for batch download or removal. Standalone *.game.vz.gay titles are hosted independently.'}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {filteredGames.length} / {cacheableGames.length} {lang === 'id' ? 'judul' : 'titles'}
          </span>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171B24]">
            {(
              [
                ['all', lang === 'id' ? 'Semua' : 'All'],
                ['cached', lang === 'id' ? 'Tersimpan' : 'Cached'],
                ['not_cached', lang === 'id' ? 'Belum Diunduh' : 'Not Cached'],
                ['queued', lang === 'id' ? 'Antrean' : 'Queued'],
                ['builtin', lang === 'id' ? 'Bawaan' : 'Built-in'],
                ['community', lang === 'id' ? 'Komunitas' : 'Community'],
              ] as [TableStatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white dark:bg-[#13161C] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label={lang === 'id' ? 'Filter kategori' : 'Filter category'}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | GameCategory)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">{t.hub.categories.all}</option>
              {GAME_CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {t.hub.categories[cat]}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari judul atau slug...' : 'Search title or slug...'}
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Multi-Select Bulk Action Bar */}
        {selectedVisibleSlugs.length > 0 && (
          <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-blue-900 dark:text-blue-200 font-mono tabular-nums">
              {selectedVisibleSlugs.length} {lang === 'id' ? 'game dipilih' : 'games selected'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  offlineCacheService.queueGames(selectedVisibleSlugs, { pinnedManual: true });
                  setSelectedSlugs({});
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                {lang === 'id' ? 'Unduh Terpilih' : 'Download Selected'}
              </button>
              <button
                type="button"
                onClick={() => {
                  void offlineCacheService.removeGamesCache(selectedVisibleSlugs);
                  setSelectedSlugs({});
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold cursor-pointer whitespace-nowrap"
              >
                {lang === 'id' ? 'Hapus Cache Terpilih' : 'Remove Selected'}
              </button>
            </div>
          </div>
        )}

        {/* High-Density Catalog Cache Table */}
        <div className="border border-slate-200 dark:border-[#232732] rounded-xl bg-white dark:bg-[#13161C] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232732] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    aria-label={lang === 'id' ? 'Pilih semua terlihat' : 'Select all visible'}
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 font-semibold">{lang === 'id' ? 'Game' : 'Game'}</th>
                <th className="py-2.5 px-3 font-semibold hidden md:table-cell">
                  {lang === 'id' ? 'Kategori & Sumber' : 'Category & Source'}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {lang === 'id' ? 'Ukuran' : 'Size'}
                </th>
                <th className="py-2.5 px-3 font-semibold text-right hidden sm:table-cell">
                  {lang === 'id' ? 'Main Lokal' : 'Local Plays'}
                </th>
                <th className="py-2.5 pl-3 pr-4 font-semibold text-right">
                  {lang === 'id' ? 'Status & Aksi' : 'Status & Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E232F]">
              {filteredGames.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    {lang === 'id'
                      ? 'Tidak ada game yang cocok dengan filter saat ini.'
                      : 'No games match the current filter.'}
                  </td>
                </tr>
              ) : (
                filteredGames.map((game) => {
                  const meta = snap.metaBySlug[game.slug];
                  const status = meta?.status ?? 'not_cached';
                  const bytes = meta?.estimatedBytes || estimateGameBytes(game);
                  return (
                    <tr
                      key={game.slug}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#171B24]/70 transition-colors"
                    >
                      <td className="py-2.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedSlugs[game.slug])}
                          onChange={(e) =>
                            setSelectedSlugs((prev) => ({
                              ...prev,
                              [game.slug]: e.target.checked,
                            }))
                          }
                          aria-label={`Select ${game.title}`}
                          className="w-4 h-4 accent-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onPlayMiniGame(game)}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left cursor-pointer"
                        >
                          {game.title}
                        </button>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          /play/{game.slug} · v{game.version}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 hidden md:table-cell">
                        {t.hub.categories[game.category]} ·{' '}
                        {game.builtinKey
                          ? lang === 'id'
                            ? 'Bawaan'
                            : 'Built-in'
                          : lang === 'id'
                          ? 'Komunitas'
                          : 'Community'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatBytes(bytes)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                        {meta?.playCount ?? 0}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        {status === 'cached' ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{lang === 'id' ? 'Tersimpan' : 'Cached'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                void offlineCacheService.removeGameCache(game.slug);
                              }}
                              className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-400 cursor-pointer"
                            >
                              {lang === 'id' ? 'Hapus' : 'Remove'}
                            </button>
                          </div>
                        ) : status === 'downloading' || status === 'queued' ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>
                                {status === 'downloading'
                                  ? lang === 'id'
                                    ? 'Mengunduh...'
                                    : 'Caching...'
                                  : lang === 'id'
                                  ? 'Antrean'
                                  : 'Queued'}
                              </span>
                            </span>
                            {status === 'queued' && (
                              <button
                                type="button"
                                onClick={() => offlineCacheService.cancelQueuedGame(game.slug)}
                                className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
                              >
                                {lang === 'id' ? 'Batal' : 'Cancel'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              offlineCacheService.queueGame(game.slug, {
                                priority: true,
                                pinnedManual: true,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-800 dark:text-slate-100 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {status === 'error'
                                ? lang === 'id'
                                  ? 'Coba Lagi'
                                  : 'Retry'
                                : lang === 'id'
                                ? 'Unduh'
                                : 'Download'}
                            </span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
