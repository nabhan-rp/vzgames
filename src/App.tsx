import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AddToCollectionModal } from './components/AddToCollectionModal';
import { Auth0Modal } from './components/Auth0Modal';
import { BrandFooter } from './components/BrandFooter';
import type { CollectionsTab } from './components/CollectionsPageView';
import { CreatorStudioView } from './components/CreatorStudioView';
import { GameArenaView } from './components/games/GameArenaView';
import { ChangelogView, LegalCenterView } from './components/LegalAndChangelogView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OfflineManagerDrawer } from './components/OfflineManagerDrawer';
import { PWAUpdateToast } from './components/PWAUpdateToast';
import { PortalHubView } from './components/PortalHubView';
import { RoutingMatrixView } from './components/RoutingAndCloudflareView';
import { TopBar } from './components/TopBar';

const CollectionsPageView = lazy(() =>
  import('./components/CollectionsPageView').then((m) => ({
    default: m.CollectionsPageView,
  }))
);
const SharedCollectionView = lazy(() =>
  import('./components/SharedCollectionView').then((m) => ({
    default: m.SharedCollectionView,
  }))
);
const OfflineManagerPageView = lazy(() =>
  import('./components/OfflineManagerPageView').then((m) => ({
    default: m.OfflineManagerPageView,
  }))
);
const CloudflareStackView = lazy(() =>
  import('./components/CloudflareStackView').then((m) => ({
    default: m.CloudflareStackView,
  }))
);
const AbuseInboxView = lazy(() =>
  import('./components/AbuseInboxView').then((m) => ({
    default: m.AbuseInboxView,
  }))
);
import {
  SEED_GAMES,
  SEED_SCORES,
  formatLocalDateKey,
  getDailyChallengeForDate,
  getMsUntilLocalMidnight,
} from './data/seedGames';
import { MultiplayerAuthProvider } from './context/MultiplayerAuthContext';
import { useAuthSession } from './hooks/useAuthSession';
import { useLanguage } from './hooks/useLanguage';
import { useMobileViewport } from './hooks/useMobileViewport';
import { useTheme } from './hooks/useTheme';
import { useUserLibrary } from './hooks/useUserLibrary';
import type {
  ActiveView,
  AudienceSegment,
  GameCategory,
  GamePublishStatus,
  GameRecord,
  GameRoutingKind,
  LegalTab,
} from './types/games';
import {
  GAME_WILDCARD_BASE,
  PORTAL_HOST,
  resolveIncomingHost,
} from './utils/routingEngine';
import {
  mergeCatalogWithSeeds,
  normalizeGameRecord,
} from './utils/gameRecordMapper';
import { deriveAccountPartitionKey } from './utils/leaderboardReconciler';
import {
  leaderboardSyncService,
  type LeaderboardSyncState,
} from './utils/leaderboardSyncService';
import { offlineCacheService } from './utils/offlineCacheService';
import { applyDocumentSeo } from './utils/seoManager';
import { soundEngine } from './utils/soundEngine';

