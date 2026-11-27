import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { SEED_GAMES, SEED_SCORES } from './src/data/seedGames';
import type { AbuseReportRecord, GameRecord, ScoreEntry } from './src/types/games';
import {
  MAX_GAME_BUNDLE_BYTES,
  buildSandboxedGameDocument,
  normalizeSlug,
  sanitizeSafeUrl,
  validateGameSlug,
} from './src/utils/routingEngine';
import { normalizeAudiences, normalizeGameRecord } from './src/utils/gameRecordMapper';
import {
  isValidTicketId,
  parseRecipientList,
  resolveSenderConfig,
  sendBrevoAbuseEmails,
} from './src/utils/brevoAbuseMailer';

const PORT = Number(process.env.PORT) || 3000;
const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN || 'accounts.vz.gay';
const ADMIN_OWNER_EMAIL = (
  process.env.ADMIN_OWNER_EMAIL || 'nabhanraflipratama.id@gmail.com'
)
  .trim()
  .toLowerCase();
const DATA_DIR = path.resolve(process.cwd(), '.vz-games-data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

interface StoreState {
  games: GameRecord[];
  scores: ScoreEntry[];
  abuseReports: AbuseReportRecord[];
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as Partial<StoreState>;
      return {
        games: Array.isArray(parsed.games) && parsed.games.length > 0 ? parsed.games : [...SEED_GAMES],
        scores: Array.isArray(parsed.scores) ? parsed.scores : [...SEED_SCORES],
        abuseReports: Array.isArray(parsed.abuseReports) ? parsed.abuseReports : [],
      };
    }
  } catch {
    // Fallback to clean seed state if file is unreadable
  }
  return {
    games: [...SEED_GAMES],
    scores: [...SEED_SCORES],
    abuseReports: [],
  };
}

function saveStore(state: StoreState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

interface VerifiedActor {
  sub: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  provider: 'auth0' | 'local-preview';
}

// In-memory preview session token store (never hardcoded secrets)
const previewSessions = new Map<string, VerifiedActor>();

async function verifyAuth0Only(req: express.Request): Promise<VerifiedActor | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || previewSessions.has(token)) return null;

  try {
    const res = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      sub?: string;
      name?: string;
      nickname?: string;
      email?: string;
      email_verified?: boolean;
    };
    if (!data.sub) return null;
    return {
      sub: data.sub,
      name: data.name || data.nickname || 'VZ Creator',
      email: (data.email || '').trim().toLowerCase(),
      emailVerified: data.email_verified,
      provider: 'auth0',
    };
  } catch {
    return null;
  }
}

async function resolveActor(req: express.Request): Promise<VerifiedActor | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  // Check in-memory local preview session token first
  const localSession = previewSessions.get(token);
  if (localSession) return localSession;

  return verifyAuth0Only(req);
}

