/**
 * Unified Cloudflare Worker for VZ Games:
 * - Dashboard & In-Portal Mini-Games: https://games.vz.gay
 * - Isolated Individual Standalone Games: https://<slug>.game.vz.gay
 *
 * Uses Cloudflare Static Assets ([assets]), D1 (GAMES_DB), KV (GAMES_KV),
 * R2 (GAMES_R2), and Auth0 SSO verification (accounts.vz.gay/userinfo).
 */

import {
  ALLOWED_BUILTIN_KEYS,
  ALLOWED_CATEGORIES,
  ALLOWED_THEMES,
  normalizeAudiences,
  normalizeGameRecord,
  normalizeScoreEntry,
} from '../src/utils/gameRecordMapper';
import type {
  AbuseReportPayload,
  AbuseReportRecord,
  BuiltinGameKey,
  FavoriteItem,
  GameCollectionRecord,
  GameRecord,
  PlayHistoryEntry,
  StandaloneAccessRequestRecord,
  StandaloneWhitelistEntry,
} from '../src/types/games';
import {
  isValidTicketId,
  parseRecipientList,
  resolveSenderConfig,
  sendBrevoAbuseEmails,
  sendBrevoStandaloneDecisionEmail,
  sendBrevoStandaloneRequestEmails,
} from '../src/utils/brevoAbuseMailer';
import {
  applyStandalonePolicyToGame,
  evaluateStandalonePublishPermission,
  isGameAuthorStandaloneApproved,
  isValidStandaloneEmail,
  isValidStandaloneTicketId,
  normalizeStandaloneEmail,
  normalizeStandaloneRequestRecord,
  normalizeStandaloneWhitelistEntry,
} from '../src/utils/standalonePolicy';
import {
  MAX_COLLECTIONS_PER_USER,
  MAX_FAVORITES,
  MAX_HISTORY_ITEMS,
  generateCollectionId,
  generateManageToken,
  generateShareCode,
  isValidShareCode,
  normalizeFavoriteItem,
  normalizeGameCollectionRecord,
  normalizePlayHistoryEntry,
  sanitizeCollectionDescription,
  sanitizeCollectionTitle,
  sanitizeCoverTheme,
  sanitizeGameSlugsList,
  sanitizeShareCode,
  sanitizeVisibility,
  toPublicSharedCollection,
} from '../src/utils/userLibraryPolicy';
import {
  MAX_GAME_BUNDLE_BYTES,
  buildSandboxedGameDocument,
  normalizeSlug,
  resolveIncomingHost,
  sanitizeSafeUrl,
  validateGameSlug,
} from '../src/utils/routingEngine';
import {
  ALLOWED_MULTIPLAYER_GAMES,
  MultiplayerRoomManager,
  normalizeRoomCode,
  validateHostCreationAuth,
  type MultiplayerGameType,
  type RoomRecord,
  type RoomSeat,
} from '../src/utils/multiplayerEngine';
import {
  TRANSLATE_FALLBACK_MODEL_NAME,
  TRANSLATE_MODEL_NAME,
  TTS_FALLBACK_MODEL_NAME,
  TTS_MODEL_NAME,
  TtsProviderHealthTracker,
  VOICEOVER_TTS_PROFILES,
  buildAzureSsml,
  buildI18nCacheHash,
  buildProviderTtsCacheHash,
  ensurePlayableWavBytes,
  getConfiguredTtsProviders,
  getGeminiVoiceName,
  isUsableSecretValue,
  isValidAzureRegion,
  isValidWavBuffer,
  sanitizeTranslatedOutput,
  validateTranslateBatchRequest,
  validateTtsRequest,
  type ActiveTtsProviderId,
} from '../src/utils/voiceoverTtsPolicy';
import {
  BUILTIN_GAME_BY_SLUG,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtmlDocument,
  resolveLlmsDocumentKind,
  type SitemapExtraGameEntry,
} from '../src/utils/seoManager';

