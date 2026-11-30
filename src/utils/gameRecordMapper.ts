import type {
  AudienceSegment,
  BuiltinGameKey,
  GameCategory,
  GamePublishStatus,
  GameRecord,
  GameRoutingKind,
  ScoreEntry,
} from '../types/games';
import { normalizeSlug, sanitizeSafeUrl } from './routingEngine';
import {
  extractStudioProjectManifest,
  mapPlayModeToRecordMultiplayer,
} from './studioBuilderEngine';

export const ALL_AGE_SEGMENTS: AudienceSegment[] = ['all_ages', 'kids', 'teens', 'adults', 'seniors'];
export const INDIVIDUAL_AGE_SEGMENTS: AudienceSegment[] = ['kids', 'teens', 'adults', 'seniors'];

export const GAME_CATEGORY_LIST: GameCategory[] = [
  'arcade_reflex',
  'action_shooter',
  'strategy_board',
  'card_casino',
  'education_quiz',
  'casual_relax',
  'logic_puzzle',
  'word_language',
  'memory_focus',
  'simulation_tycoon',
  'narrative_interactive',
];

export const ALLOWED_CATEGORIES = new Set<GameCategory>(GAME_CATEGORY_LIST);

export const ALLOWED_THEMES = new Set<GameRecord['coverTheme']>([
  'cobalt',
  'emerald',
  'amber',
  'slate',
  'rose',
  'teal',
]);

export const ALLOWED_AUDIENCES = new Set<AudienceSegment>(ALL_AGE_SEGMENTS);

export const ALLOWED_BUILTIN_KEYS = new Set<BuiltinGameKey>([
  'kata-nusantara',
  'cari-kata',
  'taktik-2048',
  'neon-orbit',
  'sudoku-klasik',
  'sandi-memori',
  'ranjau-logika',
  'reversi-duel',
  'catur-mini',
  'nonogram-piksel',
  'hitung-cepat',
  'solitaire-santai',
  'kuis-nusantara',
  'tts-mini',
  'ular-neon',
  'pemecah-bata',
  'dam-taktis',
  'jaringan-energi',
  'duel-kartu-strategi',
  'kerajaan-nusantara',
  'benteng-nusantara',
  'congklak-nusantara',
  'balok-jatuh',
  'mahjong-santuy',
  'empat-beruntun',
  'gudang-logika',
  'terbang-nusantara',
  'tangkap-bintang',
  'cocok-kartu-satwa',
  'kanvas-piksel',
  'tangga-kata-ceria',
  'batu-gunting-strategi',
  'tebak-bendera-dunia',
  'bubble-pop-ceria',
  'blackjack-21',
  'penjaga-galaksi',
  'uno-warna-nusantara',
  'lab-kimia-unsur',
  'lampu-logika',
  'arena-bertahan-aksi',
  'warung-kopi-tycoon',
  'gomoku-lima-baris',
  'perang-armada-laut',
  'tic-tac-toe-duel',
  'dots-and-boxes',
  'duel-pong-neon',
  'math-duel-arena',
  'ular-tangga-nusantara',
  'ludo-mini-nusantara',
  'bom-taktis-arena',
  'undercover-kata-rahasia',
  'kuis-pesta-pertempuran',
  'balap-ketik-cepat',
  'tank-taktis-pvp',
  'rebutan-kubah-neon',
  'duel-meriam-artileri',
  'heksagon-penakluk',
  'perang-kartu-tinggi',
  'duel-geografi-nusantara',
  'pancing-laguna-santai',
  'kode-rahasia-master',
  'rantai-kata-duel',
  'duel-memori-pasangan',
  'bursa-rempah-niaga',
  'sidang-dewan-kerajaan',
  'lentera-kilat',
  'benteng-gurun-badai',
  'kafilah-jalur-sutra',
  'dek-hikayat-elemen',
  'bintang-ilmu-falak',
  'taman-mozaik-batik',
  'neraca-timbangan-emas',
  'jembatan-lima-bahasa',
  'pola-gamelan-oud',
  'bandar-rempah-kopi',
  'hikayat-dua-samudra',
  'layang-angin-senja',
  'panah-surya-oasis',
  'kapal-pinisi-badai',
  'catur-benteng-keraton',
  'kartu-sultan-pasar',
  'domino-bintang-lima',
  'jelajah-herbal-rempah',
  'hitung-hisab-kilat',
  'racik-teh-rempah',
  'kolam-koi-teratai',
  'gerbang-sandi-astrolab',
  'labirin-cahaya-cermin',
  'peribahasa-lima-basa',
  'susun-aksara-pasar',
  'pasangan-motif-tenun',
  'jejak-bintang-pelaut',
  'kebun-kurma-cengkeh',
  'bengkel-batik-keramik',
  'musafir-seribu-kota',
  'sidang-penjaga-pustaka',
]);

