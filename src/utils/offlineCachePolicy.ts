import type { GameRecord } from '../types/games';

export type OfflineSyncMode =
  | 'manual'
  | 'played_only'
  | 'smart_sync'
  | 'all_progressive';

export type OfflineGameStatus =
  | 'not_cached'
  | 'queued'
  | 'downloading'
  | 'cached'
  | 'error';

export type OfflineAutoPauseReason =
  | 'playing'
  | 'save_data'
  | 'slow_network'
  | 'cellular'
  | 'offline'
  | 'quota_limit'
  | null;

export interface OfflineSyncConfig {
  mode: OfflineSyncMode;
  autoCacheOnPlay: boolean;
  adaptiveThrottleWhilePlaying: boolean;
  respectDataSaver: boolean;
  wifiOnlyWhenDetectable: boolean;
  autoQueueNewGames: boolean;
  maxQuotaMb: number; // 25..500 MB safe cap
  maxCommunityGames: number; // 0 means unlimited within maxQuotaMb
  batchSize: 1 | 2 | 3;
  batchDelayMs: number; // 500..5000 ms
  smartPopularSlugs: string[]; // up to 5 user-customizable popular picks
  knownCatalogSlugs: string[]; // tracks previously seen slugs for new-game detection
}

export interface OfflineGameMeta {
  slug: string;
  kind: 'builtin' | 'community';
  status: OfflineGameStatus;
  version: string;
  estimatedBytes: number;
  cachedAt: string | null;
  playCount: number;
  lastPlayedAt: string | null;
  pinnedManual: boolean;
  errorMessage?: string | null;
}

export interface CachedCommunityBundle {
  slug: string;
  title: string;
  version: string;
  sourceHtml: string;
  sourceCss: string;
  sourceJs: string;
  bytes: number;
  cachedAt: string;
}

export interface NetworkEnvironmentSnapshot {
  isOnline: boolean;
  saveData: boolean;
  effectiveType?: string; // 'slow-2g' | '2g' | '3g' | '4g'
  connectionType?: string; // 'wifi' | 'ethernet' | 'cellular' | 'unknown'
}

export const DEFAULT_SMART_POPULAR_SLUGS: string[] = [
  'kata-nusantara',
  'taktik-2048',
  'jembatan-lima-bahasa',
  'ular-neon',
  'warung-kopi-tycoon',
];

export const MAX_SMART_POPULAR_PICKS = 5;

export const DEFAULT_OFFLINE_CONFIG: OfflineSyncConfig = {
  mode: 'manual',
  autoCacheOnPlay: true,
  adaptiveThrottleWhilePlaying: true,
  respectDataSaver: true,
  wifiOnlyWhenDetectable: false,
  autoQueueNewGames: true,
  maxQuotaMb: 100,
  maxCommunityGames: 150,
  batchSize: 1,
  batchDelayMs: 1500,
  smartPopularSlugs: [...DEFAULT_SMART_POPULAR_SLUGS],
  knownCatalogSlugs: [],
};

/**
 * Only published in-portal mini-games under `/play/*` (both built-in and community)
 * are managed by the portal offline cache. Standalone `*.game.vz.gay` hosts stay separate.
 */
export function isCacheablePortalGame(game: GameRecord): boolean {
  return game.routingKind === 'mini' && game.status === 'published';
}

export function isCommunityPortalGame(game: GameRecord): boolean {
  return isCacheablePortalGame(game) && !game.builtinKey;
}

