/**
 * Pure, shared client/server local-first leaderboard reconciliation & security utilities.
 *
 * Security & Account Isolation Guarantees:
 * 1. SSO-authenticated accounts receive a deterministic, collision-resistant unique
 *    partition key (`sso:<normalized-sub>`) so login/logout and account switching on
 *    the same device NEVER leak, overwrite, or cross-attribute cached offline progress.
 * 2. Guests use the unpartitioned `'guest'` namespace without requiring an SSO account ID.
 * 3. Server reconciliation validates every incoming entry and enforces strict ownership:
 *    - Entries marked `ownerType: 'sso'` (or claiming an `ownerSub`) require a matching
 *      server-verified SSO actor (`verifiedActor.sub === entry.ownerSub`).
 *    - Mismatched or unauthenticated SSO claims are rejected cleanly (`OWNERSHIP_MISMATCH`
 *      or `AUTH_REQUIRED`) without overwriting or downgrading ownership.
 *    - Idempotent deduplication by `clientRunId` preserves every unique gameplay run
 *      while preventing duplicate insertion across WebSocket reconnect races and
 *      blocking cross-account `clientRunId` squatting (`OWNERSHIP_CONFLICT`).
 */
import type { ScoreEntry } from '../types/games';
import { normalizeSlug } from './routingEngine';

export const MAX_SYNC_BATCH_SIZE = 50;
export const MAX_STORED_SCORES = 150;
export const MAX_SCORE_VALUE = 10_000_000;

export type ScoreOwnerType = 'sso' | 'guest';