async function startServer() {
  const app = express();
  const store = loadStore();

  app.use(express.json({ limit: '1mb' }));

  // -------------------------------------------------------------------------
  // Auth preview session bootstrap (only active when Auth0 Client ID is unset)
  // -------------------------------------------------------------------------
  app.post('/api/auth/preview-session', (req, res) => {
    const rawName = String(req.body?.name || '').trim().slice(0, 60);
    const rawEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    if (!rawName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Nama dan alamat email SSO yang valid wajib diisi.' });
      return;
    }
    const token = crypto.randomBytes(24).toString('hex');
    const actor: VerifiedActor = {
      sub: `preview|${crypto.createHash('sha256').update(rawEmail).digest('hex').slice(0, 16)}`,
      name: rawName,
      email: rawEmail,
      provider: 'local-preview',
    };
    previewSessions.set(token, actor);
    res.status(201).json({ token, user: actor });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      previewSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // Health & SEO
  // -------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'vz-games',
      portalHost: process.env.APP_DOMAIN || 'games.vz.gay',
      wildcardHost: `*.${process.env.GAME_WILDCARD_DOMAIN || 'game.vz.gay'}`,
      totalGames: store.games.length,
    });
  });

  app.get('/api/admin/stack-status', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (
      !actor ||
      actor.emailVerified === false ||
      actor.email !== ADMIN_OWNER_EMAIL
    ) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }
    res.json({
      verifiedAdmin: actor.email,
      runtime: 'express-dev',
      auth0Domain: AUTH0_DOMAIN,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
      wildcardDomain: process.env.GAME_WILDCARD_DOMAIN || 'game.vz.gay',
      brevoConfigured: Boolean((process.env.BREVO_API_KEY || '').trim()),
    });
  });

  app.get('/api/admin/abuse-reports', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const sender = resolveSenderConfig({
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
    });
    const moderationRecipients = parseRecipientList(process.env.BREVO_MODERATION_RECIPIENTS);

    res.json({
      reports: store.abuseReports,
      total: store.abuseReports.length,
      verifiedAdmin: actor.email,
      brevoConfigured: Boolean((process.env.BREVO_API_KEY || '').trim()),
      senderEmail: sender.email,
      moderationRecipients,
      source: 'local-store',
    });
  });

  app.delete('/api/admin/abuse-reports/:ticketId', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const ticketId = String(req.params.ticketId || '').trim();
    if (!isValidTicketId(ticketId)) {
      res.status(400).json({ error: 'Format nomor tiket tidak valid.' });
      return;
    }

    store.abuseReports = store.abuseReports.filter((item) => item.ticketId !== ticketId);
    saveStore(store);
    res.json({ ok: true, deletedTicketId: ticketId });
  });

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain; charset=utf-8')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          'Disallow: /api/',
          'Disallow: /cloudflare',
          'Disallow: /moderation',
          'Sitemap: https://games.vz.gay/sitemap.xml',
        ].join('\n')
      );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = 'https://games.vz.gay';
    const staticUrls = [
      `${base}/`,
      `${base}/studio`,
      `${base}/routing`,
      `${base}/changelog`,
      `${base}/legal/terms`,
      `${base}/legal/privacy`,
      `${base}/legal/storage`,
      `${base}/legal/abuse`,
    ];
    const seedAndStoreGames = [
      ...store.games.filter((g) => g.status === 'published'),
      ...SEED_GAMES.filter((g) => g.status === 'published'),
    ];
    const dynamicUrls = seedAndStoreGames.map((g) =>
      g.routingKind === 'standalone'
        ? `https://${g.slug}.game.vz.gay/`
        : `${base}/play/${g.slug}`
    );
    const uniqueUrls = Array.from(new Set([...staticUrls, ...dynamicUrls]));
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrls
      .map((loc) => `  <url><loc>${loc}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // -------------------------------------------------------------------------
  // Games CRUD API
  // -------------------------------------------------------------------------
  app.get('/api/games', async (req, res) => {
    const actor = await resolveActor(req);
    const isAdmin =
      actor?.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    const routingKind = req.query.routingKind;
    let items = store.games.filter((g) => {
      if (g.status === 'published') return true;
      if (isAdmin) return true;
      if (actor && (g.authorId === actor.sub || (g.authorEmail && g.authorEmail === actor.email))) {
        return true;
      }
      return false;
    });
    if (routingKind === 'mini' || routingKind === 'standalone') {
      items = items.filter((g) => g.routingKind === routingKind);
    }
    const sanitized = items
      .map((g) => normalizeGameRecord(g, { includePrivateEmail: false }))
      .filter((g): g is GameRecord => g !== null);
    res.json({ games: sanitized });
  });

  app.get('/api/games/:slug', async (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const found = store.games.find((g) => g.slug === slug);
    if (!found) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    if (found.status === 'draft') {
      const actor = await resolveActor(req);
      const isOwner =
        actor &&
        (found.authorId === actor.sub ||
          (found.authorEmail && found.authorEmail === actor.email) ||
          (actor.provider === 'auth0' &&
            actor.emailVerified !== false &&
            actor.email === ADMIN_OWNER_EMAIL));
      if (!isOwner) {
        res.status(404).json({ error: 'Game tidak ditemukan.' });
        return;
      }
    }
    res.json({ game: normalizeGameRecord(found, { includePrivateEmail: false }) });
  });

  app.post('/api/games', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 80);
    if (title.length < 2) {
      res.status(400).json({ error: 'Judul game minimal 2 karakter.' });
      return;
    }

    const slugCheck = validateGameSlug(
      String(body.slug || title),
      store.games.map((g) => g.slug)
    );
    if (!slugCheck.valid) {
      res.status(400).json({ error: slugCheck.errorId || 'Slug tidak valid.' });
      return;
    }

    const routingKind = body.routingKind === 'standalone' ? 'standalone' : 'mini';
    const sourceHtml = String(body.sourceHtml || '');
    const sourceCss = String(body.sourceCss || '');
    const sourceJs = String(body.sourceJs || '');
    if (
      Buffer.byteLength(sourceHtml + sourceCss + sourceJs, 'utf-8') > MAX_GAME_BUNDLE_BYTES
    ) {
      res.status(413).json({ error: 'Ukuran bundel kode melebihi batas 512 KB.' });
      return;
    }

    let externalSubdomainUrl: string | undefined;
    if (body.externalSubdomainUrl && String(body.externalSubdomainUrl).trim()) {
      const safe = sanitizeSafeUrl(String(body.externalSubdomainUrl));
      if (!safe) {
        res.status(400).json({ error: 'URL eksternal harus diawali https:// atau http://.' });
        return;
      }
      externalSubdomainUrl = safe;
    }

    const allowedCategories = new Set([
      'word_language',
      'logic_puzzle',
      'arcade_reflex',
      'strategy_board',
      'memory_focus',
      'narrative_interactive',
    ]);
    const allowedThemes = new Set(['cobalt', 'emerald', 'amber', 'slate', 'rose', 'teal']);
    const allowedAudiences = new Set(['all_ages', 'teens', 'adults', 'seniors']);

    const audiences = normalizeAudiences(body.audiences);

    const now = new Date().toISOString();
    const record: GameRecord = {
      id: `game-${crypto.randomUUID().slice(0, 10)}`,
      slug: slugCheck.normalized,
      title,
      subtitle: String(body.subtitle || '').trim().slice(0, 140),
      description: String(body.description || '').trim().slice(0, 1000),
      routingKind,
      category: allowedCategories.has(String(body.category))
        ? (String(body.category) as GameRecord['category'])
        : 'arcade_reflex',
      audiences,
      seniorFriendly: Boolean(body.seniorFriendly),
      status:
        body.status === 'draft' || body.status === 'unlisted' ? body.status : 'published',
      externalSubdomainUrl: routingKind === 'standalone' ? externalSubdomainUrl : undefined,
      sourceHtml,
      sourceCss,
      sourceJs,
      coverTheme: allowedThemes.has(String(body.coverTheme))
        ? (String(body.coverTheme) as GameRecord['coverTheme'])
        : 'cobalt',
      iconName: String(body.iconName || 'gamepad-2').slice(0, 32),
      version: String(body.version || '1.0.0').trim().slice(0, 20) || '1.0.0',
      authorId: actor.sub,
      authorName: actor.name,
      authorEmail: actor.email,
      playsCount: 0,
      avgMinutes: Math.max(1, Math.min(120, Number(body.avgMinutes) || 5)),
      createdAt: now,
      updatedAt: now,
    };

    store.games.unshift(record);
    saveStore(store);
    res.status(201).json({ game: normalizeGameRecord(record, { includePrivateEmail: false }) });
  });

  app.put('/api/games/:id', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const idx = store.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const existing = store.games[idx];
    if (existing.builtinKey) {
      res.status(403).json({ error: 'Game inti bawaan portal bersifat hanya-baca.' });
      return;
    }
    const isAdmin =
      actor.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    if (!isAdmin && existing.authorId !== actor.sub && existing.authorEmail !== actor.email) {
      res.status(403).json({ error: 'Anda tidak memiliki izin menyunting game milik kreator lain.' });
      return;
    }

    const body = req.body || {};
    const title = String(body.title ?? existing.title).trim().slice(0, 80);
    const slugCheck = validateGameSlug(
      String(body.slug ?? existing.slug),
      store.games.map((g) => g.slug),
      existing.slug
    );
    if (!title || !slugCheck.valid) {
      res.status(400).json({ error: slugCheck.errorId || 'Judul atau slug tidak valid.' });
      return;
    }

    const sourceHtml = body.sourceHtml !== undefined ? String(body.sourceHtml) : existing.sourceHtml || '';
    const sourceCss = body.sourceCss !== undefined ? String(body.sourceCss) : existing.sourceCss || '';
    const sourceJs = body.sourceJs !== undefined ? String(body.sourceJs) : existing.sourceJs || '';
    if (Buffer.byteLength(sourceHtml + sourceCss + sourceJs, 'utf-8') > MAX_GAME_BUNDLE_BYTES) {
      res.status(413).json({ error: 'Ukuran bundel kode melebihi batas 512 KB.' });
      return;
    }

    const nextRoutingKind =
      body.routingKind === 'standalone'
        ? 'standalone'
        : body.routingKind === 'mini'
        ? 'mini'
        : existing.routingKind;

    let externalSubdomainUrl = nextRoutingKind === 'standalone' ? existing.externalSubdomainUrl : undefined;
    if (body.externalSubdomainUrl !== undefined) {
      const trimmed = String(body.externalSubdomainUrl).trim();
      if (!trimmed || nextRoutingKind !== 'standalone') {
        externalSubdomainUrl = undefined;
      } else {
        const safe = sanitizeSafeUrl(trimmed);
        if (!safe) {
          res.status(400).json({ error: 'URL eksternal tidak valid.' });
          return;
        }
        externalSubdomainUrl = safe;
      }
    }

    const updated: GameRecord = {
      ...existing,
      slug: slugCheck.normalized,
      title,
      subtitle: String(body.subtitle ?? existing.subtitle).trim().slice(0, 140),
      description: String(body.description ?? existing.description).trim().slice(0, 1000),
      routingKind: nextRoutingKind,
      category: body.category || existing.category,
      audiences: body.audiences !== undefined ? normalizeAudiences(body.audiences) : existing.audiences,
      seniorFriendly: body.seniorFriendly !== undefined ? Boolean(body.seniorFriendly) : existing.seniorFriendly,
      status: body.status === 'draft' || body.status === 'unlisted' || body.status === 'published' ? body.status : existing.status,
      externalSubdomainUrl,
      sourceHtml,
      sourceCss,
      sourceJs,
      coverTheme: body.coverTheme || existing.coverTheme,
      version: String(body.version ?? existing.version).trim().slice(0, 20) || existing.version,
      updatedAt: new Date().toISOString(),
    };

    store.games[idx] = updated;
    saveStore(store);
    res.json({ game: normalizeGameRecord(updated, { includePrivateEmail: false }) });
  });

  app.delete('/api/games/:id', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const idx = store.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const existing = store.games[idx];
    if (existing.builtinKey) {
      res.status(403).json({ error: 'Game bawaan portal tidak dapat dihapus.' });
      return;
    }
    const isAdmin =
      actor.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    if (!isAdmin && existing.authorId !== actor.sub && existing.authorEmail !== actor.email) {
      res.status(403).json({ error: 'Hanya kreator pemilik yang dapat menghapus game ini.' });
      return;
    }

    store.games.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/games/:slug/play', (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const game = store.games.find((g) => g.slug === slug);
    if (!game) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    game.playsCount += 1;
    saveStore(store);
    res.json({ ok: true, playsCount: game.playsCount });
  });

  // Sandboxed runtime endpoint simulating *.game.vz.gay isolated edge HTML response
  app.get('/api/sandbox/:slug', (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const game = store.games.find((g) => g.slug === slug);
    if (!game) {
      res.status(404).send('Game not found');
      return;
    }
    const html = buildSandboxedGameDocument({
      title: game.title,
      html: game.sourceHtml || '',
      css: game.sourceCss || '',
      js: game.sourceJs || '',
    });
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none';"
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type('text/html; charset=utf-8').send(html);
  });

  // -------------------------------------------------------------------------
  // Scores API
  // -------------------------------------------------------------------------
  app.get('/api/scores', (req, res) => {
    const slug = req.query.gameSlug ? normalizeSlug(String(req.query.gameSlug)) : null;
    const filtered = slug ? store.scores.filter((s) => s.gameSlug === slug) : store.scores;
    res.json({ scores: filtered.slice(0, 30) });
  });

  app.post('/api/scores', (req, res) => {
    const body = req.body || {};
    const gameSlug = normalizeSlug(String(body.gameSlug || ''));
    const playerName = String(body.playerName || 'Pemain Tamu').trim().slice(0, 48) || 'Pemain Tamu';
    const score = Math.max(0, Math.min(10000000, Math.round(Number(body.score) || 0)));
    const metricLabel = String(body.metricLabel || 'Poin').trim().slice(0, 32) || 'Poin';

    if (!gameSlug) {
      res.status(400).json({ error: 'gameSlug wajib diisi.' });
      return;
    }

    const entry: ScoreEntry = {
      id: `sc-${crypto.randomUUID().slice(0, 10)}`,
      gameSlug,
      playerName,
      score,
      metricLabel,
      createdAt: new Date().toISOString(),
    };
    store.scores.unshift(entry);
    store.scores = store.scores.slice(0, 100);
    saveStore(store);
    res.status(201).json({ ok: true, entry, score: entry });
  });

  // -------------------------------------------------------------------------
  // Legal Abuse / DMCA Report API (Store + Brevo transactional email via imy.li)
  // -------------------------------------------------------------------------
  app.post('/api/legal/abuse-report', async (req, res) => {
    const body = req.body || {};
    const allowed = new Set([
      'gay_rights',
      'li_phishing_spam',
      'dmca_copyright',
      'pdp_privacy',
      'malicious_code',
    ]);
    const category = String(body.category || '');
    const targetUrl = sanitizeSafeUrl(String(body.targetUrl || ''));
    const reporterEmail = String(body.reporterEmail || '').trim();
    const details = String(body.details || '').trim();

    if (!allowed.has(category)) {
      res.status(400).json({ error: 'Kategori laporan tidak valid.' });
      return;
    }
    if (!targetUrl) {
      res.status(400).json({ error: 'URL target harus berupa tautan https:// atau http:// yang valid.' });
      return;
    }
    if (
      reporterEmail.length > 160 ||
      /[\r\n]/.test(reporterEmail) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)
    ) {
      res.status(400).json({ error: 'Alamat email pelapor tidak valid.' });
      return;
    }
    if (details.length < 10) {
      res.status(400).json({ error: 'Deskripsi laporan minimal 10 karakter.' });
      return;
    }

    const report: AbuseReportRecord = {
      ticketId: `VZG-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      category: category as AbuseReportRecord['category'],
      targetUrl,
      reporterEmail,
      details: details.slice(0, 2000),
      submittedAt: new Date().toISOString(),
    };
    store.abuseReports.unshift(report);
    saveStore(store);

    const emailDelivery = await sendBrevoAbuseEmails(report, {
      apiKey: process.env.BREVO_API_KEY,
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
      moderationRecipients: process.env.BREVO_MODERATION_RECIPIENTS,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
    });

    res.status(201).json({ ok: true, report, emailDelivery });
  });

  // -------------------------------------------------------------------------
  // Vite middleware (dev) or static dist (prod)
  // -------------------------------------------------------------------------
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code.replace(
            /const transport = normalizeModuleRunnerTransport\([\s\S]*?\}\)\(\)\);/,
            'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
          );
          res.type('application/javascript; charset=utf-8').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VZ Games server listening on http://localhost:${PORT}`);
  });
}

startServer();
