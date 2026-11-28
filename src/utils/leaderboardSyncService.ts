/**
 * Local-First Leaderboard Synchronization Service for VZ Games.
 *
 * Dual-Transport Reliability (Express WebSocket + Cloudflare D1 HTTP):
 * - Hydrates immediately from IndexedDB (`vz_games_leaderboard_v1`) with `localStorage` fallback
 *   AND fetches live authoritative scores via `GET /api/scores` (`no-store`) on startup/reconnect.
 * - Strictly partitions pending scores per SSO account (`sso:<safeSub>`) so login/logout or
 *   account switching NEVER mixes, overrides, or leaks progress. Guest runs use `'guest'` freely.
 * - Pushes scores live over `/ws/leaderboard` WebSocket when connected AND falls back immediately
 *   to HTTP (`POST /api/scores/sync`, or `POST /api/scores` for backward compatibility) when
 *   online without WebSocket (such as Cloudflare Workers/Pages deployments).
 * - Automatically flushes cached offline runs when connectivity or WebSocket is restored.
 */
import type { ScoreEntry } from '../types/games';
import { normalizeScoreEntry } from './gameRecordMapper';
import {
  MAX_SYNC_BATCH_SIZE,
  deriveAccountPartitionKey,
  generateClientRunId,
  isSeedDemoScore,
  mergeLocalAndServerScores,
  type PendingScoreRecord,
  type ScoreOwnerType,
  type ScoreSyncAckItem,
} from './leaderboardReconciler';

export type LeaderboardConnectionState = 'online' | 'reconnecting' | 'offline';
export type LeaderboardTransport = 'websocket' | 'http' | 'offline';

export interface LeaderboardSyncState {
  scores: ScoreEntry[];
  pendingCount: number;
  connectionState: LeaderboardConnectionState;
  transport: LeaderboardTransport;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  activeOwnerKey: string;
  activeOwnerType: ScoreOwnerType;
  storageBackend: 'indexeddb' | 'localstorage' | 'memory';
}

export interface ActiveSyncActor {
  isAuthenticated: boolean;
  sub?: string | null;
  name?: string | null;
  getAccessToken: () => Promise<string | null>;
}

type SyncListener = (state: LeaderboardSyncState) => void;

const IDB_NAME = 'vz_games_leaderboard_v1';
const IDB_VERSION = 1;
const STORE_PENDING = 'pending_scores';
const STORE_CACHE = 'cached_scores';

const LS_PENDING_KEY = 'vz_games_lb_pending_v2';
const LS_CACHE_KEY = 'vz_games_lb_cache_v2';

class LocalLeaderboardStorage {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private memoryPending = new Map<string, PendingScoreRecord>();
  private memoryCache: ScoreEntry[] = [];
  public backend: 'indexeddb' | 'localstorage' | 'memory' = 'memory';

