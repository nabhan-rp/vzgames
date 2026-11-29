import type {
  CollectionCoverTheme,
  CollectionVisibility,
  FavoriteItem,
  GameCollectionRecord,
  PlayHistoryEntry,
} from '../types/games';
import { PORTAL_HOST, normalizeSlug } from './routingEngine';

export const MAX_FAVORITES = 200;
export const MAX_HISTORY_ITEMS = 100;
export const MAX_COLLECTIONS_PER_USER = 50;
export const MAX_GAMES_PER_COLLECTION = 100;

const ALLOWED_THEMES: ReadonlySet<CollectionCoverTheme> = new Set([
  'cobalt',
  'emerald',
  'amber',
  'slate',
  'rose',
  'teal',
]);

const SHARE_CODE_REGEX = /^[a-z0-9][a-z0-9-]{3,39}$/;

export function isValidShareCode(raw: string): boolean {
  return SHARE_CODE_REGEX.test((raw || '').trim().toLowerCase());
}

export function sanitizeShareCode(raw?: string): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return isValidShareCode(cleaned) ? cleaned : '';
}

function randomBase36(length: number): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generateShareCode(title?: string): string {
  const prefix = (title || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20);
  const suffix = randomBase36(6);
  const candidate = prefix && prefix.length >= 2 ? `${prefix}-${suffix}` : `vz-${suffix}`;
  return sanitizeShareCode(candidate) || `vz-${randomBase36(6)}`;
}

export function generateCollectionId(): string {
  return `col-${Date.now().toString(36)}-${randomBase36(6)}`;
}

export function generateManageToken(): string {
  return `mgt_${randomBase36(28)}`;
}

export function sanitizeCollectionTitle(raw?: string): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 72);
}

export function sanitizeCollectionDescription(raw?: string): string {
  return String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 280);
}

export function sanitizeCoverTheme(raw?: unknown): CollectionCoverTheme {
  const val = String(raw ?? 'cobalt').trim().toLowerCase() as CollectionCoverTheme;
  return ALLOWED_THEMES.has(val) ? val : 'cobalt';
}

export function sanitizeVisibility(raw?: unknown): CollectionVisibility {
  return String(raw ?? '').trim().toLowerCase() === 'public' ? 'public' : 'private';
}

export function sanitizeGameSlugsList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const slug = normalizeSlug(String(item ?? ''));
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
    if (out.length >= MAX_GAMES_PER_COLLECTION) break;
  }
  return out;
}

export function reorderCollectionSlugs(
  slugs: string[],
  fromIndex: number,
  toIndex: number
): string[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= slugs.length ||
    toIndex >= slugs.length
  ) {
    return [...slugs];
  }
  const next = [...slugs];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveCollectionSlug(
  slugs: string[],
  slug: string,
  direction: 'up' | 'down'
): string[] {
  const idx = slugs.indexOf(slug);
  if (idx === -1) return [...slugs];
  const target = direction === 'up' ? idx - 1 : idx + 1;
  return reorderCollectionSlugs(slugs, idx, target);
}

export function normalizeFavoriteItem(raw: unknown): FavoriteItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const gameSlug = normalizeSlug(String(row.gameSlug ?? row.game_slug ?? ''));
  if (!gameSlug) return null;
  const addedAt = String(row.addedAt ?? row.added_at ?? new Date().toISOString()).slice(0, 40);
  return { gameSlug, addedAt };
}

export function normalizePlayHistoryEntry(raw: unknown): PlayHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const gameSlug = normalizeSlug(String(row.gameSlug ?? row.game_slug ?? ''));
  if (!gameSlug) return null;
  const lastPlayedAt = String(
    row.lastPlayedAt ?? row.last_played_at ?? new Date().toISOString()
  ).slice(0, 40);
  const firstPlayedAt = String(
    row.firstPlayedAt ?? row.first_played_at ?? lastPlayedAt
  ).slice(0, 40);
  const rawCount = Number(row.playCount ?? row.play_count ?? 1);
  const playCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.min(99999, Math.floor(rawCount)) : 1;
  const rawScore = row.lastScore ?? row.last_score;
  const parsedScore =
    rawScore !== undefined && rawScore !== null && rawScore !== '' ? Number(rawScore) : undefined;
  const lastScore =
    parsedScore !== undefined && Number.isFinite(parsedScore)
      ? Math.max(0, Math.min(100_000_000, Math.round(parsedScore)))
      : undefined;
  const lastMetricLabel = String(row.lastMetricLabel ?? row.last_metric_label ?? '')
    .trim()
    .slice(0, 40) || undefined;

  return {
    gameSlug,
    firstPlayedAt,
    lastPlayedAt,
    playCount,
    ...(lastScore !== undefined ? { lastScore } : {}),
    ...(lastMetricLabel ? { lastMetricLabel } : {}),
  };
}