function parseRouteFromLocation(): {
  view: ActiveView;
  slug: string | null;
  shareCode: string | null;
  collectionsTab: CollectionsTab;
  legalTab: LegalTab;
  simulatedHost: string;
} {
  const params = new URLSearchParams(window.location.search);
  const hostOverride = params.get('host');
  const resolved = resolveIncomingHost(window.location.hostname, hostOverride);

  if (resolved.mode === 'standalone_game' && resolved.gameSlug) {
    return {
      view: 'standalone_host',
      slug: resolved.gameSlug,
      shareCode: null,
      collectionsTab: 'playlists',
      legalTab: 'terms',
      simulatedHost: `${resolved.gameSlug}.${GAME_WILDCARD_BASE}`,
    };
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/play/')) {
    const slug = pathname.slice('/play/'.length).split('/')[0] || null;
    if (slug) {
      return {
        view: 'play_mini',
        slug,
        shareCode: null,
        collectionsTab: 'playlists',
        legalTab: 'terms',
        simulatedHost: PORTAL_HOST,
      };
    }
  }
  if (pathname.startsWith('/c/')) {
    const shareCode = decodeURIComponent(pathname.slice('/c/'.length).split('/')[0] || '').trim().toLowerCase() || null;
    if (shareCode) {
      return {
        view: 'shared_collection',
        slug: null,
        shareCode,
        collectionsTab: 'playlists',
        legalTab: 'terms',
        simulatedHost: PORTAL_HOST,
      };
    }
  }
  if (pathname === '/collections') {
    const rawTab = params.get('tab');
    const collectionsTab: CollectionsTab =
      rawTab === 'favorites' || rawTab === 'history' ? rawTab : 'playlists';
    return {
      view: 'collections',
      slug: null,
      shareCode: null,
      collectionsTab,
      legalTab: 'terms',
      simulatedHost: PORTAL_HOST,
    };
  }
  if (pathname === '/studio') {
    return { view: 'studio', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }
  if (pathname === '/offline') {
    return { view: 'offline_manager', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }
  if (pathname === '/routing') {
    return { view: 'routing_matrix', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }
  if (pathname === '/moderation') {
    return { view: 'abuse_inbox', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }
  if (pathname === '/cloudflare') {
    return { view: 'cloudflare_stack', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }
  if (pathname.startsWith('/legal')) {
    const sub = pathname.split('/')[2] as LegalTab | undefined;
    const validTab: LegalTab =
      sub === 'privacy' || sub === 'storage' || sub === 'abuse' ? sub : 'terms';
    return { view: 'legal', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: validTab, simulatedHost: PORTAL_HOST };
  }
  if (pathname === '/changelog') {
    return { view: 'changelog', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
  }

  return { view: 'hub', slug: null, shareCode: null, collectionsTab: 'playlists', legalTab: 'terms', simulatedHost: PORTAL_HOST };
}

export default function App() {
  const { lang, toggleLang } = useLanguage();
  const { toggleTheme, seniorMode, setSeniorMode } = useTheme();
  const auth = useAuthSession();
  const viewport = useMobileViewport();

  const initialRoute = useMemo(() => parseRouteFromLocation(), []);
  const [activeView, setActiveView] = useState<ActiveView>(initialRoute.view);
  const [activeSlug, setActiveSlug] = useState<string | null>(initialRoute.slug);
  const [activeShareCode, setActiveShareCode] = useState<string | null>(initialRoute.shareCode);
  const [collectionsTab, setCollectionsTab] = useState<CollectionsTab>(initialRoute.collectionsTab);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [collectionModalGame, setCollectionModalGame] = useState<GameRecord | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab>(initialRoute.legalTab);
  const [simulatedHost, setSimulatedHost] = useState<string>(initialRoute.simulatedHost);
  const [ssoModalOpen, setSsoModalOpen] = useState(false);
  const [offlineDrawerOpen, setOfflineDrawerOpen] = useState(false);
  const [manualFocusPlay, setManualFocusPlay] = useState(false);

  const [games, setGames] = useState<GameRecord[]>(SEED_GAMES);
  const library = useUserLibrary({
    user: auth.user,
    getAccessToken: auth.getAccessToken,
    games,
  });
  const [syncState, setSyncState] = useState<LeaderboardSyncState>(() =>
    leaderboardSyncService.getState()
  );
  const scores = syncState.scores.length > 0 ? syncState.scores : SEED_SCORES;

  const accountPartition = useMemo(
    () =>
      deriveAccountPartitionKey({
        isAuthenticated: auth.user.isAuthenticated,
        sub: auth.user.sub,
      }),
    [auth.user.isAuthenticated, auth.user.sub]
  );

  const [localDateKey, setLocalDateKey] = useState<string>(() => formatLocalDateKey(new Date()));

  useEffect(() => {
    const syncLocalDate = () => {
      const nextKey = formatLocalDateKey(new Date());
      setLocalDateKey((prev) => (prev === nextKey ? prev : nextKey));
    };

    const msUntilMidnight = getMsUntilLocalMidnight(new Date());
    const timer = window.setTimeout(syncLocalDate, msUntilMidnight + 75);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncLocalDate();
      }
    };
    window.addEventListener('focus', syncLocalDate);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', syncLocalDate);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [localDateKey]);

  const dailyChallenge = useMemo(() => getDailyChallengeForDate(localDateKey), [localDateKey]);
  // Partition daily completion state by unique SSO account ID (guests stay in unpartitioned 'guest' key)
  const dailyStorageKey = `vz_games_daily_done_${dailyChallenge.dateKey}_${accountPartition.ownerKey}`;
  const [dailyCompleted, setDailyCompleted] = useState<boolean>(false);

  useEffect(() => {
    try {
      setDailyCompleted(localStorage.getItem(dailyStorageKey) === 'true');
    } catch {
      setDailyCompleted(false);
    }
  }, [dailyStorageKey]);

  // Keep soundEngine default portal language synced when outside a cultural game
  useEffect(() => {
    if (activeView !== 'play_mini') {
      soundEngine.setContextLanguage(lang);
    }
  }, [activeView, lang]);

  // Subscribe to local-first IndexedDB + WebSocket leaderboard synchronization service
  useEffect(() => {
    const unsub = leaderboardSyncService.subscribe((next) => {
      setSyncState(next);
    });
    void leaderboardSyncService.start(SEED_SCORES);
    return unsub;
  }, []);

  // Start & keep selective progressive offline cache manager synced with catalog
  useEffect(() => {
    void offlineCacheService.start(SEED_GAMES);
  }, []);

  useEffect(() => {
    offlineCacheService.updateCatalog(games);
  }, [games]);

  // Adaptive throttle: pause background offline queue while player is inside an active /play/* game
  useEffect(() => {
    offlineCacheService.setPlayingActive(activeView === 'play_mini', activeSlug);
  }, [activeView, activeSlug]);

  // Isolate pending offline score partitions strictly per authenticated SSO account (or guest)
  useEffect(() => {
    void leaderboardSyncService.setActiveActor({
      isAuthenticated: auth.user.isAuthenticated,
      sub: auth.user.sub,
      name: auth.user.name,
      getAccessToken: auth.getAccessToken,
    });
  }, [auth.user.isAuthenticated, auth.user.sub, auth.user.name, auth.getAccessToken]);

  // Load persisted catalog from backend API (defensively normalized & merged with built-in seeds)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const headers: Record<string, string> = {};
        if (auth.user.isAuthenticated) {
          const token = await auth.getAccessToken();
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        }
        const gamesRes = await fetch('/api/games', { headers });
        if (!cancelled && gamesRes.ok) {
          const data = await gamesRes.json().catch(() => null);
          if (data && Array.isArray(data.games)) {
            setGames(mergeCatalogWithSeeds(data.games, SEED_GAMES));
          }
        }
      } catch {
        // Fallback to seed catalog already loaded
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [auth.user.isAuthenticated, auth.getAccessToken]);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const next = parseRouteFromLocation();
      setActiveView(next.view);
      setActiveSlug(next.slug);
      setActiveShareCode(next.shareCode);
      setCollectionsTab(next.collectionsTab);
      setLegalTab(next.legalTab);
      setSimulatedHost(next.simulatedHost);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Keep body state attribute informative outside active mini-game canvases
  useEffect(() => {
    if (activeView !== 'play_mini') {
      document.body.dataset.state = activeView;
    }
    if (activeView !== 'play_mini' && activeView !== 'standalone_host') {
      setManualFocusPlay(false);
    }
  }, [activeView]);

  // Global delegated UI click sound for every button/tab across portal & games (independently mutable via UI channel)
  useEffect(() => {
    let lastClickTs = 0;
    const onPointerDown = (event: PointerEvent) => {
      soundEngine.unlock();
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button, [role="tab"], [role="button"]');
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      if (btn.getAttribute('data-silent-click') === 'true') return;
      const now = Date.now();
      if (now - lastClickTs < 45) return;
      lastClickTs = now;
      soundEngine.playClick();
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const pushUrl = useCallback((url: string) => {
    try {
      window.history.pushState({}, '', url);
    } catch {
      // Ignore if sandboxed history restricts pushState
    }
  }, []);

  // Guard: silently redirect non-admin direct /cloudflare or /moderation access back to / (vzmail pattern)
  useEffect(() => {
    if (auth.isAuthLoading) return;
    if (
      (activeView === 'cloudflare_stack' || activeView === 'abuse_inbox') &&
      !auth.isAdminOwner
    ) {
      setActiveView('hub');
      setActiveSlug(null);
      setSimulatedHost(PORTAL_HOST);
      try {
        window.history.replaceState({}, '', '/');
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
  }, [activeView, auth.isAdminOwner, auth.isAuthLoading]);

  const navigateView = useCallback(
    (view: ActiveView) => {
      const targetView: ActiveView =
        (view === 'cloudflare_stack' || view === 'abuse_inbox') && !auth.isAdminOwner
          ? 'hub'
          : view;
      setActiveView(targetView);
      setActiveSlug(null);
      if (targetView !== 'shared_collection') {
        setActiveShareCode(null);
      }
      setSimulatedHost(PORTAL_HOST);
      const pathMap: Record<ActiveView, string> = {
        hub: '/',
        collections: '/collections',
        shared_collection: activeShareCode ? `/c/${encodeURIComponent(activeShareCode)}` : '/collections',
        play_mini: '/',
        standalone_host: '/',
        studio: '/studio',
        offline_manager: '/offline',
        routing_matrix: '/routing',
        abuse_inbox: '/moderation',
        cloudflare_stack: '/cloudflare',
        legal: `/legal/${legalTab}`,
        changelog: '/changelog',
      };
      pushUrl(pathMap[targetView]);
      if (targetView === 'hub') soundEngine.speakMenuCue('menu_hub');
      else if (targetView === 'collections') soundEngine.speakMenuCue('menu_collections');
      else if (targetView === 'studio') soundEngine.speakMenuCue('menu_studio');
      else if (targetView === 'offline_manager') soundEngine.speakMenuCue('menu_offline');
      else if (targetView === 'routing_matrix') soundEngine.speakMenuCue('menu_routing');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [activeShareCode, auth.isAdminOwner, legalTab, pushUrl]
  );

  const openCollectionsView = useCallback(
    (tab: CollectionsTab = 'playlists', collectionId: string | null = null) => {
      soundEngine.speakMenuCue('menu_collections');
      setCollectionsTab(tab);
      setSelectedCollectionId(collectionId);
      setActiveView('collections');
      setActiveSlug(null);
      setActiveShareCode(null);
      setSimulatedHost(PORTAL_HOST);
      pushUrl(tab === 'playlists' ? '/collections' : `/collections?tab=${tab}`);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [pushUrl]
  );

  const openSharedCollectionView = useCallback(
    (shareCode: string) => {
      const safe = shareCode.trim().toLowerCase();
      if (!safe) return;
      setActiveShareCode(safe);
      setActiveView('shared_collection');
      setActiveSlug(null);
      setSimulatedHost(PORTAL_HOST);
      pushUrl(`/c/${encodeURIComponent(safe)}`);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [pushUrl]
  );

  const openLegalTab = useCallback(
    (tab: LegalTab) => {
      setLegalTab(tab);
      setActiveView('legal');
      setActiveSlug(null);
      setActiveShareCode(null);
      setSimulatedHost(PORTAL_HOST);
      pushUrl(`/legal/${tab}`);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [pushUrl]
  );

  const incrementPlayCount = useCallback((slug: string) => {
    setGames((prev) =>
      prev.map((g) => (g.slug === slug ? { ...g, playsCount: g.playsCount + 1 } : g))
    );
    fetch(`/api/games/${encodeURIComponent(slug)}/play`, { method: 'POST' }).catch(() => {});
  }, []);

  const handlePlayMiniGame = useCallback(
    (game: GameRecord) => {
      if (game.slug === dailyChallenge.gameSlug) {
        soundEngine.speakMenuCue('menu_daily_challenge');
      } else {
        soundEngine.speakMenuCue('menu_game_launch');
      }
      setActiveSlug(game.slug);
      setActiveView('play_mini');
      setSimulatedHost(PORTAL_HOST);
      pushUrl(`/play/${encodeURIComponent(game.slug)}`);
      incrementPlayCount(game.slug);
      library.recordPlay(game.slug);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [dailyChallenge.gameSlug, incrementPlayCount, library, pushUrl]
  );

  const handleOpenStandalonePreview = useCallback(
    (game: GameRecord) => {
      if (game.routingKind === 'mini' || game.standaloneApproved === false) {
        handlePlayMiniGame(game);
        return;
      }
      const host = `${game.slug}.${GAME_WILDCARD_BASE}`;
      setActiveSlug(game.slug);
      setSimulatedHost(host);
      setActiveView('standalone_host');
      pushUrl(`/?host=${encodeURIComponent(host)}`);
      incrementPlayCount(game.slug);
      library.recordPlay(game.slug);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [handlePlayMiniGame, incrementPlayCount, library, pushUrl]
  );

  const handleSelectSimulatedHost = useCallback(
    (host: string) => {
      setSimulatedHost(host);
      const resolved = resolveIncomingHost(window.location.hostname, host);
      if (resolved.mode === 'standalone_game' && resolved.gameSlug) {
        setActiveSlug(resolved.gameSlug);
        setActiveView('standalone_host');
        pushUrl(`/?host=${encodeURIComponent(host)}`);
      } else {
        setActiveSlug(null);
        setActiveView('hub');
        pushUrl('/');
      }
    },
    [pushUrl]
  );

  const handleRecordScore = useCallback(
    async (gameSlug: string, score: number, metricLabel: string) => {
      const playerName = auth.user.isAuthenticated
        ? auth.user.name
        : lang === 'id'
        ? 'Pemain Tamu'
        : 'Guest Player';

      if (gameSlug === dailyChallenge.gameSlug && score >= dailyChallenge.targetScore) {
        setDailyCompleted(true);
        try {
          localStorage.setItem(dailyStorageKey, 'true');
        } catch {
          // ignore
        }
      }

      library.recordPlayScore(gameSlug, score, metricLabel);

      const { queuedOffline } = await leaderboardSyncService.recordScore({
        gameSlug,
        playerName,
        score,
        metricLabel,
      });
      if (queuedOffline) {
        soundEngine.speakCue('score_saved_offline', { priority: 'normal' });
      }
    },
    [
      auth.user.isAuthenticated,
      auth.user.name,
      dailyChallenge.gameSlug,
      dailyChallenge.targetScore,
      dailyStorageKey,
      lang,
      library,
    ]
  );

  const handleManualLeaderboardSync = useCallback(() => {
    void leaderboardSyncService.syncNow().then((syncedAll) => {
      if (syncedAll) {
        soundEngine.speakCue('score_synced', { priority: 'normal' });
      }
    });
  }, []);

  const handleSaveGame = useCallback(
    async (payload: {
      id?: string;
      title: string;
      slug: string;
      subtitle: string;
      description: string;
      routingKind: GameRoutingKind;
      category: GameCategory;
      multiplayer?: 'local' | 'online';
      maxPlayers?: number;
      audiences: AudienceSegment[];
      seniorFriendly: boolean;
      status: GamePublishStatus;
      externalSubdomainUrl?: string;
      sourceHtml: string;
      sourceCss: string;
      sourceJs: string;
      coverTheme: GameRecord['coverTheme'];
      version: string;
    }): Promise<GameRecord> => {
      const token = await auth.getAccessToken();
      if (!token) {
        setSsoModalOpen(true);
        throw new Error(
          lang === 'id'
            ? 'Sesi SSO diperlukan untuk menyimpan game.'
            : 'An active SSO session is required to save games.'
        );
      }

      const isEdit = Boolean(payload.id);
      const endpoint = isEdit ? `/api/games/${encodeURIComponent(payload.id!)}` : '/api/games';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan game.');
      }

      const saved =
        normalizeGameRecord(data.game) ||
        normalizeGameRecord({
          ...payload,
          id: data.id || payload.id || `game-${payload.slug}`,
          slug: data.slug || payload.slug,
          authorId: auth.user.sub,
          authorName: auth.user.name,
        });
      if (!saved) {
        throw new Error(
          lang === 'id'
            ? 'Respons server tidak lengkap saat menyimpan game.'
            : 'Server returned an incomplete game record.'
        );
      }

      setGames((prev) =>
        isEdit ? prev.map((g) => (g.id === saved.id ? saved : g)) : [saved, ...prev.filter((g) => g.slug !== saved.slug)]
      );
      return saved;
    },
    [auth, lang]
  );

  const handleDeleteGame = useCallback(
    async (id: string) => {
      const token = await auth.getAccessToken();
      if (!token) {
        setSsoModalOpen(true);
        return;
      }
      const res = await fetch(`/api/games/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setGames((prev) => prev.filter((g) => g.id !== id));
      }
    },
    [auth]
  );

  const activeGame = useMemo(() => {
    if (!activeSlug) return null;
    return games.find((g) => g.slug === activeSlug) || null;
  }, [activeSlug, games]);

  // Dynamically sync document title, meta tags, canonical URL, and VideoGame JSON-LD
  useEffect(() => {
    applyDocumentSeo({
      activeView,
      activeGame,
      activeShareCode,
      legalTab,
      lang,
    });
  }, [activeGame, activeShareCode, activeView, lang, legalTab]);

  const isPlayingView = activeView === 'play_mini' || activeView === 'standalone_host';
  const isCompactFocusActive =
    isPlayingView && Boolean(activeGame) && (manualFocusPlay || viewport.isMobileLandscape);
  const showBottomNav = !isCompactFocusActive;

  return (
    <MultiplayerAuthProvider
      value={{
        user: auth.user,
        getAccessToken: auth.getAccessToken,
        onOpenSso: () => setSsoModalOpen(true),
      }}
    >
    <div
      className={`min-h-[100dvh] w-full max-w-full overflow-x-clip flex flex-col bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100 ${
        showBottomNav ? 'pb-16 md:pb-0' : ''
      }`}
    >
      {!isCompactFocusActive && (
        <TopBar
          lang={lang}
          activeView={activeView}
          user={auth.user}
          isAdminOwner={auth.isAdminOwner}
          onNavigate={navigateView}
          onOpenOfflineDrawer={() => setOfflineDrawerOpen(true)}
          onOpenSso={() => setSsoModalOpen(true)}
        />
      )}

      <main className="flex-1 w-full min-w-0">
        {activeView === 'hub' && (
          <PortalHubView
            lang={lang}
            onToggleLang={toggleLang}
            onToggleTheme={toggleTheme}
            seniorMode={seniorMode}
            onToggleSeniorMode={() => setSeniorMode((prev) => !prev)}
            games={games}
            scores={scores}
            syncState={syncState}
            onSyncNow={handleManualLeaderboardSync}
            dailyChallenge={dailyChallenge}
            dailyCompleted={dailyCompleted}
            simulatedHost={simulatedHost}
            onSelectSimulatedHost={handleSelectSimulatedHost}
            onPlayMiniGame={handlePlayMiniGame}
            onOpenStandalonePreview={handleOpenStandalonePreview}
            onOpenStudioCreate={() => navigateView('studio')}
            favoritesSet={library.favoritesSet}
            recentHistory={library.history}
            onToggleFavorite={library.toggleFavorite}
            onOpenAddToCollection={(game) => setCollectionModalGame(game)}
            onRemoveHistoryItem={library.removeHistoryItem}
            onOpenCollections={(tab) => openCollectionsView(tab || 'playlists')}
          />
        )}

        {activeView === 'collections' && (
          <Suspense
            fallback={
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Memuat Koleksi & Riwayat...' : 'Loading Collections & History...'}
              </div>
            }
          >
            <CollectionsPageView
              lang={lang}
              user={auth.user}
              games={games}
              library={library}
              initialTab={collectionsTab}
              initialSelectedCollectionId={selectedCollectionId}
              onPlayMiniGame={handlePlayMiniGame}
              onOpenStandalonePreview={handleOpenStandalonePreview}
              onOpenSharedCode={openSharedCollectionView}
              onOpenOfflineDrawer={() => setOfflineDrawerOpen(true)}
              onOpenAddToCollection={(game) => setCollectionModalGame(game)}
              onOpenSso={() => setSsoModalOpen(true)}
              onNavigateHub={() => navigateView('hub')}
            />
          </Suspense>
        )}

        {activeView === 'shared_collection' && activeShareCode && (
          <Suspense
            fallback={
              <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Memuat Koleksi Publik...' : 'Loading Shared Collection...'}
              </div>
            }
          >
            <SharedCollectionView
              shareCode={activeShareCode}
              lang={lang}
              games={games}
              library={library}
              onPlayMiniGame={handlePlayMiniGame}
              onOpenStandalonePreview={handleOpenStandalonePreview}
              onOpenAddToCollection={(game) => setCollectionModalGame(game)}
              onOpenMyCollection={(collectionId) => openCollectionsView('playlists', collectionId)}
              onOpenOfflineDrawer={() => setOfflineDrawerOpen(true)}
              onBackToPortal={() => navigateView('hub')}
            />
          </Suspense>
        )}

        {(activeView === 'play_mini' || activeView === 'standalone_host') && activeGame && (
          <GameArenaView
            game={activeGame}
            lang={lang}
            isStandaloneHostMode={activeView === 'standalone_host'}
            isCompactMode={isCompactFocusActive}
            isAutoLandscapeCompact={viewport.isMobileLandscape}
            isManualFocus={manualFocusPlay}
            onToggleFocusMode={() => setManualFocusPlay((prev) => !prev)}
            onBackToPortal={() => {
              setManualFocusPlay(false);
              navigateView('hub');
            }}
            onRecordScore={handleRecordScore}
            isFavorite={library.isFavorite(activeGame.slug)}
            onToggleFavorite={library.toggleFavorite}
            onOpenAddToCollection={(game) => setCollectionModalGame(game)}
          />
        )}

        {(activeView === 'play_mini' || activeView === 'standalone_host') && !activeGame && (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
              {simulatedHost}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Game tidak ditemukan' : 'Game not found'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'id'
                ? 'Slug game yang diminta belum terdaftar atau berstatus draf pribadi.'
                : 'The requested game slug is not registered or is currently private.'}
            </p>
            <button
              type="button"
              onClick={() => navigateView('hub')}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'id' ? 'Kembali ke games.vz.gay' : 'Back to games.vz.gay'}
            </button>
          </div>
        )}

        {activeView === 'studio' && (
          <CreatorStudioView
            lang={lang}
            user={auth.user}
            isAdminOwner={auth.isAdminOwner}
            games={games}
            getAccessToken={auth.getAccessToken}
            onOpenSso={() => setSsoModalOpen(true)}
            onSaveGame={handleSaveGame}
            onDeleteGame={handleDeleteGame}
            onLaunchGame={(game) =>
              game.routingKind === 'mini' || game.standaloneApproved === false
                ? handlePlayMiniGame(game)
                : handleOpenStandalonePreview(game)
            }
          />
        )}

        {activeView === 'offline_manager' && (
          <Suspense
            fallback={
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Memuat Manajer Offline...' : 'Loading Offline Manager...'}
              </div>
            }
          >
            <OfflineManagerPageView
              lang={lang}
              games={games}
              onPlayMiniGame={handlePlayMiniGame}
            />
          </Suspense>
        )}

        {activeView === 'routing_matrix' && (
          <RoutingMatrixView
            lang={lang}
            games={games}
            onPlayMiniGame={handlePlayMiniGame}
            onOpenStandalonePreview={handleOpenStandalonePreview}
          />
        )}

        {activeView === 'abuse_inbox' && auth.isAdminOwner && (
          <Suspense
            fallback={
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Memuat kotak masuk laporan abuse...' : 'Loading abuse reports inbox...'}
              </div>
            }
          >
            <AbuseInboxView
              lang={lang}
              adminEmail={auth.user.email}
              getAccessToken={auth.getAccessToken}
              onRefreshCatalog={() => {
                void (async () => {
                  try {
                    const token = await auth.getAccessToken();
                    const res = await fetch('/api/games', {
                      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    });
                    if (!res.ok) return;
                    const data = await res.json().catch(() => ({}));
                    if (Array.isArray(data.games)) {
                      setGames(mergeCatalogWithSeeds(data.games, SEED_GAMES));
                    }
                  } catch {
                    // Ignore transient reload failures
                  }
                })();
              }}
            />
          </Suspense>
        )}

        {activeView === 'cloudflare_stack' && auth.isAdminOwner && (
          <Suspense
            fallback={
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Memuat konsol infrastruktur...' : 'Loading infrastructure console...'}
              </div>
            }
          >
            <CloudflareStackView
              lang={lang}
              adminEmail={auth.user.email}
              getAccessToken={auth.getAccessToken}
            />
          </Suspense>
        )}

        {activeView === 'legal' && (
          <LegalCenterView
            lang={lang}
            activeTab={legalTab}
            onSelectTab={(tab) => {
              setLegalTab(tab);
              pushUrl(`/legal/${tab}`);
            }}
          />
        )}

        {activeView === 'changelog' && <ChangelogView lang={lang} />}
      </main>

      {activeView !== 'play_mini' && !isCompactFocusActive && (
        <BrandFooter
          lang={lang}
          onOpenLegal={openLegalTab}
          onNavigate={navigateView}
        />
      )}

      {showBottomNav && (
        <MobileBottomNav
          lang={lang}
          activeView={activeView}
          user={auth.user}
          isAdminOwner={auth.isAdminOwner}
          onNavigate={navigateView}
          onOpenSso={() => setSsoModalOpen(true)}
        />
      )}

      <OfflineIndicator
        lang={lang}
        hasBottomNav={showBottomNav}
        syncState={syncState}
        onSyncNow={handleManualLeaderboardSync}
        onOpenOfflineManager={() => setOfflineDrawerOpen(true)}
      />
      <PWAUpdateToast
        lang={lang}
        hasBottomNav={showBottomNav}
        onOpenOfflineManager={() => setOfflineDrawerOpen(true)}
      />

      <OfflineManagerDrawer
        isOpen={offlineDrawerOpen}
        lang={lang}
        games={games}
        onClose={() => setOfflineDrawerOpen(false)}
        onOpenFullPage={() => navigateView('offline_manager')}
        onPlayMiniGame={handlePlayMiniGame}
      />

      <AddToCollectionModal
        game={collectionModalGame}
        lang={lang}
        collections={library.collections}
        isFavorite={collectionModalGame ? library.isFavorite(collectionModalGame.slug) : false}
        onToggleFavorite={library.toggleFavorite}
        onToggleGameInCollection={library.toggleGameInCollection}
        onCreateCollection={library.createCollection}
        onOpenCollectionsPage={() => openCollectionsView('playlists')}
        onClose={() => setCollectionModalGame(null)}
      />

      <Auth0Modal
        isOpen={ssoModalOpen}
        lang={lang}
        user={auth.user}
        isAuth0Configured={auth.isAuth0Configured}
        isPreviewHost={auth.isPreviewHost}
        auth0Domain={auth.auth0Domain}
        authError={auth.authError}
        onLoginAuth0={auth.loginWithAuth0}
        onSignupAuth0={auth.signupWithAuth0}
        onSignInPreview={auth.signInPreview}
        onSignOut={auth.signOut}
        onClose={() => setSsoModalOpen(false)}
      />
    </div>
    </MultiplayerAuthProvider>
  );
}