const workerTtsHealthTracker = new TtsProviderHealthTracker(60_000);

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface KVNamespace {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

interface R2ObjectBody {
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: string | ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<void>;
  delete(key: string): Promise<void>;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface DurableObjectId {
  toString(): string;
}

interface DurableObjectStub {
  fetch(request: Request): Promise<Response>;
}

interface DurableObjectNamespace {
  idFromName(name: string): DurableObjectId;
  get(id: DurableObjectId): DurableObjectStub;
}

interface DurableObjectStorage {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<boolean>;
}

interface DurableObjectState {
  storage: DurableObjectStorage;
  blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
  GAMES_DB?: D1Database;
  GAMES_KV?: KVNamespace;
  GAMES_R2?: R2Bucket;
  GAME_ROOMS?: DurableObjectNamespace;
  APP_DOMAIN?: string;
  GAME_WILDCARD_DOMAIN?: string;
  AUTH0_DOMAIN?: string;
  ADMIN_OWNER_EMAIL?: string;
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME?: string;
  BREVO_MODERATION_RECIPIENTS?: string;
  GEMINI_API_KEY?: string;
  AZURE_SPEECH_KEY?: string;
  AZURE_SPEECH_REGION?: string;
  GOOGLE_SITE_VERIFICATION?: string;
}

interface VerifiedAuthUser {
  sub: string;
  name: string;
  email: string;
  emailVerified?: boolean;
}

const PUBLIC_CORS_ORIGINS = new Set([
  'https://games.vz.gay',
  'https://play.vz.gay',
]);

const TEXT_ENCODER = new TextEncoder();

function buildPublicCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  if (PUBLIC_CORS_ORIGINS.has(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
  }
  return {};
}

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function utf8ByteLength(input: string): number {
  return TEXT_ENCODER.encode(input).byteLength;
}

function getAdminOwnerEmail(env: WorkerEnv): string {
  return (env.ADMIN_OWNER_EMAIL || 'nabhanraflipratama.id@gmail.com').trim().toLowerCase();
}

function isAdminUser(user: VerifiedAuthUser | null, env: WorkerEnv): boolean {
  if (!user) return false;
  return user.emailVerified !== false && user.email === getAdminOwnerEmail(env);
}

function canManageRow(
  row: Record<string, unknown>,
  user: VerifiedAuthUser,
  env: WorkerEnv
): boolean {
  if (row.builtin_key) return false;
  if (isAdminUser(user, env)) return true;
  if (typeof row.author_id === 'string' && row.author_id === user.sub) return true;
  if (
    typeof row.author_email === 'string' &&
    row.author_email &&
    user.email &&
    user.emailVerified !== false &&
    row.author_email.trim().toLowerCase() === user.email
  ) {
    return true;
  }
  return false;
}

async function verifyAuth0TokenString(
  rawToken: string,
  auth0Domain: string
): Promise<VerifiedAuthUser | null> {
  const token = rawToken.trim();
  if (!token) return null;

  try {
    const res = await fetch(`https://${auth0Domain}/userinfo`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (!res.ok) return null;

    const info = (await res.json()) as {
      sub?: string;
      name?: string;
      nickname?: string;
      email?: string;
      email_verified?: boolean;
    };
    if (!info.sub) return null;
    return {
      sub: info.sub,
      name: info.name || info.nickname || 'VZ Creator',
      email: (info.email || '').trim().toLowerCase(),
      emailVerified: info.email_verified,
    };
  } catch {
    return null;
  }
}

async function verifyAuth0Bearer(request: Request, auth0Domain: string): Promise<VerifiedAuthUser | null> {
  const auth = request.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  return verifyAuth0TokenString(auth.slice(7), auth0Domain);
}

async function hydrateR2SourceIfNeeded(
  row: Record<string, unknown>,
  env: WorkerEnv
): Promise<Record<string, unknown>> {
  const r2Key = typeof row.r2_bundle_key === 'string' ? row.r2_bundle_key : '';
  const hasInline = Boolean(row.source_html || row.source_js);
  if (!r2Key || hasInline || !env.GAMES_R2) return row;

  try {
    const obj = await env.GAMES_R2.get(r2Key);
    if (!obj) return row;
    const parsed = JSON.parse(await obj.text()) as { html?: string; css?: string; js?: string };
    return {
      ...row,
      source_html: typeof parsed.html === 'string' ? parsed.html : row.source_html,
      source_css: typeof parsed.css === 'string' ? parsed.css : row.source_css,
      source_js: typeof parsed.js === 'string' ? parsed.js : row.source_js,
    };
  } catch {
    return row;
  }
}

async function ensureStandaloneTables(db: D1Database): Promise<void> {
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS standalone_requests (
          ticket_id TEXT PRIMARY KEY,
          game_id TEXT DEFAULT NULL,
          game_slug TEXT NOT NULL,
          game_title TEXT NOT NULL,
          requester_sub TEXT DEFAULT NULL,
          requester_name TEXT NOT NULL,
          requester_email TEXT NOT NULL,
          reason TEXT NOT NULL,
          cloudflare_notes TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
          admin_note TEXT NOT NULL DEFAULT '',
          submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          reviewed_at TEXT DEFAULT NULL
        )`
      )
      .run();
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS standalone_whitelist (
          email TEXT PRIMARY KEY,
          user_sub TEXT DEFAULT NULL,
          note TEXT NOT NULL DEFAULT '',
          approved_by TEXT NOT NULL,
          approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`
      )
      .run();
  } catch {
    // Ignore if tables already exist or D1 is read-only
  }
}

async function loadStandaloneWhitelist(env: WorkerEnv): Promise<StandaloneWhitelistEntry[]> {
  if (!env.GAMES_DB) return [];
  try {
    const res = await env.GAMES_DB.prepare(
      'SELECT email, user_sub, note, approved_by, approved_at FROM standalone_whitelist ORDER BY approved_at DESC LIMIT 300'
    ).all<Record<string, unknown>>();
    return res.results
      .map((row) => normalizeStandaloneWhitelistEntry(row))
      .filter((entry): entry is StandaloneWhitelistEntry => entry !== null);
  } catch {
    return [];
  }
}

function sanitizePublicWorkerGame(
  row: Record<string, unknown>,
  env: WorkerEnv,
  whitelist: StandaloneWhitelistEntry[]
): GameRecord | null {
  const normalized = normalizeGameRecord(row, { includePrivateEmail: true });
  if (!normalized) return null;
  const enforced = applyStandalonePolicyToGame(normalized, getAdminOwnerEmail(env), whitelist);
  return { ...enforced, authorEmail: '' };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const hostContext = resolveIncomingHost(url.hostname, url.searchParams.get('host'));
    const auth0Domain = env.AUTH0_DOMAIN || 'accounts.vz.gay';

    // Handle CORS preflight strictly for public read endpoints
    if (
      request.method === 'OPTIONS' &&
      (url.pathname === '/api/games' ||
        url.pathname === '/api/scores' ||
        url.pathname === '/api/scores/sync' ||
        url.pathname === '/api/health')
    ) {
      return new Response(null, { status: 204, headers: buildPublicCorsHeaders(request) });
    }

    // 1. SEO & AI Crawler Discovery endpoints (robots.txt, llms.txt, llms-full.txt, llvm.txt aliases)
    if (url.pathname === '/robots.txt') {
      const portalDomain = env.APP_DOMAIN || 'games.vz.gay';
      return new Response(buildRobotsTxt(portalDomain), {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Robots-Tag': 'index, follow',
        },
      });
    }

    const llmsKind = resolveLlmsDocumentKind(url.pathname);
    if (llmsKind && (request.method === 'GET' || request.method === 'HEAD')) {
      const portalDomain = env.APP_DOMAIN || 'games.vz.gay';
      const markdown =
        llmsKind === 'llms-full' ? buildLlmsFullTxt(portalDomain) : buildLlmsTxt(portalDomain);
      return new Response(request.method === 'HEAD' ? null : markdown, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Robots-Tag': 'index, follow',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // 1b. Strict Admin-Only Cloudflare Stack Status (Auth0 verified owner email only)
    if (url.pathname === '/api/admin/stack-status' && request.method === 'GET') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) {
        return json({ error: 'Forbidden' }, 403);
      }
      return json({
        verifiedAdmin: verified!.email,
        runtime: 'cloudflare-workers',
        auth0Domain,
        portalDomain: env.APP_DOMAIN || 'games.vz.gay',
        wildcardDomain: env.GAME_WILDCARD_DOMAIN || 'game.vz.gay',
        brevoConfigured: Boolean((env.BREVO_API_KEY || '').trim()),
      });
    }

    // 1c. Strict Admin-Only Abuse Reports Inbox (GET list & DELETE ticket from D1)
    if (url.pathname === '/api/admin/abuse-reports' && request.method === 'GET') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) {
        return json({ error: 'Forbidden' }, 403);
      }

      const sender = resolveSenderConfig({
        senderEmail: env.BREVO_SENDER_EMAIL,
        senderName: env.BREVO_SENDER_NAME,
      });
      const moderationRecipients = parseRecipientList(env.BREVO_MODERATION_RECIPIENTS);
      const brevoConfigured = Boolean((env.BREVO_API_KEY || '').trim());

      if (!env.GAMES_DB) {
        return json({
          reports: [],
          total: 0,
          verifiedAdmin: verified!.email,
          brevoConfigured,
          senderEmail: sender.email,
          moderationRecipients,
          source: 'no-d1',
        });
      }

      try {
        const rows = await env.GAMES_DB.prepare(
          'SELECT ticket_id, category, target_url, reporter_email, details, submitted_at FROM abuse_reports ORDER BY submitted_at DESC LIMIT 200'
        ).all<Record<string, unknown>>();

        const allowedCategories = new Set<AbuseReportPayload['category']>([
          'gay_rights',
          'li_phishing_spam',
          'dmca_copyright',
          'pdp_privacy',
          'malicious_code',
        ]);

        const reports: AbuseReportRecord[] = rows.results
          .map((row) => {
            const ticketId = String(row.ticket_id || '').trim();
            const rawCat = String(row.category || '') as AbuseReportPayload['category'];
            if (!ticketId) return null;
            return {
              ticketId,
              category: allowedCategories.has(rawCat) ? rawCat : 'gay_rights',
              targetUrl: sanitizeSafeUrl(String(row.target_url || '')) || String(row.target_url || ''),
              reporterEmail: String(row.reporter_email || ''),
              details: String(row.details || ''),
              submittedAt: String(row.submitted_at || ''),
            };
          })
          .filter((item): item is AbuseReportRecord => item !== null);

        return json({
          reports,
          total: reports.length,
          verifiedAdmin: verified!.email,
          brevoConfigured,
          senderEmail: sender.email,
          moderationRecipients,
          source: 'd1',
        });
      } catch {
        return json({ error: 'Gagal membaca tabel abuse_reports dari D1.' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/admin/abuse-reports/') && request.method === 'DELETE') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) {
        return json({ error: 'Forbidden' }, 403);
      }

      const ticketId = decodeURIComponent(
        url.pathname.slice('/api/admin/abuse-reports/'.length)
      ).trim();
      if (!isValidTicketId(ticketId)) {
        return json({ error: 'Format nomor tiket tidak valid.' }, 400);
      }
      if (!env.GAMES_DB) {
        return json({ error: 'D1 binding GAMES_DB tidak tersedia.' }, 503);
      }

      try {
        await env.GAMES_DB.prepare('DELETE FROM abuse_reports WHERE ticket_id = ?')
          .bind(ticketId)
          .run();
        return json({ ok: true, deletedTicketId: ticketId });
      } catch {
        return json({ error: 'Gagal menghapus tiket laporan dari D1.' }, 500);
      }
    }

    // 1d. Standalone URL Access Policy, Creator Requests & Admin Whitelist API
    if (url.pathname === '/api/standalone-access' && request.method === 'GET') {
      const user = await verifyAuth0Bearer(request, auth0Domain);
      if (!user) {
        return json({ canPublishStandalone: false, source: 'none', myRequests: [] });
      }
      const whitelist = await loadStandaloneWhitelist(env);
      const perm = evaluateStandalonePublishPermission(user, getAdminOwnerEmail(env), whitelist);
      let myRequests: StandaloneAccessRequestRecord[] = [];
      if (env.GAMES_DB) {
        try {
          await ensureStandaloneTables(env.GAMES_DB);
          const rows = await env.GAMES_DB.prepare(
            'SELECT * FROM standalone_requests WHERE requester_sub = ? OR LOWER(requester_email) = ? ORDER BY submitted_at DESC LIMIT 50'
          )
            .bind(user.sub, normalizeStandaloneEmail(user.email))
            .all<Record<string, unknown>>();
          myRequests = rows.results
            .map((r) => normalizeStandaloneRequestRecord(r))
            .filter((r): r is StandaloneAccessRequestRecord => r !== null);
        } catch {
          myRequests = [];
        }
      }
      return json({
        canPublishStandalone: perm.allowed,
        source: perm.source,
        myRequests,
      });
    }

    if (url.pathname === '/api/standalone-requests' && request.method === 'POST') {
      const user = await verifyAuth0Bearer(request, auth0Domain);
      if (!user) {
        return json(
          { error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu untuk mengajukan akses Standalone URL.' },
          401
        );
      }

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const gameTitle = String(body.gameTitle || '').trim().slice(0, 80);
      const slugCheck = validateGameSlug(String(body.gameSlug || gameTitle));
      const requesterName = String(body.requesterName || user.name || 'VZ Creator').trim().slice(0, 80);
      const requesterEmail = normalizeStandaloneEmail(String(body.requesterEmail || user.email || ''));
      const reason = String(body.reason || '').trim();
      const cloudflareNotes = String(body.cloudflareNotes || '').trim().slice(0, 800);
      const gameId = String(body.gameId || '').trim().slice(0, 64) || undefined;

      if (gameTitle.length < 2) {
        return json({ error: 'Judul game minimal 2 karakter.' }, 400);
      }
      if (!slugCheck.valid) {
        return json({ error: slugCheck.errorId || 'Slug subdomain tidak valid.' }, 400);
      }
      if (!isValidStandaloneEmail(requesterEmail)) {
        return json({ error: 'Alamat email pemohon tidak valid.' }, 400);
      }
      if (reason.length < 20) {
        return json({ error: 'Jelaskan alasan kebutuhan subdomain mandiri minimal 20 karakter.' }, 400);
      }

      const ticketId = `VZS-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const submittedAt = new Date().toISOString();
      const record: StandaloneAccessRequestRecord = {
        ticketId,
        gameId,
        gameSlug: slugCheck.normalized,
        gameTitle,
        requesterSub: user.sub,
        requesterName: requesterName || user.name || 'VZ Creator',
        requesterEmail,
        reason: reason.slice(0, 2000),
        cloudflareNotes: cloudflareNotes || undefined,
        status: 'pending',
        submittedAt,
      };

      if (env.GAMES_DB) {
        await ensureStandaloneTables(env.GAMES_DB);
        await env.GAMES_DB.prepare(
          `INSERT INTO standalone_requests (
            ticket_id, game_id, game_slug, game_title, requester_sub, requester_name, requester_email,
            reason, cloudflare_notes, status, admin_note, submitted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', ?)`
        )
          .bind(
            ticketId,
            gameId || null,
            record.gameSlug,
            record.gameTitle,
            user.sub,
            record.requesterName,
            record.requesterEmail,
            record.reason,
            cloudflareNotes,
            submittedAt
          )
          .run();
      }

      const emailDelivery = await sendBrevoStandaloneRequestEmails(record, {
        apiKey: env.BREVO_API_KEY,
        senderEmail: env.BREVO_SENDER_EMAIL,
        senderName: env.BREVO_SENDER_NAME,
        moderationRecipients: env.BREVO_MODERATION_RECIPIENTS,
        adminOwnerEmail: getAdminOwnerEmail(env),
        portalDomain: env.APP_DOMAIN || 'games.vz.gay',
      });

      return json({ ok: true, request: record, emailDelivery }, 201);
    }

    if (url.pathname === '/api/admin/standalone-requests' && request.method === 'GET') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Unauthorized' }, 401);
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) return json({ error: 'Forbidden' }, 403);

      const brevoConfigured = Boolean((env.BREVO_API_KEY || '').trim());
      if (!env.GAMES_DB) {
        return json({
          requests: [],
          whitelist: [],
          total: 0,
          pendingCount: 0,
          verifiedAdmin: verified!.email,
          brevoConfigured,
          source: 'no-d1',
        });
      }

      try {
        await ensureStandaloneTables(env.GAMES_DB);
        const reqRows = await env.GAMES_DB.prepare(
          'SELECT * FROM standalone_requests ORDER BY submitted_at DESC LIMIT 200'
        ).all<Record<string, unknown>>();
        const requests = reqRows.results
          .map((r) => normalizeStandaloneRequestRecord(r))
          .filter((r): r is StandaloneAccessRequestRecord => r !== null);
        const whitelist = await loadStandaloneWhitelist(env);
        const pendingCount = requests.filter((r) => r.status === 'pending').length;

        return json({
          requests,
          whitelist,
          total: requests.length,
          pendingCount,
          verifiedAdmin: verified!.email,
          brevoConfigured,
          source: 'd1',
        });
      } catch {
        return json({ error: 'Gagal membaca permintaan Standalone dari D1.' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/admin/standalone-requests/') && request.method === 'PATCH') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Unauthorized' }, 401);
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) return json({ error: 'Forbidden' }, 403);
      if (!env.GAMES_DB) return json({ error: 'D1 binding GAMES_DB tidak tersedia.' }, 503);

      const ticketId = decodeURIComponent(
        url.pathname.slice('/api/admin/standalone-requests/'.length)
      ).trim();
      if (!isValidStandaloneTicketId(ticketId)) {
        return json({ error: 'Format nomor tiket permintaan tidak valid.' }, 400);
      }

      await ensureStandaloneTables(env.GAMES_DB);
      const existingRow = await env.GAMES_DB.prepare(
        'SELECT * FROM standalone_requests WHERE ticket_id = ? LIMIT 1'
      )
        .bind(ticketId)
        .first<Record<string, unknown>>();
      const existing = normalizeStandaloneRequestRecord(existingRow);
      if (!existing) return json({ error: 'Tiket permintaan tidak ditemukan.' }, 404);

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const decision = String(body.decision || '').trim().toLowerCase();
      if (decision !== 'approved' && decision !== 'rejected') {
        return json({ error: 'Keputusan harus berupa approved atau rejected.' }, 400);
      }

      const adminNote = String(body.adminNote || '').trim().slice(0, 500);
      const promoteGame = Boolean(body.promoteGame);
      const now = new Date().toISOString();

      await env.GAMES_DB.prepare(
        'UPDATE standalone_requests SET status = ?, admin_note = ?, reviewed_at = ? WHERE ticket_id = ?'
      )
        .bind(decision, adminNote, now, ticketId)
        .run();

      const updated: StandaloneAccessRequestRecord = {
        ...existing,
        status: decision,
        adminNote: adminNote || undefined,
        reviewedAt: now,
      };

      let promotedGameSlug: string | null = null;
      if (decision === 'approved') {
        const targetEmail = normalizeStandaloneEmail(updated.requesterEmail);
        const wlNote =
          adminNote || `Disetujui via tiket ${ticketId} (${updated.gameSlug}.game.vz.gay)`;
        await env.GAMES_DB.prepare(
          `INSERT INTO standalone_whitelist (email, user_sub, note, approved_by, approved_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(email) DO UPDATE SET user_sub = excluded.user_sub, note = excluded.note, approved_by = excluded.approved_by, approved_at = excluded.approved_at`
        )
          .bind(targetEmail, updated.requesterSub || null, wlNote, verified!.email, now)
          .run();

        if (promoteGame) {
          const targetGame = updated.gameId
            ? await env.GAMES_DB.prepare(
                'SELECT id, slug FROM games WHERE (id = ? OR slug = ?) AND builtin_key IS NULL LIMIT 1'
              )
                .bind(updated.gameId, updated.gameSlug)
                .first<{ id: string; slug: string }>()
            : await env.GAMES_DB.prepare(
                'SELECT id, slug FROM games WHERE slug = ? AND builtin_key IS NULL LIMIT 1'
              )
                .bind(updated.gameSlug)
                .first<{ id: string; slug: string }>();

          if (targetGame) {
            await env.GAMES_DB.prepare(
              "UPDATE games SET routing_kind = 'standalone', updated_at = ? WHERE id = ?"
            )
              .bind(now, targetGame.id)
              .run();
            if (env.GAMES_KV) {
              await env.GAMES_KV.put(
                `host:${targetGame.slug}`,
                JSON.stringify({ id: targetGame.id, slug: targetGame.slug })
              );
            }
            promotedGameSlug = targetGame.slug;
          }
        }
      }

      const whitelist = await loadStandaloneWhitelist(env);
      const emailNotified = await sendBrevoStandaloneDecisionEmail(updated, {
        apiKey: env.BREVO_API_KEY,
        senderEmail: env.BREVO_SENDER_EMAIL,
        senderName: env.BREVO_SENDER_NAME,
        portalDomain: env.APP_DOMAIN || 'games.vz.gay',
      });

      return json({ ok: true, request: updated, whitelist, promotedGameSlug, emailNotified });
    }

    if (url.pathname.startsWith('/api/admin/standalone-requests/') && request.method === 'DELETE') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Unauthorized' }, 401);
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) return json({ error: 'Forbidden' }, 403);
      if (!env.GAMES_DB) return json({ error: 'D1 binding GAMES_DB tidak tersedia.' }, 503);

      const ticketId = decodeURIComponent(
        url.pathname.slice('/api/admin/standalone-requests/'.length)
      ).trim();
      if (!isValidStandaloneTicketId(ticketId)) {
        return json({ error: 'Format nomor tiket permintaan tidak valid.' }, 400);
      }

      await ensureStandaloneTables(env.GAMES_DB);
      await env.GAMES_DB.prepare('DELETE FROM standalone_requests WHERE ticket_id = ?')
        .bind(ticketId)
        .run();
      return json({ ok: true, deletedTicketId: ticketId });
    }

    if (url.pathname === '/api/admin/standalone-whitelist' && request.method === 'POST') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Unauthorized' }, 401);
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) return json({ error: 'Forbidden' }, 403);
      if (!env.GAMES_DB) return json({ error: 'D1 binding GAMES_DB tidak tersedia.' }, 503);

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const email = normalizeStandaloneEmail(String(body.email || ''));
      const note = String(body.note || '').trim().slice(0, 300);
      if (!isValidStandaloneEmail(email)) {
        return json({ error: 'Alamat email kreator tidak valid.' }, 400);
      }

      const now = new Date().toISOString();
      await ensureStandaloneTables(env.GAMES_DB);
      await env.GAMES_DB.prepare(
        `INSERT INTO standalone_whitelist (email, user_sub, note, approved_by, approved_at)
         VALUES (?, NULL, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET note = excluded.note, approved_by = excluded.approved_by, approved_at = excluded.approved_at`
      )
        .bind(email, note, verified!.email, now)
        .run();

      const whitelist = await loadStandaloneWhitelist(env);
      return json(
        {
          ok: true,
          entry: { email, note: note || undefined, approvedBy: verified!.email, approvedAt: now },
          whitelist,
        },
        201
      );
    }

    if (url.pathname.startsWith('/api/admin/standalone-whitelist/') && request.method === 'DELETE') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Unauthorized' }, 401);
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      if (!isAdminUser(verified, env)) return json({ error: 'Forbidden' }, 403);
      if (!env.GAMES_DB) return json({ error: 'D1 binding GAMES_DB tidak tersedia.' }, 503);

      const email = normalizeStandaloneEmail(
        decodeURIComponent(url.pathname.slice('/api/admin/standalone-whitelist/'.length))
      );
      if (!isValidStandaloneEmail(email)) {
        return json({ error: 'Alamat email whitelist tidak valid.' }, 400);
      }

      await ensureStandaloneTables(env.GAMES_DB);
      await env.GAMES_DB.prepare('DELETE FROM standalone_whitelist WHERE LOWER(email) = ?')
        .bind(email)
        .run();
      const whitelist = await loadStandaloneWhitelist(env);
      return json({ ok: true, removedEmail: email, whitelist });
    }

    if (url.pathname === '/sitemap.xml') {
      const portalDomain = env.APP_DOMAIN || 'games.vz.gay';
      const wildcardDomain = env.GAME_WILDCARD_DOMAIN || 'game.vz.gay';
      const extraGames: SitemapExtraGameEntry[] = [];
      if (env.GAMES_DB) {
        try {
          const whitelist = await loadStandaloneWhitelist(env);
          const rows = await env.GAMES_DB.prepare(
            "SELECT slug, routing_kind, author_id, author_email, updated_at FROM games WHERE status = 'published' ORDER BY updated_at DESC LIMIT 200"
          ).all<{
            slug: string;
            routing_kind: string;
            author_id: string;
            author_email: string;
            updated_at?: string;
          }>();
          for (const row of rows.results) {
            const approved = isGameAuthorStandaloneApproved(
              { authorId: row.author_id || '', authorEmail: row.author_email || '' },
              getAdminOwnerEmail(env),
              whitelist
            );
            extraGames.push({
              slug: row.slug,
              routingKind: row.routing_kind === 'standalone' ? 'standalone' : 'mini',
              standaloneApproved: approved,
              updatedAt: row.updated_at,
            });
          }
        } catch {
          // Use baseline URLs if D1 not yet initialized
        }
      }
      const xml = buildSitemapXml({
        portalDomain,
        wildcardDomain,
        extraGames,
      });
      return new Response(xml, {
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=600',
          'X-Robots-Tag': 'index, follow',
        },
      });
    }

    // 2. Standalone *.game.vz.gay Sub-Subdomain Runtime (Isolated Origin + Strict CSP + SEO Metadata)
    if (hostContext.mode === 'standalone_game' && hostContext.gameSlug && !url.pathname.startsWith('/api/')) {
      const slug = normalizeSlug(hostContext.gameSlug);
      const wildcardDomain = env.GAME_WILDCARD_DOMAIN || 'game.vz.gay';
      if (env.GAMES_DB) {
        try {
          const whitelist = await loadStandaloneWhitelist(env);
          const row = await env.GAMES_DB.prepare(
            "SELECT slug, title, subtitle, description, category, author_id, author_name, author_email, external_subdomain_url, r2_bundle_key, source_html, source_css, source_js, status FROM games WHERE slug = ? AND routing_kind = 'standalone' AND status != 'draft' LIMIT 1"
          )
            .bind(slug)
            .first<{
              slug: string;
              title: string;
              subtitle?: string;
              description?: string;
              category?: string;
              author_id: string;
              author_name?: string;
              author_email: string;
              external_subdomain_url: string | null;
              r2_bundle_key: string | null;
              source_html: string | null;
              source_css: string | null;
              source_js: string | null;
              status: string;
            }>();

          if (row) {
            const approved = isGameAuthorStandaloneApproved(
              { authorId: row.author_id || '', authorEmail: row.author_email || '' },
              getAdminOwnerEmail(env),
              whitelist
            );
            if (!approved) {
              const portalHost = env.APP_DOMAIN || 'games.vz.gay';
              return Response.redirect(`https://${portalHost}/play/${encodeURIComponent(row.slug)}`, 302);
            }

            let html = row.source_html || '';
            let css = row.source_css || '';
            let js = row.source_js || '';

            if (row.r2_bundle_key && env.GAMES_R2) {
              try {
                const obj = await env.GAMES_R2.get(row.r2_bundle_key);
                if (obj) {
                  const parsed = JSON.parse(await obj.text()) as { html?: string; css?: string; js?: string };
                  html = parsed.html || html;
                  css = parsed.css || css;
                  js = parsed.js || js;
                }
              } catch {
                // Keep D1 source fallback if R2 bundle is malformed
              }
            }

            if (html || js) {
              const canonicalStandaloneUrl = `https://${row.slug}.${wildcardDomain}/`;
              const doc = buildSandboxedGameDocument({
                title: row.title,
                description: row.description || row.subtitle,
                canonicalUrl: canonicalStandaloneUrl,
                authorName: row.author_name || 'VZ Creator',
                category: row.category || 'arcade',
                googleSiteVerification: env.GOOGLE_SITE_VERIFICATION,
                html,
                css,
                js,
              });
              return new Response(doc, {
                headers: {
                  'Content-Type': 'text/html; charset=utf-8',
                  'X-Content-Type-Options': 'nosniff',
                  'X-Robots-Tag': 'index, follow, max-image-preview:large',
                  'Referrer-Policy': 'no-referrer',
                  'Content-Security-Policy':
                    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors 'self' https://games.vz.gay https://play.vz.gay;",
                },
              });
            }
          }
        } catch {
          // Fall through safely to SPA view
        }
      }
    }

    // 2b. Cloudflare Durable Objects Multiplayer WebSocket Upgrade (/ws/multiplayer?room=CODE)
    if (url.pathname === '/ws/multiplayer') {
      if (!env.GAME_ROOMS) {
        return json(
          { error: 'Cloudflare Durable Object binding GAME_ROOMS belum tersedia.' },
          503
        );
      }
      const roomKey = normalizeRoomCode(url.searchParams.get('room') || '') || 'GLOBAL_ARENA';
      const doId = env.GAME_ROOMS.idFromName(roomKey);
      const stub = env.GAME_ROOMS.get(doId);
      return stub.fetch(request);
    }

    // 3. Health & Public Catalog API Routes
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json(
        {
          ok: true,
          service: 'vzgames',
          portalHost: env.APP_DOMAIN || 'games.vz.gay',
          wildcardHost: `*.${env.GAME_WILDCARD_DOMAIN || 'game.vz.gay'}`,
          bindings: {
            d1: Boolean(env.GAMES_DB),
            kv: Boolean(env.GAMES_KV),
            r2: Boolean(env.GAMES_R2),
            durableObjects: Boolean(env.GAME_ROOMS),
          },
        },
        200,
        buildPublicCorsHeaders(request)
      );
    }

    // 3b. Voiceover & Translation Provider Status (boolean flags only, zero secrets)
    if (url.pathname === '/api/voiceover/status' && request.method === 'GET') {
      const configured = getConfiguredTtsProviders({
        azureKey: env.AZURE_SPEECH_KEY,
        azureRegion: env.AZURE_SPEECH_REGION,
        geminiKey: env.GEMINI_API_KEY,
      });
      const ordered = workerTtsHealthTracker.getOrderedProviders(configured);
      const azureConfigured = configured.includes('azure');
      const geminiConfigured = configured.includes('gemini');
      return json({
        ok: true,
        azureConfigured,
        geminiConfigured,
        orderedProviders: ordered,
        failoverReady: azureConfigured && geminiConfigured,
        translateReady: geminiConfigured,
      });
    }

    // 3c. 5-Language Neural Voiceover TTS Proxy (Shared R2 Cache -> Bidirectional Azure <-> Gemini Failover)
    if (url.pathname === '/api/voiceover/tts' && request.method === 'POST') {
      const body = await request.json().catch(() => null);
      const validated = validateTtsRequest(body);
      if (!validated.ok) {
        return json({ ok: false, error: validated.error }, 400);
      }

      const configured = getConfiguredTtsProviders({
        azureKey: env.AZURE_SPEECH_KEY,
        azureRegion: env.AZURE_SPEECH_REGION,
        geminiKey: env.GEMINI_API_KEY,
      });
      if (configured.length === 0) {
        return new Response(
          JSON.stringify({ ok: false, configured: false, fallback: 'browser' }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-TTS-Fallback': 'browser',
            },
          }
        );
      }

      const profile = VOICEOVER_TTS_PROFILES[validated.lang];
      const providerOrder = workerTtsHealthTracker.getOrderedProviders(configured);
      let wavBytes: Uint8Array | null = null;
      let activeProvider: ActiveTtsProviderId = providerOrder[0];
      let servedFromCache = false;

      const buildR2Key = (provider: ActiveTtsProviderId): string => {
        const cacheHash = buildProviderTtsCacheHash(
          provider,
          validated.lang,
          validated.text,
          validated.voiceGender
        );
        return `voiceover-tts/${cacheHash}.wav`;
      };

      const readProviderR2Cache = async (provider: ActiveTtsProviderId): Promise<Uint8Array | null> => {
        if (!env.GAMES_R2) return null;
        try {
          const cached = await env.GAMES_R2.get(buildR2Key(provider));
          if (!cached) return null;
          const buf = new Uint8Array(await cached.arrayBuffer());
          return isValidWavBuffer(buf) ? buf : null;
        } catch {
          return null;
        }
      };

      const synthesizeAzure = async (): Promise<Uint8Array | null> => {
        const region = (env.AZURE_SPEECH_REGION || '').trim();
        const key = (env.AZURE_SPEECH_KEY || '').trim();
        if (!isValidAzureRegion(region) || !isUsableSecretValue(key)) return null;
        try {
          const azureRes = await fetch(
            `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`,
            {
              method: 'POST',
              headers: {
                'Ocp-Apim-Subscription-Key': key,
                'Content-Type': 'application/ssml+xml',
                'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
                'User-Agent': 'vz-games-voiceover',
              },
              body: buildAzureSsml(validated.text, validated.lang, validated.voiceGender),
            }
          );
          if (!azureRes.ok) return null;
          const raw = new Uint8Array(await azureRes.arrayBuffer());
          const playable = ensurePlayableWavBytes(raw, 'audio/wav');
          return isValidWavBuffer(playable) ? playable : null;
        } catch {
          return null;
        }
      };

      const synthesizeGemini = async (): Promise<Uint8Array | null> => {
        const apiKey = (env.GEMINI_API_KEY || '').trim();
        if (!isUsableSecretValue(apiKey)) return null;
        const modelsToTry = [TTS_MODEL_NAME, TTS_FALLBACK_MODEL_NAME];
        const geminiVoiceName = getGeminiVoiceName(validated.lang, validated.voiceGender);
        const genderHint = validated.voiceGender === 'male' ? 'male' : 'female';
        for (const modelName of modelsToTry) {
          const partPayloads: Array<Record<string, unknown>> = [
            {
              text: validated.text,
              speechMetadata: { style: `${profile.geminiStylePrompt} Natural ${genderHint} speaker.` },
            },
            {
              text: `Speak naturally in ${profile.languageNameEn}: ${validated.text}`,
            },
          ];
          for (const partPayload of partPayloads) {
            try {
              const geminiRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': apiKey,
                    'User-Agent': 'aistudio-build',
                  },
                  body: JSON.stringify({
                    contents: [{ role: 'user', parts: [partPayload] }],
                    generationConfig: {
                      responseModalities: ['AUDIO'],
                      speechConfig: {
                        voiceConfig: {
                          prebuiltVoiceConfig: { voiceName: geminiVoiceName },
                        },
                      },
                    },
                  }),
                }
              );
              if (!geminiRes.ok) continue;
              const parsed = (await geminiRes.json()) as {
                candidates?: Array<{
                  content?: {
                    parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }>;
                  };
                }>;
              };
              const parts = parsed.candidates?.[0]?.content?.parts || [];
              const inline = parts.find(
                (p) => typeof p?.inlineData?.data === 'string' && p.inlineData.data.length > 0
              )?.inlineData;
              if (typeof inline?.data === 'string' && inline.data.length > 0) {
                const binaryStr = atob(inline.data);
                const rawBytes = new Uint8Array(binaryStr.length);
                for (let i = 0; i < binaryStr.length; i += 1) {
                  rawBytes[i] = binaryStr.charCodeAt(i);
                }
                const playable = ensurePlayableWavBytes(rawBytes, inline.mimeType);
                if (isValidWavBuffer(playable)) {
                  return playable;
                }
              }
            } catch {
              // try next format / model
            }
          }
        }
        return null;
      };

      // Provider-isolated cache & bidirectional failover: Azure (native) <-> Gemini (backup)
      for (const candidate of providerOrder) {
        const cachedBytes = await readProviderR2Cache(candidate);
        if (cachedBytes) {
          wavBytes = cachedBytes;
          activeProvider = candidate;
          servedFromCache = true;
          break;
        }

        const result = candidate === 'azure' ? await synthesizeAzure() : await synthesizeGemini();
        if (result && isValidWavBuffer(result)) {
          wavBytes = result;
          activeProvider = candidate;
          workerTtsHealthTracker.markSuccess(candidate);
          break;
        }
        workerTtsHealthTracker.markFailure(candidate);
      }

      if (!wavBytes || !isValidWavBuffer(wavBytes)) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Unable to synthesize neural voiceover.',
            fallback: 'browser',
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-TTS-Fallback': 'browser',
            },
          }
        );
      }

      if (!servedFromCache && env.GAMES_R2) {
        try {
          await env.GAMES_R2.put(buildR2Key(activeProvider), wavBytes, {
            httpMetadata: { contentType: 'audio/wav' },
          });
        } catch {
          // ignore R2 write errors
        }
      }

      return new Response(wavBytes.buffer as ArrayBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/wav',
          'Cache-Control': 'public, max-age=604800',
          'X-Content-Type-Options': 'nosniff',
          'X-TTS-Provider': activeProvider,
          'X-TTS-Voice-Gender': validated.voiceGender,
          'X-TTS-Cache': servedFromCache ? 'HIT' : 'MISS',
        },
      });
    }

    // 3d. R2-Cached 5-Language In-Game Batch Translation Proxy (Gemini)
    if (url.pathname === '/api/i18n/translate' && request.method === 'POST') {
      const body = await request.json().catch(() => null);
      const validated = validateTranslateBatchRequest(body);
      if (!validated.ok) {
        return json({ ok: false, error: validated.error }, 400);
      }

      const { targetLang, texts } = validated;
      const translations: Record<string, string> = {};
      const missingTexts: string[] = [];
      let cachedCount = 0;

      if (env.GAMES_R2) {
        await Promise.all(
          texts.map(async (src) => {
            try {
              const key = `i18n-cache/${buildI18nCacheHash(targetLang, src)}.txt`;
              const obj = await env.GAMES_R2!.get(key);
              if (obj) {
                const txt = (await obj.text()).trim();
                if (txt) {
                  translations[src] = txt;
                  cachedCount += 1;
                  return;
                }
              }
            } catch {
              // treat as miss
            }
            missingTexts.push(src);
          })
        );
      } else {
        missingTexts.push(...texts);
      }

      if (missingTexts.length === 0) {
        return json({ ok: true, targetLang, translations, cachedCount, generatedCount: 0 });
      }

      const apiKey = (env.GEMINI_API_KEY || '').trim();
      if (!isUsableSecretValue(apiKey)) {
        return json({
          ok: cachedCount > 0,
          configured: false,
          targetLang,
          translations,
          cachedCount,
          generatedCount: 0,
        });
      }

      const targetProfile = VOICEOVER_TTS_PROFILES[targetLang];
      const systemInstruction =
        `You are an expert video game UI localizer. Translate each Indonesian/English game interface string into natural, concise ${targetProfile.languageNameEn}. ` +
        `Rules: preserve all numbers, punctuation, score formats, keyboard shortcuts (WASD, Esc, Space), and brand names (VZ Games). Return an array of the exact same length and order as the input array. Do not add HTML tags or explanations.`;

      let generatedList: string[] | null = null;
      for (const modelName of [TRANSLATE_MODEL_NAME, TRANSLATE_FALLBACK_MODEL_NAME]) {
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
                'User-Agent': 'aistudio-build',
              },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents: [{ role: 'user', parts: [{ text: JSON.stringify(missingTexts) }] }],
                generationConfig: {
                  responseMimeType: 'application/json',
                  responseSchema: {
                    type: 'OBJECT',
                    properties: {
                      translations: {
                        type: 'ARRAY',
                        items: { type: 'STRING' },
                      },
                    },
                    required: ['translations'],
                  },
                },
              }),
            }
          );
          if (!geminiRes.ok) continue;
          const parsedResp = (await geminiRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawJson = (parsedResp.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const parsedJson = JSON.parse(rawJson) as { translations?: unknown };
          if (
            Array.isArray(parsedJson.translations) &&
            parsedJson.translations.length === missingTexts.length
          ) {
            generatedList = parsedJson.translations.map((item, idx) =>
              sanitizeTranslatedOutput(item, missingTexts[idx])
            );
            break;
          }
        } catch {
          // try fallback model
        }
      }

      let generatedCount = 0;
      if (generatedList) {
        const writePromises: Promise<unknown>[] = [];
        for (let i = 0; i < missingTexts.length; i += 1) {
          const src = missingTexts[i];
          const tr = generatedList[i];
          translations[src] = tr;
          generatedCount += 1;
          if (env.GAMES_R2) {
            const key = `i18n-cache/${buildI18nCacheHash(targetLang, src)}.txt`;
            writePromises.push(
              env.GAMES_R2
                .put(key, tr, { httpMetadata: { contentType: 'text/plain; charset=utf-8' } })
                .catch(() => {})
            );
          }
        }
        if (writePromises.length > 0) {
          await Promise.all(writePromises);
        }
      }

      return json({
        ok: true,
        targetLang,
        translations,
        cachedCount,
        generatedCount,
      });
    }

    // GET /api/games (Normalized camelCase, zero PII email leakage, drafts visible only to owner/admin)
    if (url.pathname === '/api/games' && request.method === 'GET') {
      const corsHeaders = buildPublicCorsHeaders(request);
      if (!env.GAMES_DB) {
        return json({ games: [], source: 'client-fallback' }, 200, corsHeaders);
      }
      try {
        const viewer = await verifyAuth0Bearer(request, auth0Domain);
        const routingKindFilter = url.searchParams.get('routingKind');
        let rows: Record<string, unknown>[] = [];

        if (isAdminUser(viewer, env)) {
          const res = await env.GAMES_DB.prepare(
            'SELECT * FROM games ORDER BY featured DESC, plays_count DESC, updated_at DESC LIMIT 200'
          ).all<Record<string, unknown>>();
          rows = res.results;
        } else if (viewer) {
          const res = await env.GAMES_DB.prepare(
            "SELECT * FROM games WHERE status = 'published' OR author_id = ? ORDER BY featured DESC, plays_count DESC, updated_at DESC LIMIT 200"
          )
            .bind(viewer.sub)
            .all<Record<string, unknown>>();
          rows = res.results;
        } else {
          const res = await env.GAMES_DB.prepare(
            "SELECT * FROM games WHERE status = 'published' ORDER BY featured DESC, plays_count DESC, updated_at DESC LIMIT 200"
          ).all<Record<string, unknown>>();
          rows = res.results;
        }

        const whitelist = await loadStandaloneWhitelist(env);
        const normalized: GameRecord[] = [];
        for (const row of rows) {
          const hydrated = await hydrateR2SourceIfNeeded(row, env);
          const rec = sanitizePublicWorkerGame(hydrated, env, whitelist);
          if (!rec) continue;
          if (
            (routingKindFilter === 'mini' || routingKindFilter === 'standalone') &&
            rec.routingKind !== routingKindFilter
          ) {
            continue;
          }
          normalized.push(rec);
        }

        return json({ games: normalized, source: 'd1' }, 200, corsHeaders);
      } catch {
        return json({ games: [], source: 'd1-fallback' }, 200, corsHeaders);
      }
    }

    // POST /api/games (Create game — returns full normalized camelCase `game` record)
    if (url.pathname === '/api/games' && request.method === 'POST') {
      const user = await verifyAuth0Bearer(request, auth0Domain);
      if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);
      if (!env.GAMES_DB) return json({ error: 'GAMES_DB binding not configured.' }, 503);

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || '').trim().slice(0, 80);
      if (title.length < 2) {
        return json({ error: 'Judul game minimal 2 karakter.' }, 400);
      }

      const slugCheck = validateGameSlug(String(body.slug || title));
      if (!slugCheck.valid) {
        return json({ error: slugCheck.errorId || slugCheck.errorEn || 'Slug tidak valid.' }, 400);
      }

      if (ALLOWED_BUILTIN_KEYS.has(slugCheck.normalized as BuiltinGameKey)) {
        return json({ error: `Slug "${slugCheck.normalized}" dicadangkan untuk mini-game bawaan VZ Games.` }, 409);
      }

      const existingSlug = await env.GAMES_DB.prepare('SELECT id FROM games WHERE slug = ? LIMIT 1')
        .bind(slugCheck.normalized)
        .first<{ id: string }>();
      if (existingSlug) {
        return json({ error: `Slug "${slugCheck.normalized}" sudah digunakan oleh game lain.` }, 409);
      }

      const whitelist = await loadStandaloneWhitelist(env);
      const standalonePerm = evaluateStandalonePublishPermission(user, getAdminOwnerEmail(env), whitelist);
      if (body.routingKind === 'standalone' && !standalonePerm.allowed) {
        return json(
          {
            error:
              'Publikasi ke subdomain Standalone (*.game.vz.gay) hanya tersedia untuk Admin Owner atau kreator yang disetujui. Gunakan Mini-Game (/play/$slug) atau ajukan Permintaan Akses Standalone URL.',
          },
          403
        );
      }

      const routingKind =
        body.routingKind === 'standalone' && standalonePerm.allowed ? 'standalone' : 'mini';
      const sourceHtml = String(body.sourceHtml || '');
      const sourceCss = String(body.sourceCss || '');
      const sourceJs = String(body.sourceJs || '');
      if (utf8ByteLength(sourceHtml + sourceCss + sourceJs) > MAX_GAME_BUNDLE_BYTES) {
        return json({ error: 'Ukuran bundel kode + audio melebihi batas 1.5 MB.' }, 413);
      }

      let externalUrl: string | null = null;
      if (routingKind === 'standalone' && body.externalSubdomainUrl && String(body.externalSubdomainUrl).trim()) {
        const safe = sanitizeSafeUrl(String(body.externalSubdomainUrl));
        if (!safe) {
          return json({ error: 'URL eksternal harus diawali https:// atau http://.' }, 400);
        }
        externalUrl = safe;
      }

      const category = ALLOWED_CATEGORIES.has(String(body.category) as GameRecord['category'])
        ? String(body.category)
        : 'arcade_reflex';
      const coverTheme = ALLOWED_THEMES.has(String(body.coverTheme) as GameRecord['coverTheme'])
        ? String(body.coverTheme)
        : 'cobalt';
      const audiences = normalizeAudiences(body.audiences);
      const status =
        body.status === 'draft' || body.status === 'unlisted' ? body.status : 'published';
      const subtitle = String(body.subtitle || '').trim().slice(0, 140);
      const description = String(body.description || '').trim().slice(0, 1000);
      const iconName = String(body.iconName || 'gamepad-2').trim().slice(0, 32) || 'gamepad-2';
      const version = String(body.version || '1.0.0').trim().slice(0, 20) || '1.0.0';
      const seniorFriendly = body.seniorFriendly ? 1 : 0;

      const id = `game-${crypto.randomUUID().slice(0, 12)}`;
      const now = new Date().toISOString();
      let r2Key: string | null = null;
      if (env.GAMES_R2 && (sourceHtml || sourceCss || sourceJs)) {
        r2Key = `bundles/${slugCheck.normalized}/${id}.json`;
        await env.GAMES_R2.put(r2Key, JSON.stringify({ html: sourceHtml, css: sourceCss, js: sourceJs }), {
          httpMetadata: { contentType: 'application/json' },
        });
      }

      await env.GAMES_DB.prepare(
        `INSERT INTO games (
          id, slug, title, subtitle, description, routing_kind, category, audiences_json,
          senior_friendly, status, external_subdomain_url, r2_bundle_key, source_html, source_css, source_js,
          cover_theme, icon_name, version, author_id, author_name, author_email, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          slugCheck.normalized,
          title,
          subtitle,
          description,
          routingKind,
          category,
          JSON.stringify(audiences),
          seniorFriendly,
          status,
          externalUrl,
          r2Key,
          sourceHtml,
          sourceCss,
          sourceJs,
          coverTheme,
          iconName,
          version,
          user.sub,
          user.name,
          user.email,
          now,
          now
        )
        .run();

      if (env.GAMES_KV && routingKind === 'standalone') {
        await env.GAMES_KV.put(`host:${slugCheck.normalized}`, JSON.stringify({ id, slug: slugCheck.normalized }));
      }

      const savedRecord = sanitizePublicWorkerGame(
        {
          id,
          slug: slugCheck.normalized,
          title,
          subtitle,
          description,
          routing_kind: routingKind,
          category,
          audiences_json: JSON.stringify(audiences),
          senior_friendly: seniorFriendly,
          status,
          external_subdomain_url: externalUrl,
          source_html: sourceHtml,
          source_css: sourceCss,
          source_js: sourceJs,
          cover_theme: coverTheme,
          icon_name: iconName,
          version,
          author_id: user.sub,
          author_name: user.name,
          author_email: user.email,
          plays_count: 0,
          avg_minutes: 5,
          created_at: now,
          updated_at: now,
        },
        env,
        whitelist
      );

      return json({ ok: true, id, slug: slugCheck.normalized, game: savedRecord }, 201);
    }

    // POST /api/games/:slug/play (Increment play counter)
    const playMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/play$/);
    if (playMatch && request.method === 'POST') {
      const slug = normalizeSlug(decodeURIComponent(playMatch[1]));
      if (env.GAMES_DB && slug) {
        try {
          await env.GAMES_DB.prepare('UPDATE games SET plays_count = plays_count + 1 WHERE slug = ?')
            .bind(slug)
            .run();
        } catch {
          // Ignore if slug belongs to built-in seed game not stored in D1
        }
      }
      return json({ ok: true });
    }

    // GET / PUT / DELETE /api/games/:idOrSlug
    const gameItemMatch = url.pathname.match(/^\/api\/games\/([^/]+)$/);
    if (gameItemMatch) {
      const rawParam = decodeURIComponent(gameItemMatch[1]);

      if (request.method === 'GET') {
        const corsHeaders = buildPublicCorsHeaders(request);
        if (!env.GAMES_DB) return json({ error: 'Game tidak ditemukan.' }, 404, corsHeaders);
        const slug = normalizeSlug(rawParam);
        const row = await env.GAMES_DB.prepare('SELECT * FROM games WHERE slug = ? OR id = ? LIMIT 1')
          .bind(slug, rawParam)
          .first<Record<string, unknown>>();
        if (!row) return json({ error: 'Game tidak ditemukan.' }, 404, corsHeaders);

        if (row.status === 'draft') {
          const viewer = await verifyAuth0Bearer(request, auth0Domain);
          if (!viewer || !canManageRow(row, viewer, env)) {
            return json({ error: 'Game tidak ditemukan.' }, 404, corsHeaders);
          }
        }
        const hydrated = await hydrateR2SourceIfNeeded(row, env);
        const whitelist = await loadStandaloneWhitelist(env);
        const game = sanitizePublicWorkerGame(hydrated, env, whitelist);
        return json({ game }, 200, corsHeaders);
      }

      if (request.method === 'PUT') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);
        if (!env.GAMES_DB) return json({ error: 'GAMES_DB binding not configured.' }, 503);

        const existing = await env.GAMES_DB.prepare('SELECT * FROM games WHERE id = ? LIMIT 1')
          .bind(rawParam)
          .first<Record<string, unknown>>();
        if (!existing) return json({ error: 'Game tidak ditemukan.' }, 404);
        if (!canManageRow(existing, user, env)) {
          return json({ error: 'Anda tidak memiliki izin menyunting game milik kreator lain.' }, 403);
        }

        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const title = String(body.title ?? existing.title ?? '').trim().slice(0, 80);
        const existingSlug = String(existing.slug || '');
        const slugCheck = validateGameSlug(String(body.slug ?? existingSlug), [], existingSlug);
        if (title.length < 2 || !slugCheck.valid) {
          return json({ error: slugCheck.errorId || 'Judul atau slug tidak valid.' }, 400);
        }

        if (slugCheck.normalized !== existingSlug) {
          if (ALLOWED_BUILTIN_KEYS.has(slugCheck.normalized as BuiltinGameKey)) {
            return json({ error: `Slug "${slugCheck.normalized}" dicadangkan untuk mini-game bawaan VZ Games.` }, 409);
          }
          const conflict = await env.GAMES_DB.prepare(
            'SELECT id FROM games WHERE slug = ? AND id != ? LIMIT 1'
          )
            .bind(slugCheck.normalized, rawParam)
            .first<{ id: string }>();
          if (conflict) {
            return json({ error: `Slug "${slugCheck.normalized}" sudah digunakan oleh game lain.` }, 409);
          }
        }

        const whitelist = await loadStandaloneWhitelist(env);
        const standalonePerm = evaluateStandalonePublishPermission(user, getAdminOwnerEmail(env), whitelist);
        if (body.routingKind === 'standalone' && !standalonePerm.allowed) {
          return json(
            {
              error:
                'Publikasi ke subdomain Standalone (*.game.vz.gay) hanya tersedia untuk Admin Owner atau kreator yang disetujui. Gunakan Mini-Game (/play/$slug) atau ajukan Permintaan Akses Standalone URL.',
            },
            403
          );
        }

        const routingKind =
          body.routingKind === 'standalone'
            ? standalonePerm.allowed
              ? 'standalone'
              : 'mini'
            : body.routingKind === 'mini'
            ? 'mini'
            : existing.routing_kind === 'standalone' && standalonePerm.allowed
            ? 'standalone'
            : 'mini';

        const sourceHtml =
          body.sourceHtml !== undefined ? String(body.sourceHtml) : String(existing.source_html || '');
        const sourceCss =
          body.sourceCss !== undefined ? String(body.sourceCss) : String(existing.source_css || '');
        const sourceJs =
          body.sourceJs !== undefined ? String(body.sourceJs) : String(existing.source_js || '');

        if (utf8ByteLength(sourceHtml + sourceCss + sourceJs) > MAX_GAME_BUNDLE_BYTES) {
          return json({ error: 'Ukuran bundel kode + audio melebihi batas 1.5 MB.' }, 413);
        }

        let externalUrl: string | null =
          routingKind === 'standalone' && typeof existing.external_subdomain_url === 'string'
            ? existing.external_subdomain_url
            : null;
        if (body.externalSubdomainUrl !== undefined) {
          const trimmed = String(body.externalSubdomainUrl).trim();
          if (!trimmed || routingKind !== 'standalone') {
            externalUrl = null;
          } else {
            const safe = sanitizeSafeUrl(trimmed);
            if (!safe) {
              return json({ error: 'URL eksternal tidak valid.' }, 400);
            }
            externalUrl = safe;
          }
        }

        const category = ALLOWED_CATEGORIES.has(String(body.category) as GameRecord['category'])
          ? String(body.category)
          : String(existing.category || 'arcade_reflex');
        const coverTheme = ALLOWED_THEMES.has(String(body.coverTheme) as GameRecord['coverTheme'])
          ? String(body.coverTheme)
          : String(existing.cover_theme || 'cobalt');
        const audiences =
          body.audiences !== undefined
            ? normalizeAudiences(body.audiences)
            : normalizeAudiences(existing.audiences_json);
        const status =
          body.status === 'draft' || body.status === 'unlisted' || body.status === 'published'
            ? body.status
            : String(existing.status || 'published');
        const subtitle = String(body.subtitle ?? existing.subtitle ?? '').trim().slice(0, 140);
        const description = String(body.description ?? existing.description ?? '').trim().slice(0, 1000);
        const version =
          String(body.version ?? existing.version ?? '1.0.0').trim().slice(0, 20) || '1.0.0';
        const seniorFriendly =
          body.seniorFriendly !== undefined
            ? body.seniorFriendly
              ? 1
              : 0
            : Number(existing.senior_friendly)
            ? 1
            : 0;
        const now = new Date().toISOString();

        let r2Key = typeof existing.r2_bundle_key === 'string' ? existing.r2_bundle_key : null;
        if (env.GAMES_R2 && (sourceHtml || sourceCss || sourceJs)) {
          r2Key = `bundles/${slugCheck.normalized}/${rawParam}.json`;
          await env.GAMES_R2.put(
            r2Key,
            JSON.stringify({ html: sourceHtml, css: sourceCss, js: sourceJs }),
            { httpMetadata: { contentType: 'application/json' } }
          );
        }

        await env.GAMES_DB.prepare(
          `UPDATE games SET
            slug = ?, title = ?, subtitle = ?, description = ?, routing_kind = ?,
            category = ?, audiences_json = ?, senior_friendly = ?, status = ?,
            external_subdomain_url = ?, r2_bundle_key = ?, source_html = ?, source_css = ?, source_js = ?,
            cover_theme = ?, version = ?, updated_at = ?
          WHERE id = ?`
        )
          .bind(
            slugCheck.normalized,
            title,
            subtitle,
            description,
            routingKind,
            category,
            JSON.stringify(audiences),
            seniorFriendly,
            status,
            externalUrl,
            r2Key,
            sourceHtml,
            sourceCss,
            sourceJs,
            coverTheme,
            version,
            now,
            rawParam
          )
          .run();

        if (env.GAMES_KV) {
          if (existingSlug && (existingSlug !== slugCheck.normalized || routingKind !== 'standalone')) {
            await env.GAMES_KV.delete(`host:${existingSlug}`);
          }
          if (routingKind === 'standalone') {
            await env.GAMES_KV.put(
              `host:${slugCheck.normalized}`,
              JSON.stringify({ id: rawParam, slug: slugCheck.normalized })
            );
          }
        }

        const updatedRecord = sanitizePublicWorkerGame(
          {
            ...existing,
            slug: slugCheck.normalized,
            title,
            subtitle,
            description,
            routing_kind: routingKind,
            category,
            audiences_json: JSON.stringify(audiences),
            senior_friendly: seniorFriendly,
            status,
            external_subdomain_url: externalUrl,
            source_html: sourceHtml,
            source_css: sourceCss,
            source_js: sourceJs,
            cover_theme: coverTheme,
            version,
            updated_at: now,
          },
          env,
          whitelist
        );

        return json({ ok: true, game: updatedRecord });
      }

      if (request.method === 'DELETE') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);
        if (!env.GAMES_DB) return json({ error: 'GAMES_DB binding not configured.' }, 503);

        const existing = await env.GAMES_DB.prepare('SELECT * FROM games WHERE id = ? LIMIT 1')
          .bind(rawParam)
          .first<Record<string, unknown>>();
        if (!existing) return json({ error: 'Game tidak ditemukan.' }, 404);
        if (!canManageRow(existing, user, env)) {
          return json({ error: 'Hanya kreator pemilik atau admin yang dapat menghapus game ini.' }, 403);
        }

        await env.GAMES_DB.prepare('DELETE FROM games WHERE id = ?').bind(rawParam).run();

        if (env.GAMES_KV && typeof existing.slug === 'string' && existing.slug) {
          await env.GAMES_KV.delete(`host:${existing.slug}`);
        }
        if (env.GAMES_R2 && typeof existing.r2_bundle_key === 'string' && existing.r2_bundle_key) {
          await env.GAMES_R2.delete(existing.r2_bundle_key);
        }

        return json({ ok: true });
      }
    }

    // 4. Scores API (GET / POST /api/scores & POST /api/scores/sync)
    if (url.pathname === '/api/scores' && request.method === 'GET') {
      const corsHeaders = buildPublicCorsHeaders(request);
      if (!env.GAMES_DB) {
        return json({ scores: [], source: 'client-fallback' }, 200, corsHeaders);
      }
      try {
        const slug = url.searchParams.get('gameSlug')
          ? normalizeSlug(url.searchParams.get('gameSlug') || '')
          : null;
        const rows = slug
          ? await env.GAMES_DB.prepare(
              'SELECT id, game_slug, player_name, player_sub, score, metric_label, created_at FROM game_scores WHERE game_slug = ? ORDER BY created_at DESC, score DESC LIMIT 30'
            )
              .bind(slug)
              .all<Record<string, unknown>>()
          : await env.GAMES_DB.prepare(
              'SELECT id, game_slug, player_name, player_sub, score, metric_label, created_at FROM game_scores ORDER BY created_at DESC LIMIT 30'
            ).all<Record<string, unknown>>();

        const scores = rows.results
          .map((r) => normalizeScoreEntry(r))
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
        return json({ scores, source: 'd1' }, 200, corsHeaders);
      } catch {
        return json({ scores: [], source: 'd1-fallback' }, 200, corsHeaders);
      }
    }

    if (url.pathname === '/api/scores' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const gameSlug = normalizeSlug(String(body.gameSlug || ''));
      if (!gameSlug) {
        return json({ error: 'gameSlug wajib diisi.' }, 400);
      }
      const viewer = await verifyAuth0Bearer(request, auth0Domain);
      const claimedSub = String(body.ownerSub || '').trim().slice(0, 128) || undefined;
      const claimsSso = body.ownerType === 'sso' || Boolean(claimedSub);
      if (claimsSso) {
        if (!viewer) return json({ error: 'AUTH_REQUIRED' }, 401);
        if (claimedSub && viewer.sub !== claimedSub) {
          return json({ error: 'OWNERSHIP_MISMATCH' }, 403);
        }
      }
      const authoritativeSub = claimsSso && viewer ? viewer.sub : viewer?.sub || null;
      const playerName =
        (authoritativeSub && viewer
          ? viewer.name
          : String(body.playerName || 'Pemain Tamu')
        )
          .trim()
          .slice(0, 48) || 'Pemain Tamu';
      const score = Math.max(0, Math.min(10_000_000, Math.round(Number(body.score) || 0)));
      const metricLabel = String(body.metricLabel || 'Poin').trim().slice(0, 32) || 'Poin';
      const runIdRegex = /^[a-zA-Z0-9_-]{8,64}$/;
      const rawRunId = String(body.clientRunId || '').trim();
      const clientRunId = runIdRegex.test(rawRunId) ? rawRunId : undefined;
      const id = clientRunId ? `sc-${clientRunId}` : `sc-${crypto.randomUUID().slice(0, 10)}`;
      const createdAt = new Date().toISOString();

      if (env.GAMES_DB) {
        try {
          await env.GAMES_DB.prepare(
            'INSERT OR IGNORE INTO game_scores (id, game_slug, player_name, player_sub, score, metric_label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(id, gameSlug, playerName, authoritativeSub, score, metricLabel, createdAt)
            .run();
        } catch {
          // Return entry gracefully if table not yet created
        }
      }

      const entry = {
        id,
        clientRunId,
        gameSlug,
        playerName,
        playerSub: authoritativeSub || undefined,
        ownerType: authoritativeSub ? 'sso' : 'guest',
        score,
        metricLabel,
        createdAt,
        syncStatus: 'synced',
      };
      return json({ ok: true, entry, score: entry }, 201);
    }

    if (url.pathname === '/api/scores/sync' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        entries?: Array<Record<string, unknown>>;
      };
      const viewer = await verifyAuth0Bearer(request, auth0Domain);
      const rawEntries = Array.isArray(body.entries) ? body.entries.slice(0, 50) : [];
      const acks: Array<{ clientRunId: string; status: string; reason?: string }> = [];
      let insertedCount = 0;

      const runIdRegex = /^[a-zA-Z0-9_-]{8,64}$/;
      const nowMs = Date.now();
      for (const item of rawEntries) {
        const rawRunId = String(item?.clientRunId || '').trim();
        const clientRunId = runIdRegex.test(rawRunId)
          ? rawRunId
          : `run_${crypto.randomUUID().replace(/-/g, '')}`;
        const gameSlug = normalizeSlug(String(item?.gameSlug || ''));
        const rawScore = Number(item?.score);
        if (!gameSlug || !Number.isFinite(rawScore) || rawScore < 0) {
          acks.push({ clientRunId, status: 'rejected', reason: 'INVALID_PAYLOAD' });
          continue;
        }
        const claimedSub = String(item?.ownerSub || '').trim().slice(0, 128) || undefined;
        const claimsSso = item?.ownerType === 'sso' || Boolean(claimedSub);
        if (claimsSso) {
          if (!viewer) {
            acks.push({ clientRunId, status: 'rejected', reason: 'AUTH_REQUIRED' });
            continue;
          }
          if (claimedSub && viewer.sub !== claimedSub) {
            acks.push({ clientRunId, status: 'rejected', reason: 'OWNERSHIP_MISMATCH' });
            continue;
          }
        }

        const authoritativeSub = claimsSso && viewer ? viewer.sub : null;
        const score = Math.max(0, Math.min(10_000_000, Math.round(rawScore)));
        const playerName =
          authoritativeSub && viewer
            ? viewer.name.trim().slice(0, 48) || 'VZ Player'
            : String(item?.playerName || 'Pemain Tamu').trim().slice(0, 48) || 'Pemain Tamu';
        const metricLabel = String(item?.metricLabel || 'Poin').trim().slice(0, 32) || 'Poin';
        const parsedTs = typeof item?.createdAt === 'string' ? Date.parse(item.createdAt) : NaN;
        const createdAt = Number.isFinite(parsedTs)
          ? new Date(Math.max(Date.UTC(2020, 0, 1), Math.min(nowMs + 10 * 60 * 1000, parsedTs))).toISOString()
          : new Date(nowMs).toISOString();
        const id = `sc-${clientRunId}`;

        if (env.GAMES_DB) {
          try {
            const existing = await env.GAMES_DB.prepare(
              'SELECT id, player_sub FROM game_scores WHERE id = ? LIMIT 1'
            )
              .bind(id)
              .first<{ id: string; player_sub: string | null }>();
            if (existing) {
              if ((existing.player_sub || null) !== authoritativeSub) {
                acks.push({ clientRunId, status: 'rejected', reason: 'OWNERSHIP_CONFLICT' });
                continue;
              }
              acks.push({ clientRunId, status: 'duplicate' });
              continue;
            }
            await env.GAMES_DB.prepare(
              'INSERT OR IGNORE INTO game_scores (id, game_slug, player_name, player_sub, score, metric_label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
              .bind(id, gameSlug, playerName, authoritativeSub, score, metricLabel, createdAt)
              .run();
          } catch {
            // graceful fallback
          }
        }
        insertedCount += 1;
        acks.push({ clientRunId, status: 'accepted' });
      }

      let scores: NonNullable<ReturnType<typeof normalizeScoreEntry>>[] = [];
      if (env.GAMES_DB) {
        try {
          const rows = await env.GAMES_DB.prepare(
            'SELECT id, game_slug, player_name, player_sub, score, metric_label, created_at FROM game_scores ORDER BY created_at DESC LIMIT 30'
          ).all<Record<string, unknown>>();
          scores = rows.results
            .map((r) => normalizeScoreEntry(r))
            .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
        } catch {
          // ignore
        }
      }

      return json({ ok: true, insertedCount, acks, scores }, 200);
    }

    // 5. Legal Abuse / DMCA Report API (D1 persistence + Brevo email via imy.li)
    if (url.pathname === '/api/legal/abuse-report' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const allowed = new Set<AbuseReportPayload['category']>([
        'gay_rights',
        'li_phishing_spam',
        'dmca_copyright',
        'pdp_privacy',
        'malicious_code',
      ]);
      const category = String(body.category || '') as AbuseReportPayload['category'];
      const targetUrl = sanitizeSafeUrl(String(body.targetUrl || ''));
      const reporterEmail = String(body.reporterEmail || '').trim();
      const details = String(body.details || '').trim();

      if (
        !allowed.has(category) ||
        !targetUrl ||
        reporterEmail.length > 160 ||
        /[\r\n]/.test(reporterEmail) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail) ||
        details.length < 10
      ) {
        return json({ error: 'Invalid abuse report payload.' }, 400);
      }

      const ticketId = `VZG-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const submittedAt = new Date().toISOString();
      const safeDetails = details.slice(0, 2000);
      const report: AbuseReportRecord = {
        ticketId,
        category,
        targetUrl,
        reporterEmail,
        details: safeDetails,
        submittedAt,
      };

      if (env.GAMES_DB) {
        await env.GAMES_DB.prepare(
          'INSERT INTO abuse_reports (ticket_id, category, target_url, reporter_email, details, submitted_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(ticketId, category, targetUrl, reporterEmail, safeDetails, submittedAt)
          .run();
      }

      const emailDelivery = await sendBrevoAbuseEmails(report, {
        apiKey: env.BREVO_API_KEY,
        senderEmail: env.BREVO_SENDER_EMAIL,
        senderName: env.BREVO_SENDER_NAME,
        moderationRecipients: env.BREVO_MODERATION_RECIPIENTS,
        portalDomain: env.APP_DOMAIN || 'games.vz.gay',
      });

      return json({ ok: true, report, emailDelivery }, 201);
    }

    // 6. User Library (Favorites, Play History) & Shareable Collections/Playlists API (D1)
    if (
      url.pathname === '/api/library' ||
      url.pathname === '/api/library/favorites' ||
      url.pathname === '/api/library/history' ||
      url.pathname === '/api/collections' ||
      url.pathname.startsWith('/api/collections/')
    ) {
      if (!env.GAMES_DB) {
        return json({ error: 'Database D1 belum dikonfigurasi.' }, 503);
      }

      // Ensure tables exist cleanly in D1
      try {
        await env.GAMES_DB.prepare(
          `CREATE TABLE IF NOT EXISTS user_favorites (
            user_sub TEXT NOT NULL,
            game_slug TEXT NOT NULL,
            added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_sub, game_slug)
          )`
        ).run();
        await env.GAMES_DB.prepare(
          `CREATE TABLE IF NOT EXISTS user_play_history (
            user_sub TEXT NOT NULL,
            game_slug TEXT NOT NULL,
            first_played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            play_count INTEGER NOT NULL DEFAULT 1,
            last_score INTEGER DEFAULT NULL,
            last_metric_label TEXT DEFAULT NULL,
            PRIMARY KEY (user_sub, game_slug)
          )`
        ).run();
        await env.GAMES_DB.prepare(
          `CREATE TABLE IF NOT EXISTS game_collections (
            id TEXT PRIMARY KEY,
            share_code TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            cover_theme TEXT NOT NULL DEFAULT 'cobalt',
            visibility TEXT NOT NULL CHECK (visibility IN ('public', 'private')) DEFAULT 'private',
            game_slugs_json TEXT NOT NULL DEFAULT '[]',
            owner_sub TEXT DEFAULT NULL,
            owner_name TEXT NOT NULL DEFAULT 'Pemain VZ Games',
            is_favorites_snapshot INTEGER NOT NULL DEFAULT 0,
            source_share_code TEXT DEFAULT NULL,
            clone_count INTEGER NOT NULL DEFAULT 0,
            manage_token TEXT DEFAULT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          )`
        ).run();
      } catch {
        // Ignore if tables already exist
      }

      const constantTimeEquals = (a?: string | null, b?: string | null): boolean => {
        if (!a || !b || a.length !== b.length) return false;
        let diff = 0;
        for (let i = 0; i < a.length; i += 1) {
          diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
        }
        return diff === 0;
      };

      // GET /api/library
      if (url.pathname === '/api/library' && request.method === 'GET') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);

        const [favRows, histRows, colRows] = await Promise.all([
          env.GAMES_DB.prepare(
            'SELECT game_slug, added_at FROM user_favorites WHERE user_sub = ? ORDER BY added_at DESC LIMIT ?'
          )
            .bind(user.sub, MAX_FAVORITES)
            .all<Record<string, unknown>>(),
          env.GAMES_DB.prepare(
            'SELECT game_slug, first_played_at, last_played_at, play_count, last_score, last_metric_label FROM user_play_history WHERE user_sub = ? ORDER BY last_played_at DESC LIMIT ?'
          )
            .bind(user.sub, MAX_HISTORY_ITEMS)
            .all<Record<string, unknown>>(),
          env.GAMES_DB.prepare(
            'SELECT id, share_code, title, description, cover_theme, visibility, game_slugs_json, owner_sub, owner_name, is_favorites_snapshot, source_share_code, clone_count, created_at, updated_at FROM game_collections WHERE owner_sub = ? ORDER BY updated_at DESC LIMIT ?'
          )
            .bind(user.sub, MAX_COLLECTIONS_PER_USER)
            .all<Record<string, unknown>>(),
        ]);

        const favorites = favRows.results
          .map((r) => normalizeFavoriteItem(r))
          .filter((x): x is FavoriteItem => x !== null);
        const history = histRows.results
          .map((r) => normalizePlayHistoryEntry(r))
          .filter((x): x is PlayHistoryEntry => x !== null);
        const collections = colRows.results
          .map((r) => normalizeGameCollectionRecord(r, { includeManageToken: false }))
          .filter((x): x is GameCollectionRecord => x !== null)
          .map((c) => ({ ...c, syncedToServer: true }));

        return json({ favorites, history, collections });
      }

      // PUT /api/library/favorites
      if (url.pathname === '/api/library/favorites' && request.method === 'PUT') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);

        const body = (await request.json().catch(() => ({}))) as { favorites?: unknown[] };
        const rawList = Array.isArray(body.favorites) ? body.favorites : [];
        const bySlug = new Map<string, FavoriteItem>();
        for (const item of rawList) {
          const norm = normalizeFavoriteItem(item);
          if (norm && !bySlug.has(norm.gameSlug)) bySlug.set(norm.gameSlug, norm);
          if (bySlug.size >= MAX_FAVORITES) break;
        }
        const nextFavorites = Array.from(bySlug.values()).sort((a, b) =>
          b.addedAt.localeCompare(a.addedAt)
        );

        await env.GAMES_DB.prepare('DELETE FROM user_favorites WHERE user_sub = ?')
          .bind(user.sub)
          .run();
        for (const fav of nextFavorites) {
          await env.GAMES_DB.prepare(
            'INSERT OR REPLACE INTO user_favorites (user_sub, game_slug, added_at) VALUES (?, ?, ?)'
          )
            .bind(user.sub, fav.gameSlug, fav.addedAt)
            .run();
        }
        return json({ ok: true, favorites: nextFavorites });
      }

      // PUT /api/library/history
      if (url.pathname === '/api/library/history' && request.method === 'PUT') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) return json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' }, 401);

        const body = (await request.json().catch(() => ({}))) as { history?: unknown[] };
        const rawList = Array.isArray(body.history) ? body.history : [];
        const bySlug = new Map<string, PlayHistoryEntry>();
        for (const item of rawList) {
          const norm = normalizePlayHistoryEntry(item);
          if (norm && !bySlug.has(norm.gameSlug)) bySlug.set(norm.gameSlug, norm);
          if (bySlug.size >= MAX_HISTORY_ITEMS) break;
        }
        const nextHistory = Array.from(bySlug.values()).sort((a, b) =>
          b.lastPlayedAt.localeCompare(a.lastPlayedAt)
        );

        await env.GAMES_DB.prepare('DELETE FROM user_play_history WHERE user_sub = ?')
          .bind(user.sub)
          .run();
        for (const h of nextHistory) {
          await env.GAMES_DB.prepare(
            'INSERT OR REPLACE INTO user_play_history (user_sub, game_slug, first_played_at, last_played_at, play_count, last_score, last_metric_label) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(
              user.sub,
              h.gameSlug,
              h.firstPlayedAt,
              h.lastPlayedAt,
              h.playCount,
              h.lastScore ?? null,
              h.lastMetricLabel ?? null
            )
            .run();
        }
        return json({ ok: true, history: nextHistory });
      }

      // GET /api/collections/share/:code
      const shareReadMatch = url.pathname.match(/^\/api\/collections\/share\/([^/]+)$/);
      if (shareReadMatch && request.method === 'GET') {
        const corsHeaders = buildPublicCorsHeaders(request);
        const code = sanitizeShareCode(decodeURIComponent(shareReadMatch[1]));
        if (!code || !isValidShareCode(code)) {
          return json({ error: 'Kode tautan koleksi tidak valid.' }, 400, corsHeaders);
        }
        const row = await env.GAMES_DB.prepare(
          'SELECT id, share_code, title, description, cover_theme, visibility, game_slugs_json, owner_name, is_favorites_snapshot, source_share_code, clone_count, created_at, updated_at FROM game_collections WHERE share_code = ? AND visibility = ? LIMIT 1'
        )
          .bind(code, 'public')
          .first<Record<string, unknown>>();
        const normalized = row ? normalizeGameCollectionRecord(row) : null;
        const safePublic = toPublicSharedCollection(normalized);
        if (!safePublic) {
          return json(
            { error: 'Koleksi tidak ditemukan atau telah diatur menjadi Pribadi oleh pemiliknya.' },
            404,
            corsHeaders
          );
        }
        return json({ collection: safePublic }, 200, corsHeaders);
      }

      // POST /api/collections/share/:code/clone
      const shareCloneMatch = url.pathname.match(/^\/api\/collections\/share\/([^/]+)\/clone$/);
      if (shareCloneMatch && request.method === 'POST') {
        const code = sanitizeShareCode(decodeURIComponent(shareCloneMatch[1]));
        if (!code || !isValidShareCode(code)) {
          return json({ error: 'Kode tautan koleksi tidak valid.' }, 400);
        }
        const row = await env.GAMES_DB.prepare(
          'SELECT * FROM game_collections WHERE share_code = ? AND visibility = ? LIMIT 1'
        )
          .bind(code, 'public')
          .first<Record<string, unknown>>();
        const source = row ? normalizeGameCollectionRecord(row) : null;
        if (!source || source.visibility !== 'public') {
          return json(
            { error: 'Koleksi tidak ditemukan atau bersifat pribadi sehingga tidak dapat dikloning.' },
            404
          );
        }

        const nextCloneCount = source.cloneCount + 1;
        await env.GAMES_DB.prepare(
          'UPDATE game_collections SET clone_count = ? WHERE id = ?'
        )
          .bind(nextCloneCount, source.id)
          .run();

        const user = await verifyAuth0Bearer(request, auth0Domain);
        if (!user) {
          return json({
            ok: true,
            cloneCount: nextCloneCount,
            template: toPublicSharedCollection({ ...source, cloneCount: nextCloneCount }),
          });
        }

        const countRow = await env.GAMES_DB.prepare(
          'SELECT COUNT(*) as total FROM game_collections WHERE owner_sub = ?'
        )
          .bind(user.sub)
          .first<{ total: number }>();
        if ((countRow?.total || 0) >= MAX_COLLECTIONS_PER_USER) {
          return json(
            { error: `Batas maksimal ${MAX_COLLECTIONS_PER_USER} koleksi tercapai.` },
            400
          );
        }

        const now = new Date().toISOString();
        const clonedTitle = sanitizeCollectionTitle(`${source.title} (Salinan)`) || source.title;
        const clonedId = generateCollectionId();
        const clonedShareCode = generateShareCode(clonedTitle);
        await env.GAMES_DB.prepare(
          `INSERT INTO game_collections
            (id, share_code, title, description, cover_theme, visibility, game_slugs_json, owner_sub, owner_name, is_favorites_snapshot, source_share_code, clone_count, manage_token, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, NULL, ?, ?)`
        )
          .bind(
            clonedId,
            clonedShareCode,
            clonedTitle,
            source.description,
            source.coverTheme,
            'private',
            JSON.stringify(source.gameSlugs),
            user.sub,
            user.name,
            source.shareCode,
            now,
            now
          )
          .run();

        const cloned: GameCollectionRecord = {
          id: clonedId,
          shareCode: clonedShareCode,
          title: clonedTitle,
          description: source.description,
          coverTheme: source.coverTheme,
          visibility: 'private',
          gameSlugs: [...source.gameSlugs],
          ownerSub: user.sub,
          ownerName: user.name,
          sourceShareCode: source.shareCode,
          cloneCount: 0,
          syncedToServer: true,
          createdAt: now,
          updatedAt: now,
        };
        return json({ ok: true, collection: cloned, cloneCount: nextCloneCount }, 201);
      }

      // POST /api/collections
      if (url.pathname === '/api/collections' && request.method === 'POST') {
        const user = await verifyAuth0Bearer(request, auth0Domain);
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const title = sanitizeCollectionTitle(String(body.title || ''));
        if (title.length < 2) {
          return json({ error: 'Judul koleksi minimal 2 karakter.' }, 400);
        }

        const visibility = user ? sanitizeVisibility(body.visibility) : 'public';
        const description = sanitizeCollectionDescription(String(body.description || ''));
        const coverTheme = sanitizeCoverTheme(body.coverTheme);
        const gameSlugs = sanitizeGameSlugsList(body.gameSlugs);
        const isFavoritesSnapshot = body.isFavoritesSnapshot ? 1 : 0;
        const sourceShareCode = sanitizeShareCode(String(body.sourceShareCode || '')) || null;
        const requestedId = String(body.id || '').trim().slice(0, 80);

        if (requestedId) {
          const existing = await env.GAMES_DB.prepare(
            'SELECT * FROM game_collections WHERE id = ? LIMIT 1'
          )
            .bind(requestedId)
            .first<Record<string, unknown>>();
          if (existing) {
            const manageHeader = (request.headers.get('x-collection-manage-token') || '').trim();
            const existingOwner = typeof existing.owner_sub === 'string' ? existing.owner_sub : null;
            const existingToken = typeof existing.manage_token === 'string' ? existing.manage_token : null;
            const canOverwrite =
              (user && existingOwner === user.sub) ||
              (!existingOwner && constantTimeEquals(existingToken, manageHeader));
            if (!canOverwrite) {
              return json({ error: 'Anda tidak memiliki izin memperbarui koleksi ini.' }, 403);
            }
            const now = new Date().toISOString();
            const nextOwnerSub = existingOwner || (user ? user.sub : null);
            const nextOwnerName = user ? user.name : String(existing.owner_name || 'Pemain Tamu');
            await env.GAMES_DB.prepare(
              `UPDATE game_collections SET
                title = ?, description = ?, cover_theme = ?, visibility = ?, game_slugs_json = ?,
                owner_sub = ?, owner_name = ?, updated_at = ?
               WHERE id = ?`
            )
              .bind(
                title,
                description,
                coverTheme,
                visibility,
                JSON.stringify(gameSlugs),
                nextOwnerSub,
                nextOwnerName,
                now,
                requestedId
              )
              .run();

            const updated = normalizeGameCollectionRecord(
              {
                ...existing,
                title,
                description,
                cover_theme: coverTheme,
                visibility,
                game_slugs_json: JSON.stringify(gameSlugs),
                owner_sub: nextOwnerSub,
                owner_name: nextOwnerName,
                updated_at: now,
              },
              { includeManageToken: false }
            );
            return json({
              ok: true,
              collection: updated ? { ...updated, syncedToServer: true } : undefined,
              ...(!user && existingToken ? { manageToken: existingToken } : {}),
            });
          }
        }

        if (user) {
          const countRow = await env.GAMES_DB.prepare(
            'SELECT COUNT(*) as total FROM game_collections WHERE owner_sub = ?'
          )
            .bind(user.sub)
            .first<{ total: number }>();
          if ((countRow?.total || 0) >= MAX_COLLECTIONS_PER_USER) {
            return json(
              { error: `Batas maksimal ${MAX_COLLECTIONS_PER_USER} koleksi tercapai.` },
              400
            );
          }
        }

        const now = new Date().toISOString();
        const id =
          requestedId && /^col-[a-z0-9-]+$/i.test(requestedId) ? requestedId : generateCollectionId();
        let shareCode = sanitizeShareCode(String(body.shareCode || '')) || generateShareCode(title);
        const dup = await env.GAMES_DB.prepare(
          'SELECT id FROM game_collections WHERE share_code = ? LIMIT 1'
        )
          .bind(shareCode)
          .first<{ id: string }>();
        if (dup) {
          shareCode = generateShareCode(title);
        }
        const manageToken = user ? null : generateManageToken();
        const ownerName = user
          ? user.name
          : String(body.ownerName || 'Pemain Tamu')
              .replace(/[\r\n\t]+/g, ' ')
              .trim()
              .slice(0, 48) || 'Pemain Tamu';

        await env.GAMES_DB.prepare(
          `INSERT INTO game_collections
            (id, share_code, title, description, cover_theme, visibility, game_slugs_json, owner_sub, owner_name, is_favorites_snapshot, source_share_code, clone_count, manage_token, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
        )
          .bind(
            id,
            shareCode,
            title,
            description,
            coverTheme,
            visibility,
            JSON.stringify(gameSlugs),
            user ? user.sub : null,
            ownerName,
            isFavoritesSnapshot,
            sourceShareCode,
            manageToken,
            now,
            now
          )
          .run();

        const record: GameCollectionRecord = {
          id,
          shareCode,
          title,
          description,
          coverTheme,
          visibility,
          gameSlugs,
          ...(user ? { ownerSub: user.sub } : {}),
          ownerName,
          ...(isFavoritesSnapshot ? { isFavoritesSnapshot: true } : {}),
          ...(sourceShareCode ? { sourceShareCode } : {}),
          cloneCount: 0,
          syncedToServer: true,
          createdAt: now,
          updatedAt: now,
        };

        return json(
          {
            ok: true,
            collection: record,
            ...(manageToken ? { manageToken } : {}),
          },
          201
        );
      }

      // PATCH / DELETE /api/collections/:id
      const colItemMatch = url.pathname.match(/^\/api\/collections\/([^/]+)$/);
      if (colItemMatch && (request.method === 'PATCH' || request.method === 'DELETE')) {
        const id = decodeURIComponent(colItemMatch[1]).trim();
        const existing = await env.GAMES_DB.prepare(
          'SELECT * FROM game_collections WHERE id = ? LIMIT 1'
        )
          .bind(id)
          .first<Record<string, unknown>>();
        if (!existing) {
          return json({ error: 'Koleksi tidak ditemukan.' }, 404);
        }

        const user = await verifyAuth0Bearer(request, auth0Domain);
        const manageHeader = (request.headers.get('x-collection-manage-token') || '').trim();
        const existingOwner = typeof existing.owner_sub === 'string' ? existing.owner_sub : null;
        const existingToken = typeof existing.manage_token === 'string' ? existing.manage_token : null;
        const isOwner = Boolean(user && existingOwner && existingOwner === user.sub);
        const hasGuestToken = Boolean(!existingOwner && constantTimeEquals(existingToken, manageHeader));

        if (!isOwner && !hasGuestToken) {
          return json(
            { error: 'Anda tidak memiliki izin mengubah koleksi ini.' },
            user ? 403 : 401
          );
        }

        if (request.method === 'DELETE') {
          await env.GAMES_DB.prepare('DELETE FROM game_collections WHERE id = ?')
            .bind(id)
            .run();
          return json({ ok: true });
        }

        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const nextTitle =
          body.title !== undefined
            ? sanitizeCollectionTitle(String(body.title))
            : String(existing.title || '');
        if (nextTitle.length < 2) {
          return json({ error: 'Judul koleksi minimal 2 karakter.' }, 400);
        }
        const nextDesc =
          body.description !== undefined
            ? sanitizeCollectionDescription(String(body.description))
            : String(existing.description || '');
        const nextTheme =
          body.coverTheme !== undefined
            ? sanitizeCoverTheme(body.coverTheme)
            : sanitizeCoverTheme(existing.cover_theme);
        const nextVis =
          body.visibility !== undefined
            ? sanitizeVisibility(body.visibility)
            : sanitizeVisibility(existing.visibility);
        const nextSlugs =
          body.gameSlugs !== undefined
            ? sanitizeGameSlugsList(body.gameSlugs)
            : normalizeGameCollectionRecord(existing)?.gameSlugs || [];
        const nextOwnerSub = existingOwner || (user && hasGuestToken ? user.sub : null);
        const nextOwnerName = user && hasGuestToken ? user.name : String(existing.owner_name || 'Pemain Tamu');
        const now = new Date().toISOString();

        await env.GAMES_DB.prepare(
          `UPDATE game_collections SET
            title = ?, description = ?, cover_theme = ?, visibility = ?, game_slugs_json = ?,
            owner_sub = ?, owner_name = ?, updated_at = ?
           WHERE id = ?`
        )
          .bind(
            nextTitle,
            nextDesc,
            nextTheme,
            nextVis,
            JSON.stringify(nextSlugs),
            nextOwnerSub,
            nextOwnerName,
            now,
            id
          )
          .run();

        const updated = normalizeGameCollectionRecord(
          {
            ...existing,
            title: nextTitle,
            description: nextDesc,
            cover_theme: nextTheme,
            visibility: nextVis,
            game_slugs_json: JSON.stringify(nextSlugs),
            owner_sub: nextOwnerSub,
            owner_name: nextOwnerName,
            updated_at: now,
          },
          { includeManageToken: false }
        );
        return json({ ok: true, collection: updated ? { ...updated, syncedToServer: true } : undefined });
      }
    }

    // Reject unknown /api/* routes cleanly with JSON 404 instead of SPA index.html
    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'API endpoint not found.' }, 404);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = (assetResponse.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return assetResponse;
    }

    // Dynamic Edge SSR SEO Injection for all HTML routes (/, /play/:slug, /studio, /c/:code, etc.)
    try {
      const portalDomain = env.APP_DOMAIN || 'games.vz.gay';
      const cleanPathname = url.pathname.replace(/\/+$/, '') || '/';
      let customGame: GameRecord | null = null;
      let sharedCollectionTitle: string | null = null;

      if (cleanPathname.startsWith('/play/') && env.GAMES_DB) {
        const rawSlug = decodeURIComponent(cleanPathname.slice('/play/'.length).split('/')[0] || '');
        const normSlug = normalizeSlug(rawSlug);
        if (normSlug && !BUILTIN_GAME_BY_SLUG.has(normSlug)) {
          const row = await env.GAMES_DB.prepare(
            "SELECT * FROM games WHERE slug = ? AND status != 'draft' LIMIT 1"
          )
            .bind(normSlug)
            .first<Record<string, unknown>>();
          if (row) {
            const whitelist = await loadStandaloneWhitelist(env);
            customGame = sanitizePublicWorkerGame(row, env, whitelist);
          }
        }
      } else if (cleanPathname.startsWith('/c/') && env.GAMES_DB) {
        const shareCode = sanitizeShareCode(
          decodeURIComponent(cleanPathname.slice('/c/'.length).split('/')[0] || '')
        );
        if (shareCode && isValidShareCode(shareCode)) {
          const colRow = await env.GAMES_DB.prepare(
            "SELECT title FROM game_collections WHERE share_code = ? AND visibility = 'public' LIMIT 1"
          )
            .bind(shareCode)
            .first<{ title?: string }>();
          if (colRow?.title) {
            sharedCollectionTitle = colRow.title;
          }
        }
      }

      const rawHtml = await assetResponse.text();
      const { html, routeSeo } = injectSeoIntoHtmlDocument(rawHtml, {
        url,
        hostOverride: url.searchParams.get('host'),
        customGame,
        sharedCollectionTitle,
        portalDomain,
        googleSiteVerification: env.GOOGLE_SITE_VERIFICATION,
      });

      const headers = new Headers(assetResponse.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('X-Robots-Tag', routeSeo.xRobotsTag);

      return new Response(request.method === 'HEAD' ? null : html, {
        status: assetResponse.status,
        headers,
      });
    } catch {
      return assetResponse;
    }
  },
};

/**
 * Cloudflare Durable Object for Real-Time Multiplayer PvP & Multi-User Rooms (2–8 Players).
 * Bound as `GAME_ROOMS` (`class_name = "MultiplayerRoomDO"`) in `wrangler.toml`.
 *
 * Security & Access Rule:
 * - Room Creator (Host, `room:create`): MUST provide a valid Auth0 SSO bearer token (`accounts.vz.gay`).
 * - Room Joiner (`room:join`): Can join either via SSO token OR directly with the 6-character Room Access Code.
 */
interface CloudflareWebSocket extends WebSocket {
  accept(): void;
}

declare const WebSocketPair: {
  new (): { 0: WebSocket; 1: CloudflareWebSocket };
};

export class MultiplayerRoomDO {
  private state: DurableObjectState;
  private env: WorkerEnv;
  private roomManager = new MultiplayerRoomManager();
  private socketMeta = new Map<
    CloudflareWebSocket,
    { clientId: string; roomCode: string; seat: RoomSeat }
  >();
  private roomSockets = new Map<string, Set<CloudflareWebSocket>>();

  constructor(state: DurableObjectState, env: WorkerEnv) {
    this.state = state;
    this.env = env;
    void this.state.blockConcurrencyWhile(async () => {
      const saved = await this.state.storage.get<RoomRecord>('active_room');
      if (saved && saved.code) {
        this.roomManager.hydrateRoom(saved);
      }
    });
  }

  private async persistRoom(code: string): Promise<void> {
    const room = this.roomManager.getRoom(code);
    if (room) {
      await this.state.storage.put('active_room', room);
    } else {
      await this.state.storage.delete('active_room');
    }
  }

  private broadcastRoomState(code: string): void {
    const room = this.roomManager.getRoom(code);
    const sockets = this.roomSockets.get(code);
    if (!room || !sockets) return;
    const snapshot = this.roomManager.toSnapshot(room);
    for (const sock of sockets) {
      try {
        const meta = this.socketMeta.get(sock);
        sock.send(
          JSON.stringify({
            type: 'room:state',
            seat: meta?.seat,
            snapshot,
          })
        );
      } catch {
        // Ignore closed socket
      }
    }
  }

  private detachSocket(ws: CloudflareWebSocket, explicitLeave = false): void {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;
    this.socketMeta.delete(ws);
    const set = this.roomSockets.get(meta.roomCode);
    if (set) {
      set.delete(ws);
      if (set.size === 0) this.roomSockets.delete(meta.roomCode);
    }
    const updated = explicitLeave
      ? this.roomManager.leaveRoom(meta.roomCode, meta.clientId)
      : this.roomManager.markDisconnected(meta.roomCode, meta.clientId);
    void this.persistRoom(meta.roomCode);
    if (updated) this.broadcastRoomState(meta.roomCode);
  }

  async fetch(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get('Upgrade') || '';
    if (upgradeHeader.toLowerCase() !== 'websocket') {
      return json({ ok: true, durableObject: 'MultiplayerRoomDO' });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();

    const auth0Domain = this.env.AUTH0_DOMAIN || 'accounts.vz.gay';

    server.addEventListener('message', (event: MessageEvent) => {
      void (async () => {
        try {
          const msg = JSON.parse(String(event.data || '{}')) as {
            type?: string;
            gameType?: MultiplayerGameType;
            code?: string;
            clientId?: string;
            playerName?: string;
            authToken?: string;
            options?: Record<string, unknown>;
            action?: Record<string, unknown>;
            payload?: Record<string, unknown>;
          };
          const clientId = String(msg.clientId || '').trim().slice(0, 64);
          if (!clientId) return;

          if (msg.type === 'room:create') {
            if (!msg.gameType || !ALLOWED_MULTIPLAYER_GAMES.has(msg.gameType)) {
              server.send(
                JSON.stringify({
                  type: 'room:error',
                  error: 'Jenis game multiplayer tidak dikenal.',
                })
              );
              return;
            }
            const verified = await verifyAuth0TokenString(
              String(msg.authToken || ''),
              auth0Domain
            );
            const authCheck = validateHostCreationAuth(
              verified ? { isAuthenticated: true, sub: verified.sub, name: verified.name } : null
            );
            if (!authCheck.ok) {
              server.send(
                JSON.stringify({
                  type: 'room:error',
                  code: 'HOST_SSO_REQUIRED',
                  error: authCheck.error,
                })
              );
              return;
            }

            this.detachSocket(server);
            const room = this.roomManager.createRoom(
              msg.gameType,
              clientId,
              authCheck.hostName || String(msg.playerName || 'Host SSO'),
              {
                ...msg.options,
                hostSub: authCheck.hostSub,
                authMode: 'sso',
              }
            );
            this.socketMeta.set(server, { clientId, roomCode: room.code, seat: 1 });
            if (!this.roomSockets.has(room.code)) this.roomSockets.set(room.code, new Set());
            this.roomSockets.get(room.code)!.add(server);
            await this.persistRoom(room.code);
            this.broadcastRoomState(room.code);
            return;
          }

          if (msg.type === 'room:join') {
            if (!msg.gameType || !ALLOWED_MULTIPLAYER_GAMES.has(msg.gameType)) {
              server.send(JSON.stringify({ type: 'room:error', error: 'Jenis game tidak cocok.' }));
              return;
            }
            this.detachSocket(server);
            const joinActor = msg.authToken
              ? await verifyAuth0TokenString(String(msg.authToken), auth0Domain)
              : null;
            const joined = this.roomManager.joinRoom(
              String(msg.code || ''),
              msg.gameType,
              clientId,
              joinActor?.name || String(msg.playerName || 'Pemain Tamu'),
              {
                authMode: joinActor ? 'sso' : 'access_code',
                userSub: joinActor?.sub,
              }
            );
            if (!joined.ok) {
              server.send(JSON.stringify({ type: 'room:error', error: joined.error }));
              return;
            }
            this.socketMeta.set(server, {
              clientId,
              roomCode: joined.room.code,
              seat: joined.seat,
            });
            if (!this.roomSockets.has(joined.room.code)) {
              this.roomSockets.set(joined.room.code, new Set());
            }
            this.roomSockets.get(joined.room.code)!.add(server);
            await this.persistRoom(joined.room.code);
            this.broadcastRoomState(joined.room.code);
            return;
          }

          if (msg.type === 'room:move') {
            const meta = this.socketMeta.get(server);
            if (!meta) return;
            const res = this.roomManager.applyMove(
              meta.roomCode,
              meta.clientId,
              msg.action || {}
            );
            if (!res.ok) {
              server.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            await this.persistRoom(meta.roomCode);
            this.broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:sync') {
            const meta = this.socketMeta.get(server);
            if (!meta || !msg.payload) return;
            const peers = this.roomSockets.get(meta.roomCode);
            if (!peers) return;
            const frame = JSON.stringify({
              type: 'room:sync',
              fromSeat: meta.seat,
              payload: msg.payload,
            });
            for (const peer of peers) {
              if (peer !== server) {
                try {
                  peer.send(frame);
                } catch {
                  // ignore
                }
              }
            }
            return;
          }

          if (msg.type === 'room:pause') {
            const meta = this.socketMeta.get(server);
            if (!meta) return;
            const res = this.roomManager.pauseRoom(meta.roomCode, meta.clientId);
            if (!res.ok) {
              server.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            await this.persistRoom(meta.roomCode);
            this.broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:resume') {
            const meta = this.socketMeta.get(server);
            if (!meta) return;
            const res = this.roomManager.resumeRoom(meta.roomCode, meta.clientId);
            if (!res.ok) {
              server.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            await this.persistRoom(meta.roomCode);
            this.broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:rematch') {
            const meta = this.socketMeta.get(server);
            if (!meta) return;
            const updated = this.roomManager.rematch(
              meta.roomCode,
              meta.clientId,
              msg.options
            );
            if (updated) {
              await this.persistRoom(meta.roomCode);
              this.broadcastRoomState(meta.roomCode);
            }
            return;
          }

          if (msg.type === 'room:leave') {
            this.detachSocket(server, true);
          }
        } catch {
          // Ignore malformed frames
        }
      })();
    });

    server.addEventListener('close', () => {
      this.detachSocket(server, false);
    });

    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
}