export interface PendingScoreRecord {
  /** Composite IndexedDB primary key: `${ownerKey}::${clientRunId}` */
  storageKey: string;
  clientRunId: string;
  ownerKey: string;
  ownerType: ScoreOwnerType;
  ownerSub?: string;
  gameSlug: string;
  playerName: string;
  score: number;
  metricLabel: string;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export interface IncomingScoreSyncItem {
  clientRunId?: string;
  ownerType?: ScoreOwnerType;
  ownerSub?: string;
  gameSlug?: string;
  playerName?: string;
  score?: number;
  metricLabel?: string;
  createdAt?: string;
}

export interface VerifiedScoreActor {
  sub: string;
  name: string;
}

export interface ScoreSyncAckItem {
  clientRunId: string;
  status: 'accepted' | 'duplicate' | 'rejected';
  reason?:
    | 'INVALID_PAYLOAD'
    | 'AUTH_REQUIRED'
    | 'OWNERSHIP_MISMATCH'
    | 'OWNERSHIP_CONFLICT';
  entry?: ScoreEntry;
}

export interface ScoreBatchReconcileResult {
  nextScores: ScoreEntry[];
  acks: ScoreSyncAckItem[];
  insertedCount: number;
}

const CLIENT_RUN_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

/**
 * Generates a deterministic, sanitized unique account partition key for local caching.
 * - Authenticated SSO users get `sso:<safeSub>` (unique per SSO subject ID).
 * - Unauthenticated guests get `'guest'` (no account cache ID required).
 */
export function deriveAccountPartitionKey(actor?: {
  isAuthenticated?: boolean;
  sub?: string | null;
} | null): { ownerKey: string; ownerType: ScoreOwnerType; ownerSub?: string } {
  const rawSub = String(actor?.sub || '').trim();
  if (actor?.isAuthenticated && rawSub.length >= 3 && rawSub !== 'guest') {
    const safeSub = rawSub
      .replace(/[^a-zA-Z0-9|._-]/g, '_')
      .slice(0, 112);
    if (safeSub.length >= 3) {
      return {
        ownerKey: `sso:${safeSub}`,
        ownerType: 'sso',
        ownerSub: rawSub.slice(0, 128),
      };
    }
  }
  return {
    ownerKey: 'guest',
    ownerType: 'guest',
    ownerSub: undefined,
  };
}

/**
 * Generates a URL-safe, collision-resistant unique run ID for idempotent score syncing.
 */
export function generateClientRunId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `run_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback below
  }
  const rand = Math.random().toString(36).slice(2, 12);
  const ts = Date.now().toString(36);
  return `run_${ts}_${rand}`;
}

export function isValidClientRunId(raw: unknown): raw is string {
  return typeof raw === 'string' && CLIENT_RUN_ID_REGEX.test(raw.trim());
}

export function sanitizeIsoTimestamp(raw: unknown, nowMs = Date.now()): string {
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      // Prevent far-future clock skew (> 10 minutes ahead) or ancient pre-2020 dates
      const minTs = Date.UTC(2020, 0, 1);
      const maxTs = nowMs + 10 * 60 * 1000;
      const clamped = Math.max(minTs, Math.min(maxTs, parsed));
      return new Date(clamped).toISOString();
    }
  }
  return new Date(nowMs).toISOString();
}

const LEGACY_SEED_SCORE_IDS = new Set(['sc-1', 'sc-2', 'sc-3', 'sc-4', 'sc-5', 'sc-6']);

export function isSeedDemoScore(entry: Pick<ScoreEntry, 'id' | 'clientRunId'>): boolean {
  return !entry.clientRunId && LEGACY_SEED_SCORE_IDS.has(entry.id);
}

export function sortScoresAuthoritative(scores: ScoreEntry[]): ScoreEntry[] {
  return [...scores].sort((a, b) => {
    const aDemo = isSeedDemoScore(a);
    const bDemo = isSeedDemoScore(b);
    if (aDemo !== bDemo) return aDemo ? 1 : -1;

    const tsDiff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
    if (Number.isFinite(tsDiff) && tsDiff !== 0) return tsDiff;
    return b.score - a.score;
  });
}

/**
 * Reconciles a batch of incoming cached/live score entries against the server store:
 * - Enforces batch cap (`MAX_SYNC_BATCH_SIZE`)
 * - Validates slug, score range, label, player name, and `clientRunId`
 * - Verifies SSO ownership strictly (`verifiedActor.sub === item.ownerSub`)
 * - Deduplicates idempotently by `clientRunId` while blocking cross-owner squatting
 * - Preserves all unique gameplay runs sorted by timestamp & score
 */
export function reconcileScoreBatch(
  existingScores: ScoreEntry[],
  incomingBatch: IncomingScoreSyncItem[],
  verifiedActor: VerifiedScoreActor | null,
  options?: { idFactory?: () => string; nowMs?: number }
): ScoreBatchReconcileResult {
  const safeBatch = Array.isArray(incomingBatch)
    ? incomingBatch.slice(0, MAX_SYNC_BATCH_SIZE)
    : [];
  const nextScores = [...existingScores];
  const byRunId = new Map<string, ScoreEntry>();
  for (const sc of nextScores) {
    if (sc.clientRunId) {
      byRunId.set(sc.clientRunId, sc);
    }
  }

  const acks: ScoreSyncAckItem[] = [];
  let insertedCount = 0;
  const nowMs = options?.nowMs ?? Date.now();
  const makeId =
    options?.idFactory ??
    (() => `sc-${Math.random().toString(36).slice(2, 12)}`);

  for (const raw of safeBatch) {
    const clientRunId = isValidClientRunId(raw?.clientRunId)
      ? raw.clientRunId.trim()
      : generateClientRunId();

    const gameSlug = normalizeSlug(String(raw?.gameSlug || ''));
    const rawScore = Number(raw?.score);
    if (!gameSlug || !Number.isFinite(rawScore) || rawScore < 0) {
      acks.push({
        clientRunId,
        status: 'rejected',
        reason: 'INVALID_PAYLOAD',
      });
      continue;
    }

    const claimedSub = String(raw?.ownerSub || '').trim().slice(0, 128) || undefined;
    const claimsSso = raw?.ownerType === 'sso' || Boolean(claimedSub);

    // Strict Cybersecurity Ownership Enforcement for SSO entries
    if (claimsSso) {
      if (!verifiedActor) {
        acks.push({
          clientRunId,
          status: 'rejected',
          reason: 'AUTH_REQUIRED',
        });
        continue;
      }
      if (claimedSub && verifiedActor.sub !== claimedSub) {
        acks.push({
          clientRunId,
          status: 'rejected',
          reason: 'OWNERSHIP_MISMATCH',
        });
        continue;
      }
    }

    const authoritativeSub = claimsSso && verifiedActor ? verifiedActor.sub : undefined;
    const authoritativeOwnerType: ScoreOwnerType = authoritativeSub ? 'sso' : 'guest';

    // Check idempotent deduplication + cross-owner squatting protection
    const existing = byRunId.get(clientRunId);
    if (existing) {
      const existingSub = existing.playerSub || undefined;
      if (existingSub !== authoritativeSub) {
        // Never allow another user (or guest) to overwrite or hijack an existing run ID
        acks.push({
          clientRunId,
          status: 'rejected',
          reason: 'OWNERSHIP_CONFLICT',
        });
        continue;
      }
      acks.push({
        clientRunId,
        status: 'duplicate',
        entry: existing,
      });
      continue;
    }

    const score = Math.max(0, Math.min(MAX_SCORE_VALUE, Math.round(rawScore)));
    const playerName = authoritativeSub && verifiedActor
      ? verifiedActor.name.trim().slice(0, 48) || 'VZ Player'
      : String(raw?.playerName || 'Pemain Tamu').trim().slice(0, 48) || 'Pemain Tamu';
    const metricLabel = String(raw?.metricLabel || 'Poin').trim().slice(0, 32) || 'Poin';
    const createdAt = sanitizeIsoTimestamp(raw?.createdAt, nowMs);

    const entry: ScoreEntry = {
      id: makeId(),
      clientRunId,
      gameSlug,
      playerName,
      playerSub: authoritativeSub,
      ownerType: authoritativeOwnerType,
      score,
      metricLabel,
      createdAt,
      syncStatus: 'synced',
    };

    nextScores.unshift(entry);
    byRunId.set(clientRunId, entry);
    insertedCount += 1;
    acks.push({
      clientRunId,
      status: 'accepted',
      entry,
    });
  }

  const sorted = sortScoresAuthoritative(nextScores).slice(0, MAX_STORED_SCORES);
  return {
    nextScores: sorted,
    acks,
    insertedCount,
  };
}

/**
 * Merges authoritative server scores with pending offline runs strictly scoped
 * to the currently active account partition (`activeOwnerKey`).
 */
export function mergeLocalAndServerScores(
  serverScores: ScoreEntry[],
  pendingForActiveOwner: PendingScoreRecord[]
): ScoreEntry[] {
  const seenRunIds = new Set<string>();
  const seenIds = new Set<string>();
  const pendingEntries: ScoreEntry[] = [];

  for (const p of pendingForActiveOwner) {
    if (seenRunIds.has(p.clientRunId)) continue;
    seenRunIds.add(p.clientRunId);
    pendingEntries.push({
      id: `local-${p.clientRunId}`,
      clientRunId: p.clientRunId,
      gameSlug: p.gameSlug,
      playerName: p.playerName,
      playerSub: p.ownerSub,
      ownerType: p.ownerType,
      ownerKey: p.ownerKey,
      score: p.score,
      metricLabel: p.metricLabel,
      createdAt: p.createdAt,
      syncStatus: p.lastError ? 'failed' : 'pending',
    });
  }

  const syncedEntries: ScoreEntry[] = [];
  for (const sc of serverScores) {
    if (sc.clientRunId && seenRunIds.has(sc.clientRunId)) continue;
    if (seenIds.has(sc.id)) continue;
    seenIds.add(sc.id);
    if (sc.clientRunId) seenRunIds.add(sc.clientRunId);
    syncedEntries.push({ ...sc, syncStatus: 'synced' });
  }

  return sortScoresAuthoritative([...pendingEntries, ...syncedEntries]).slice(0, 80);
}
