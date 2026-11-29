import type { GameCategory, GameRecord } from '../types/games';
import {
  getEstimatedBuiltinBytes,
  preloadBuiltinGameModule,
} from './builtinGameLoaders';
import {
  DEFAULT_OFFLINE_CONFIG,
  computeProfileSyncTargets,
  detectNewlyAddedCatalogSlugs,
  estimateGameBytes,
  evaluateAutoPauseGate,
  isCacheablePortalGame,
  sanitizeOfflineConfig,
  type CachedCommunityBundle,
  type NetworkEnvironmentSnapshot,
  type OfflineAutoPauseReason,
  type OfflineGameMeta,
  type OfflineGameStatus,
  type OfflineSyncConfig,
} from './offlineCachePolicy';

const DB_NAME = 'vz_games_offline_v1';
const DB_VERSION = 1;
const STORE_META = 'game_meta';
const STORE_BUNDLES = 'community_bundles';
const CONFIG_STORAGE_KEY = 'vz_games_offline_config_v1';
const CHUNK_CACHE_NAME = 'vz-game-chunks-v1';

export interface OfflineCacheSnapshot {
  initialized: boolean;
  config: OfflineSyncConfig;
  metaBySlug: Record<string, OfflineGameMeta>;
  queue: string[];
  activeSlugs: string[];
  isPausedManual: boolean;
  autoPauseReason: OfflineAutoPauseReason;
  isPlayingActive: boolean;
  network: NetworkEnvironmentSnapshot;
  sessionTotalQueued: number;
  sessionCompleted: number;
  cachedTotalCount: number;
  cachedBuiltinCount: number;
  cachedCommunityCount: number;
  totalCacheableCount: number;
  estimatedCachedBytes: number;
  deviceStorageUsageBytes: number | null;
  deviceStorageQuotaBytes: number | null;
  skippedByQuotaCount: number;
  skippedByCommunityCapCount: number;
  newlyQueuedGamesCount: number;
}

type SnapshotListener = (snapshot: OfflineCacheSnapshot) => void;

interface NavigatorConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
  type?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function readNetworkSnapshot(): NetworkEnvironmentSnapshot {
  if (typeof navigator === 'undefined') {
    return { isOnline: true, saveData: false };
  }
  const conn = (navigator as Navigator & { connection?: NavigatorConnectionLike }).connection;
  return {
    isOnline: navigator.onLine !== false,
    saveData: Boolean(conn?.saveData),
    effectiveType: typeof conn?.effectiveType === 'string' ? conn.effectiveType : undefined,
    connectionType: typeof conn?.type === 'string' ? conn.type : undefined,
  };
}

function loadSavedConfig(): OfflineSyncConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_OFFLINE_CONFIG };
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_OFFLINE_CONFIG };
    return sanitizeOfflineConfig(JSON.parse(raw) as Partial<OfflineSyncConfig>);
  } catch {
    return { ...DEFAULT_OFFLINE_CONFIG };
  }
}

