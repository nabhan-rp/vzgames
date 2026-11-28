/**
 * Local-First Leaderboard Synchronization Service for VZ Games.
 *
 * Capabilities:
 * - Persists cached server leaderboard + pending offline scores in IndexedDB
 *   (`vz_games_leaderboard_v1`) with transparent automatic `localStorage` fallback.
 * - Strictly partitions pending scores per SSO account (`sso:<safeSub>`) so
 *   login/logout or switching accounts NEVER mixes, overrides, or leaks progress.
 *   Guest runs use the unauthenticated `'guest'` namespace freely.
 * - Maintains a live WebSocket connection (`/ws/leaderboard`) with exponential
 *   backoff reconnection; automatically pushes queued scores for the active
 *   account as soon as WebSocket connectivity is restored, with HTTP fallback.
 */
import type { ScoreEntry } from '../types/games';
import { normalizeScoreEntry } from './gameRecordMapper';
import {
  MAX_SYNC_BATCH_SIZE,
  deriveAccountPartitionKey,
  generateClientRunId,
  mergeLocalAndServerScores,
  type PendingScoreRecord,
  type ScoreOwnerType,
  type ScoreSyncAckItem,
} from './leaderboardReconciler';

export type LeaderboardConnectionState = 'online' | 'reconnecting' | 'offline';

export interface LeaderboardSyncState {
  scores: ScoreEntry[];
  pendingCount: number;
  connectionState: LeaderboardConnectionState;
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
      this.backend = typeof window !== 'undefined' && window.localStorage ? 'localstorage' : 'memory';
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
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectAttempt = 0;
  private flushingPromise: Promise<void> | null = null;

  private state: LeaderboardSyncState = {
    scores: [],
    pendingCount: 0,
    connectionState: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
    isSyncing: false,
    lastSyncedAt: null,
    lastError: null,
    activeOwnerKey: 'guest',
    activeOwnerType: 'guest',
    storageBackend: 'memory',
  };

  private handleOnline = () => {
    this.reconnectAttempt = 0;
    this.setConnectionState('reconnecting');
    this.connectWebSocket();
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
    this.setConnectionState('offline');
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
    const merged = mergeLocalAndServerScores(this.serverScores, this.activePending);
    this.state = {
      ...this.state,
      scores: merged,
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

  private setConnectionState(next: LeaderboardConnectionState): void {
    if (this.state.connectionState === next) return;
    this.state = {
      ...this.state,
      connectionState: next,
    };
    this.emit();
  }

  async start(seedScores: ScoreEntry[]): Promise<void> {
    if (this.serverScores.length === 0 && seedScores.length > 0) {
      this.serverScores = seedScores.map((s) => ({ ...s, syncStatus: 'synced' }));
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
    } else {
      this.setConnectionState('offline');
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

    // If the newly active account has pending offline runs and we're connected, flush them now!
    if (this.activePending.length > 0 && this.ws?.readyState === WebSocket.OPEN) {
      void this.flushPending();
    }
  }

  /**
   * Local-first score recording:
   * 1. Generates unique idempotent `clientRunId` and binds strictly to active `ownerKey`.
   * 2. Writes immediately to IndexedDB (`localStorage` fallback) so offline reloads never lose it.
   * 3. Updates UI optimistically as `pending`, then pushes over WebSocket if connected.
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
        ownerType === 'sso' && this.actor.name
          ? this.actor.name
          : input.playerName,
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

    const onlineNow =
      typeof navigator === 'undefined' ? true : navigator.onLine;
    if (onlineNow && this.ws?.readyState === WebSocket.OPEN) {
      void this.flushPending();
      return { entry: optimisticEntry, queuedOffline: false };
    }

    if (onlineNow) {
      this.connectWebSocket();
    }
    return { entry: optimisticEntry, queuedOffline: true };
  }

  /** Manual retry / Sync Now button handler (uses WebSocket first, HTTP batch fallback if WS closed). */
  async syncNow(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setConnectionState('offline');
      return false;
    }
    if (this.ws?.readyState === WebSocket.OPEN) {
      await this.flushPending();
      return this.activePending.length === 0;
    }
    this.connectWebSocket();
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
  }

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws/leaderboard`;
  }

  private connectWebSocket(): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (navigator.onLine === false) {
      this.setConnectionState('offline');
      return;
    }
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.clearTimers();
    this.setConnectionState('reconnecting');

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.reconnectAttempt = 0;
        this.setConnectionState('online');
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
          this.setConnectionState('offline');
          return;
        }
        this.setConnectionState('reconnecting');
        this.scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose will handle backoff scheduling
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || (typeof navigator !== 'undefined' && !navigator.onLine)) {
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
          // Drop permanently invalid/conflicting payload so it does not loop forever
          keysToDelete.push(storageKey);
        } else {
          // AUTH_REQUIRED / OWNERSHIP_MISMATCH: keep safely partitioned in its own ownerKey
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
      } catch {
        this.state = {
          ...this.state,
          isSyncing: false,
          lastError: 'Gagal mengirim skor via WebSocket. Coba sinkronkan ulang.',
        };
        this.emit();
      }
    })().finally(() => {
      this.flushingPromise = null;
    });

    return this.flushingPromise;
  }

  private async flushPendingViaHttpFallback(): Promise<void> {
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

      const res = await fetch('/api/scores/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          entries: pending.slice(0, MAX_SYNC_BATCH_SIZE).map((p) => ({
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

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        acks?: ScoreSyncAckItem[];
        scores?: unknown[];
      };
      await this.applySyncAcks(Array.isArray(data.acks) ? data.acks : [], ownerKey);
      if (Array.isArray(data.scores)) {
        const normalized = data.scores
          .map((e) => normalizeScoreEntry(e))
          .filter((e): e is ScoreEntry => e !== null);
        if (normalized.length > 0) {
          this.serverScores = normalized;
          await this.storage.saveCachedScores(normalized);
        }
      }
      this.state = {
        ...this.state,
        isSyncing: false,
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