  private openDb(): Promise<IDBDatabase | null> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
      this.backend =
        typeof window !== 'undefined' && window.localStorage ? 'localstorage' : 'memory';
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }

    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_PENDING)) {
            const pendingStore = db.createObjectStore(STORE_PENDING, { keyPath: 'storageKey' });
            pendingStore.createIndex('ownerKey', 'ownerKey', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_CACHE)) {
            db.createObjectStore(STORE_CACHE, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => {
          this.backend = 'indexeddb';
          resolve(req.result);
        };
        req.onerror = () => {
          this.backend = 'localstorage';
          resolve(null);
        };
      } catch {
        this.backend = 'localstorage';
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  private readLsPendingAll(): PendingScoreRecord[] {
    if (typeof window === 'undefined') return Array.from(this.memoryPending.values());
    try {
      const raw = window.localStorage.getItem(LS_PENDING_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PendingScoreRecord[]) : [];
    } catch {
      return Array.from(this.memoryPending.values());
    }
  }

  private writeLsPendingAll(items: PendingScoreRecord[]): void {
    this.memoryPending.clear();
    for (const item of items) {
      this.memoryPending.set(item.storageKey, item);
    }
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LS_PENDING_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }

  async putPending(record: PendingScoreRecord): Promise<void> {
    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_PENDING, 'readwrite');
          tx.objectStore(STORE_PENDING).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      return;
    }
    const all = this.readLsPendingAll().filter((x) => x.storageKey !== record.storageKey);
    all.unshift(record);
    this.writeLsPendingAll(all);
  }

  async getPendingByOwner(ownerKey: string): Promise<PendingScoreRecord[]> {
    const db = await this.openDb();
    if (db) {
      return new Promise<PendingScoreRecord[]>((resolve) => {
        try {
          const tx = db.transaction(STORE_PENDING, 'readonly');
          const idx = tx.objectStore(STORE_PENDING).index('ownerKey');
          const req = idx.getAll(ownerKey);
          req.onsuccess = () => {
            const list = Array.isArray(req.result) ? (req.result as PendingScoreRecord[]) : [];
            resolve(list);
          };
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });
    }
    return this.readLsPendingAll().filter((item) => item.ownerKey === ownerKey);
  }

  async deletePendingKeys(storageKeys: string[]): Promise<void> {
    if (storageKeys.length === 0) return;
    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_PENDING, 'readwrite');
          const store = tx.objectStore(STORE_PENDING);
          for (const key of storageKeys) {
            store.delete(key);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      return;
    }
    const removeSet = new Set(storageKeys);
    const remaining = this.readLsPendingAll().filter((item) => !removeSet.has(item.storageKey));
    this.writeLsPendingAll(remaining);
  }

  async saveCachedScores(scores: ScoreEntry[]): Promise<void> {
    const trimmed = scores.slice(0, 80);
    this.memoryCache = trimmed;
    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_CACHE, 'readwrite');
          const store = tx.objectStore(STORE_CACHE);
          store.clear();
          for (const item of trimmed) {
            store.put(item);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      return;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LS_CACHE_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore
      }
    }
  }

  async loadCachedScores(): Promise<ScoreEntry[]> {
    const db = await this.openDb();
    if (db) {
      return new Promise<ScoreEntry[]>((resolve) => {
        try {
          const tx = db.transaction(STORE_CACHE, 'readonly');
          const req = tx.objectStore(STORE_CACHE).getAll();
          req.onsuccess = () => {
            const raw = Array.isArray(req.result) ? req.result : [];
            const normalized = raw
              .map((entry) => normalizeScoreEntry(entry))
              .filter((e): e is ScoreEntry => e !== null);
            resolve(normalized);
          };
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });
    }
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(LS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed
              .map((entry) => normalizeScoreEntry(entry))
              .filter((e): e is ScoreEntry => e !== null);
          }
        }
      } catch {
        // ignore
      }
    }
    return this.memoryCache;
  }
}

class LeaderboardSyncService {
  private storage = new LocalLeaderboardStorage();
  private listeners = new Set<SyncListener>();
  private seedFallbackScores: ScoreEntry[] = [];
  private serverScores: ScoreEntry[] = [];
  private activePending: PendingScoreRecord[] = [];
  private started = false;

  private actor: ActiveSyncActor = {
    isAuthenticated: false,
    sub: undefined,
    name: undefined,
    getAccessToken: async () => null,
  };
  private partition = deriveAccountPartitionKey(null);

  private ws: WebSocket | null = null;
  private wsUnavailable = false;
  private wsFailCount = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private wsAckWatchdog: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private flushingPromise: Promise<void> | null = null;

  private state: LeaderboardSyncState = {
    scores: [],
    pendingCount: 0,
    connectionState:
      typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
    transport: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'http',
    isSyncing: false,
    lastSyncedAt: null,
    lastError: null,
    activeOwnerKey: 'guest',
    activeOwnerType: 'guest',
    storageBackend: 'memory',
  };

