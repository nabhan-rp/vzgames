import type { GameRecord, GameRoutingKind, ResolvedHostContext } from '../types/games';

export const PORTAL_HOST = 'games.vz.gay';
export const GAME_WILDCARD_BASE = 'game.vz.gay';
export const PLAY_HUB_HOST = 'play.vz.gay';
export const MAIN_PORTAL_HOST = 'vz.gay';

export const RESERVED_GAME_SLUGS = new Set([
  'www',
  'api',
  'admin',
  'auth',
  'accounts',
  'myaccount',
  'mail',
  'links',
  'files',
  'file',
  'desk',
  'builder',
  'business',
  'go-blog',
  'goblog',
  'play',
  'app',
  'apps',
  'game',
  'games',
  'cdn',
  'media',
  'static',
  'assets',
  'view',
  'pub',
  'search',
  'support',
  'status',
  'legal',
  'changelog',
  'studio',
  'dashboard',
  'console',
  'root',
  'ns1',
  'ns2',
  'mail2',
  'smtp',
  'imap',
]);

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export interface SlugValidationResult {
  valid: boolean;
  normalized: string;
  errorId?: string;
  errorEn?: string;
}

export function validateGameSlug(
  rawSlug: string,
  existingSlugs: string[] = [],
  currentSlug?: string
): SlugValidationResult {
  const normalized = normalizeSlug(rawSlug);
  if (normalized.length < 3) {
    return {
      valid: false,
      normalized,
      errorId: 'Slug minimal 3 karakter (huruf kecil, angka, tanda hubung).',
      errorEn: 'Slug must be at least 3 characters (lowercase letters, numbers, hyphens).',
    };
  }
  if (!/^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      errorId: 'Slug harus diawali dan diakhiri huruf atau angka (tanpa karakter khusus).',
      errorEn: 'Slug must start and end with a letter or number (DNS-safe).',
    };
  }
  if (RESERVED_GAME_SLUGS.has(normalized)) {
    return {
      valid: false,
      normalized,
      errorId: `Slug "${normalized}" dicadangkan oleh sistem ekosistem vz.gay.`,
      errorEn: `Slug "${normalized}" is reserved by the vz.gay ecosystem.`,
    };
  }
  const taken = existingSlugs.some(
    (s) => s.toLowerCase() === normalized && s.toLowerCase() !== (currentSlug || '').toLowerCase()
  );
  if (taken) {
    return {
      valid: false,
      normalized,
      errorId: `Slug "${normalized}" sudah digunakan oleh game lain.`,
      errorEn: `Slug "${normalized}" is already taken by another game.`,
    };
  }
  return { valid: true, normalized };
}

/**
 * Computes canonical production URL & display host for a game based on routingKind:
 * - mini       -> https://games.vz.gay/play/<slug> (stays inside portal subdomain)
 * - standalone -> https://<slug>.game.vz.gay (routes to dedicated *.game.vz.gay sub-subdomain)
 */
export function resolveGameDestination(game: Pick<GameRecord, 'slug' | 'routingKind' | 'externalSubdomainUrl'>): {
  displayHost: string;
  productionUrl: string;
  leavesPortalSubdomain: boolean;
  routeLabelId: string;
  routeLabelEn: string;
} {
  const slug = normalizeSlug(game.slug);
  if (game.routingKind === 'mini') {
    return {
      displayHost: `${PORTAL_HOST}/play/${slug}`,
      productionUrl: `https://${PORTAL_HOST}/play/${slug}`,
      leavesPortalSubdomain: false,
      routeLabelId: 'Mini-Game (Tetap di games.vz.gay)',
      routeLabelEn: 'Mini-Game (Stays on games.vz.gay)',
    };
  }

  const standaloneHost = `${slug}.${GAME_WILDCARD_BASE}`;
  const safeExternal = game.externalSubdomainUrl ? sanitizeSafeUrl(game.externalSubdomainUrl) : null;
  return {
    displayHost: standaloneHost,
    productionUrl: safeExternal || `https://${standaloneHost}`,
    leavesPortalSubdomain: true,
    routeLabelId: `Subdomain Mandiri (${standaloneHost})`,
    routeLabelEn: `Standalone Subdomain (${standaloneHost})`,
  };
}

