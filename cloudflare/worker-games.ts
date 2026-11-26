/**
 * Unified Cloudflare Worker for VZ Games:
 * - Dashboard & In-Portal Mini-Games: https://games.vz.gay
 * - Isolated Individual Standalone Games: https://<slug>.game.vz.gay
 *
 * Uses Cloudflare Static Assets ([assets]), D1 (GAMES_DB), KV (GAMES_KV),
 * R2 (GAMES_R2), and Auth0 SSO verification (accounts.vz.gay/userinfo).
 */

import {
  MAX_GAME_BUNDLE_BYTES,
  buildSandboxedGameDocument,
  normalizeSlug,
  resolveIncomingHost,
  sanitizeSafeUrl,
  validateGameSlug,
} from '../src/utils/routingEngine';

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
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(key: string, value: string, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
  delete(key: string): Promise<void>;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
  GAMES_DB?: D1Database;
  GAMES_KV?: KVNamespace;
  GAMES_R2?: R2Bucket;
  APP_DOMAIN?: string;
  GAME_WILDCARD_DOMAIN?: string;
  AUTH0_DOMAIN?: string;
  ADMIN_OWNER_EMAIL?: string;
}

interface VerifiedAuthUser {
  sub: string;
  name: string;
  email: string;
  emailVerified?: boolean;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function verifyAuth0Bearer(request: Request, auth0Domain: string): Promise<VerifiedAuthUser | null> {
  const auth = request.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;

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
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const hostContext = resolveIncomingHost(url.hostname, url.searchParams.get('host'));
    const auth0Domain = env.AUTH0_DOMAIN || 'accounts.vz.gay';

    // 1. SEO endpoints (robots.txt & sitemap.xml)
    if (url.pathname === '/robots.txt') {
      const body = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /cloudflare',
        `Sitemap: https://${env.APP_DOMAIN || 'games.vz.gay'}/sitemap.xml`,
      ].join('\n');
      return new Response(body, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }

    // 1b. Strict Admin-Only Cloudflare Stack Status (Auth0 verified owner email only)
    if (url.pathname === '/api/admin/stack-status' && request.method === 'GET') {
      const authHeader = request.headers.get('authorization') || '';
      if (!authHeader.toLowerCase().startsWith('bearer ')) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const verified = await verifyAuth0Bearer(request, auth0Domain);
      const adminEmail = (
        env.ADMIN_OWNER_EMAIL || 'nabhanraflipratama.id@gmail.com'
      )
        .trim()
        .toLowerCase();
      if (!verified || verified.emailVerified === false || verified.email !== adminEmail) {
        return json({ error: 'Forbidden' }, 403);
      }
      return json({
        verifiedAdmin: verified.email,
        runtime: 'cloudflare-workers',
        auth0Domain,
        portalDomain: env.APP_DOMAIN || 'games.vz.gay',
        wildcardDomain: env.GAME_WILDCARD_DOMAIN || 'game.vz.gay',
      });
    }

    if (url.pathname === '/sitemap.xml') {
      const base = `https://${env.APP_DOMAIN || 'games.vz.gay'}`;
      const urls = [`${base}/`, `${base}/play/kata-nusantara`, `${base}/play/cari-kata`, `${base}/play/neon-orbit`, `${base}/play/taktik-2048`, `${base}/play/sudoku-klasik`, `${base}/play/sandi-memori`];
      if (env.GAMES_DB) {
        try {
          const rows = await env.GAMES_DB.prepare(
            "SELECT slug, routing_kind FROM games WHERE status = 'published' ORDER BY updated_at DESC LIMIT 200"
          ).all<{ slug: string; routing_kind: string }>();
          for (const row of rows.results) {
            const loc =
              row.routing_kind === 'standalone'
                ? `https://${row.slug}.${env.GAME_WILDCARD_DOMAIN || 'game.vz.gay'}/`
                : `${base}/play/${row.slug}`;
            if (!urls.includes(loc)) urls.push(loc);
          }
        } catch {
          // Use baseline URLs if D1 not yet initialized
        }
      }
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((loc) => `  <url><loc>${loc}</loc></url>`)
        .join('\n')}\n</urlset>`;
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
      });
    }

    // 2. Standalone *.game.vz.gay Sub-Subdomain Runtime (Isolated Origin + Strict CSP)
    if (hostContext.mode === 'standalone_game' && hostContext.gameSlug && !url.pathname.startsWith('/api/')) {
      const slug = normalizeSlug(hostContext.gameSlug);
      if (env.GAMES_DB) {
        const row = await env.GAMES_DB.prepare(
          "SELECT slug, title, external_subdomain_url, r2_bundle_key, source_html, source_css, source_js, status FROM games WHERE slug = ? AND routing_kind = 'standalone' LIMIT 1"
        )
          .bind(slug)
          .first<{
            slug: string;
            title: string;
            external_subdomain_url: string | null;
            r2_bundle_key: string | null;
            source_html: string | null;
            source_css: string | null;
            source_js: string | null;
            status: string;
          }>();

        if (row && row.status !== 'draft') {
          let html = row.source_html || '';
          let css = row.source_css || '';
          let js = row.source_js || '';

          if (row.r2_bundle_key && env.GAMES_R2) {
            const obj = await env.GAMES_R2.get(row.r2_bundle_key);
            if (obj) {
              const parsed = JSON.parse(await obj.text()) as { html?: string; css?: string; js?: string };
              html = parsed.html || html;
              css = parsed.css || css;
              js = parsed.js || js;
            }
          }

          if (html || js) {
            const doc = buildSandboxedGameDocument({ title: row.title, html, css, js });
            return new Response(doc, {
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
                'Referrer-Policy': 'no-referrer',
                'Content-Security-Policy':
                  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors 'self' https://games.vz.gay https://play.vz.gay;",
              },
            });
          }
        }
      }
      // Fall through to SPA host-aware standalone view
      return env.ASSETS.fetch(request);
    }

    // 3. Health & API Routes
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'vz-games',
        portalHost: env.APP_DOMAIN || 'games.vz.gay',
        wildcardHost: `*.${env.GAME_WILDCARD_DOMAIN || 'game.vz.gay'}`,
        bindings: {
          d1: Boolean(env.GAMES_DB),
          kv: Boolean(env.GAMES_KV),
          r2: Boolean(env.GAMES_R2),
        },
      });
    }

    if (url.pathname === '/api/games' && request.method === 'GET') {
      if (!env.GAMES_DB) {
        return json({ games: [], source: 'client-fallback' });
      }
      const rows = await env.GAMES_DB.prepare(
        'SELECT * FROM games ORDER BY featured DESC, plays_count DESC, updated_at DESC LIMIT 200'
      ).all();
      return json({ games: rows.results, source: 'd1' });
    }

    if (url.pathname === '/api/games' && request.method === 'POST') {
      const user = await verifyAuth0Bearer(request, auth0Domain);
      if (!user) return json({ error: 'Unauthorized: Auth0 SSO token required.' }, 401);
      if (!env.GAMES_DB) return json({ error: 'GAMES_DB binding not configured.' }, 503);

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || '').trim().slice(0, 80);
      const slugCheck = validateGameSlug(String(body.slug || title));
      if (!title || !slugCheck.valid) {
        return json({ error: slugCheck.errorEn || 'Invalid title or slug.' }, 400);
      }

      const routingKind = body.routingKind === 'standalone' ? 'standalone' : 'mini';
      const sourceHtml = String(body.sourceHtml || '');
      const sourceCss = String(body.sourceCss || '');
      const sourceJs = String(body.sourceJs || '');
      if (sourceHtml.length + sourceCss.length + sourceJs.length > MAX_GAME_BUNDLE_BYTES) {
        return json({ error: 'Game bundle exceeds 512 KB limit.' }, 413);
      }

      const externalUrl = body.externalSubdomainUrl
        ? sanitizeSafeUrl(String(body.externalSubdomainUrl))
        : null;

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
          String(body.subtitle || '').trim().slice(0, 140),
          String(body.description || '').trim().slice(0, 1000),
          routingKind,
          String(body.category || 'arcade_reflex'),
          JSON.stringify(Array.isArray(body.audiences) ? body.audiences : ['all_ages']),
          body.seniorFriendly ? 1 : 0,
          body.status === 'draft' || body.status === 'unlisted' ? body.status : 'published',
          externalUrl,
          r2Key,
          sourceHtml,
          sourceCss,
          sourceJs,
          String(body.coverTheme || 'cobalt'),
          String(body.iconName || 'gamepad-2'),
          String(body.version || '1.0.0').slice(0, 20),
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

      return json({ ok: true, id, slug: slugCheck.normalized }, 201);
    }

    if (url.pathname === '/api/legal/abuse-report' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const allowed = new Set(['gay_rights', 'li_phishing_spam', 'dmca_copyright', 'pdp_privacy', 'malicious_code']);
      const category = String(body.category || '');
      const targetUrl = sanitizeSafeUrl(String(body.targetUrl || ''));
      const reporterEmail = String(body.reporterEmail || '').trim();
      const details = String(body.details || '').trim();

      if (!allowed.has(category) || !targetUrl || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail) || details.length < 10) {
        return json({ error: 'Invalid abuse report payload.' }, 400);
      }

      const ticketId = `VZG-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const submittedAt = new Date().toISOString();
      if (env.GAMES_DB) {
        await env.GAMES_DB.prepare(
          'INSERT INTO abuse_reports (ticket_id, category, target_url, reporter_email, details, submitted_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
          .bind(ticketId, category, targetUrl, reporterEmail, details.slice(0, 2000), submittedAt)
          .run();
      }
      return json({ ok: true, report: { ticketId, category, targetUrl, reporterEmail, details, submittedAt } }, 201);
    }

    return env.ASSETS.fetch(request);
  },
};