  private handleOnline = () => {
    this.reconnectAttempt = 0;
    this.wsFailCount = 0;
    this.wsUnavailable = false;
    this.setConnectionState('reconnecting', 'http');
    this.connectWebSocket();
    void this.fetchServerScoresHttp().then(() => {
      if (this.activePending.length > 0 && this.ws?.readyState !== WebSocket.OPEN) {
        void this.flushPendingViaHttpFallback();
      }
    });
  };

  private handleOffline = () => {
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.setConnectionState('offline', 'offline');
  };

  getState(): LeaderboardSyncState {
    return {
      ...this.state,
      scores: [...this.state.scores],
    };
  }

  subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const baseServer =
      this.serverScores.length > 0
        ? this.serverScores
        : this.activePending.length > 0
        ? []
        : this.seedFallbackScores;

    // If any real player score exists (either synced or pending), drop legacy demo seeds
    // when real scores alone are enough to populate the board, and always keep real scores first.
    const merged = mergeLocalAndServerScores(baseServer, this.activePending);
    const hasRealScore = merged.some((sc) => !isSeedDemoScore(sc));
    const displayScores = hasRealScore
      ? [
          ...merged.filter((sc) => !isSeedDemoScore(sc)),
          ...merged.filter((sc) => isSeedDemoScore(sc)),
        ]
      : merged;

    this.state = {
      ...this.state,
      scores: displayScores,
      pendingCount: this.activePending.length,
      activeOwnerKey: this.partition.ownerKey,
      activeOwnerType: this.partition.ownerType,
      storageBackend: this.storage.backend,
    };
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private setConnectionState(
    next: LeaderboardConnectionState,
    transport?: LeaderboardTransport
  ): void {
    const nextTransport = transport ?? this.state.transport;
    if (this.state.connectionState === next && this.state.transport === nextTransport) return;
    this.state = {
      ...this.state,
      connectionState: next,
      transport: nextTransport,
    };
    this.emit();
  }

  async start(seedScores: ScoreEntry[]): Promise<void> {
    if (seedScores.length > 0) {
      this.seedFallbackScores = seedScores.map((s) => ({ ...s, syncStatus: 'synced' }));
    }

    const [cached, pending] = await Promise.all([
      this.storage.loadCachedScores(),
      this.storage.getPendingByOwner(this.partition.ownerKey),
    ]);
    if (cached.length > 0) {
      this.serverScores = cached;
    }
    this.activePending = pending;
    this.emit();

    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);