export function sanitizeOfflineConfig(raw: Partial<OfflineSyncConfig> | null | undefined): OfflineSyncConfig {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validModes: OfflineSyncMode[] = ['manual', 'played_only', 'smart_sync', 'all_progressive'];
  const mode = validModes.includes(src.mode as OfflineSyncMode)
    ? (src.mode as OfflineSyncMode)
    : DEFAULT_OFFLINE_CONFIG.mode;

  const maxQuotaMb = Math.max(
    10,
    Math.min(1024, Math.round(Number(src.maxQuotaMb) || DEFAULT_OFFLINE_CONFIG.maxQuotaMb))
  );
  const rawMaxCommunity = Number(src.maxCommunityGames);
  const maxCommunityGames = Number.isFinite(rawMaxCommunity) && rawMaxCommunity >= 0
    ? Math.min(5000, Math.round(rawMaxCommunity))
    : DEFAULT_OFFLINE_CONFIG.maxCommunityGames;

  const rawBatch = Number(src.batchSize);
  const batchSize: 1 | 2 | 3 = rawBatch === 2 ? 2 : rawBatch === 3 ? 3 : 1;

  const batchDelayMs = Math.max(
    300,
    Math.min(10_000, Math.round(Number(src.batchDelayMs) || DEFAULT_OFFLINE_CONFIG.batchDelayMs))
  );

  const smartPopularSlugs = Array.isArray(src.smartPopularSlugs)
    ? Array.from(
        new Set(
          src.smartPopularSlugs
            .map((s) => String(s || '').trim())
            .filter(Boolean)
        )
      ).slice(0, MAX_SMART_POPULAR_PICKS)
    : [...DEFAULT_SMART_POPULAR_SLUGS];

  const knownCatalogSlugs = Array.isArray(src.knownCatalogSlugs)
    ? Array.from(
        new Set(
          src.knownCatalogSlugs
            .map((s) => String(s || '').trim())
            .filter(Boolean)
        )
      ).slice(0, 5000)
    : [];

  return {
    mode,
    autoCacheOnPlay:
      typeof src.autoCacheOnPlay === 'boolean'
        ? src.autoCacheOnPlay
        : DEFAULT_OFFLINE_CONFIG.autoCacheOnPlay,
    adaptiveThrottleWhilePlaying:
      typeof src.adaptiveThrottleWhilePlaying === 'boolean'
        ? src.adaptiveThrottleWhilePlaying
        : DEFAULT_OFFLINE_CONFIG.adaptiveThrottleWhilePlaying,
    respectDataSaver:
      typeof src.respectDataSaver === 'boolean'
        ? src.respectDataSaver
        : DEFAULT_OFFLINE_CONFIG.respectDataSaver,
    wifiOnlyWhenDetectable:
      typeof src.wifiOnlyWhenDetectable === 'boolean'
        ? src.wifiOnlyWhenDetectable
        : DEFAULT_OFFLINE_CONFIG.wifiOnlyWhenDetectable,
    autoQueueNewGames:
      typeof src.autoQueueNewGames === 'boolean'
        ? src.autoQueueNewGames
        : DEFAULT_OFFLINE_CONFIG.autoQueueNewGames,
    maxQuotaMb,
    maxCommunityGames,
    batchSize,
    batchDelayMs,
    smartPopularSlugs,
    knownCatalogSlugs,
  };
}

export function estimateGameBytes(game: GameRecord): number {
  if (!game.builtinKey) {
    const raw =
      (game.sourceHtml || '').length +
      (game.sourceCss || '').length +
      (game.sourceJs || '').length;
    if (raw > 0) {
      // UTF-8 overhead + metadata envelope
      return Math.max(4_096, Math.round(raw * 1.15) + 1_024);
    }
    return 48_000;
  }
  if (game.complexity === 'complex') return 34_000;
  if (game.complexity === 'medium') return 26_000;
  return 20_000;
}

export interface GateCheckContext {
  config: OfflineSyncConfig;
  network: NetworkEnvironmentSnapshot;
  isPlayingActive: boolean;
  cachedGameBytes: number;
  nextGameBytes: number;
  deviceStorageUsageBytes?: number;
  deviceStorageQuotaBytes?: number;
}

/**
 * Evaluates whether background progressive syncing must automatically pause.
 * Returns `null` when it is safe to proceed with the next batch.
 */
export function evaluateAutoPauseGate(ctx: GateCheckContext): OfflineAutoPauseReason {
  const { config, network, isPlayingActive, cachedGameBytes, nextGameBytes } = ctx;

  if (!network.isOnline) {
    return 'offline';
  }

  if (isPlayingActive && config.adaptiveThrottleWhilePlaying) {
    return 'playing';
  }

  if (config.respectDataSaver) {
    if (network.saveData) return 'save_data';
    if (network.effectiveType === 'slow-2g' || network.effectiveType === '2g') {
      return 'slow_network';
    }
  }

  if (config.wifiOnlyWhenDetectable && network.connectionType === 'cellular') {
    return 'cellular';
  }

  const userMaxBytes = config.maxQuotaMb * 1024 * 1024;
  if (cachedGameBytes + nextGameBytes > userMaxBytes) {
    return 'quota_limit';
  }

  if (
    typeof ctx.deviceStorageQuotaBytes === 'number' &&
    ctx.deviceStorageQuotaBytes > 0 &&
    typeof ctx.deviceStorageUsageBytes === 'number'
  ) {
    const safeDeviceCap = ctx.deviceStorageQuotaBytes * 0.8;
    if (ctx.deviceStorageUsageBytes + nextGameBytes > safeDeviceCap) {
      return 'quota_limit';
    }
  }

  return null;
}

/**
 * Computes the ordered list of uncached `/play/*` game slugs that should be queued
 * according to the active sync profile while enforcing safe quota & community caps.
 */
