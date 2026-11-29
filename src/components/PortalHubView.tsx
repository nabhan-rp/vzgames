import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  CloudUpload,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  History,
  ListPlus,
  Loader2,
  Moon,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import { formatDailyResetCountdown, getMsUntilLocalMidnight } from '../data/seedGames';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type {
  DailyChallenge,
  GameCategory,
  GameComplexity,
  GameRecord,
  Language,
  PlayHistoryEntry,
  ScoreEntry,
} from '../types/games';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  buildPageNumberList,
  paginateCatalogItems,
  type CatalogPageSize,
} from '../utils/catalogPagination';
import { GAME_CATEGORY_LIST } from '../utils/gameRecordMapper';
import type { LeaderboardSyncState } from '../utils/leaderboardSyncService';
import { offlineCacheService } from '../utils/offlineCacheService';
import { resolveGameDestination } from '../utils/routingEngine';
import { soundEngine } from '../utils/soundEngine';
import { AudioMixerControl } from './AudioMixerControl';
import { GameIcon } from './GameIcon';
import { PWAInstallButton } from './PWAInstallButton';

import { formatRelativePlayTime, type CollectionsTab } from './CollectionsPageView';

function resolveGameComplexity(game: GameRecord): GameComplexity {
  if (game.complexity) return game.complexity;
  if (game.avgMinutes >= 8) return 'complex';
  if (game.avgMinutes >= 6) return 'medium';
  return 'simple';
}

interface PortalHubViewProps {
  lang: Language;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  seniorMode: boolean;
  onToggleSeniorMode: () => void;
  games: GameRecord[];
  scores: ScoreEntry[];
  syncState?: LeaderboardSyncState;
  onSyncNow?: () => void;
  dailyChallenge: DailyChallenge;
  dailyCompleted: boolean;
  simulatedHost: string;
  onSelectSimulatedHost: (host: string) => void;
  onPlayMiniGame: (game: GameRecord) => void;
  onOpenStandalonePreview: (game: GameRecord) => void;
  onOpenStudioCreate: () => void;
  favoritesSet?: ReadonlySet<string>;
  recentHistory?: PlayHistoryEntry[];
  onToggleFavorite?: (gameSlug: string) => void;
  onOpenAddToCollection?: (game: GameRecord) => void;
  onRemoveHistoryItem?: (gameSlug: string) => void;
  onOpenCollections?: (tab?: CollectionsTab) => void;
}

type RoutingFilter = 'all' | 'mini' | 'standalone' | 'multiplayer' | 'kids' | 'senior';

const THEME_THUMB_BG: Record<GameRecord['coverTheme'], string> = {
  cobalt: 'bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-900/60',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60',
  amber: 'bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60',
  rose: 'bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/60',
  teal: 'bg-teal-50 dark:bg-teal-950/35 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-900/60',
  slate: 'bg-slate-100 dark:bg-[#1B202C] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2A3040]',
};