/**
 * Resolves incoming hostname (either real production Host header / window.location.hostname
 * or ?host= override in preview/dev) to portal dashboard vs *.game.vz.gay standalone runtime.
 */
export function resolveIncomingHost(hostHeader: string, queryHostOverride?: string | null): ResolvedHostContext {
  const candidate = (queryHostOverride || hostHeader || PORTAL_HOST)
    .toLowerCase()
    .trim()
    .split(':')[0];

  const wildcardSuffix = `.${GAME_WILDCARD_BASE}`;
  if (candidate.endsWith(wildcardSuffix) && candidate.length > wildcardSuffix.length) {
    const rawSub = candidate.slice(0, -wildcardSuffix.length);
    // Reject multi-level sub-sub-subdomains (e.g. a.b.game.vz.gay)
    if (rawSub && !rawSub.includes('.') && /^[a-z0-9-]+$/.test(rawSub)) {
      return {
        rawHost: candidate,
        mode: 'standalone_game',
        gameSlug: rawSub,
        canonicalOrigin: `https://${candidate}`,
      };
    }
  }

  return {
    rawHost: candidate || PORTAL_HOST,
    mode: 'portal',
    gameSlug: null,
    canonicalOrigin: `https://${PORTAL_HOST}`,
  };
}

/**
 * Strict URL sanitizer blocking javascript:, data:, vbscript:, and malformed links.
 */
export function sanitizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const MAX_GAME_BUNDLE_BYTES = 512 * 1024; // 512 KB limit per creator game source bundle

export function buildSandboxedGameDocument(params: {
  title: string;
  html: string;
  css: string;
  js: string;
}): string {
  const safeTitle = escapeHtml(params.title || 'VZ Game');
  // Prevent closing </style> or </script> injection out of inline tags
  const safeCss = (params.css || '').replace(/<\/style/gi, '<\\/style');
  const safeJs = (params.js || '').replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none';" />
  <title>${safeTitle}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: system-ui, -apple-system, sans-serif; }
    ${safeCss}
  </style>
</head>
<body>
${params.html || '<main style="display:grid;place-items:center;height:100vh;background:#0f172a;color:#f8fafc;"><h1>VZ Game Canvas</h1></main>'}
<script>
"use strict";
window.vzGamesBridge = {
  reportScore: function(score, label) {
    try {
      window.parent.postMessage({ type: 'vz_game_score', score: Number(score) || 0, label: String(label || 'Skor') }, '*');
    } catch (e) {}
  }
};
try {
${safeJs}
} catch (err) {
  var pre = document.createElement('pre');
  pre.style.cssText = 'position:fixed;bottom:12px;left:12px;right:12px;background:#7f1d1d;color:#fef2f2;padding:10px 12px;border-radius:8px;font-size:12px;white-space:pre-wrap;z-index:9999;';
  pre.textContent = 'Runtime error: ' + (err && err.message ? err.message : String(err));
  document.body.appendChild(pre);
}
</script>
</body>
</html>`;
}

export function buildRoutingSummary(routingKind: GameRoutingKind, slug: string): {
  host: string;
  url: string;
  external: boolean;
} {
  const norm = normalizeSlug(slug || 'my-game');
  if (routingKind === 'mini') {
    return {
      host: `${PORTAL_HOST}/play/${norm}`,
      url: `https://${PORTAL_HOST}/play/${norm}`,
      external: false,
    };
  }
  return {
    host: `${norm}.${GAME_WILDCARD_BASE}`,
    url: `https://${norm}.${GAME_WILDCARD_BASE}`,
    external: true,
  };
}