export function computeProfileSyncTargets(params: {
  games: GameRecord[];
  metaMap: Record<string, OfflineGameMeta>;
  config: OfflineSyncConfig;
  currentCachedBytes: number;
}): {
  targetSlugs: string[];
  skippedByQuota: number;
  skippedByCommunityCap: number;
} {
  const { games, metaMap, config, currentCachedBytes } = params;
  const cacheable = games.filter(isCacheablePortalGame);
  const bySlug = new Map(cacheable.map((g) => [g.slug, g]));

  const isCachedAndCurrent = (game: GameRecord): boolean => {
    const m = metaMap[game.slug];
    return Boolean(m && m.status === 'cached' && m.version === game.version);
  };

  if (config.mode === 'manual') {
    return { targetSlugs: [], skippedByQuota: 0, skippedByCommunityCap: 0 };
  }

  const maxBytes = config.maxQuotaMb * 1024 * 1024;
  let projectedBytes = currentCachedBytes;
  let skippedByQuota = 0;
  let skippedByCommunityCap = 0;
  const result: string[] = [];
  const seen = new Set<string>();

  const tryPush = (game: GameRecord) => {
    if (seen.has(game.slug) || isCachedAndCurrent(game)) return;
    const size = estimateGameBytes(game);
    if (projectedBytes + size > maxBytes) {
      skippedByQuota += 1;
      return;
    }
    seen.add(game.slug);
    projectedBytes += size;
    result.push(game.slug);
  };

  if (config.mode === 'played_only') {
    const played = cacheable
      .filter((g) => (metaMap[g.slug]?.playCount ?? 0) > 0)
      .sort((a, b) => {
        const ma = metaMap[a.slug];
        const mb = metaMap[b.slug];
        const tsDiff = (mb?.lastPlayedAt || '').localeCompare(ma?.lastPlayedAt || '');
        if (tsDiff !== 0) return tsDiff;
        return (mb?.playCount ?? 0) - (ma?.playCount ?? 0);
      });
    for (const g of played) tryPush(g);
    return { targetSlugs: result, skippedByQuota, skippedByCommunityCap };
  }

  if (config.mode === 'smart_sync') {
    // 1. User's 5 customizable popular picks first
    const popularSlugs =
      config.smartPopularSlugs.length > 0
        ? config.smartPopularSlugs
        : DEFAULT_SMART_POPULAR_SLUGS;

    for (const slug of popularSlugs.slice(0, MAX_SMART_POPULAR_PICKS)) {
      const g = bySlug.get(slug);
      if (g) tryPush(g);
    }

    // 2. User's most frequently played games (top 10)
    const frequent = cacheable
      .filter((g) => (metaMap[g.slug]?.playCount ?? 0) > 0)
      .sort((a, b) => {
        const ma = metaMap[a.slug];
        const mb = metaMap[b.slug];
        const countDiff = (mb?.playCount ?? 0) - (ma?.playCount ?? 0);
        if (countDiff !== 0) return countDiff;
        return (mb?.lastPlayedAt || '').localeCompare(ma?.lastPlayedAt || '');
      })
      .slice(0, 10);

    for (const g of frequent) tryPush(g);

    return { targetSlugs: result, skippedByQuota, skippedByCommunityCap };
  }

  // 'all_progressive': Built-in 96 mini-games first, then community games up to safe quota + community cap
  const builtins = cacheable
    .filter((g) => Boolean(g.builtinKey))
    .sort((a, b) => {
      const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featDiff !== 0) return featDiff;
      return (b.playsCount || 0) - (a.playsCount || 0);
    });

  for (const g of builtins) {
    tryPush(g);
  }

  const alreadyCachedCommunity = cacheable.filter(
    (g) => !g.builtinKey && isCachedAndCurrent(g)
  ).length;

  const community = cacheable
    .filter((g) => !g.builtinKey)
    .sort((a, b) => {
      const ma = metaMap[a.slug];
      const mb = metaMap[b.slug];
      const playDiff = (mb?.playCount ?? 0) - (ma?.playCount ?? 0);
      if (playDiff !== 0) return playDiff;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

  let communityBudgetUsed = alreadyCachedCommunity;
  for (const g of community) {
    if (isCachedAndCurrent(g)) continue;
    if (config.maxCommunityGames > 0 && communityBudgetUsed >= config.maxCommunityGames) {
      skippedByCommunityCap += 1;
      continue;
    }
    const beforeLen = result.length;
    tryPush(g);
    if (result.length > beforeLen) {
      communityBudgetUsed += 1;
    }
  }

  return { targetSlugs: result, skippedByQuota, skippedByCommunityCap };
}

/**
 * Detects newly added `/play/*` games that were not in the last recorded catalog snapshot.
 */
export function detectNewlyAddedCatalogSlugs(
  games: GameRecord[],
  knownSlugs: string[]
): string[] {
  if (!knownSlugs || knownSlugs.length === 0) return [];
  const knownSet = new Set(knownSlugs);
  return games
    .filter((g) => isCacheablePortalGame(g) && !knownSet.has(g.slug))
    .map((g) => g.slug);
}

export function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe < 1024) return `${Math.round(safe)} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}
