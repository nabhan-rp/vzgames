import type {
  GameRecord,
  GameRoutingKind,
  StandaloneAccessRequestRecord,
  StandaloneRequestStatus,
  StandaloneWhitelistEntry,
} from '../types/games';
import { normalizeSlug } from './routingEngine';

/**
 * First-party VZ Games core studio author IDs that are officially provisioned
 * with Cloudflare SSL certificates on *.game.vz.gay.
 */
export const OFFICIAL_CORE_AUTHOR_IDS = new Set<string>([
  'auth0|vz-core-studio',
  'auth0|galbay-creator',
]);

const SIMPLE_EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s"]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const STANDALONE_TICKET_ID_REGEX = /^VZS-\d{4}-[A-F0-9]{6,12}$/i;

export interface StandalonePolicyActor {
  sub?: string;
  email?: string;
  emailVerified?: boolean;
  provider?: 'auth0' | 'local-preview';
}

export interface StandalonePublishPermission {
  allowed: boolean;
  source: 'admin' | 'whitelist' | 'none';
}

export function normalizeStandaloneEmail(raw?: string): string {
  return (raw || '').trim().toLowerCase().slice(0, 160);
}

export function isValidStandaloneEmail(raw?: string): boolean {
  const email = normalizeStandaloneEmail(raw);
  return Boolean(email) && email.length <= 160 && SIMPLE_EMAIL_REGEX.test(email);
}

export function isValidStandaloneTicketId(ticketId: string): boolean {
  return STANDALONE_TICKET_ID_REGEX.test(ticketId.trim());
}

/**
 * Determines whether an authenticated actor is authorized to directly publish
 * or update a game with routingKind === 'standalone' (*.game.vz.gay).
 *
 * Security rule:
 * - Admin Owner (verified email matching ADMIN_OWNER_EMAIL; in Express also requires Auth0 provider)
 * - Whitelisted creator (verified email or matching Auth0 sub in standalone_whitelist)
 * - All other community creators are restricted to Mini-Game (/play/$slug).
 */
export function evaluateStandalonePublishPermission(
  actor: StandalonePolicyActor | null | undefined,
  adminOwnerEmail: string,
  whitelist: StandaloneWhitelistEntry[],
  options: { requireAuth0ForAdmin?: boolean } = {}
): StandalonePublishPermission {
  if (!actor) {
    return { allowed: false, source: 'none' };
  }

  const actorEmail = normalizeStandaloneEmail(actor.email);
  const actorSub = (actor.sub || '').trim();
  const normalizedAdmin = normalizeStandaloneEmail(adminOwnerEmail);
  const emailVerified = actor.emailVerified !== false;

  const isAuth0OrAllowedAdmin =
    !options.requireAuth0ForAdmin || actor.provider === 'auth0';

  if (
    isAuth0OrAllowedAdmin &&
    emailVerified &&
    normalizedAdmin &&
    actorEmail === normalizedAdmin
  ) {
    return { allowed: true, source: 'admin' };
  }

  if (whitelist.length > 0) {
    const matched = whitelist.some((entry) => {
      const entryEmail = normalizeStandaloneEmail(entry.email);
      const entrySub = (entry.userSub || '').trim();
      if (emailVerified && actorEmail && entryEmail && entryEmail === actorEmail) {
        return true;
      }
      if (actorSub && entrySub && entrySub === actorSub) {
        return true;
      }
      return false;
    });

    if (matched) {
      return { allowed: true, source: 'whitelist' };
    }
  }

  return { allowed: false, source: 'none' };
}

/**
 * Determines whether a stored game's author is approved for *.game.vz.gay standalone hosting.
 * Official VZ Core Studio games, Admin Owner games, and Whitelisted creator games remain standalone.
 * Legacy community games from non-approved creators are safely redirected to /play/$slug.
 */
export function isGameAuthorStandaloneApproved(
  game: Pick<GameRecord, 'authorId' | 'authorEmail'>,
  adminOwnerEmail: string,
  whitelist: StandaloneWhitelistEntry[]
): boolean {
  const authorId = (game.authorId || '').trim();
  const authorEmail = normalizeStandaloneEmail(game.authorEmail);
  const normalizedAdmin = normalizeStandaloneEmail(adminOwnerEmail);

  if (authorId && OFFICIAL_CORE_AUTHOR_IDS.has(authorId)) {
    return true;
  }

  if (normalizedAdmin && authorEmail && authorEmail === normalizedAdmin) {
    return true;
  }

  if (whitelist.length > 0) {
    return whitelist.some((entry) => {
      const entryEmail = normalizeStandaloneEmail(entry.email);
      const entrySub = (entry.userSub || '').trim();
      return (
        (Boolean(authorEmail) && Boolean(entryEmail) && entryEmail === authorEmail) ||
        (Boolean(authorId) && Boolean(entrySub) && entrySub === authorId)
      );
    });
  }

  return false;
}

