import { buildSandboxedGameDocument } from './routingEngine';

export type StudioPwaOrientation = 'any' | 'portrait' | 'landscape';

export interface StudioPwaExportConfig {
  title: string;
  shortName?: string;
  slug: string;
  description?: string;
  themeColor?: string;
  backgroundColor?: string;
  orientation?: StudioPwaOrientation;
  html: string;
  css: string;
  js: string;
}

export interface StudioPwaFile {
  path: string;
  content: string | Uint8Array;
  mimeType: string;
}

export interface StudioPwaArchiveResult {
  fileName: string;
  bytes: Uint8Array;
  files: StudioPwaFile[];
}

const textEncoder = new TextEncoder();

// Precomputed standard IEEE 802.3 CRC-32 lookup table (used by both ZIP and PNG)
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function computeAdler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  const MOD = 65521;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

export function sanitizePwaShortName(title: string, fallback = 'VZ Game'): string {
  const cleaned = title.replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback.slice(0, 12);
  if (cleaned.length <= 12) return cleaned;
  return cleaned.slice(0, 12).trim();
}

export function sanitizeHexColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function parseHexRgb(hex: string): [number, number, number] {
  const safe = sanitizeHexColor(hex, '#2563EB');
  return [
    parseInt(safe.slice(1, 3), 16),
    parseInt(safe.slice(3, 5), 16),
    parseInt(safe.slice(5, 7), 16),
  ];
}