export const ALLOWED_STATUSES = new Set<GamePublishStatus>(['published', 'draft', 'unlisted']);

/**
 * Safely parses audience segments from either a JS array or a JSON-encoded D1 column.
 * Guarantees at least one valid audience segment so UI renderers never crash on `.map()`.
 */
export function normalizeAudiences(input: unknown): AudienceSegment[] {
  let rawList: unknown[] = [];
  if (Array.isArray(input)) {
    rawList = input;
  } else if (typeof input === 'string' && input.trim()) {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) {
        rawList = parsed;
      }
    } catch {
      rawList = input
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  const deduped: AudienceSegment[] = [];
  for (const item of rawList) {
    if (typeof item === 'string' && ALLOWED_AUDIENCES.has(item as AudienceSegment)) {
      const seg = item as AudienceSegment;
      if (!deduped.includes(seg)) {
        deduped.push(seg);
      }
    }
  }

  if (deduped.includes('all_ages')) {
    return [...ALL_AGE_SEGMENTS];
  }
  return deduped.length > 0 ? deduped : [...ALL_AGE_SEGMENTS];
}

/**
 * UI rule for Creator Studio audience selector:
 * - Default is 'all_ages' (all segments), and every specific age button remains directly clickable.
 * - Clicking any specific age ('kids', 'teens', 'adults', 'seniors') while 'all_ages' is active
 *   automatically deactivates 'all_ages' and selects that specific age.
 * - While specific ages are active, users can freely toggle multiple segments in canonical order.
 * - Selecting all 4 individual ages promotes back to 'all_ages'; deselecting the last remaining
 *   specific age safely falls back to 'all_ages' so the audience list is never empty.
 */
export function toggleAudienceSelection(
  current: AudienceSegment[],
  clicked: AudienceSegment
): AudienceSegment[] {
  const isAllAgesActive = current.includes('all_ages');

  if (clicked === 'all_ages') {
    return [...ALL_AGE_SEGMENTS];
  }

  if (isAllAgesActive) {
    return [clicked];
  }

  const nextSet = new Set<AudienceSegment>(
    current.filter((x) => x !== 'all_ages' && ALLOWED_AUDIENCES.has(x))
  );
  if (nextSet.has(clicked)) {
    nextSet.delete(clicked);
  } else {
    nextSet.add(clicked);
  }

  if (nextSet.size === 0 || INDIVIDUAL_AGE_SEGMENTS.every((seg) => nextSet.has(seg))) {
    return [...ALL_AGE_SEGMENTS];
  }

  return INDIVIDUAL_AGE_SEGMENTS.filter((seg) => nextSet.has(seg));
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : val == null ? fallback : String(val);
}

function asOptionalString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Maps either a snake_case Cloudflare D1 SQLite row or a camelCase API object into a strict,
 * defensive GameRecord. Strips private creator email by default so public APIs never leak PII.
 */