/**
 * Applies the Standalone SSL policy to a GameRecord before returning it to clients or sitemaps.
 * Legacy community games stored as 'standalone' from unapproved creators are automatically
 * routed safely to 'mini' (/play/$slug) with legacyStandaloneRedirected = true.
 */
export function applyStandalonePolicyToGame(
  game: GameRecord,
  adminOwnerEmail: string,
  whitelist: StandaloneWhitelistEntry[]
): GameRecord {
  const approved = isGameAuthorStandaloneApproved(game, adminOwnerEmail, whitelist);
  if (game.routingKind === 'standalone' && !approved) {
    return {
      ...game,
      routingKind: 'mini',
      externalSubdomainUrl: undefined,
      standaloneApproved: false,
      legacyStandaloneRedirected: true,
    };
  }
  return {
    ...game,
    standaloneApproved: approved,
    legacyStandaloneRedirected: false,
  };
}

/**
 * Resolves effective routing kind on the client as defense-in-depth.
 */
export function resolveEffectiveRoutingKind(
  game: Pick<GameRecord, 'routingKind' | 'standaloneApproved'>
): GameRoutingKind {
  if (game.routingKind === 'standalone' && game.standaloneApproved !== false) {
    return 'standalone';
  }
  return 'mini';
}

export function normalizeStandaloneRequestRecord(
  raw: unknown
): StandaloneAccessRequestRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const ticketId = String(row.ticketId ?? row.ticket_id ?? '').trim();
  const gameSlug = normalizeSlug(String(row.gameSlug ?? row.game_slug ?? ''));
  const gameTitle = String(row.gameTitle ?? row.game_title ?? '').trim().slice(0, 80);
  const requesterName = String(row.requesterName ?? row.requester_name ?? 'VZ Creator').trim().slice(0, 80);
  const requesterEmail = normalizeStandaloneEmail(
    String(row.requesterEmail ?? row.requester_email ?? '')
  );
  const reason = String(row.reason ?? '').trim().slice(0, 2000);
  if (!ticketId || !gameSlug || !gameTitle || !requesterEmail || !reason) {
    return null;
  }

  const rawStatus = String(row.status ?? 'pending').trim().toLowerCase();
  const status: StandaloneRequestStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';

  const gameIdRaw = String(row.gameId ?? row.game_id ?? '').trim();
  const requesterSubRaw = String(row.requesterSub ?? row.requester_sub ?? '').trim();
  const cloudflareNotesRaw = String(row.cloudflareNotes ?? row.cloudflare_notes ?? '').trim().slice(0, 800);
  const adminNoteRaw = String(row.adminNote ?? row.admin_note ?? '').trim().slice(0, 500);
  const reviewedAtRaw = String(row.reviewedAt ?? row.reviewed_at ?? '').trim();

  return {
    ticketId,
    gameId: gameIdRaw || undefined,
    gameSlug,
    gameTitle,
    requesterSub: requesterSubRaw || undefined,
    requesterName: requesterName || 'VZ Creator',
    requesterEmail,
    reason,
    cloudflareNotes: cloudflareNotesRaw || undefined,
    status,
    adminNote: adminNoteRaw || undefined,
    submittedAt: String(row.submittedAt ?? row.submitted_at ?? new Date().toISOString()),
    reviewedAt: reviewedAtRaw || undefined,
  };
}

export function normalizeStandaloneWhitelistEntry(
  raw: unknown
): StandaloneWhitelistEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const email = normalizeStandaloneEmail(String(row.email ?? ''));
  if (!isValidStandaloneEmail(email)) return null;

  const userSub = String(row.userSub ?? row.user_sub ?? '').trim() || undefined;
  const note = String(row.note ?? '').trim().slice(0, 300) || undefined;
  const approvedBy = normalizeStandaloneEmail(String(row.approvedBy ?? row.approved_by ?? '')) || 'admin';
  const approvedAt = String(row.approvedAt ?? row.approved_at ?? new Date().toISOString());

  return {
    email,
    userSub,
    note,
    approvedBy,
    approvedAt,
  };
}