export function PortalHubView({
  lang,
  onToggleLang,
  onToggleTheme,
  seniorMode,
  onToggleSeniorMode,
  games,
  scores,
  syncState,
  onSyncNow,
  dailyChallenge,
  dailyCompleted,
  simulatedHost,
  onSelectSimulatedHost,
  onPlayMiniGame,
  onOpenStandalonePreview,
  onOpenStudioCreate,
  favoritesSet,
  recentHistory = [],
  onToggleFavorite,
  onOpenAddToCollection,
  onRemoveHistoryItem,
  onOpenCollections,
}: PortalHubViewProps) {
  const t = getCopy(lang);
  const offlineSnap = useOfflineCache();
  const [routingFilter, setRoutingFilter] = useState<RoutingFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GameCategory>('all');
  const [complexityFilter, setComplexityFilter] = useState<'all' | GameComplexity>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageSize, setPageSize] = useState<CatalogPageSize>(DEFAULT_CATALOG_PAGE_SIZE);
  const [currentPage, setCurrentPage] = useState(1);
  const catalogSectionRef = useRef<HTMLElement | null>(null);

  const publishedGames = useMemo(
    () => games.filter((g) => g.status === 'published'),
    [games]
  );

  const standaloneHosts = useMemo(
    () => publishedGames.filter((g) => g.routingKind === 'standalone'),
    [publishedGames]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<GameCategory, number> = {
      arcade_reflex: 0,
      action_shooter: 0,
      strategy_board: 0,
      card_casino: 0,
      education_quiz: 0,
      casual_relax: 0,
      logic_puzzle: 0,
      word_language: 0,
      memory_focus: 0,
      simulation_tycoon: 0,
      narrative_interactive: 0,
    };
    for (const g of publishedGames) {
      if (g.category in counts) {
        counts[g.category] += 1;
      }
    }
    return counts;
  }, [publishedGames]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedGames.filter((g) => {
      if (routingFilter === 'mini' && g.routingKind !== 'mini') return false;
      if (routingFilter === 'standalone' && g.routingKind !== 'standalone') return false;
      if (routingFilter === 'multiplayer' && !g.multiplayer) return false;
      if (
        routingFilter === 'kids' &&
        !(Array.isArray(g.audiences) && (g.audiences.includes('kids') || g.audiences.includes('teens')))
      ) {
        return false;
      }
      if (routingFilter === 'senior' && !g.seniorFriendly) return false;
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (complexityFilter !== 'all' && resolveGameComplexity(g) !== complexityFilter) return false;
      if (q) {
        const dest = resolveGameDestination(g);
        const hay = `${g.title} ${g.subtitle} ${g.slug} ${dest.displayHost} ${g.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [publishedGames, routingFilter, categoryFilter, complexityFilter, searchQuery]);

  // Reset to page 1 whenever filters, search, or page size change
  useEffect(() => {
    setCurrentPage(1);
  }, [routingFilter, categoryFilter, complexityFilter, searchQuery, pageSize]);

  const paginated = useMemo(
    () => paginateCatalogItems(filteredGames, currentPage, pageSize),
    [filteredGames, currentPage, pageSize]
  );

  const pageNumbers = useMemo(
    () => buildPageNumberList(paginated.currentPage, paginated.totalPages),
    [paginated.currentPage, paginated.totalPages]
  );

  const goToPage = (nextPage: number) => {
    setCurrentPage(nextPage);
    if (catalogSectionRef.current && typeof catalogSectionRef.current.scrollIntoView === 'function') {
      catalogSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const stats = useMemo(() => {
    const miniCount = publishedGames.filter((g) => g.routingKind === 'mini').length;
    const standaloneCount = publishedGames.filter((g) => g.routingKind === 'standalone').length;
    const totalPlays = publishedGames.reduce((sum, g) => sum + (Number(g.playsCount) || 0), 0);
    return { total: publishedGames.length, miniCount, standaloneCount, totalPlays };
  }, [publishedGames]);

  const dailyGame = publishedGames.find((g) => g.slug === dailyChallenge.gameSlug) || publishedGames[0];
  const dailyAudienceLabel = useMemo(() => {
    const segs =
      dailyGame && Array.isArray(dailyGame.audiences) && dailyGame.audiences.length > 0
        ? dailyGame.audiences
        : (['teens', 'adults', 'seniors'] as GameRecord['audiences']);
    return segs
      .slice(0, 3)
      .map((a) => t.hub.audiences[a] || a)
      .join(' · ');
  }, [dailyGame, t.hub.audiences]);

  const [resetCountdown, setResetCountdown] = useState<string>(() =>
    formatDailyResetCountdown(getMsUntilLocalMidnight(new Date()))
  );

  useEffect(() => {
    const syncCountdown = () => {
      setResetCountdown(formatDailyResetCountdown(getMsUntilLocalMidnight(new Date())));
    };
    syncCountdown();
    const interval = window.setInterval(syncCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [dailyChallenge.dateKey]);

  const recentPlayedGames = useMemo(() => {
    if (!recentHistory.length) return [];
    const bySlug = new Map(games.map((g) => [g.slug, g]));
    return recentHistory
      .slice(0, 6)
      .map((entry) => ({ entry, game: bySlug.get(entry.gameSlug) }))
      .filter((x): x is { entry: PlayHistoryEntry; game: GameRecord } => Boolean(x.game));
  }, [games, recentHistory]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10 min-w-0">
      {/* Utility Workspace Toolbar (Host Simulator, Comfort Mode, Lang, Theme) */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#232732] text-xs min-w-0">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400 w-full sm:w-auto min-w-0">
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="font-medium whitespace-nowrap shrink-0">
              {lang === 'id' ? 'Host Aktif:' : 'Active Host:'}
            </span>
            <select
              aria-label={lang === 'id' ? 'Pilih host pratinjau' : 'Switch preview host'}
              data-testid="host-simulator-select"
              value={simulatedHost}
              onChange={(e) => onSelectSimulatedHost(e.target.value)}
              className="min-w-0 flex-1 w-full max-w-full sm:flex-none sm:w-auto sm:max-w-[280px] truncate font-mono text-xs bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] rounded-lg px-2.5 py-2 sm:py-1.5 text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="games.vz.gay">games.vz.gay (Portal Dashboard)</option>
              {standaloneHosts.map((g) => (
                <option key={g.id} value={`${g.slug}.game.vz.gay`}>
                  {g.slug}.game.vz.gay (Standalone)
                </option>
              ))}
            </select>
          </label>
          <a
            href="https://play.vz.gay"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap truncate"
          >
            {lang === 'id' ? 'Tampil juga di play.vz.gay ↗' : 'Also surfaced on play.vz.gay ↗'}
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <AudioMixerControl lang={lang} />
          <PWAInstallButton lang={lang} variant="toolbar" />
          <button
            type="button"
            onClick={onToggleSeniorMode}
            aria-pressed={seniorMode}
            className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              seniorMode
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t.nav.seniorModeShort}</span>
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Toggle language"
            className="min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer shrink-0"
          >
            <Sun className="w-4 h-4 hidden dark:block" />
            <Moon className="w-4 h-4 block dark:hidden" />
          </button>
        </div>
      </div>

      {/* Hero Split + Daily Challenge Focal Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-6 items-stretch">
        <div className="flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div>
            <p className="font-mono text-xs text-blue-600 dark:text-blue-400">{t.hub.kicker}</p>
            <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-tight">
              {t.hub.headline}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {t.hub.subtitle}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {dailyGame && (
              <button
                type="button"
                onClick={() => onPlayMiniGame(dailyGame)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                <span>{t.hub.ctaPlayDaily}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenStudioCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#2E3648] bg-white dark:bg-[#171B24] hover:border-blue-500 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t.hub.ctaCreate}</span>
            </button>
          </div>
        </div>

        {/* Daily Challenge Card */}
        <div className="flex flex-col justify-between p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap shrink-0">{t.hub.dailyKicker}</span>
              <span
                data-testid="daily-challenge-countdown"
                className="tabular-nums whitespace-nowrap shrink-0"
              >
                {dailyChallenge.dateKey} · {lang === 'id' ? 'Reset' : 'Resets'} {resetCountdown}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
              {dailyChallenge.gameTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'id' ? dailyChallenge.descriptionId : dailyChallenge.descriptionEn}
            </p>
            <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E232F] grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Host Eksekusi' : 'Execution Host'}
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-blue-600 dark:text-blue-400 truncate">
                  games.vz.gay/play/{dailyChallenge.gameSlug}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Aksesibilitas' : 'Accessibility'}
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {dailyAudienceLabel}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#1E232F] flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {dailyCompleted ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {t.hub.dailyCompleted} · +{dailyChallenge.rewardPoints} pts
                </span>
              ) : (
                <span className="font-mono tabular-nums">
                  Target {dailyChallenge.targetScore} · +{dailyChallenge.rewardPoints} pts
                </span>
              )}
            </div>
            {dailyGame && (
              <button
                type="button"
                onClick={() => onPlayMiniGame(dailyGame)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.hub.actionPlayMini}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section
        aria-label="Portal summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.hub.statsTotal}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.hub.statsMini}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {stats.miniCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.hub.statsStandalone}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {stats.standaloneCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.hub.statsPlayers}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.totalPlays.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
          </div>
        </div>
      </section>

      {/* Compact Recent Play Strip (Only shown when user has play history) */}
      {recentPlayedGames.length > 0 && (
        <section
          aria-label={lang === 'id' ? 'Terakhir dimainkan' : 'Recently played'}
          data-testid="home-recent-play-strip"
          className="space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{lang === 'id' ? 'Terakhir Dimainkan' : 'Recently Played'}</span>
            </h2>
            {onOpenCollections && (
              <button
                type="button"
                onClick={() => onOpenCollections('history')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{lang === 'id' ? 'Lihat Semua Riwayat' : 'View Full History'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
            {recentPlayedGames.map(({ entry, game }) => {
              const thumbClass = THEME_THUMB_BG[game.coverTheme] || THEME_THUMB_BG.cobalt;
              return (
                <div
                  key={entry.gameSlug}
                  className="min-w-[230px] max-w-[260px] shrink-0 p-3.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-400 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${thumbClass}`}
                      >
                        <GameIcon name={game.iconName} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {game.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
                          {formatRelativePlayTime(entry.lastPlayedAt, lang)} · {entry.playCount}×
                        </div>
                      </div>
                    </div>
                    {onRemoveHistoryItem && (
                      <button
                        type="button"
                        onClick={() => onRemoveHistoryItem(entry.gameSlug)}
                        aria-label={lang === 'id' ? 'Hapus dari riwayat' : 'Remove from history'}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                      {entry.lastScore !== undefined
                        ? `${lang === 'id' ? 'Skor' : 'Score'}: ${entry.lastScore.toLocaleString(
                            lang === 'id' ? 'id-ID' : 'en-US'
                          )}`
                        : t.hub.categories[game.category]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        game.routingKind === 'mini' || game.standaloneApproved === false
                          ? onPlayMiniGame(game)
                          : onOpenStandalonePreview(game)
                      }
                      className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>{lang === 'id' ? 'Lanjut' : 'Play'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Bar & Game Catalog */}
      <section ref={catalogSectionRef} aria-label="Game catalog" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Routing & Audience Filter (Single-line on desktop, scrollable on narrow mobile) */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#141821] overflow-x-auto max-w-full lg:w-fit">
            {(
              [
                ['all', t.hub.routingTabs.all],
                ['mini', t.hub.routingTabs.mini],
                ['standalone', t.hub.routingTabs.standalone],
                ['multiplayer', t.hub.routingTabs.multiplayer],
                ['kids', t.hub.routingTabs.kids],
                ['senior', t.hub.routingTabs.senior],
              ] as [RoutingFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoutingFilter(key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  routingFilter === key
                    ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto min-w-0 shrink-0">
            <select
              aria-label={lang === 'id' ? 'Filter tingkat kompleksitas' : 'Filter by complexity'}
              data-testid="complexity-filter-select"
              value={complexityFilter}
              onChange={(e) => setComplexityFilter(e.target.value as 'all' | GameComplexity)}
              className="min-w-0 max-w-full px-3 py-2 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
            >
              <option value="all">{t.hub.complexities.all}</option>
              <option value="simple">{t.hub.complexities.simple}</option>
              <option value="medium">{t.hub.complexities.medium}</option>
              <option value="complex">{t.hub.complexities.complex}</option>
            </select>

            <div className="relative flex-1 min-w-[150px] sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.hub.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Interactive Genre Quick-Filter Strip (All 11 Genres + Live Counts, clean wrap) */}
        <div
          data-testid="genre-filter-bar"
          role="group"
          aria-label={lang === 'id' ? 'Filter cepat genre game' : 'Quick game genre filter'}
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              soundEngine.speakMenuCue('menu_filter_genre');
            }}
            aria-pressed={categoryFilter === 'all'}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                : 'bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#262C3B] hover:border-blue-500'
            }`}
          >
            {lang === 'id' ? 'Semua Genre' : 'All Genres'} ({publishedGames.length})
          </button>
          {GAME_CATEGORY_LIST.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  soundEngine.speakMenuCue('menu_filter_genre');
                }}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                    : 'bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#262C3B] hover:border-blue-500'
                }`}
              >
                {t.hub.categories[cat]} ({categoryCounts[cat]})
              </button>
            );
          })}
        </div>

        {/* Compact Catalog Pagination Control Strip (5 / 10 / 25 / 50 / 100 / ALL, Default 10) */}
        {filteredGames.length > 0 && (
          <div
            data-testid="catalog-pagination-header"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs"
          >
            <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              {lang === 'id'
                ? `Menampilkan ${paginated.startIndex}–${paginated.endIndex} dari ${paginated.totalItems} game`
                : `Showing ${paginated.startIndex}–${paginated.endIndex} of ${paginated.totalItems} games`}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="catalog-page-size"
                className="text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap"
              >
                {lang === 'id' ? 'Tampilkan:' : 'Per page:'}
              </label>
              <select
                id="catalog-page-size"
                data-testid="catalog-page-size-select"
                value={String(pageSize)}
                onChange={(e) => {
                  const val = e.target.value;
                  setPageSize(val === 'all' ? 'all' : (Number(val) as CatalogPageSize));
                }}
                className="font-mono text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white cursor-pointer"
              >
                {CATALOG_PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={String(opt)} value={String(opt)}>
                    {opt === 'all' ? (lang === 'id' ? 'ALL (Semua)' : 'ALL') : `${opt} ${lang === 'id' ? 'game' : 'games'}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {filteredGames.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.hub.emptyTitle}
            </p>
            <button
              type="button"
              onClick={() => {
                setRoutingFilter('all');
                setCategoryFilter('all');
                setComplexityFilter('all');
                setSearchQuery('');
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              {t.hub.emptyAction}
            </button>
          </div>
        ) : (
          <div
            data-testid="catalog-game-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {paginated.items.map((game) => {
              const dest = resolveGameDestination(game);
              const safeAudiences = Array.isArray(game.audiences) && game.audiences.length > 0
                ? game.audiences
                : (['all_ages'] as GameRecord['audiences']);
              const audienceText = safeAudiences
                .map((a) => t.hub.audiences[a] || a)
                .join(' · ');
              const thumbClass = THEME_THUMB_BG[game.coverTheme] || THEME_THUMB_BG.cobalt;

              return (
                <article
                  key={game.id}
                  className="flex flex-col justify-between p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-[#343C4F] transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${thumbClass}`}
                      >
                        <GameIcon name={game.iconName} className="w-5 h-5" />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-right text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mr-1">
                          {(Number(game.playsCount) || 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
                          {lang === 'id' ? 'main' : 'plays'}
                        </span>
                        {onToggleFavorite && (
                          <button
                            type="button"
                            data-testid={`card-fav-btn-${game.slug}`}
                            onClick={() => onToggleFavorite(game.slug)}
                            aria-pressed={favoritesSet?.has(game.slug) ?? false}
                            title={
                              favoritesSet?.has(game.slug)
                                ? lang === 'id'
                                  ? 'Hapus dari Favorit'
                                  : 'Remove from Favorites'
                                : lang === 'id'
                                ? 'Tambahkan ke Favorit'
                                : 'Add to Favorites'
                            }
                            aria-label={
                              favoritesSet?.has(game.slug)
                                ? lang === 'id'
                                  ? `Hapus ${game.title} dari favorit`
                                  : `Remove ${game.title} from favorites`
                                : lang === 'id'
                                ? `Favoritkan ${game.title}`
                                : `Bookmark ${game.title}`
                            }
                            className={`min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                              favoritesSet?.has(game.slug)
                                ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                                : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-500 dark:text-slate-400 hover:border-rose-400 hover:text-rose-600'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${favoritesSet?.has(game.slug) ? 'fill-current' : ''}`}
                            />
                          </button>
                        )}
                        {onOpenAddToCollection && (
                          <button
                            type="button"
                            data-testid={`card-playlist-btn-${game.slug}`}
                            onClick={() => onOpenAddToCollection(game)}
                            title={lang === 'id' ? 'Simpan ke Playlist' : 'Add to Playlist'}
                            aria-label={
                              lang === 'id'
                                ? `Simpan ${game.title} ke playlist`
                                : `Add ${game.title} to playlist`
                            }
                            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-500 dark:text-slate-400 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {game.title}
                    </h3>

                    {/* Unboxed Clean Metadata (Zero-Pill Rule) */}
                    <p className="mt-1 font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                      {dest.displayHost}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t.hub.categories[game.category]} · {t.hub.complexities[resolveGameComplexity(game)]}
                      {game.multiplayer === 'online'
                        ? game.maxPlayers && game.maxPlayers > 2
                          ? lang === 'id'
                            ? ` · Party 2–${game.maxPlayers}P`
                            : ` · Party 2–${game.maxPlayers}P`
                          : lang === 'id'
                          ? ' · Online & Lokal 2P'
                          : ' · Online & Local 2P'
                        : game.multiplayer === 'local'
                        ? lang === 'id'
                          ? ' · Lokal 2P'
                          : ' · Local 2P'
                        : ''}{' '}
                      · {audienceText}
                      {game.seniorFriendly
                        ? lang === 'id'
                          ? ' · Ramah Mata'
                          : ' · Accessible'
                        : ''}
                    </p>

                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {game.subtitle || game.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E232F] flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {game.authorName}
                    </span>

                    {game.routingKind === 'mini' ? (
                      (() => {
                        const offMeta = offlineSnap.metaBySlug[game.slug];
                        const offStatus = offMeta?.status ?? 'not_cached';
                        const isOfflineNow = !offlineSnap.network.isOnline;
                        const needsInternet = isOfflineNow && offStatus !== 'cached';
                        return (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              data-testid={`card-offline-btn-${game.slug}`}
                              onClick={() => {
                                if (offStatus === 'cached') {
                                  void offlineCacheService.removeGameCache(game.slug);
                                } else if (offStatus === 'queued') {
                                  offlineCacheService.cancelQueuedGame(game.slug);
                                } else if (offStatus !== 'downloading') {
                                  offlineCacheService.queueGame(game.slug, {
                                    priority: true,
                                    pinnedManual: true,
                                  });
                                }
                              }}
                              disabled={offStatus === 'downloading' || needsInternet}
                              title={
                                offStatus === 'cached'
                                  ? lang === 'id'
                                    ? 'Tersimpan offline (klik untuk hapus cache)'
                                    : 'Cached offline (click to remove)'
                                  : offStatus === 'queued'
                                  ? lang === 'id'
                                    ? 'Dalam antrean (klik untuk batal)'
                                    : 'Queued (click to cancel)'
                                  : offStatus === 'downloading'
                                  ? lang === 'id'
                                    ? 'Sedang mengunduh cache...'
                                    : 'Caching...'
                                  : needsInternet
                                  ? lang === 'id'
                                    ? 'Perlu internet untuk mengunduh'
                                    : 'Internet required to cache'
                                  : lang === 'id'
                                  ? 'Simpan game ini untuk mode offline'
                                  : 'Save this game for offline play'
                              }
                              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                                offStatus === 'cached'
                                  ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                                  : offStatus === 'queued' || offStatus === 'downloading'
                                  ? 'border-blue-300 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                                  : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400'
                              }`}
                            >
                              {offStatus === 'cached' ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              ) : offStatus === 'queued' || offStatus === 'downloading' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <Download className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {offStatus === 'cached'
                                  ? 'Offline'
                                  : offStatus === 'downloading'
                                  ? lang === 'id'
                                    ? 'Unduh...'
                                    : 'Saving...'
                                  : offStatus === 'queued'
                                  ? lang === 'id'
                                    ? 'Antre'
                                    : 'Queued'
                                  : needsInternet
                                  ? lang === 'id'
                                    ? 'Online'
                                    : 'Online'
                                  : lang === 'id'
                                  ? 'Simpan'
                                  : 'Save'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onPlayMiniGame(game)}
                              className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>{t.hub.actionPlayMini}</span>
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenStandalonePreview(game)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{t.hub.actionPreviewSubdomain}</span>
                        </button>
                        <a
                          href={dest.productionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${dest.displayHost} in new window`}
                          className="p-2 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Page Navigation Bar */}
        {paginated.totalPages > 1 && (
          <nav
            aria-label={lang === 'id' ? 'Navigasi halaman katalog' : 'Catalog pagination'}
            data-testid="catalog-pagination-nav"
            className="flex flex-wrap items-center justify-between gap-3 pt-2"
          >
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {lang === 'id'
                ? `Halaman ${paginated.currentPage} dari ${paginated.totalPages}`
                : `Page ${paginated.currentPage} of ${paginated.totalPages}`}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={paginated.currentPage <= 1}
                onClick={() => goToPage(paginated.currentPage - 1)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Sebelumnya' : 'Prev'}</span>
              </button>

              {pageNumbers.map((pNum, idx) =>
                pNum === -1 ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-xs text-slate-400 select-none"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={pNum}
                    type="button"
                    aria-current={pNum === paginated.currentPage ? 'page' : undefined}
                    onClick={() => goToPage(pNum)}
                    className={`min-w-[38px] min-h-[38px] px-2.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                      pNum === paginated.currentPage
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2A3040] hover:border-blue-500'
                    }`}
                  >
                    {pNum}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={paginated.currentPage >= paginated.totalPages}
                onClick={() => goToPage(paginated.currentPage + 1)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{lang === 'id' ? 'Berikutnya' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* Compact Recent Scores Table with Local-First Sync Status */}
      <section aria-label={t.hub.leaderboardTitle} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{t.hub.leaderboardTitle}</span>
          </h2>

          <div
            data-testid="leaderboard-sync-status"
            className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400"
          >
            {syncState?.connectionState === 'offline' ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'id' ? 'Mode Offline' : 'Offline Cache'}
                  {syncState.pendingCount > 0
                    ? ` · ${syncState.pendingCount} ${lang === 'id' ? 'menunggu sinkron' : 'pending'}`
                    : ''}
                </span>
              </span>
            ) : syncState?.isSyncing ? (
              <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>{lang === 'id' ? 'Menyinkronkan...' : 'Syncing...'}</span>
              </span>
            ) : syncState && syncState.pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium font-mono tabular-nums">
                <CloudUpload className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'id'
                    ? `${syncState.pendingCount} menunggu sinkron`
                    : `${syncState.pendingCount} pending sync`}
                </span>
              </span>
            ) : (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                games.vz.gay ·{' '}
                {syncState?.connectionState === 'online'
                  ? syncState.transport === 'websocket'
                    ? lang === 'id'
                      ? 'Tersinkron (WebSocket)'
                      : 'Synced (WebSocket)'
                    : lang === 'id'
                    ? 'Tersinkron (D1 / HTTP)'
                    : 'Synced (D1 / HTTP)'
                  : 'D1 Leaderboard'}
              </span>
            )}

            {onSyncNow &&
              syncState &&
              (syncState.pendingCount > 0 || Boolean(syncState.lastError)) && (
                <button
                  type="button"
                  data-testid="leaderboard-sync-now-btn"
                  disabled={syncState.isSyncing || syncState.connectionState === 'offline'}
                  onClick={onSyncNow}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Sinkronkan' : 'Sync Now'}</span>
                </button>
              )}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232732] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Pemain' : 'Player'}</th>
                <th className="py-3 px-4 font-medium">Game</th>
                <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Capaian' : 'Metric'}</th>
                <th className="py-3 px-4 font-medium text-right">{lang === 'id' ? 'Skor' : 'Score'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1D222E]">
              {scores.slice(0, 10).map((sc) => {
                const matched = games.find((g) => g.slug === sc.gameSlug);
                const isSsoEntry = sc.ownerType === 'sso' || Boolean(sc.playerSub);
                return (
                  <tr
                    key={sc.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#171B24] transition-colors"
                  >
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                      <span>{sc.playerName}</span>
                      {(isSsoEntry || sc.ownerType === 'guest') && (
                        <span className="ml-1.5 font-mono text-[11px] font-normal text-slate-400 dark:text-slate-500">
                          · {isSsoEntry ? 'SSO' : lang === 'id' ? 'Tamu' : 'Guest'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {matched ? matched.title : sc.gameSlug}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>{sc.metricLabel}</span>
                      {sc.syncStatus === 'pending' && (
                        <span className="ml-1.5 text-amber-700 dark:text-amber-300 font-medium">
                          · {lang === 'id' ? 'Menunggu sinkron' : 'Pending sync'}
                        </span>
                      )}
                      {sc.syncStatus === 'failed' && (
                        <span className="ml-1.5 text-rose-600 dark:text-rose-400 font-medium">
                          · {lang === 'id' ? 'Perlu sinkron ulang' : 'Retry needed'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {sc.score.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
