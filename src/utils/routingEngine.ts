import type { GameRecord, GameRoutingKind, ResolvedHostContext } from '../types/games';
import {
  extractStudioProjectManifest,
  stripStudioProjectManifest,
} from './studioBuilderEngine';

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
export function resolveGameDestination(
  game: Pick<GameRecord, 'slug' | 'routingKind' | 'externalSubdomainUrl' | 'standaloneApproved'>
): {
  displayHost: string;
  productionUrl: string;
  leavesPortalSubdomain: boolean;
  routeLabelId: string;
  routeLabelEn: string;
} {
  const slug = normalizeSlug(game.slug);
  if (game.routingKind === 'mini' || game.standaloneApproved === false) {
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

export const MAX_GAME_BUNDLE_BYTES = 1536 * 1024; // 1.5 MB limit per creator game source + uploaded audio assets

export interface SandboxAudioAssetInput {
  key: string;
  category: 'sfx' | 'bgm' | 'ui' | 'ambient';
  dataUrl: string;
  loop?: boolean;
  volume?: number;
}

export interface SandboxExtraFileInput {
  path: string;
  language: 'js' | 'css' | 'json';
  content: string;
}

export function buildSandboxedGameDocument(params: {
  title: string;
  html: string;
  css: string;
  js: string;
  description?: string;
  canonicalUrl?: string;
  authorName?: string;
  category?: string;
  robots?: string;
  googleSiteVerification?: string;
  audioAssets?: SandboxAudioAssetInput[];
  extraFiles?: SandboxExtraFileInput[];
  initialMixer?: {
    volumes: { master: number; ui: number; sfx: number; bgm: number };
    muted: { master: boolean; ui: boolean; sfx: boolean; bgm: boolean };
  };
}): string {
  const safeTitle = escapeHtml(params.title || 'VZ Game');
  const safeDesc = escapeHtml(
    (
      params.description ||
      `${params.title || 'VZ Game'} — Game HTML5 mandiri di ekosistem VZ Games (${PORTAL_HOST} & *.${GAME_WILDCARD_BASE}).`
    ).slice(0, 240)
  );
  const safeCanonical = params.canonicalUrl ? escapeHtml(params.canonicalUrl) : '';
  const safeRobots = escapeHtml(params.robots || 'index, follow, max-image-preview:large');
  const safeVerification = (params.googleSiteVerification || '').trim()
    ? escapeHtml((params.googleSiteVerification || '').trim())
    : '';
  const standaloneJsonLd = params.canonicalUrl
    ? JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        name: params.title || 'VZ Game',
        description:
          params.description ||
          `${params.title || 'VZ Game'} — Game web interaktif di ekosistem VZ Games.`,
        url: params.canonicalUrl,
        image: `https://${PORTAL_HOST}/og-cover.png?v=050`,
        inLanguage: ['id', 'en'],
        genre: params.category || 'arcade',
        gamePlatform: ['Web Browser', 'Mobile Web'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'All',
        author: {
          '@type': 'Person',
          name: params.authorName || 'VZ Creator',
        },
        publisher: {
          '@type': 'Organization',
          name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
          url: 'https://vz.gay',
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
        },
      }).replace(/<\/script/gi, '<\\/script')
    : '';
  const embedded = extractStudioProjectManifest(params.js);
  const effectiveExtraFiles = params.extraFiles ?? embedded?.extraFiles ?? [];
  const effectiveAudioAssets = params.audioAssets ?? embedded?.audioAssets ?? [];
  const cleanMainJs = stripStudioProjectManifest(params.js || '');

  const extraCss = effectiveExtraFiles
    .filter((f) => f.language === 'css')
    .map((f) => f.content)
    .join('\n');
  const extraJs = effectiveExtraFiles
    .filter((f) => f.language === 'js')
    .map((f) => `// File: ${f.path}\n${f.content}`)
    .join('\n\n');

  // Prevent closing </style> or </script> injection out of inline tags
  const safeCss = `${params.css || ''}\n${extraCss}`.replace(/<\/style/gi, '<\\/style');
  const safeJs = `${extraJs ? `${extraJs}\n\n` : ''}${cleanMainJs}`.replace(
    /<\/script/gi,
    '<\\/script'
  );

  // Filter audio assets strictly to validated data:audio/* URLs
  const safeAudioAssets = effectiveAudioAssets
    .filter((a) => typeof a.dataUrl === 'string' && a.dataUrl.startsWith('data:audio/'))
    .map((a) => ({
      key: String(a.key || '').slice(0, 40),
      category: a.category || 'sfx',
      dataUrl: a.dataUrl,
      loop: Boolean(a.loop || a.category === 'bgm' || a.category === 'ambient'),
      volume: Math.max(0, Math.min(1, Number(a.volume ?? 0.85))),
    }));

  const safeAudioJson = JSON.stringify(safeAudioAssets).replace(/<\/script/gi, '<\\/script');
  const safeMixerJson = JSON.stringify(
    params.initialMixer || {
      volumes: { master: 0.85, ui: 0.7, sfx: 0.85, bgm: 0.45 },
      muted: { master: false, ui: false, sfx: false, bgm: false },
    }
  ).replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none';" />
  <title>${safeTitle} · VZ Games</title>
  <meta name="description" content="${safeDesc}" />
  <meta name="robots" content="${safeRobots}" />
  <meta name="author" content="${escapeHtml(params.authorName || 'PT Galeri Langkah Bahagia Yuwana (galbay)')}" />${
    safeVerification
      ? `\n  <meta name="google-site-verification" content="${safeVerification}" />`
      : ''
  }${
    safeCanonical
      ? `\n  <link rel="canonical" href="${safeCanonical}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:site_name" content="VZ Games (${PORTAL_HOST})" />\n  <meta property="og:title" content="${safeTitle} · VZ Games" />\n  <meta property="og:description" content="${safeDesc}" />\n  <meta property="og:url" content="${safeCanonical}" />\n  <meta property="og:image" content="https://${PORTAL_HOST}/og-cover.png?v=050" />\n  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="twitter:title" content="${safeTitle} · VZ Games" />\n  <meta name="twitter:description" content="${safeDesc}" />`
      : ''
  }${
    standaloneJsonLd
      ? `\n  <script type="application/ld+json">${standaloneJsonLd}</script>`
      : ''
  }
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
(function(){
  var audioAssets = ${safeAudioJson};
  var assetMap = {};
  for (var i = 0; i < audioAssets.length; i++) {
    assetMap[audioAssets[i].key] = audioAssets[i];
  }
  var mixerState = ${safeMixerJson};
  var activeLoops = {};
  var synthCtx = null;

  function getGain(cat) {
    var ch = cat === 'ambient' ? 'bgm' : (cat === 'ui' || cat === 'bgm' ? cat : 'sfx');
    if (mixerState.muted && (mixerState.muted.master || mixerState.muted[ch])) return 0;
    var m = (mixerState.volumes && typeof mixerState.volumes.master === 'number') ? mixerState.volumes.master : 0.85;
    var v = (mixerState.volumes && typeof mixerState.volumes[ch] === 'number') ? mixerState.volumes[ch] : 0.8;
    return Math.max(0, Math.min(1, m * v));
  }

  function updateActiveLoops() {
    for (var k in activeLoops) {
      if (!Object.prototype.hasOwnProperty.call(activeLoops, k)) continue;
      var entry = activeLoops[k];
      var g = getGain(entry.category) * entry.baseVol;
      entry.el.volume = Math.max(0, Math.min(1, g));
      entry.el.muted = g <= 0;
    }
  }

  function synthTone(freq, dur, wave, baseVol, cat) {
    var g = getGain(cat || 'sfx');
    if (g <= 0) return;
    try {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!synthCtx) synthCtx = new AC();
      if (synthCtx.state === 'suspended') synthCtx.resume().catch(function(){});
      var osc = synthCtx.createOscillator();
      var gn = synthCtx.createGain();
      osc.type = wave || 'triangle';
      osc.frequency.setValueAtTime(freq, synthCtx.currentTime);
      gn.gain.setValueAtTime(Math.max(0.0002, baseVol * g), synthCtx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.0001, synthCtx.currentTime + dur);
      osc.connect(gn);
      gn.connect(synthCtx.destination);
      osc.start();
      osc.stop(synthCtx.currentTime + dur);
    } catch (e) {}
  }

  window.vzAudio = {
    list: function() { return audioAssets.slice(); },
    has: function(key) { return Boolean(assetMap[key]); },
    play: function(key) {
      var asset = assetMap[key];
      if (!asset) {
        this.playPreset(key && key.indexOf('bgm') >= 0 ? 'bgm' : key && key.indexOf('hit') >= 0 ? 'hit' : 'pickup');
        return;
      }
      var g = getGain(asset.category) * (asset.volume || 0.85);
      if (asset.loop) {
        if (!activeLoops[key]) {
          var bgEl = new Audio(asset.dataUrl);
          bgEl.loop = true;
          activeLoops[key] = { el: bgEl, category: asset.category, baseVol: asset.volume || 0.85 };
        }
        activeLoops[key].el.volume = Math.max(0, Math.min(1, g));
        activeLoops[key].el.muted = g <= 0;
        activeLoops[key].el.play().catch(function(){});
        return;
      }
      if (g <= 0) return;
      try {
        var el = new Audio(asset.dataUrl);
        el.volume = Math.max(0, Math.min(1, g));
        el.play().catch(function(){});
      } catch (e) {}
    },
    stop: function(key) {
      if (activeLoops[key]) {
        activeLoops[key].el.pause();
        activeLoops[key].el.currentTime = 0;
      }
    },
    playPreset: function(kind) {
      if (kind === 'click') synthTone(540, 0.055, 'triangle', 0.08, 'ui');
      else if (kind === 'hit') synthTone(165, 0.16, 'sawtooth', 0.1, 'sfx');
      else if (kind === 'victory') {
        synthTone(523.25, 0.12, 'triangle', 0.1, 'sfx');
        setTimeout(function(){ synthTone(659.25, 0.14, 'triangle', 0.1, 'sfx'); }, 80);
        setTimeout(function(){ synthTone(783.99, 0.22, 'triangle', 0.11, 'sfx'); }, 160);
      } else if (kind === 'bgm') {
        synthTone(392.0, 0.2, 'sine', 0.05, 'bgm');
      } else {
        synthTone(698.46, 0.09, 'triangle', 0.09, 'sfx');
        setTimeout(function(){ synthTone(880, 0.1, 'triangle', 0.09, 'sfx'); }, 55);
      }
    }
  };

  var mpStateListeners = [];
  var mpSyncListeners = [];
  var mpBridge = {
    roomCode: null,
    seat: 1,
    players: [],
    state: null,
    sendMove: function(action) {
      try { window.parent.postMessage({ type: 'vz_mp_send_move', action: action || {} }, '*'); } catch (e) {}
    },
    sendSync: function(payload) {
      try { window.parent.postMessage({ type: 'vz_mp_send_sync', payload: payload || {} }, '*'); } catch (e) {}
    },
    onState: function(fn) { if (typeof fn === 'function') mpStateListeners.push(fn); },
    onSync: function(fn) { if (typeof fn === 'function') mpSyncListeners.push(fn); }
  };

  window.vzGamesBridge = {
    reportScore: function(score, label) {
      try {
        window.parent.postMessage({ type: 'vz_game_score', score: Number(score) || 0, label: String(label || 'Skor') }, '*');
      } catch (e) {}
    },
    multiplayer: mpBridge,
    audio: window.vzAudio
  };

  window.addEventListener('message', function(ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'vz_audio_mixer' && msg.mixer) {
      mixerState = msg.mixer;
      updateActiveLoops();
    } else if (msg.type === 'vz_mp_state' && msg.snapshot) {
      mpBridge.roomCode = msg.snapshot.code || null;
      mpBridge.seat = msg.seat || 1;
      mpBridge.players = msg.snapshot.players || [];
      mpBridge.state = msg.snapshot.state || null;
      for (var i = 0; i < mpStateListeners.length; i++) {
        try { mpStateListeners[i](msg.snapshot, mpBridge.seat); } catch (e) {}
      }
    } else if (msg.type === 'vz_mp_sync') {
      for (var j = 0; j < mpSyncListeners.length; j++) {
        try { mpSyncListeners[j]({ fromSeat: msg.fromSeat, payload: msg.payload }); } catch (e) {}
      }
    }
  });
})();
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