function extractInitials(title: string): string {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'VZ';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a crisp branded SVG icon with rounded-square backdrop and initials.
 */
export function buildStudioAppIconSvg(
  title: string,
  themeColor: string,
  backgroundColor: string
): string {
  const safeTheme = sanitizeHexColor(themeColor, '#2563EB');
  const safeBg = sanitizeHexColor(backgroundColor, '#0B0D11');
  const initials = escapeXml(extractInitials(title));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="vzGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${safeBg}" />
      <stop offset="100%" stop-color="${safeTheme}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#vzGrad)" />
  <rect x="44" y="44" width="424" height="424" rx="84" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="10" />
  <text x="256" y="302" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="184" font-weight="800" fill="#FFFFFF" letter-spacing="-6">${initials}</text>
</svg>
`;
}

/**
 * Generates a valid, uncompressed-deflate PNG icon (e.g. 192x192 or 512x512)
 * without any DOM/Canvas or native dependencies, so exported Studio PWAs
 * satisfy Chromium, Android, and iOS Safari PNG icon install requirements.
 */
export function buildBrandedPngIcon(
  size: number,
  themeColor: string,
  backgroundColor: string
): Uint8Array {
  const [tr, tg, tb] = parseHexRgb(themeColor);
  const [br, bg, bb] = parseHexRgb(backgroundColor);

  // Raw scanlines: 1 filter byte (0) + size * 4 RGBA bytes per row
  const rowBytes = 1 + size * 4;
  const raw = new Uint8Array(rowBytes * size);
  const center = size / 2;
  const innerRadius = size * 0.34;
  const outerBorder = size * 0.42;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowBytes;
    raw[rowOffset] = 0; // Filter type 0 (None)
    const tY = y / Math.max(1, size - 1);
    for (let x = 0; x < size; x++) {
      const px = rowOffset + 1 + x * 4;
      const tX = x / Math.max(1, size - 1);
      const blend = (tX * 0.55 + tY * 0.45);

      let r = Math.round(br + (tr - br) * blend);
      let g = Math.round(bg + (tg - bg) * blend);
      let b = Math.round(bb + (tb - bb) * blend);

      // Clean geometric diamond + inner emblem inside safe maskable zone (80%)
      const dx = Math.abs(x - center);
      const dy = Math.abs(y - center);
      const manhattan = dx + dy;
      const radial = Math.hypot(dx, dy);

      if (radial >= outerBorder - 3 && radial <= outerBorder + 3) {
        r = Math.min(255, r + 55);
        g = Math.min(255, g + 55);
        b = Math.min(255, b + 55);
      } else if (manhattan <= innerRadius && manhattan >= innerRadius * 0.48) {
        r = 255;
        g = 255;
        b = 255;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  // Wrap raw scanlines in valid zlib stream using uncompressed DEFLATE blocks (<=65535 bytes each)
  const MAX_BLOCK = 65535;
  const blockCount = Math.ceil(raw.length / MAX_BLOCK);
  const zlibSize = 2 + raw.length + blockCount * 5 + 4;
  const zlib = new Uint8Array(zlibSize);
  let pos = 0;
  zlib[pos++] = 0x78; // CMF: deflate, 32K window
  zlib[pos++] = 0x01; // FLG: no preset dict, check bits

  for (let offset = 0; offset < raw.length; offset += MAX_BLOCK) {
    const len = Math.min(MAX_BLOCK, raw.length - offset);
    const isFinal = offset + len >= raw.length ? 1 : 0;
    zlib[pos++] = isFinal; // BFINAL + BTYPE=00 (stored)
    zlib[pos++] = len & 0xff;
    zlib[pos++] = (len >>> 8) & 0xff;
    const nlen = (~len) & 0xffff;
    zlib[pos++] = nlen & 0xff;
    zlib[pos++] = (nlen >>> 8) & 0xff;
    zlib.set(raw.subarray(offset, offset + len), pos);
    pos += len;
  }

  const adler = computeAdler32(raw);
  zlib[pos++] = (adler >>> 24) & 0xff;
  zlib[pos++] = (adler >>> 16) & 0xff;
  zlib[pos++] = (adler >>> 8) & 0xff;
  zlib[pos++] = adler & 0xff;

  const makeChunk = (type: string, data: Uint8Array): Uint8Array => {
    const chunk = new Uint8Array(12 + data.length);
    const view = new DataView(chunk.buffer);
    view.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) {
      chunk[4 + i] = type.charCodeAt(i);
    }
    chunk.set(data, 8);
    const crc = computeCrc32(chunk.subarray(4, 8 + data.length));
    view.setUint32(8 + data.length, crc, false);
    return chunk;
  };

  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, size, false);
  ihdrView.setUint32(4, size, false);
  ihdrData[8] = 8; // bit depth 8
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = makeChunk('IHDR', ihdrData);
  const idat = makeChunk('IDAT', zlib);
  const iend = makeChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(signature.length + ihdr.length + idat.length + iend.length);
  let out = 0;
  png.set(signature, out);
  out += signature.length;
  png.set(ihdr, out);
  out += ihdr.length;
  png.set(idat, out);
  out += idat.length;
  png.set(iend, out);
  return png;
}

/**
 * Pure TypeScript, zero-dependency ZIP archive encoder (Store method 0 with valid CRC-32).
 * Compatible with Windows Explorer, macOS Archive Utility, Linux unzip, Android, and iOS Files.
 */
export function createZipArchive(
  entries: Array<{ name: string; data: string | Uint8Array }>
): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;

  // Fixed reproducible DOS date/time (2026-11-27 12:00:00)
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 27;

  for (const entry of entries) {
    const cleanName = entry.name.replace(/^\/+/, '');
    const nameBytes = textEncoder.encode(cleanName);
    const dataBytes =
      typeof entry.data === 'string' ? textEncoder.encode(entry.data) : entry.data;
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + filename + data)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lhView = new DataView(localHeader.buffer);
    lhView.setUint32(0, 0x04034b50, true); // PK\x03\x04
    lhView.setUint16(4, 20, true); // version needed 2.0
    lhView.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lhView.setUint16(8, 0, true); // compression: 0 (store)
    lhView.setUint16(10, dosTime, true);
    lhView.setUint16(12, dosDate, true);
    lhView.setUint32(14, crc, true);
    lhView.setUint32(18, size, true);
    lhView.setUint32(22, size, true);
    lhView.setUint16(26, nameBytes.length, true);
    lhView.setUint16(28, 0, true); // extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const chView = new DataView(centralHeader.buffer);
    chView.setUint32(0, 0x02014b50, true); // PK\x01\x02
    chView.setUint16(4, 20, true); // version made by
    chView.setUint16(6, 20, true); // version needed
    chView.setUint16(8, 0x0800, true); // UTF-8 flag
    chView.setUint16(10, 0, true); // compression: store
    chView.setUint16(12, dosTime, true);
    chView.setUint16(14, dosDate, true);
    chView.setUint32(16, crc, true);
    chView.setUint32(20, size, true);
    chView.setUint32(24, size, true);
    chView.setUint16(28, nameBytes.length, true);
    chView.setUint16(30, 0, true); // extra len
    chView.setUint16(32, 0, true); // comment len
    chView.setUint16(34, 0, true); // disk start
    chView.setUint16(36, 0, true); // internal attrs
    chView.setUint32(38, 0, true); // external attrs
    chView.setUint32(42, localOffset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    localOffset += localHeader.length + dataBytes.length;
  }

  const centralDirSize = centralParts.reduce((acc, part) => acc + part.length, 0);

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // PK\x05\x06
  eocdView.setUint16(4, 0, true); // disk number
  eocdView.setUint16(6, 0, true); // disk with central dir
  eocdView.setUint16(8, entries.length, true);
  eocdView.setUint16(10, entries.length, true);
  eocdView.setUint32(12, centralDirSize, true);
  eocdView.setUint32(16, localOffset, true);
  eocdView.setUint16(20, 0, true); // comment length

  const totalLength = localOffset + centralDirSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}

function injectPwaHeadAndShell(
  baseDoc: string,
  opts: {
    shortName: string;
    themeColor: string;
    includeManifestAndSw: boolean;
  }
): string {
  const pwaHeadTags = opts.includeManifestAndSw
    ? `  <meta name="theme-color" content="${opts.themeColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="${escapeXml(opts.shortName)}" />
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="icon" type="image/svg+xml" href="./icon.svg" />
  <link rel="apple-touch-icon" sizes="192x192" href="./icon-192.png" />`
    : `  <meta name="theme-color" content="${opts.themeColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />`;

  const pwaRuntimeScript = opts.includeManifestAndSw
    ? `<script>
(function(){
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('./sw.js').catch(function(){});
    });
  }
  var deferredPrompt = null;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Install App';
  btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9999;display:none;padding:7px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.22);background:${opts.themeColor};color:#fff;font:600 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.28);';
  document.addEventListener('DOMContentLoaded', function(){ document.body.appendChild(btn); });
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    btn.style.display = 'inline-flex';
  });
  window.addEventListener('appinstalled', function(){
    deferredPrompt = null;
    btn.style.display = 'none';
  });
  btn.addEventListener('click', function(){
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(function(){
      deferredPrompt = null;
      btn.style.display = 'none';
    });
  });
})();
</script>`
    : '';

  let result = baseDoc.replace('</head>', `${pwaHeadTags}\n</head>`);
  if (pwaRuntimeScript) {
    result = result.replace('</body>', `${pwaRuntimeScript}\n</body>`);
  }
  return result;
}

/**
 * Generates all files required for a standalone, multi-OS installable PWA bundle
 * exported from Creator Studio.
 */
export function buildStudioPwaFiles(config: StudioPwaExportConfig): StudioPwaFile[] {
  const safeSlug =
    config.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'vz-studio-game';
  const appTitle = config.title.trim() || 'VZ Studio Game';
  const shortName = sanitizePwaShortName(config.shortName || appTitle);
  const themeColor = sanitizeHexColor(config.themeColor, '#2563EB');
  const backgroundColor = sanitizeHexColor(config.backgroundColor, '#0B0D11');
  const orientation: StudioPwaOrientation = config.orientation || 'any';
  const description =
    config.description?.trim() ||
    `${appTitle} — Installable HTML5 PWA game created with VZ Games Creator Studio.`;

  const baseDoc = buildSandboxedGameDocument({
    title: appTitle,
    html: config.html,
    css: config.css,
    js: config.js,
  });

  const indexHtml = injectPwaHeadAndShell(baseDoc, {
    shortName,
    themeColor,
    includeManifestAndSw: true,
  });

  const manifestObj = {
    id: `./?app=${safeSlug}`,
    name: appTitle,
    short_name: shortName,
    description,
    start_url: './index.html',
    scope: './',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone'],
    orientation,
    theme_color: themeColor,
    background_color: backgroundColor,
    categories: ['games', 'entertainment'],
    launch_handler: {
      client_mode: 'navigate-existing',
    },
    icons: [
      {
        src: './icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: './icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };

  const cacheName = `vz-app-${safeSlug}-v1`;
  const swJs = `const CACHE_NAME = '${cacheName}';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
`;

  const iconSvg = buildStudioAppIconSvg(appTitle, themeColor, backgroundColor);
  const icon192 = buildBrandedPngIcon(192, themeColor, backgroundColor);
  const icon512 = buildBrandedPngIcon(512, themeColor, backgroundColor);

  const readmeTxt = `${appTitle} — Standalone Multi-OS PWA Bundle
Generated by VZ Games Creator Studio (games.vz.gay)

FILES INCLUDED:
- index.html             : Complete playable game with Service Worker & Install App button
- manifest.webmanifest   : W3C Web App Manifest (standalone, single-window, icons)
- sw.js                  : Offline-first Cache Service Worker
- icon.svg               : Vector app emblem
- icon-192.png           : 192x192 PNG icon (Android, iOS/iPadOS Apple Touch, Desktop)
- icon-512.png           : 512x512 PNG icon (Splash Screen & Maskable Safe Zone)

HOW TO DEPLOY & INSTALL AS AN APP (MULTI-OS):
1. Upload this folder to any HTTPS static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages)
   OR test locally via: npx serve .
2. Open the HTTPS/localhost URL in a supported browser:
   - Windows / Linux / ChromeOS (Chrome, Edge, Brave): Click "Install App" or the address bar install icon.
   - macOS (Safari 17+): Menu File -> Add to Dock (or Chrome/Edge -> Install App).
   - Android (Chrome / Edge / Samsung Internet): Tap "Install App" or Menu -> Add to Home Screen.
   - iPhone & iPad (Safari): Tap Share -> Add to Home Screen.
`;

  return [
    { path: 'index.html', content: indexHtml, mimeType: 'text/html' },
    {
      path: 'manifest.webmanifest',
      content: `${JSON.stringify(manifestObj, null, 2)}\n`,
      mimeType: 'application/manifest+json',
    },
    { path: 'sw.js', content: swJs, mimeType: 'application/javascript' },
    { path: 'icon.svg', content: iconSvg, mimeType: 'image/svg+xml' },
    { path: 'icon-192.png', content: icon192, mimeType: 'image/png' },
    { path: 'icon-512.png', content: icon512, mimeType: 'image/png' },
    { path: 'README.txt', content: readmeTxt, mimeType: 'text/plain' },
  ];
}

export function buildStudioPwaZip(config: StudioPwaExportConfig): StudioPwaArchiveResult {
  const safeSlug =
    config.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'vz-studio-game';
  const files = buildStudioPwaFiles(config);
  const bytes = createZipArchive(files.map((f) => ({ name: f.path, data: f.content })));
  return {
    fileName: `${safeSlug}-pwa-app.zip`,
    bytes,
    files,
  };
}

export function buildStandaloneHtmlExport(config: StudioPwaExportConfig): {
  fileName: string;
  html: string;
} {
  const safeSlug =
    config.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'vz-studio-game';
  const appTitle = config.title.trim() || 'VZ Studio Game';
  const shortName = sanitizePwaShortName(config.shortName || appTitle);
  const themeColor = sanitizeHexColor(config.themeColor, '#2563EB');

  const baseDoc = buildSandboxedGameDocument({
    title: appTitle,
    html: config.html,
    css: config.css,
    js: config.js,
  });

  return {
    fileName: `${safeSlug}-standalone.html`,
    html: injectPwaHeadAndShell(baseDoc, {
      shortName,
      themeColor,
      includeManifestAndSw: false,
    }),
  };
}