function persistConfig(config: OfflineSyncConfig): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota errors for config
  }
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'slug' });
        }
        if (!db.objectStoreNames.contains(STORE_BUNDLES)) {
          db.createObjectStore(STORE_BUNDLES, { keyPath: 'slug' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetAll<T>(db: IDBDatabase | null, storeName: string): Promise<T[]> {
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbGet<T>(db: IDBDatabase | null, storeName: string, key: string): Promise<T | null> {
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(db: IDBDatabase | null, storeName: string, value: T): Promise<void> {
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(db: IDBDatabase | null, storeName: string, key: string): Promise<void> {
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbClear(db: IDBDatabase | null, storeName: string): Promise<void> {
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function scheduleIdleStep(cb: () => void, delayMs: number): () => void {
  if (typeof window === 'undefined') {
    const id = setTimeout(cb, delayMs);
    return () => clearTimeout(id);
  }
  let idleHandle: number | null = null;
  const timeoutId = window.setTimeout(() => {
    const win = window as Window & {
      requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(() => cb(), { timeout: 1500 });
    } else {
      cb();
    }
  }, delayMs);

  return () => {
    window.clearTimeout(timeoutId);
    const win = window as Window & { cancelIdleCallback?: (handle: number) => void };
    if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleHandle);
    }
  };
}

class OfflineCacheService {
  private db: IDBDatabase | null = null;
  private initialized = false;
  private startPromise: Promise<void> | null = null;
  private listeners = new Set<SnapshotListener>();

  private catalog: GameRecord[] = [];
  private catalogBySlug = new Map<string, GameRecord>();

  private config: OfflineSyncConfig = loadSavedConfig();
  private metaBySlug: Record<string, OfflineGameMeta> = {};
  private memoryBundles = new Map<string, CachedCommunityBundle>();

  private queue: string[] = [];
  private activeSlugs = new Set<string>();
  private isPausedManual = false;
  private autoPauseReason: OfflineAutoPauseReason = null;
  private isPlayingActive = false;
  private network: NetworkEnvironmentSnapshot = readNetworkSnapshot();

  private sessionTotalQueued = 0;
  private sessionCompleted = 0;
  private skippedByQuotaCount = 0;
  private skippedByCommunityCapCount = 0;
  private newlyQueuedGamesCount = 0;

  private deviceStorageUsageBytes: number | null = null;
  private deviceStorageQuotaBytes: number | null = null;

  private cancelScheduledStep: (() => void) | null = null;
  private isProcessingBatch = false;
  private boundNetworkListeners = false;

  private cachedSnapshot: OfflineCacheSnapshot | null = null;

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): OfflineCacheSnapshot {
    if (this.cachedSnapshot) return this.cachedSnapshot;

    let cachedBuiltinCount = 0;
    let cachedCommunityCount = 0;
    let estimatedCachedBytes = 0;
    const cacheableSlugs = new Set(
      this.catalog.filter(isCacheablePortalGame).map((g) => g.slug)
    );

    for (const meta of Object.values(this.metaBySlug)) {
      if (meta.status === 'cached') {
        estimatedCachedBytes += meta.estimatedBytes;
        if (meta.kind === 'builtin') cachedBuiltinCount += 1;
        else cachedCommunityCount += 1;
      }
    }

    this.cachedSnapshot = {
      initialized: this.initialized,
      config: { ...this.config, smartPopularSlugs: [...this.config.smartPopularSlugs] },
      metaBySlug: { ...this.metaBySlug },
      queue: [...this.queue],
      activeSlugs: Array.from(this.activeSlugs),
      isPausedManual: this.isPausedManual,
      autoPauseReason: this.autoPauseReason,
      isPlayingActive: this.isPlayingActive,
      network: { ...this.network },
      sessionTotalQueued: this.sessionTotalQueued,
      sessionCompleted: this.sessionCompleted,
      cachedTotalCount: cachedBuiltinCount + cachedCommunityCount,
      cachedBuiltinCount,
      cachedCommunityCount,
      totalCacheableCount: cacheableSlugs.size,
      estimatedCachedBytes,
      deviceStorageUsageBytes: this.deviceStorageUsageBytes,
      deviceStorageQuotaBytes: this.deviceStorageQuotaBytes,
      skippedByQuotaCount: this.skippedByQuotaCount,
      skippedByCommunityCapCount: this.skippedByCommunityCapCount,
      newlyQueuedGamesCount: this.newlyQueuedGamesCount,
    };
    return this.cachedSnapshot;
  }

  private emit(): void {
    this.cachedSnapshot = null;
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  public async start(initialCatalog: GameRecord[]): Promise<void> {
    this.setCatalogInternal(initialCatalog);

    if (this.startPromise) {
      await this.startPromise;
      this.reconcileCatalogAndProfile();
      return;
    }

    this.startPromise = (async () => {
      this.bindNetworkListeners();
      this.db = await openOfflineDb();
      const persistedMeta = await idbGetAll<OfflineGameMeta>(this.db, STORE_META);
      const nextMap: Record<string, OfflineGameMeta> = {};
      for (const item of persistedMeta) {
        if (!item?.slug) continue;
        // Reset any interrupted downloading/queued state from previous tab close
        const cleanStatus: OfflineGameStatus =
          item.status === 'cached' ? 'cached' : 'not_cached';
        nextMap[item.slug] = {
          ...item,
          status: cleanStatus,
          errorMessage: null,
        };
      }
      this.metaBySlug = nextMap;
      this.initialized = true;
      await this.refreshStorageEstimate();
      this.reconcileCatalogAndProfile();
      this.emit();
    })();

    await this.startPromise;
  }

  public updateCatalog(catalog: GameRecord[]): void {
    this.setCatalogInternal(catalog);
    if (this.initialized) {
      this.reconcileCatalogAndProfile();
    } else {
      this.emit();
    }
  }

  private setCatalogInternal(catalog: GameRecord[]): void {
    this.catalog = catalog;
    this.catalogBySlug = new Map(catalog.map((g) => [g.slug, g]));
  }

  private bindNetworkListeners(): void {
    if (this.boundNetworkListeners || typeof window === 'undefined') return;
    this.boundNetworkListeners = true;

    const handleEnvChange = () => {
      this.network = readNetworkSnapshot();
      this.recheckAutoPauseAndKick();
    };

    window.addEventListener('online', handleEnvChange);
    window.addEventListener('offline', handleEnvChange);
    const conn = (navigator as Navigator & { connection?: NavigatorConnectionLike }).connection;
    conn?.addEventListener?.('change', handleEnvChange);
  }

  public async refreshStorageEstimate(): Promise<void> {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        this.deviceStorageUsageBytes = typeof est.usage === 'number' ? est.usage : null;
        this.deviceStorageQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
        this.emit();
      }
    } catch {
      // Ignore estimate errors in restricted browser sandboxes
    }
  }

  public updateConfig(patch: Partial<OfflineSyncConfig>): void {
    const prevMode = this.config.mode;
    const next = sanitizeOfflineConfig({ ...this.config, ...patch });
    this.config = next;
    persistConfig(next);

    // If switching back to manual, drop non-pinned auto-queued items cleanly
    if (prevMode !== 'manual' && next.mode === 'manual') {
      this.queue = this.queue.filter((slug) => Boolean(this.metaBySlug[slug]?.pinnedManual));
      for (const [slug, meta] of Object.entries(this.metaBySlug)) {
        if (meta.status === 'queued' && !this.queue.includes(slug)) {
          this.metaBySlug[slug] = { ...meta, status: 'not_cached' };
        }
      }
      this.skippedByQuotaCount = 0;
      this.skippedByCommunityCapCount = 0;
    } else {
      this.reconcileProfileTargets();
    }

    this.recheckAutoPauseAndKick();
  }

  public syncProfileNow(): void {
    this.isPausedManual = false;
    this.reconcileProfileTargets();
    this.recheckAutoPauseAndKick();
  }

  private reconcileCatalogAndProfile(): void {
    const cacheableSlugs = this.catalog.filter(isCacheablePortalGame).map((g) => g.slug);

    // Detect newly added games if user has enabled auto-queue on all_progressive
    if (this.config.knownCatalogSlugs.length > 0 && this.config.mode === 'all_progressive' && this.config.autoQueueNewGames) {
      const added = detectNewlyAddedCatalogSlugs(this.catalog, this.config.knownCatalogSlugs);
      if (added.length > 0) {
        this.newlyQueuedGamesCount += added.length;
      }
    }

    // Update known catalog list silently without triggering infinite loops
    const mergedKnown = Array.from(new Set([...this.config.knownCatalogSlugs, ...cacheableSlugs])).slice(0, 5000);
    if (mergedKnown.length !== this.config.knownCatalogSlugs.length) {
      this.config = { ...this.config, knownCatalogSlugs: mergedKnown };
      persistConfig(this.config);
    }

    this.reconcileProfileTargets();
    this.recheckAutoPauseAndKick();
  }

  private reconcileProfileTargets(): void {
    if (this.config.mode === 'manual') {
      this.skippedByQuotaCount = 0;
      this.skippedByCommunityCapCount = 0;
      return;
    }

    const currentCachedBytes = this.computeEstimatedCachedBytes();
    const plan = computeProfileSyncTargets({
      games: this.catalog,
      metaMap: this.metaBySlug,
      config: this.config,
      currentCachedBytes,
    });

    this.skippedByQuotaCount = plan.skippedByQuota;
    this.skippedByCommunityCapCount = plan.skippedByCommunityCap;

    if (plan.targetSlugs.length > 0) {
      this.enqueueInternal(plan.targetSlugs, { priority: false, pinnedManual: false });
    }
  }

  private computeEstimatedCachedBytes(): number {
    let total = 0;
    for (const meta of Object.values(this.metaBySlug)) {
      if (meta.status === 'cached') total += meta.estimatedBytes;
    }
    return total;
  }

  public setPlayingActive(isPlaying: boolean, activeSlug?: string | null): void {
    this.isPlayingActive = isPlaying;

    if (isPlaying && activeSlug) {
      const game = this.catalogBySlug.get(activeSlug);
      if (game && isCacheablePortalGame(game)) {
        void this.recordGamePlayed(game);
      }
    }

    this.recheckAutoPauseAndKick();
  }

  private async recordGamePlayed(game: GameRecord): Promise<void> {
    const existing = this.metaBySlug[game.slug];
    const now = new Date().toISOString();
    const updatedMeta: OfflineGameMeta = {
      slug: game.slug,
      kind: game.builtinKey ? 'builtin' : 'community',
      status: existing?.status ?? 'not_cached',
      version: game.version,
      estimatedBytes: existing?.estimatedBytes || this.estimateBytesForGame(game),
      cachedAt: existing?.cachedAt ?? null,
      playCount: (existing?.playCount ?? 0) + 1,
      lastPlayedAt: now,
      pinnedManual: existing?.pinnedManual ?? false,
      errorMessage: null,
    };

    this.metaBySlug[game.slug] = updatedMeta;
    await idbPut(this.db, STORE_META, updatedMeta);
    this.emit();

    // Auto-cache the game currently being played when enabled (or in played_only / smart_sync mode)
    const shouldAutoCacheThisGame =
      this.config.autoCacheOnPlay || this.config.mode === 'played_only';

    if (shouldAutoCacheThisGame && updatedMeta.status !== 'cached' && this.network.isOnline) {
      // Directly persist active game's bundle/chunk right away without blocking gameplay
      const bytes = updatedMeta.estimatedBytes;
      const userMaxBytes = this.config.maxQuotaMb * 1024 * 1024;
      if (this.computeEstimatedCachedBytes() + bytes <= userMaxBytes) {
        void this.cacheSingleGameNow(game, false);
      }
    }
  }

  public queueGame(
    slug: string,
    options?: { priority?: boolean; pinnedManual?: boolean }
  ): void {
    this.isPausedManual = false;
    this.enqueueInternal([slug], {
      priority: options?.priority ?? true,
      pinnedManual: options?.pinnedManual ?? true,
    });
    this.recheckAutoPauseAndKick();
  }

  public queueGames(
    slugs: string[],
    options?: { pinnedManual?: boolean }
  ): void {
    this.isPausedManual = false;
    this.enqueueInternal(slugs, {
      priority: false,
      pinnedManual: options?.pinnedManual ?? true,
    });
    this.recheckAutoPauseAndKick();
  }

  public queueCategory(category: GameCategory): void {
    const slugs = this.catalog
      .filter((g) => isCacheablePortalGame(g) && g.category === category)
      .map((g) => g.slug);
    this.queueGames(slugs, { pinnedManual: true });
  }

  public cancelQueuedGame(slug: string): void {
    this.queue = this.queue.filter((s) => s !== slug);
    const existing = this.metaBySlug[slug];
    if (existing && existing.status === 'queued') {
      this.metaBySlug[slug] = { ...existing, status: 'not_cached', pinnedManual: false };
      void idbPut(this.db, STORE_META, this.metaBySlug[slug]);
    }
    this.emit();
  }

  public async removeGameCache(slug: string): Promise<void> {
    this.queue = this.queue.filter((s) => s !== slug);
    this.memoryBundles.delete(slug);
    await idbDelete(this.db, STORE_BUNDLES, slug);

    const existing = this.metaBySlug[slug];
    if (existing) {
      const next: OfflineGameMeta = {
        ...existing,
        status: 'not_cached',
        cachedAt: null,
        pinnedManual: false,
        errorMessage: null,
      };
      this.metaBySlug[slug] = next;
      await idbPut(this.db, STORE_META, next);
    }

    await this.refreshStorageEstimate();
    this.emit();
  }

  public async removeGamesCache(slugs: string[]): Promise<void> {
    for (const slug of slugs) {
      this.queue = this.queue.filter((s) => s !== slug);
      this.memoryBundles.delete(slug);
      await idbDelete(this.db, STORE_BUNDLES, slug);
      const existing = this.metaBySlug[slug];
      if (existing) {
        const next: OfflineGameMeta = {
          ...existing,
          status: 'not_cached',
          cachedAt: null,
          pinnedManual: false,
          errorMessage: null,
        };
        this.metaBySlug[slug] = next;
        await idbPut(this.db, STORE_META, next);
      }
    }
    await this.refreshStorageEstimate();
    this.emit();
  }

  public async removeCategoryCache(category: GameCategory): Promise<void> {
    const slugs = this.catalog
      .filter((g) => isCacheablePortalGame(g) && g.category === category)
      .map((g) => g.slug);
    await this.removeGamesCache(slugs);
  }

  public async clearAllGameCaches(): Promise<void> {
    this.clearPendingQueue();
    this.memoryBundles.clear();
    await idbClear(this.db, STORE_BUNDLES);

    for (const [slug, meta] of Object.entries(this.metaBySlug)) {
      const resetMeta: OfflineGameMeta = {
        ...meta,
        status: 'not_cached',
        cachedAt: null,
        pinnedManual: false,
        errorMessage: null,
      };
      this.metaBySlug[slug] = resetMeta;
      await idbPut(this.db, STORE_META, resetMeta);
    }

    // Also evict on-demand runtime chunk cache without touching core App Shell precache
    try {
      if (typeof caches !== 'undefined') {
        await caches.delete(CHUNK_CACHE_NAME);
      }
    } catch {
      // Ignore in environments without Cache Storage
    }

    this.newlyQueuedGamesCount = 0;
    await this.refreshStorageEstimate();
    this.emit();
  }

  public pauseQueue(): void {
    this.isPausedManual = true;
    this.cancelScheduled();
    this.emit();
  }

  public resumeQueue(): void {
    this.isPausedManual = false;
    this.recheckAutoPauseAndKick();
  }

  public clearPendingQueue(): void {
    this.cancelScheduled();
    for (const slug of this.queue) {
      const meta = this.metaBySlug[slug];
      if (meta && meta.status === 'queued') {
        this.metaBySlug[slug] = { ...meta, status: 'not_cached', pinnedManual: false };
      }
    }
    this.queue = [];
    this.sessionTotalQueued = 0;
    this.sessionCompleted = 0;
    this.autoPauseReason = null;
    this.emit();
  }

  public async getCachedCommunityBundle(slug: string): Promise<CachedCommunityBundle | null> {
    const mem = this.memoryBundles.get(slug);
    if (mem) return mem;
    if (!this.db) {
      this.db = await openOfflineDb();
    }
    const bundle = await idbGet<CachedCommunityBundle>(this.db, STORE_BUNDLES, slug);
    if (bundle) {
      this.memoryBundles.set(slug, bundle);
    }
    return bundle;
  }

  private estimateBytesForGame(game: GameRecord): number {
    if (game.builtinKey) {
      return getEstimatedBuiltinBytes(game.builtinKey);
    }
    return estimateGameBytes(game);
  }

  private enqueueInternal(
    slugs: string[],
    opts: { priority: boolean; pinnedManual: boolean }
  ): void {
    let addedAny = 0;
    for (const slug of slugs) {
      const game = this.catalogBySlug.get(slug);
      if (!game || !isCacheablePortalGame(game)) continue;

      const existing = this.metaBySlug[slug];
      if (existing?.status === 'cached' && existing.version === game.version) continue;
      if (this.activeSlugs.has(slug)) continue;

      if (this.queue.includes(slug)) {
        if (opts.priority) {
          this.queue = [slug, ...this.queue.filter((s) => s !== slug)];
        }
        if (opts.pinnedManual && existing) {
          this.metaBySlug[slug] = { ...existing, pinnedManual: true };
        }
        continue;
      }

      if (opts.priority) {
        this.queue.unshift(slug);
      } else {
        this.queue.push(slug);
      }

      this.metaBySlug[slug] = {
        slug,
        kind: game.builtinKey ? 'builtin' : 'community',
        status: 'queued',
        version: game.version,
        estimatedBytes: existing?.estimatedBytes || this.estimateBytesForGame(game),
        cachedAt: existing?.cachedAt ?? null,
        playCount: existing?.playCount ?? 0,
        lastPlayedAt: existing?.lastPlayedAt ?? null,
        pinnedManual: opts.pinnedManual || Boolean(existing?.pinnedManual),
        errorMessage: null,
      };
      addedAny += 1;
    }

    if (addedAny > 0) {
      this.sessionTotalQueued += addedAny;
      this.emit();
    }
  }

  private cancelScheduled(): void {
    if (this.cancelScheduledStep) {
      this.cancelScheduledStep();
      this.cancelScheduledStep = null;
    }
  }

  private recheckAutoPauseAndKick(): void {
    if (this.queue.length === 0) {
      this.autoPauseReason = null;
      this.cancelScheduled();
      if (this.activeSlugs.size === 0) {
        this.sessionTotalQueued = 0;
        this.sessionCompleted = 0;
      }
      this.emit();
      return;
    }

    if (this.isPausedManual) {
      this.cancelScheduled();
      this.emit();
      return;
    }

    const nextGame = this.catalogBySlug.get(this.queue[0]);
    const nextBytes = nextGame ? this.estimateBytesForGame(nextGame) : 24_000;
    const gate = evaluateAutoPauseGate({
      config: this.config,
      network: this.network,
      isPlayingActive: this.isPlayingActive,
      cachedGameBytes: this.computeEstimatedCachedBytes(),
      nextGameBytes: nextBytes,
      deviceStorageUsageBytes: this.deviceStorageUsageBytes ?? undefined,
      deviceStorageQuotaBytes: this.deviceStorageQuotaBytes ?? undefined,
    });

    this.autoPauseReason = gate;
    if (gate !== null) {
      this.cancelScheduled();
      this.emit();
      return;
    }

    this.emit();

    if (!this.isProcessingBatch && !this.cancelScheduledStep) {
      const delay = this.sessionCompleted === 0 ? 180 : this.config.batchDelayMs;
      this.cancelScheduledStep = scheduleIdleStep(() => {
        this.cancelScheduledStep = null;
        void this.processNextBatch();
      }, delay);
    }
  }

  private async processNextBatch(): Promise<void> {
    if (this.isProcessingBatch || this.isPausedManual || this.queue.length === 0) return;

    const nextGame = this.catalogBySlug.get(this.queue[0]);
    const nextBytes = nextGame ? this.estimateBytesForGame(nextGame) : 24_000;
    const gate = evaluateAutoPauseGate({
      config: this.config,
      network: this.network,
      isPlayingActive: this.isPlayingActive,
      cachedGameBytes: this.computeEstimatedCachedBytes(),
      nextGameBytes: nextBytes,
      deviceStorageUsageBytes: this.deviceStorageUsageBytes ?? undefined,
      deviceStorageQuotaBytes: this.deviceStorageQuotaBytes ?? undefined,
    });

    if (gate !== null) {
      this.autoPauseReason = gate;
      this.emit();
      return;
    }

    this.isProcessingBatch = true;
    const batch = this.queue.splice(0, this.config.batchSize);

    try {
      await Promise.all(
        batch.map(async (slug) => {
          const game = this.catalogBySlug.get(slug);
          if (!game) return;
          await this.cacheSingleGameNow(game, true);
        })
      );
    } finally {
      this.isProcessingBatch = false;
      void this.refreshStorageEstimate();
      this.recheckAutoPauseAndKick();
    }
  }

  private async cacheSingleGameNow(game: GameRecord, countInSession: boolean): Promise<void> {
    this.activeSlugs.add(game.slug);
    const existing = this.metaBySlug[game.slug];
    this.metaBySlug[game.slug] = {
      slug: game.slug,
      kind: game.builtinKey ? 'builtin' : 'community',
      status: 'downloading',
      version: game.version,
      estimatedBytes: existing?.estimatedBytes || this.estimateBytesForGame(game),
      cachedAt: existing?.cachedAt ?? null,
      playCount: existing?.playCount ?? 0,
      lastPlayedAt: existing?.lastPlayedAt ?? null,
      pinnedManual: existing?.pinnedManual ?? false,
      errorMessage: null,
    };
    this.emit();

    try {
      let actualBytes = this.estimateBytesForGame(game);

      if (game.builtinKey) {
        actualBytes = await preloadBuiltinGameModule(game.builtinKey);
      } else {
        // Community game under /play/* -> fetch full HTML/CSS/JS payload if not inline, store in IndexedDB
        let sourceHtml = game.sourceHtml || '';
        let sourceCss = game.sourceCss || '';
        let sourceJs = game.sourceJs || '';

        if (!sourceHtml && !sourceJs && typeof fetch === 'function') {
          const res = await fetch(`/api/games/${encodeURIComponent(game.slug)}`, {
            cache: 'no-store',
          });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const data = (await res.json().catch(() => null)) as { game?: Partial<GameRecord> } | null;
          if (data?.game) {
            sourceHtml = String(data.game.sourceHtml || '');
            sourceCss = String(data.game.sourceCss || '');
            sourceJs = String(data.game.sourceJs || '');
          }
        }

        const encodedBytes = new TextEncoder().encode(
          `${sourceHtml}\n${sourceCss}\n${sourceJs}`
        ).byteLength;
        actualBytes = Math.max(2_048, encodedBytes + 512);

        const bundle: CachedCommunityBundle = {
          slug: game.slug,
          title: game.title,
          version: game.version,
          sourceHtml,
          sourceCss,
          sourceJs,
          bytes: actualBytes,
          cachedAt: new Date().toISOString(),
        };
        this.memoryBundles.set(game.slug, bundle);
        await idbPut(this.db, STORE_BUNDLES, bundle);
      }

      const cachedMeta: OfflineGameMeta = {
        ...this.metaBySlug[game.slug],
        status: 'cached',
        version: game.version,
        estimatedBytes: actualBytes,
        cachedAt: new Date().toISOString(),
        errorMessage: null,
      };
      this.metaBySlug[game.slug] = cachedMeta;
      await idbPut(this.db, STORE_META, cachedMeta);
      if (countInSession) {
        this.sessionCompleted += 1;
      }
    } catch (err) {
      const failedMeta: OfflineGameMeta = {
        ...this.metaBySlug[game.slug],
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Gagal mengunduh cache',
      };
      this.metaBySlug[game.slug] = failedMeta;
      await idbPut(this.db, STORE_META, failedMeta);
    } finally {
      this.activeSlugs.delete(game.slug);
      this.emit();
    }
  }
}

export const offlineCacheService = new OfflineCacheService();