    if (navigator.onLine) {
      this.connectWebSocket();
      // Always hydrate real scores via HTTP GET /api/scores immediately (essential for Cloudflare D1 & instant refresh accuracy)
      void this.fetchServerScoresHttp().then(() => {
        if (this.activePending.length > 0) {
          if (this.ws?.readyState === WebSocket.OPEN) {
            void this.flushPending();
          } else {
            void this.flushPendingViaHttpFallback();
          }
        }
      });
    } else {
      this.setConnectionState('offline', 'offline');
    }
  }

  async fetchServerScoresHttp(): Promise<boolean> {
    if (typeof fetch === 'undefined') return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setConnectionState('offline', 'offline');
      return false;
    }
    try {
      const res = await fetch('/api/scores', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return false;
      const data = (await res.json().catch(() => null)) as { scores?: unknown[] } | null;
      if (!data || !Array.isArray(data.scores)) return false;

      const normalized = data.scores
        .map((entry) => normalizeScoreEntry(entry))
        .filter((e): e is ScoreEntry => e !== null);

      if (normalized.length > 0) {
        this.serverScores = normalized;
        await this.storage.saveCachedScores(normalized);
      }

      const activeTransport: LeaderboardTransport =
        this.ws?.readyState === WebSocket.OPEN ? 'websocket' : 'http';
      this.state = {
        ...this.state,
        connectionState: 'online',
        transport: activeTransport,
        lastSyncedAt: new Date().toISOString(),
      };
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Updates the active authenticated SSO account (or switches to guest on logout).
   * Strictly re-scopes IndexedDB pending reads to the active account's unique partition ID
   * so User A's offline progress can NEVER be viewed, overwritten, or synced under User B.
   */
  async setActiveActor(nextActor: ActiveSyncActor): Promise<void> {
    const prevKey = this.partition.ownerKey;
    this.actor = nextActor;
    this.partition = deriveAccountPartitionKey(nextActor);

    if (prevKey !== this.partition.ownerKey || this.activePending.length === 0) {
      this.activePending = await this.storage.getPendingByOwner(this.partition.ownerKey);
      this.state = {
        ...this.state,
        lastError: null,
      };
      this.emit();
    }

    const onlineNow = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (this.activePending.length > 0 && onlineNow) {
      if (this.ws?.readyState === WebSocket.OPEN) {
        void this.flushPending();
      } else {
        void this.flushPendingViaHttpFallback();
      }
    }
  }

  /**
   * Local-first score recording:
   * 1. Generates unique idempotent `clientRunId` and binds strictly to active `ownerKey`.
   * 2. Writes immediately to IndexedDB (`localStorage` fallback) so offline reloads never lose it.
   * 3. Updates UI optimistically, then immediately pushes over WebSocket if open OR HTTP fallback when online.
   */
  async recordScore(input: {
    gameSlug: string;
    playerName: string;
    score: number;
    metricLabel: string;
  }): Promise<{ entry: ScoreEntry; queuedOffline: boolean }> {
    const clientRunId = generateClientRunId();
    const createdAt = new Date().toISOString();
    const { ownerKey, ownerType, ownerSub } = this.partition;

    const record: PendingScoreRecord = {
      storageKey: `${ownerKey}::${clientRunId}`,
      clientRunId,
      ownerKey,
      ownerType,
      ownerSub,
      gameSlug: input.gameSlug,
      playerName:
        ownerType === 'sso' && this.actor.name ? this.actor.name : input.playerName,
      score: Math.max(0, Math.min(10_000_000, Math.round(Number(input.score) || 0))),
      metricLabel: String(input.metricLabel || 'Poin').trim().slice(0, 32) || 'Poin',
      createdAt,
      attempts: 0,
    };

    await this.storage.putPending(record);
    this.activePending = [
      record,
      ...this.activePending.filter((p) => p.storageKey !== record.storageKey),
    ];
    this.emit();

    const optimisticEntry: ScoreEntry = {
      id: `local-${record.clientRunId}`,
      clientRunId: record.clientRunId,
      gameSlug: record.gameSlug,
      playerName: record.playerName,
      playerSub: record.ownerSub,
      ownerType: record.ownerType,
      ownerKey: record.ownerKey,
      score: record.score,
      metricLabel: record.metricLabel,
      createdAt: record.createdAt,
      syncStatus: 'pending',
    };

    const onlineNow = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (!onlineNow) {
      this.setConnectionState('offline', 'offline');
      return { entry: optimisticEntry, queuedOffline: true };
    }

    if (this.ws?.readyState === WebSocket.OPEN) {
      void this.flushPending();
      return { entry: optimisticEntry, queuedOffline: false };
    }

    // Online without open WebSocket (e.g. Cloudflare Workers D1 or before WS handshake finishes):
    // immediately push via HTTP so both guest & SSO scores persist right away!
    if (!this.wsUnavailable) {
      this.connectWebSocket();
    }
    void this.flushPendingViaHttpFallback();
    return { entry: optimisticEntry, queuedOffline: false };
  }

  /** Manual retry / Sync Now button handler (uses WebSocket first, HTTP batch fallback if WS closed). */
  async syncNow(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setConnectionState('offline', 'offline');
      return false;
    }
    if (this.ws?.readyState === WebSocket.OPEN) {
      await this.flushPending();
      return this.activePending.length === 0;
    }
    if (!this.wsUnavailable) {
      this.connectWebSocket();
    }
    await this.flushPendingViaHttpFallback();
    return this.activePending.length === 0;
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.wsAckWatchdog) {
      clearTimeout(this.wsAckWatchdog);
      this.wsAckWatchdog = null;
    }
  }

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws/leaderboard`;
  }

  private connectWebSocket(): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (navigator.onLine === false) {
      this.setConnectionState('offline', 'offline');
      return;
    }
    if (this.wsUnavailable) return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.clearTimers();

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;
      let opened = false;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        opened = true;
        this.wsFailCount = 0;
        this.reconnectAttempt = 0;
        this.setConnectionState('online', 'websocket');
        this.state = { ...this.state, lastError: null };
        this.emit();

        try {
          ws.send(JSON.stringify({ type: 'leaderboard:hello' }));
        } catch {
          // ignore
        }

        // Automatically push cached offline scores for the active account on reconnect!
        if (this.activePending.length > 0) {
          void this.flushPending();
        }

        this.heartbeatTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: 'leaderboard:ping' }));
            } catch {
              // ignore
            }
          }
        }, 25_000);
      };

      ws.onmessage = (event) => {
        void this.handleWsMessage(String(event.data || '{}'));
      };

      ws.onclose = () => {
        if (this.ws === ws) {
          this.ws = null;
        }
        this.clearTimers();
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          this.setConnectionState('offline', 'offline');
          return;
        }
        if (!opened) {
          this.wsFailCount += 1;
          // On hosts without /ws/leaderboard (e.g. Cloudflare Workers HTTP-only), stop WS spam after 2 misses and stay cleanly on HTTP/D1
          if (this.wsFailCount >= 2) {
            this.wsUnavailable = true;
            this.setConnectionState('online', 'http');
            return;
          }
        }
        if (this.state.transport === 'websocket') {
          this.setConnectionState('reconnecting', 'http');
        }
        this.scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose handles fallback & backoff
      };
    } catch {
      this.wsUnavailable = true;
      this.setConnectionState('online', 'http');
    }
  }

  private scheduleReconnect(): void {
    if (
      this.reconnectTimer ||
      this.wsUnavailable ||
      (typeof navigator !== 'undefined' && !navigator.onLine)
    ) {
      return;
    }
    const delayMs = Math.min(15_000, 1000 * Math.pow(2, this.reconnectAttempt));
    this.reconnectAttempt = Math.min(this.reconnectAttempt + 1, 5);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connectWebSocket();
    }, delayMs);
  }

  private async handleWsMessage(raw: string): Promise<void> {
    try {
      const msg = JSON.parse(raw) as {
        type?: string;
        scores?: unknown[];
        acks?: ScoreSyncAckItem[];
        ownerKey?: string;
      };

      if (msg.type === 'leaderboard:snapshot' || msg.type === 'leaderboard:update') {
        if (Array.isArray(msg.scores)) {
          const normalized = msg.scores
            .map((entry) => normalizeScoreEntry(entry))
            .filter((e): e is ScoreEntry => e !== null);
          if (normalized.length > 0) {
            this.serverScores = normalized;
            await this.storage.saveCachedScores(normalized);
            this.emit();
          }
        }
      }

      if (msg.type === 'leaderboard:sync_ack') {
        if (this.wsAckWatchdog) {
          clearTimeout(this.wsAckWatchdog);
          this.wsAckWatchdog = null;
        }
        const acks = Array.isArray(msg.acks) ? msg.acks : [];
        const targetOwnerKey = msg.ownerKey || this.partition.ownerKey;
        await this.applySyncAcks(acks, targetOwnerKey);
        if (Array.isArray(msg.scores) && msg.scores.length > 0) {
          const normalized = msg.scores
            .map((entry) => normalizeScoreEntry(entry))
            .filter((e): e is ScoreEntry => e !== null);
          if (normalized.length > 0) {
            this.serverScores = normalized;
            await this.storage.saveCachedScores(normalized);
          }
        }
        this.state = {
          ...this.state,
          isSyncing: false,
          connectionState: 'online',
          transport: 'websocket',
          lastSyncedAt: new Date().toISOString(),
        };
        this.emit();
      }
    } catch {
      // ignore malformed frames
    }
  }

  private async applySyncAcks(acks: ScoreSyncAckItem[], ownerKey: string): Promise<void> {
    const keysToDelete: string[] = [];
    let latestError: string | null = null;

    for (const ack of acks) {
      const storageKey = `${ownerKey}::${ack.clientRunId}`;
      if (ack.status === 'accepted' || ack.status === 'duplicate') {
        keysToDelete.push(storageKey);
      } else if (ack.status === 'rejected') {
        if (ack.reason === 'INVALID_PAYLOAD' || ack.reason === 'OWNERSHIP_CONFLICT') {
          keysToDelete.push(storageKey);
        } else {
          latestError =
            ack.reason === 'AUTH_REQUIRED'
              ? 'Sesi SSO diperlukan untuk menyinkronkan skor akun ini.'
              : 'Kepemilikan akun SSO tidak cocok — skor tetap aman terisolasi.';
          const matched = this.activePending.find((p) => p.storageKey === storageKey);
          if (matched) {
            const updated: PendingScoreRecord = {
              ...matched,
              attempts: matched.attempts + 1,
              lastError: latestError,
            };
            await this.storage.putPending(updated);
          }
        }
      }
    }

    if (keysToDelete.length > 0) {
      await this.storage.deletePendingKeys(keysToDelete);
    }
    this.activePending = await this.storage.getPendingByOwner(this.partition.ownerKey);
    this.state = {
      ...this.state,
      lastError: latestError,
    };
  }

  async flushPending(): Promise<void> {
    if (this.flushingPromise) return this.flushingPromise;

    this.flushingPromise = (async () => {
      const ownerKey = this.partition.ownerKey;
      const ownerType = this.partition.ownerType;
      const pending = await this.storage.getPendingByOwner(ownerKey);
      this.activePending = pending;
      if (pending.length === 0) {
        this.emit();
        return;
      }

      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        await this.flushPendingViaHttpFallbackInternal();
        return;
      }

      this.state = { ...this.state, isSyncing: true, lastError: null };
      this.emit();

      try {
        const authToken =
          ownerType === 'sso' ? await this.actor.getAccessToken() : null;
        if (ownerType === 'sso' && !authToken) {
          this.state = {
            ...this.state,
            isSyncing: false,
            lastError: 'Masuk kembali dengan akun SSO untuk menyinkronkan skor tersimpan.',
          };
          this.emit();
          return;
        }

        const batch = pending.slice(0, MAX_SYNC_BATCH_SIZE).map((p) => ({
          clientRunId: p.clientRunId,
          ownerType: p.ownerType,
          ownerSub: p.ownerSub,
          gameSlug: p.gameSlug,
          playerName: p.playerName,
          score: p.score,
          metricLabel: p.metricLabel,
          createdAt: p.createdAt,
        }));

        this.ws.send(
          JSON.stringify({
            type: 'leaderboard:sync_batch',
            ownerKey,
            authToken: authToken || undefined,
            entries: batch,
          })
        );

        // Safety watchdog: if WebSocket does not ack within 3 seconds, fall back to HTTP automatically
        if (this.wsAckWatchdog) clearTimeout(this.wsAckWatchdog);
        this.wsAckWatchdog = setTimeout(() => {
          this.wsAckWatchdog = null;
          if (this.activePending.length > 0 && typeof navigator !== 'undefined' && navigator.onLine) {
            void this.flushPendingViaHttpFallback();
          }
        }, 3000);
      } catch {
        await this.flushPendingViaHttpFallbackInternal();
      }
    })().finally(() => {
      this.flushingPromise = null;
    });

    return this.flushingPromise;
  }

  private async flushPendingViaHttpFallback(): Promise<void> {
    if (this.flushingPromise) return this.flushingPromise;
    this.flushingPromise = this.flushPendingViaHttpFallbackInternal().finally(() => {
      this.flushingPromise = null;
    });
    return this.flushingPromise;
  }

  private async flushPendingViaHttpFallbackInternal(): Promise<void> {
    const ownerKey = this.partition.ownerKey;
    const ownerType = this.partition.ownerType;
    const pending = await this.storage.getPendingByOwner(ownerKey);
    this.activePending = pending;
    if (pending.length === 0) return;

    this.state = { ...this.state, isSyncing: true, lastError: null };
    this.emit();

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (ownerType === 'sso') {
        const token = await this.actor.getAccessToken();
        if (!token) {
          this.state = {
            ...this.state,
            isSyncing: false,
            lastError: 'Sesi SSO diperlukan untuk menyinkronkan skor akun ini.',
          };
          this.emit();
          return;
        }
        headers.Authorization = `Bearer ${token}`;
      }

      const slice = pending.slice(0, MAX_SYNC_BATCH_SIZE);
      const res = await fetch('/api/scores/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          entries: slice.map((p) => ({
            clientRunId: p.clientRunId,
            ownerType: p.ownerType,
            ownerSub: p.ownerSub,
            gameSlug: p.gameSlug,
            playerName: p.playerName,
            score: p.score,
            metricLabel: p.metricLabel,
            createdAt: p.createdAt,
          })),
        }),
      });

      // Backward compatibility: if an older Worker deployment returns 404 for /api/scores/sync,
      // post each pending score individually to POST /api/scores!
      if (res.status === 404) {
        const legacyAcks: ScoreSyncAckItem[] = [];
        for (const p of slice) {
          try {
            const singleRes = await fetch('/api/scores', {
              method: 'POST',
              headers,
              body: JSON.stringify({
                clientRunId: p.clientRunId,
                ownerType: p.ownerType,
                ownerSub: p.ownerSub,
                gameSlug: p.gameSlug,
                playerName: p.playerName,
                score: p.score,
                metricLabel: p.metricLabel,
                createdAt: p.createdAt,
              }),
            });
            if (singleRes.ok) {
              legacyAcks.push({ clientRunId: p.clientRunId, status: 'accepted' });
            } else if (singleRes.status === 401) {
              legacyAcks.push({
                clientRunId: p.clientRunId,
                status: 'rejected',
                reason: 'AUTH_REQUIRED',
              });
            }
          } catch {
            // keep pending for next retry
          }
        }
        await this.applySyncAcks(legacyAcks, ownerKey);
        await this.fetchServerScoresHttp();
        this.state = {
          ...this.state,
          isSyncing: false,
          connectionState: 'online',
          transport: this.ws?.readyState === WebSocket.OPEN ? 'websocket' : 'http',
          lastSyncedAt: new Date().toISOString(),
        };
        this.emit();
        return;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        acks?: ScoreSyncAckItem[];
        scores?: unknown[];
      };
      await this.applySyncAcks(Array.isArray(data.acks) ? data.acks : [], ownerKey);

      if (Array.isArray(data.scores) && data.scores.length > 0) {
        const normalized = data.scores
          .map((e) => normalizeScoreEntry(e))
          .filter((e): e is ScoreEntry => e !== null);
        if (normalized.length > 0) {
          this.serverScores = normalized;
          await this.storage.saveCachedScores(normalized);
        }
      } else {
        // Refresh from GET /api/scores so the latest D1 rows appear immediately
        await this.fetchServerScoresHttp();
      }

      this.state = {
        ...this.state,
        isSyncing: false,
        connectionState: 'online',
        transport: this.ws?.readyState === WebSocket.OPEN ? 'websocket' : 'http',
        lastSyncedAt: new Date().toISOString(),
      };
      this.emit();
    } catch {
      this.state = {
        ...this.state,
        isSyncing: false,
        lastError: 'Sinkronisasi tertunda — akan dicoba otomatis saat koneksi pulih.',
      };
      this.emit();
    }
  }
}

export const leaderboardSyncService = new LeaderboardSyncService();