export function normalizeGameRecord(
  raw: unknown,
  options: { includePrivateEmail?: boolean } = {}
): GameRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;

  const rawSlug = asString(row.slug).trim();
  const slug = normalizeSlug(rawSlug);
  const title = asString(row.title).trim();
  if (!slug || !title) return null;

  const id = asString(row.id).trim() || `game-${slug}`;

  const rawRouting = asString(row.routingKind ?? row.routing_kind).trim().toLowerCase();
  const routingKind: GameRoutingKind = rawRouting === 'standalone' ? 'standalone' : 'mini';

  const rawCategory = asString(row.category).trim() as GameCategory;
  const category: GameCategory = ALLOWED_CATEGORIES.has(rawCategory)
    ? rawCategory
    : 'arcade_reflex';

  const rawTheme = asString(row.coverTheme ?? row.cover_theme).trim() as GameRecord['coverTheme'];
  const coverTheme: GameRecord['coverTheme'] = ALLOWED_THEMES.has(rawTheme) ? rawTheme : 'cobalt';

  const rawStatus = asString(row.status).trim() as GamePublishStatus;
  const status: GamePublishStatus = ALLOWED_STATUSES.has(rawStatus) ? rawStatus : 'published';

  const rawBuiltin = asOptionalString(row.builtinKey ?? row.builtin_key);
  const builtinKey =
    rawBuiltin && ALLOWED_BUILTIN_KEYS.has(rawBuiltin as BuiltinGameKey)
      ? (rawBuiltin as BuiltinGameKey)
      : undefined;

  const rawExternalUrl = asOptionalString(row.externalSubdomainUrl ?? row.external_subdomain_url);
  const externalSubdomainUrl =
    routingKind === 'standalone' && rawExternalUrl
      ? sanitizeSafeUrl(rawExternalUrl) || undefined
      : undefined;

  const playsRaw = Number(row.playsCount ?? row.plays_count ?? 0);
  const playsCount = Number.isFinite(playsRaw) && playsRaw >= 0 ? Math.floor(playsRaw) : 0;

  const avgRaw = Number(row.avgMinutes ?? row.avg_minutes ?? 5);
  const avgMinutes =
    Number.isFinite(avgRaw) && avgRaw >= 1 ? Math.min(120, Math.round(avgRaw)) : 5;

  const seniorVal = row.seniorFriendly ?? row.senior_friendly;
  const seniorFriendly = seniorVal === true || seniorVal === 1 || seniorVal === '1';

  const featuredVal = row.featured;
  const featured = featuredVal === true || featuredVal === 1 || featuredVal === '1';

  const nowIso = new Date().toISOString();

  const rawComplexity = asOptionalString(row.complexity);
  const complexity: GameRecord['complexity'] =
    rawComplexity === 'simple' || rawComplexity === 'medium' || rawComplexity === 'complex'
      ? rawComplexity
      : avgMinutes >= 8
      ? 'complex'
      : avgMinutes >= 6
      ? 'medium'
      : 'simple';

  const rawSourceJs =
    typeof (row.sourceJs ?? row.source_js) === 'string'
      ? String(row.sourceJs ?? row.source_js)
      : undefined;
  const embeddedStudio = rawSourceJs ? extractStudioProjectManifest(rawSourceJs) : null;

  const rawMp = asOptionalString(row.multiplayer);
  const multiplayer: GameRecord['multiplayer'] =
    rawMp === 'online' || rawMp === 'local'
      ? rawMp
      : embeddedStudio
      ? mapPlayModeToRecordMultiplayer(embeddedStudio.playMode)
      : undefined;

  const rawMaxPlayers = Number(row.maxPlayers ?? row.max_players ?? embeddedStudio?.maxPlayers ?? 0);
  const maxPlayers =
    Number.isFinite(rawMaxPlayers) && rawMaxPlayers >= 2
      ? Math.min(8, Math.round(rawMaxPlayers))
      : undefined;

  return {
    id,
    slug,
    title: title.slice(0, 80),
    subtitle: asString(row.subtitle).trim().slice(0, 140),
    description: asString(row.description).trim().slice(0, 1000),
    routingKind,
    category,
    complexity,
    multiplayer,
    maxPlayers,
    audiences: normalizeAudiences(row.audiences ?? row.audiences_json),
    seniorFriendly,
    status,
    builtinKey,
    externalSubdomainUrl,
    altDomain: asOptionalString(row.altDomain ?? row.alt_domain),
    sourceHtml:
      typeof (row.sourceHtml ?? row.source_html) === 'string'
        ? String(row.sourceHtml ?? row.source_html)
        : undefined,
    sourceCss:
      typeof (row.sourceCss ?? row.source_css) === 'string'
        ? String(row.sourceCss ?? row.source_css)
        : undefined,
    sourceJs:
      typeof (row.sourceJs ?? row.source_js) === 'string'
        ? String(row.sourceJs ?? row.source_js)
        : undefined,
    coverTheme,
    iconName: asString(row.iconName ?? row.icon_name, 'gamepad-2').trim().slice(0, 32) || 'gamepad-2',
    version: asString(row.version, '1.0.0').trim().slice(0, 20) || '1.0.0',
    authorId: asString(row.authorId ?? row.author_id).trim(),
    authorName: asString(row.authorName ?? row.author_name, 'VZ Creator').trim() || 'VZ Creator',
    authorEmail: options.includePrivateEmail
      ? asString(row.authorEmail ?? row.author_email).trim().toLowerCase()
      : '',
    playsCount,
    avgMinutes,
    featured,
    standaloneApproved:
      typeof row.standaloneApproved === 'boolean' ? row.standaloneApproved : undefined,
    legacyStandaloneRedirected:
      typeof row.legacyStandaloneRedirected === 'boolean'
        ? row.legacyStandaloneRedirected
        : undefined,
    createdAt: asString(row.createdAt ?? row.created_at, nowIso) || nowIso,
    updatedAt: asString(row.updatedAt ?? row.updated_at, nowIso) || nowIso,
  };
}