export function normalizeGameCollectionRecord(
  raw: unknown,
  options: { includeManageToken?: boolean } = {}
): GameCollectionRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const id = String(row.id ?? '').trim().slice(0, 80);
  const title = sanitizeCollectionTitle(String(row.title ?? ''));
  if (!id || !title) return null;

  let rawSlugs: unknown = row.gameSlugs ?? row.game_slugs;
  if (typeof rawSlugs === 'string') {
    try {
      rawSlugs = JSON.parse(rawSlugs);
    } catch {
      rawSlugs = [];
    }
  } else if (typeof row.game_slugs_json === 'string') {
    try {
      rawSlugs = JSON.parse(row.game_slugs_json);
    } catch {
      rawSlugs = [];
    }
  }

  const shareCode =
    sanitizeShareCode(String(row.shareCode ?? row.share_code ?? '')) || generateShareCode(title);
  const description = sanitizeCollectionDescription(String(row.description ?? ''));
  const coverTheme = sanitizeCoverTheme(row.coverTheme ?? row.cover_theme);
  const visibility = sanitizeVisibility(row.visibility);
  const gameSlugs = sanitizeGameSlugsList(rawSlugs);
  const ownerSub = String(row.ownerSub ?? row.owner_sub ?? '').trim().slice(0, 128) || undefined;
  const ownerName =
    String(row.ownerName ?? row.owner_name ?? 'Pemain VZ Games')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 64) || 'Pemain VZ Games';
  const isFavoritesSnapshot = Boolean(
    row.isFavoritesSnapshot ?? row.is_favorites_snapshot
  );
  const sourceShareCode =
    sanitizeShareCode(String(row.sourceShareCode ?? row.source_share_code ?? '')) || undefined;
  const rawClones = Number(row.cloneCount ?? row.clone_count ?? 0);
  const cloneCount =
    Number.isFinite(rawClones) && rawClones >= 0 ? Math.min(1_000_000, Math.floor(rawClones)) : 0;
  const createdAt = String(row.createdAt ?? row.created_at ?? new Date().toISOString()).slice(0, 40);
  const updatedAt = String(row.updatedAt ?? row.updated_at ?? createdAt).slice(0, 40);
  const manageToken = options.includeManageToken
    ? String(row.manageToken ?? row.manage_token ?? '').trim().slice(0, 80) || undefined
    : undefined;
  const syncedToServer =
    typeof row.syncedToServer === 'boolean' ? row.syncedToServer : undefined;

  return {
    id,
    shareCode,
    title,
    description,
    coverTheme,
    visibility,
    gameSlugs,
    ...(ownerSub ? { ownerSub } : {}),
    ownerName,
    ...(isFavoritesSnapshot ? { isFavoritesSnapshot: true } : {}),
    ...(sourceShareCode ? { sourceShareCode } : {}),
    cloneCount,
    ...(manageToken ? { manageToken } : {}),
    ...(syncedToServer !== undefined ? { syncedToServer } : {}),
    createdAt,
    updatedAt,
  };
}

/**
 * Strips private management tokens & internal owner identifiers before serving
 * a public shared collection on /api/collections/share/:code.
 */
export function toPublicSharedCollection(
  col: GameCollectionRecord | null | undefined
): Omit<GameCollectionRecord, 'manageToken' | 'ownerSub'> | null {
  if (!col || col.visibility !== 'public') return null;
  const { manageToken: _m, ownerSub: _o, ...safePublic } = col;
  return safePublic;
}

export function mergeFavoriteLists(
  local: FavoriteItem[],
  remote: FavoriteItem[]
): FavoriteItem[] {
  const bySlug = new Map<string, FavoriteItem>();
  for (const item of [...remote, ...local]) {
    const norm = normalizeFavoriteItem(item);
    if (!norm) continue;
    const prev = bySlug.get(norm.gameSlug);
    if (!prev || norm.addedAt > prev.addedAt) {
      bySlug.set(norm.gameSlug, norm);
    }
  }
  return Array.from(bySlug.values())
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, MAX_FAVORITES);
}

export function mergePlayHistoryLists(
  local: PlayHistoryEntry[],
  remote: PlayHistoryEntry[]
): PlayHistoryEntry[] {
  const bySlug = new Map<string, PlayHistoryEntry>();
  for (const item of [...remote, ...local]) {
    const norm = normalizePlayHistoryEntry(item);
    if (!norm) continue;
    const prev = bySlug.get(norm.gameSlug);
    if (!prev) {
      bySlug.set(norm.gameSlug, norm);
    } else {
      const newer = norm.lastPlayedAt >= prev.lastPlayedAt ? norm : prev;
      const older = norm.firstPlayedAt <= prev.firstPlayedAt ? norm : prev;
      bySlug.set(norm.gameSlug, {
        gameSlug: norm.gameSlug,
        firstPlayedAt: older.firstPlayedAt,
        lastPlayedAt: newer.lastPlayedAt,
        playCount: Math.max(prev.playCount, norm.playCount),
        lastScore: newer.lastScore ?? prev.lastScore ?? norm.lastScore,
        lastMetricLabel: newer.lastMetricLabel ?? prev.lastMetricLabel ?? norm.lastMetricLabel,
      });
    }
  }
  return Array.from(bySlug.values())
    .sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt))
    .slice(0, MAX_HISTORY_ITEMS);
}

export function mergeCollectionLists(
  local: GameCollectionRecord[],
  remote: GameCollectionRecord[]
): GameCollectionRecord[] {
  const byId = new Map<string, GameCollectionRecord>();
  for (const item of remote) {
    const norm = normalizeGameCollectionRecord(item, { includeManageToken: false });
    if (norm) byId.set(norm.id, { ...norm, syncedToServer: true });
  }
  for (const item of local) {
    const norm = normalizeGameCollectionRecord(item, { includeManageToken: true });
    if (!norm) continue;
    const existing = byId.get(norm.id);
    if (!existing) {
      byId.set(norm.id, norm);
    } else if (norm.updatedAt > existing.updatedAt) {
      byId.set(norm.id, { ...norm, syncedToServer: existing.syncedToServer || norm.syncedToServer });
    } else if (norm.manageToken && !existing.manageToken) {
      byId.set(norm.id, { ...existing, manageToken: norm.manageToken });
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_COLLECTIONS_PER_USER);
}

export function buildCollectionShareUrl(shareCode: string, origin?: string): string {
  const safeCode = sanitizeShareCode(shareCode);
  const base = (origin || `https://${PORTAL_HOST}`).replace(/\/+$/, '');
  return `${base}/c/${encodeURIComponent(safeCode)}`;
}