/**
 * Normalizes a ScoreEntry from either D1 snake_case or camelCase JSON.
 */
export function normalizeScoreEntry(raw: unknown): ScoreEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const gameSlug = normalizeSlug(asString(row.gameSlug ?? row.game_slug));
  if (!gameSlug) return null;

  const rawScore = Number(row.score ?? 0);
  const score =
    Number.isFinite(rawScore) && rawScore >= 0 ? Math.min(10_000_000, Math.round(rawScore)) : 0;

  const clientRunId = asString(row.clientRunId ?? row.client_run_id).trim().slice(0, 64) || undefined;
  const playerSub = asString(row.playerSub ?? row.player_sub).trim().slice(0, 128) || undefined;
  const ownerTypeRaw = asString(row.ownerType ?? row.owner_type).trim();
  const ownerType: 'sso' | 'guest' | undefined =
    ownerTypeRaw === 'sso' || ownerTypeRaw === 'guest'
      ? ownerTypeRaw
      : playerSub
      ? 'sso'
      : undefined;
  const syncStatusRaw = asString(row.syncStatus).trim();
  const syncStatus: 'synced' | 'pending' | 'failed' =
    syncStatusRaw === 'pending' || syncStatusRaw === 'failed' ? syncStatusRaw : 'synced';

  return {
    id: asString(row.id).trim() || `sc-${gameSlug}-${score}`,
    clientRunId,
    gameSlug,
    playerName: asString(row.playerName ?? row.player_name, 'Pemain Tamu').trim().slice(0, 48) || 'Pemain Tamu',
    playerSub,
    ownerType,
    score,
    metricLabel: asString(row.metricLabel ?? row.metric_label, 'Poin').trim().slice(0, 32) || 'Poin',
    createdAt: asString(row.createdAt ?? row.created_at, new Date().toISOString()),
    syncStatus,
  };
}

/**
 * Merges remote persisted games (D1 / Express) with portal built-in seed games,
 * preventing 1 community game in D1 from hiding the 6 built-in portal mini-games.
 */
export function mergeCatalogWithSeeds(
  remoteRaw: unknown[],
  seedGames: GameRecord[]
): GameRecord[] {
  const seenSlugs = new Set<string>();
  const normalizedRemote: GameRecord[] = [];

  for (const item of remoteRaw) {
    const rec = normalizeGameRecord(item);
    if (rec && !seenSlugs.has(rec.slug)) {
      seenSlugs.add(rec.slug);
      normalizedRemote.push(rec);
    }
  }

  const remainingSeeds = seedGames.filter((seed) => !seenSlugs.has(seed.slug));
  return [...normalizedRemote, ...remainingSeeds];
}
