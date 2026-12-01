import { getBuiltinGameHint, getBuiltinGameTitle } from '../data/allGamesI18n';
import { APP_CURRENT_VERSION } from '../data/legalData';
import { SEED_GAMES } from '../data/seedGames';
import type { ActiveView, GameCategory, GameRecord, Language, LegalTab } from '../types/games';
import {
  GAME_WILDCARD_BASE,
  PORTAL_HOST,
  escapeHtml,
  normalizeSlug,
  resolveGameDestination,
  resolveIncomingHost,
} from './routingEngine';

export const DEFAULT_TITLE = 'VZ Games — Portal 96+ Mini-Games & Creator Studio · games.vz.gay';
export const DEFAULT_DESCRIPTION =
  'Portal 96+ mini-games web lintas usia (remaja, dewasa, dan lansia) dengan dukungan 5 bahasa (Indonesia, Inggris, Jawa, Sunda, Arab), Voiceover Neural, & Multiplayer Online di games.vz.gay serta studio kreator HTML5 & PWA ke *.game.vz.gay.';
export const DEFAULT_KEYWORDS =
  'VZ Games, games.vz.gay, game.vz.gay, play.vz.gay, vz.gay, mini games gratis, PWA multi OS, game 5 bahasa, bahasa jawa sunda arab, benteng nusantara tower defense, duel kartu taktis, catur klasik, sudoku online, minesweeper, mahjong solitaire, ludo nusantara, congklak, HTML5 creator studio, PT Galeri Langkah Bahagia Yuwana, galbay';
export const BASE_ORIGIN = `https://${PORTAL_HOST}`;
export const OG_IMAGE_URL = `${BASE_ORIGIN}/og-cover.png?v=050`;

export const BUILTIN_GAMES_CATALOG: GameRecord[] = SEED_GAMES.filter((g) => Boolean(g.builtinKey));
export const BUILTIN_GAME_BY_SLUG = new Map<string, GameRecord>(
  SEED_GAMES.map((g) => [g.slug.toLowerCase(), g])
);

export const CATEGORY_LABELS_ID: Record<GameCategory, string> = {
  arcade_reflex: 'Arkade & Refleks Cepat',
  action_shooter: 'Aksi, Pertahanan & Taktis',
  strategy_board: 'Strategi & Papan Klasik',
  card_casino: 'Kartu & Taktik Dek',
  education_quiz: 'Edukasi, Sains & Kuis',
  casual_relax: 'Santai & Ramah Lansia',
  logic_puzzle: 'Teka-Teki & Logika',
  word_language: 'Kata & Bahasa (5 Bahasa)',
  memory_focus: 'Memori & Konsentrasi',
  simulation_tycoon: 'Simulasi, Kerajaan & Niaga',
  narrative_interactive: 'Cerita & Hikayat Interaktif',
};

export const VZ_ECOSYSTEM_SERVICES: ReadonlyArray<{
  name: string;
  host: string;
  url: string;
  category: string;
  summaryId: string;
}> = [
  {
    name: 'Portal Utama vz.gay',
    host: 'vz.gay',
    url: 'https://vz.gay',
    category: 'Portal Utama & Ekosistem',
    summaryId: 'Gerbang utama ekosistem layanan web dan SaaS multi-fitur PT Galeri Langkah Bahagia Yuwana (galbay).',
  },
  {
    name: 'VZ Games',
    host: 'games.vz.gay',
    url: 'https://games.vz.gay',
    category: 'Sosial, Media & Game',
    summaryId: 'Portal 96+ mini-games berbasis browser (5 bahasa, voiceover neural, Triple-Mode Multiplayer) dan studio kreator HTML5/PWA ke *.game.vz.gay.',
  },
  {
    name: 'VZ Play',
    host: 'play.vz.gay',
    url: 'https://play.vz.gay',
    category: 'Sosial, Media & Game',
    summaryId: 'Direktori game ringan dan aplikasi utilitas web interaktif yang berjalan berdampingan dengan VZ Games.',
  },
  {
    name: 'VZ Search',
    host: 'search.vz.gay',
    url: 'https://search.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Mesin pencari web utama di ekosistem vz.gay.',
  },
  {
    name: 'VZ Desk Suite',
    host: 'desk.vz.gay',
    url: 'https://desk.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Suite meja kerja digital dengan 17 aplikasi produktivitas, dokumen, desain 3D, analitik, dan komunikasi.',
  },
  {
    name: 'VZ View & Pub',
    host: 'view.vz.gay',
    url: 'https://view.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Subdomain publikasi hasil karya dan dokumen dari VZ Desk Suite (view.vz.gay & pub.vz.gay).',
  },
  {
    name: 'VZ Files',
    host: 'files.vz.gay',
    url: 'https://files.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Layanan berbagi dan transfer file sementara berkecepatan tinggi (files.vz.gay & file.vz.gay).',
  },
  {
    name: 'VZ Mail',
    host: 'mail.vz.gay',
    url: 'https://mail.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Klien email privat dengan tampilan gelembung percakapan yang menyimpan data secara lokal.',
  },
  {
    name: 'VZ Links',
    host: 'links.vz.gay',
    url: 'https://links.vz.gay',
    category: 'Utilitas & Produktivitas',
    summaryId: 'Pembuat halaman link-in-bio, pemendek URL, dan generator kode QR.',
  },
  {
    name: 'VZ Builder',
    host: 'builder.vz.gay',
    url: 'https://builder.vz.gay',
    category: 'Web, Blog & Bisnis',
    summaryId: 'Pembuat situs web instan berbasis cloud.',
  },
  {
    name: 'Go-Blog',
    host: 'go-blog.vz.gay',
    url: 'https://go-blog.vz.gay',
    category: 'Web, Blog & Bisnis',
    summaryId: 'Platform penerbitan blog dan manajemen artikel dengan editor Markdown/WYSIWYG (go-blog.vz.gay & goblog.vz.gay).',
  },
  {
    name: 'VZ Official Blog',
    host: 'blog.vz.gay',
    url: 'https://blog.vz.gay',
    category: 'Web, Blog & Bisnis',
    summaryId: 'Blog resmi untuk catatan rilis dan pembaruan produk ekosistem vz.gay.',
  },
  {
    name: 'VZ Business',
    host: 'business.vz.gay',
    url: 'https://business.vz.gay',
    category: 'Web, Blog & Bisnis',
    summaryId: 'Generator etalase toko online dan marketplace SaaS.',
  },
  {
    name: 'VZ AI',
    host: 'ai.vz.gay',
    url: 'https://ai.vz.gay',
    category: 'Developer, AI & Cloud',
    summaryId: 'Gerbang resmi layanan kecerdasan buatan ekosistem vz.gay (dengan portal percakapan penuh di chat.ai.vz.gay).',
  },
  {
    name: 'VZ Codeplace',
    host: 'codeplace.vz.gay',
    url: 'https://codeplace.vz.gay',
    category: 'Developer, AI & Cloud',
    summaryId: 'Pusat distribusi template aplikasi dan source code siap pakai.',
  },
  {
    name: 'VZ App Hub',
    host: 'app.vz.gay',
    url: 'https://app.vz.gay',
    category: 'Developer, AI & Cloud',
    summaryId: 'Peluncur pusat untuk berbagai aplikasi web utilitas harian.',
  },
  {
    name: 'WonderPlace',
    host: 'wonderplace.vz.gay',
    url: 'https://wonderplace.vz.gay',
    category: 'Sosial, Media & Game',
    summaryId: 'Platform jejaring sosial komunitas inklusif.',
  },
  {
    name: 'MyAccount SSO',
    host: 'accounts.vz.gay',
    url: 'https://accounts.vz.gay',
    category: 'Sistem & Identitas',
    summaryId: 'Portal manajemen akun SSO terpadu (myaccount.vz.gay / accounts.vz.gay) untuk seluruh layanan vz.gay.',
  },
  {
    name: 'VZ Support',
    host: 'support.vz.gay',
    url: 'https://support.vz.gay',
    category: 'Sistem & Identitas',
    summaryId: 'Pusat layanan bantuan dan tiket dukungan teknis ekosistem vz.gay.',
  },
];

export const AI_AND_SEARCH_CRAWLERS: ReadonlyArray<string> = [
  'Googlebot',
  'Googlebot-Image',
  'Googlebot-Mobile',
  'Google-Extended',
  'GoogleOther',
  'Google-InspectionTool',
  'Bingbot',
  'Slurp',
  'DuckDuckBot',
  'DuckAssistBot',
  'Applebot',
  'Applebot-Extended',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Meta-ExternalAgent',
  'Meta-ExternalFetcher',
  'FacebookExternalHit',
  'Twitterbot',
  'LinkedInBot',
  'Amazonbot',
  'CCBot',
  'Bytespider',
  'cohere-ai',
  'YouBot',
];

const LLMS_SHORT_PATHS = new Set([
  '/llms.txt',
  '/llvm.txt',
  '/.well-known/llms.txt',
  '/.well-known/llvm.txt',
]);

const LLMS_FULL_PATHS = new Set([
  '/llms-full.txt',
  '/llvm-full.txt',
  '/.well-known/llms-full.txt',
  '/.well-known/llvm-full.txt',
]);

export function resolveLlmsDocumentKind(pathname: string): 'llms' | 'llms-full' | null {
  const clean = (pathname || '').trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (LLMS_SHORT_PATHS.has(clean)) return 'llms';
  if (LLMS_FULL_PATHS.has(clean)) return 'llms-full';
  return null;
}

export function buildPortalRootJsonLd(portalDomain = PORTAL_HOST): Record<string, unknown> {
  const baseOrigin = `https://${portalDomain}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${baseOrigin}/#website`,
        name: 'VZ Games',
        alternateName: [portalDomain, 'VZ Games Portal & Creator Studio', 'game.vz.gay'],
        url: `${baseOrigin}/`,
        inLanguage: ['id', 'en', 'jv', 'su', 'ar'],
        description: DEFAULT_DESCRIPTION,
        publisher: {
          '@id': 'https://vz.gay/#org',
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${baseOrigin}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${baseOrigin}/#app`,
        name: 'VZ Games Portal & Creator Studio',
        url: `${baseOrigin}/`,
        image: `${baseOrigin}/og-cover.png?v=050`,
        applicationCategory: 'GameApplication',
        operatingSystem: 'All',
        inLanguage: ['id', 'en', 'jv', 'su', 'ar'],
        softwareVersion: APP_CURRENT_VERSION,
        description: DEFAULT_DESCRIPTION,
        featureList: [
          '96+ Mini-Game Bawaan lintas 11 kategori (Strategi, Aksi, Kartu, Simulasi, Papan, Kata, Puzzle, Memori, Arkade, Lansia, Edukasi)',
          'Dukungan 5 Bahasa Dalam Game (Indonesia, Inggris, Jawa, Sunda, Arab) dengan perataan RTL Arab',
          'Voiceover Neural 5 Bahasa (Wanita & Pria) dengan failover otomatis Azure Cognitive Speech <-> Gemini 2.5 Flash TTS',
          'Triple-Mode Gameplay: 1P vs AI, 2P Lokal Satu Layar, dan Multiplayer Online Real-Time (2-8 Pemain)',
          'HTML5 Creator Studio dengan publikasi ke subdomain mandiri *.game.vz.gay dan Ekspor Paket PWA',
          'Mode Offline Bertahap (Progressive Drip-Sync) dan Koleksi Playlist Publik (/c/kode)',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
        },
        publisher: {
          '@id': 'https://vz.gay/#org',
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${baseOrigin}/#builtin-catalog`,
        name: `Koleksi ${BUILTIN_GAMES_CATALOG.length} Mini-Game Bawaan VZ Games`,
        description:
          'Katalog lengkap 96 mini-games web interaktif di games.vz.gay dengan dukungan 5 bahasa (Indonesia, Inggris, Jawa, Sunda, Arab) dan Triple-Mode Multiplayer.',
        numberOfItems: BUILTIN_GAMES_CATALOG.length,
        itemListElement: BUILTIN_GAMES_CATALOG.map((game, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: game.title,
          description: game.subtitle || game.description,
          url: `${baseOrigin}/play/${game.slug}`,
        })),
      },
      {
        '@type': 'Organization',
        '@id': 'https://vz.gay/#org',
        name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
        alternateName: ['galbay', 'Ekosistem Portal Utama vz.gay'],
        url: 'https://vz.gay',
        logo: `${baseOrigin}/apple-touch-icon.png?v=050`,
        sameAs: [
          ...VZ_ECOSYSTEM_SERVICES.map((svc) => svc.url),
          'https://pub.vz.gay',
          'https://file.vz.gay',
          'https://goblog.vz.gay',
          'https://chat.ai.vz.gay',
          'https://myaccount.vz.gay',
          'https://jajanserver.com',
        ],
      },
    ],
  };
}

export interface SeoPayloadResult {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  robots: string;
  xRobotsTag: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown> | null;
}

export function buildSeoPayload(params: {
  activeView: ActiveView;
  activeGame: GameRecord | null;
  activeShareCode?: string | null;
  sharedCollectionTitle?: string | null;
  legalTab: LegalTab;
  lang: Language;
  portalDomain?: string;
}): SeoPayloadResult {
  const { activeView, activeGame, activeShareCode, sharedCollectionTitle, legalTab, lang } = params;
  const portalDomain = params.portalDomain || PORTAL_HOST;
  const baseOrigin = `https://${portalDomain}`;
  const ogImageUrl = `${baseOrigin}/og-cover.png?v=050`;

  if ((activeView === 'play_mini' || activeView === 'standalone_host') && activeGame) {
    const dest = resolveGameDestination(activeGame);
    const categoryLabel = CATEGORY_LABELS_ID[activeGame.category] || activeGame.category;
    const titleEn = activeGame.builtinKey
      ? getBuiltinGameTitle(activeGame.builtinKey, 'en', activeGame.title)
      : activeGame.title;
    const title = `${activeGame.title} — ${
      lang === 'id'
        ? `Main Gratis (${categoryLabel}) di VZ Games`
        : `Play Free (${activeGame.category}) on VZ Games`
    }`;
    const rawDesc =
      activeGame.description ||
      activeGame.subtitle ||
      `${activeGame.title} — Mini-game ${categoryLabel} interaktif di VZ Games (${portalDomain}) dengan dukungan 5 bahasa dan papan skor.`;
    const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
    const canonicalUrl = dest.productionUrl;
    const gameLangs = activeGame.builtinKey ? ['id', 'en', 'jv', 'su', 'ar'] : ['id', 'en'];
    const hasMultiplayer = Boolean(activeGame.multiplayer);
    const keywords = [
      activeGame.title,
      titleEn !== activeGame.title ? titleEn : '',
      activeGame.slug,
      categoryLabel,
      'VZ Games',
      portalDomain,
      hasMultiplayer ? 'Multiplayer Online' : 'Game Browser Gratis',
      activeGame.builtinKey ? 'Game 5 Bahasa Indonesia Inggris Jawa Sunda Arab' : 'HTML5 Creator Game',
    ]
      .filter(Boolean)
      .join(', ');

    return {
      title,
      description,
      keywords,
      canonicalUrl,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      xRobotsTag: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        name: activeGame.title,
        alternateName: titleEn !== activeGame.title ? titleEn : undefined,
        description: rawDesc,
        url: canonicalUrl,
        image: ogImageUrl,
        inLanguage: gameLangs,
        genre: [activeGame.category, categoryLabel],
        softwareVersion: activeGame.version || '1.0.0',
        gamePlatform: ['Web Browser', 'Mobile Web', 'Progressive Web App'],
        playMode: hasMultiplayer
          ? ['SinglePlayer', 'MultiPlayer', 'CoOp']
          : ['SinglePlayer'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'All',
        author: {
          '@type': 'Person',
          name: activeGame.authorName || 'VZ Games Studio',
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
          availability: 'https://schema.org/InStock',
        },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'VZ Games',
              item: `${baseOrigin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: categoryLabel,
              item: `${baseOrigin}/?category=${encodeURIComponent(activeGame.category)}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: activeGame.title,
              item: canonicalUrl,
            },
          ],
        },
      },
    };
  }

  if (activeView === 'collections') {
    return {
      title:
        lang === 'id'
          ? 'Koleksi Playlist, Favorit & Riwayat Main · VZ Games'
          : 'Collections, Favorites & Play History · VZ Games',
      description:
        lang === 'id'
          ? 'Kelola playlist game, daftar favorit, tautan berbagi publik /c/kode, unduhan offline per playlist, dan riwayat bermain di games.vz.gay.'
          : 'Manage game playlists, favorites, shareable public /c/code lists, batch offline downloads, and play history on games.vz.gay.',
      keywords: 'Koleksi VZ Games, playlist game, favorit game, riwayat main, games.vz.gay/collections',
      canonicalUrl: `${baseOrigin}/collections`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'shared_collection') {
    const code = (activeShareCode || '').trim();
    const label = (sharedCollectionTitle || '').trim();
    return {
      title:
        lang === 'id'
          ? `${label ? `${label} — ` : ''}Koleksi Game Publik ${code ? `(${code}) ` : ''}· VZ Games`
          : `${label ? `${label} — ` : ''}Shared Game Collection ${code ? `(${code}) ` : ''}· VZ Games`,
      description:
        lang === 'id'
          ? 'Jelajahi, mainkan langsung, atau simpan salinan playlist game pilihan yang dibagikan di VZ Games (games.vz.gay).'
          : 'Explore, play instantly, or clone this curated game playlist shared on VZ Games (games.vz.gay).',
      keywords: `Koleksi VZ Games, playlist ${code}, games.vz.gay`,
      canonicalUrl: code ? `${baseOrigin}/c/${encodeURIComponent(code)}` : `${baseOrigin}/collections`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'studio') {
    return {
      title:
        lang === 'id'
          ? 'Studio Kreator HTML5 & PWA — Terbitkan Game ke *.game.vz.gay · VZ Games'
          : 'HTML5 & PWA Creator Studio — Publish Games to *.game.vz.gay · VZ Games',
      description:
        lang === 'id'
          ? 'Buat, uji di kanvas langsung, ekspor paket PWA mandiri, dan publikasikan mini-game di games.vz.gay atau game web mandiri ke subdomain *.game.vz.gay dengan Auth0 SSO.'
          : 'Build, live-preview, export standalone PWA bundles, and publish HTML5 mini-games on games.vz.gay or standalone web games on *.game.vz.gay with Auth0 SSO.',
      keywords: 'VZ Games Creator Studio, buat game HTML5, ekspor PWA, *.game.vz.gay, games.vz.gay/studio',
      canonicalUrl: `${baseOrigin}/studio`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'offline_manager') {
    return {
      title:
        lang === 'id'
          ? 'Manajer Offline & Sinkronisasi Bertahap (96+ Game) · VZ Games'
          : 'Offline Manager & Progressive Sync (96+ Games) · VZ Games',
      description:
        lang === 'id'
          ? 'Pilih dari 96+ mini-game yang ingin disimpan offline di perangkat Anda, atur kuota penyimpanan aman, Smart Sync, dan unduh per kategori tanpa membebani memori.'
          : 'Select from 96+ mini-games to cache offline, configure safe storage quotas, Smart Sync, and batch category downloads.',
      keywords: 'Game offline PWA, VZ Games offline, progressive sync, games.vz.gay/offline',
      canonicalUrl: `${baseOrigin}/offline`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'routing_matrix') {
    return {
      title:
        lang === 'id'
          ? 'Peta Subdomain *.game.vz.gay & Direktori 96+ Game · VZ Games'
          : 'Subdomain Map *.game.vz.gay & 96+ Game Directory · VZ Games',
      description:
        lang === 'id'
          ? 'Jelajahi peta arsitektur rute 96+ mini-games bawaan di games.vz.gay/play/* serta direktori subdomain game mandiri *.game.vz.gay di ekosistem vz.gay.'
          : 'Explore the routing matrix of 96+ built-in mini-games on games.vz.gay/play/* and dedicated *.game.vz.gay standalone game subdomains.',
      keywords: 'Peta rute VZ Games, direktori 96 game, *.game.vz.gay, games.vz.gay/routing',
      canonicalUrl: `${baseOrigin}/routing`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'abuse_inbox') {
    return {
      title:
        lang === 'id'
          ? 'Kotak Masuk Laporan Abuse (Pemilik) · VZ Games'
          : 'Abuse Reports Inbox (Owner) · VZ Games',
      description:
        lang === 'id'
          ? 'Konsol moderasi khusus pemilik VZ Games.'
          : 'Owner-only moderation console for VZ Games.',
      keywords: 'VZ Games Moderation',
      canonicalUrl: `${baseOrigin}/moderation`,
      robots: 'noindex, nofollow',
      xRobotsTag: 'noindex, nofollow',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'cloudflare_stack') {
    return {
      title:
        lang === 'id'
          ? 'Cloudflare Stack (Pemilik) · VZ Games'
          : 'Cloudflare Stack (Owner) · VZ Games',
      description:
        lang === 'id'
          ? 'Dokumentasi infrastruktur khusus pemilik VZ Games.'
          : 'Owner-only infrastructure console for VZ Games.',
      keywords: 'VZ Games Cloudflare Stack',
      canonicalUrl: `${baseOrigin}/cloudflare`,
      robots: 'noindex, nofollow',
      xRobotsTag: 'noindex, nofollow',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'legal') {
    const tabLabels: Record<LegalTab, { id: string; en: string }> = {
      terms: { id: 'Ketentuan Layanan', en: 'Terms of Service' },
      privacy: { id: 'Kebijakan Privasi & UU PDP', en: 'Privacy Policy' },
      storage: { id: 'Transparansi Penyimpanan & Cookie', en: 'Storage & Cookie Transparency' },
      abuse: { id: 'Pelaporan Penyalahgunaan & DMCA', en: 'Abuse & DMCA Reporting' },
    };
    const label = tabLabels[legalTab] || tabLabels.terms;
    return {
      title:
        lang === 'id'
          ? `${label.id} — Pusat Legal & Privasi · VZ Games`
          : `${label.en} — Legal & Privacy Center · VZ Games`,
      description:
        lang === 'id'
          ? `${label.id}: Ketentuan layanan, kepatuhan privasi UU PDP, transparansi penyimpanan lokal/cloud, dan pelaporan penyalahgunaan ekosistem VZ Games (PT Galeri Langkah Bahagia Yuwana).`
          : `${label.en}: Terms of service, privacy policy, storage transparency, and abuse reporting for VZ Games (PT Galeri Langkah Bahagia Yuwana).`,
      keywords: `Legal VZ Games, ${label.id}, PT Galeri Langkah Bahagia Yuwana, galbay, games.vz.gay/legal/${legalTab}`,
      canonicalUrl: `${baseOrigin}/legal/${legalTab}`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  if (activeView === 'changelog') {
    return {
      title:
        lang === 'id'
          ? `Catatan Rilis ${APP_CURRENT_VERSION} & Riwayat Versi · VZ Games`
          : `Release Notes ${APP_CURRENT_VERSION} & Changelog · VZ Games`,
      description:
        lang === 'id'
          ? `Riwayat pengembangan bertahap v0.1.0-dev hingga ${APP_CURRENT_VERSION}: 96 mini-game portal, dukungan penuh 5 bahasa & voiceover neural (Wanita/Pria), Multiplayer Online, PWA Multi-OS, Mode Offline Bertahap, serta Studio Kreator.`
          : `Phased release history from v0.1.0-dev through ${APP_CURRENT_VERSION}: 96 portal mini-games, 5-language UI & neural voiceover (Female/Male), Online Multiplayer, Multi-OS PWA, Progressive Offline Mode, and Creator Studio.`,
      keywords: `Changelog VZ Games, rilis ${APP_CURRENT_VERSION}, games.vz.gay/changelog`,
      canonicalUrl: `${baseOrigin}/changelog`,
      robots: 'index, follow, max-image-preview:large',
      xRobotsTag: 'index, follow, max-image-preview:large',
      ogType: 'website',
      jsonLd: null,
    };
  }

  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    keywords: DEFAULT_KEYWORDS,
    canonicalUrl: `${baseOrigin}/`,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    xRobotsTag: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    jsonLd: null,
  };
}

export interface ResolvedUrlRouteSeo extends SeoPayloadResult {
  activeView: ActiveView;
  activeGame: GameRecord | null;
  activeShareCode: string | null;
  legalTab: LegalTab;
}

export function resolveRouteSeoFromUrl(params: {
  url: string | URL;
  hostOverride?: string | null;
  customGame?: GameRecord | null;
  sharedCollectionTitle?: string | null;
  lang?: Language;
  portalDomain?: string;
}): ResolvedUrlRouteSeo {
  const parsedUrl = typeof params.url === 'string' ? new URL(params.url, BASE_ORIGIN) : params.url;
  const lang: Language = params.lang || 'id';
  const portalDomain = params.portalDomain || PORTAL_HOST;
  const hostContext = resolveIncomingHost(
    parsedUrl.hostname,
    params.hostOverride ?? parsedUrl.searchParams.get('host')
  );

  let activeView: ActiveView = 'hub';
  let activeGame: GameRecord | null = null;
  let activeShareCode: string | null = null;
  let legalTab: LegalTab = 'terms';

  if (hostContext.mode === 'standalone_game' && hostContext.gameSlug) {
    activeView = 'standalone_host';
    const normSlug = normalizeSlug(hostContext.gameSlug);
    activeGame =
      params.customGame ||
      BUILTIN_GAME_BY_SLUG.get(normSlug) || {
        id: `standalone-${normSlug}`,
        slug: normSlug,
        title: normSlug
          .split('-')
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
          .join(' '),
        subtitle: `Game mandiri di ${normSlug}.${GAME_WILDCARD_BASE}`,
        description: `Mainkan game HTML5 mandiri ${normSlug} di subdomain ${normSlug}.${GAME_WILDCARD_BASE} dalam ekosistem VZ Games.`,
        category: 'arcade_reflex',
        audiences: ['teens', 'adults'],
        seniorFriendly: false,
        routingKind: 'standalone',
        standaloneApproved: true,
        status: 'published',
        version: '1.0.0',
        authorId: 'creator',
        authorName: 'VZ Creator',
        authorEmail: '',
        playsCount: 1,
        avgMinutes: 5,
        coverTheme: 'cobalt',
        iconName: 'Gamepad2',
        featured: false,
        createdAt: '2026-03-30T00:00:00.000Z',
        updatedAt: '2026-03-30T00:00:00.000Z',
      };
  } else {
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    if (pathname.startsWith('/play/')) {
      const rawSlug = decodeURIComponent(pathname.slice('/play/'.length).split('/')[0] || '');
      const normSlug = normalizeSlug(rawSlug);
      if (normSlug) {
        activeView = 'play_mini';
        activeGame =
          params.customGame ||
          BUILTIN_GAME_BY_SLUG.get(normSlug) || {
            id: `game-${normSlug}`,
            slug: normSlug,
            title: normSlug
              .split('-')
              .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
              .join(' '),
            subtitle: `Mini-game interaktif di ${portalDomain}`,
            description: `Mainkan ${normSlug} langsung di browser melalui portal VZ Games (${portalDomain}).`,
            category: 'arcade_reflex',
            audiences: ['teens', 'adults', 'seniors'],
            seniorFriendly: true,
            routingKind: 'mini',
            status: 'published',
            version: '1.0.0',
            authorId: 'vz-studio',
            authorName: 'VZ Games Studio',
            authorEmail: '',
            playsCount: 1,
            avgMinutes: 5,
            coverTheme: 'cobalt',
            iconName: 'Gamepad2',
            featured: false,
            createdAt: '2026-03-30T00:00:00.000Z',
            updatedAt: '2026-03-30T00:00:00.000Z',
          };
      }
    } else if (pathname.startsWith('/c/')) {
      const code = decodeURIComponent(pathname.slice('/c/'.length).split('/')[0] || '')
        .trim()
        .toLowerCase();
      if (code) {
        activeView = 'shared_collection';
        activeShareCode = code;
      }
    } else if (pathname === '/collections') {
      activeView = 'collections';
    } else if (pathname === '/studio') {
      activeView = 'studio';
    } else if (pathname === '/offline') {
      activeView = 'offline_manager';
    } else if (pathname === '/routing') {
      activeView = 'routing_matrix';
    } else if (pathname === '/moderation') {
      activeView = 'abuse_inbox';
    } else if (pathname === '/cloudflare') {
      activeView = 'cloudflare_stack';
    } else if (pathname === '/changelog') {
      activeView = 'changelog';
    } else if (pathname.startsWith('/legal')) {
      activeView = 'legal';
      const sub = pathname.slice('/legal'.length).replace(/^\/+/, '');
      if (sub === 'privacy' || sub === 'storage' || sub === 'abuse') {
        legalTab = sub;
      }
    }
  }

  const seo = buildSeoPayload({
    activeView,
    activeGame,
    activeShareCode,
    sharedCollectionTitle: params.sharedCollectionTitle,
    legalTab,
    lang,
    portalDomain,
  });

  return {
    ...seo,
    activeView,
    activeGame,
    activeShareCode,
    legalTab,
  };
}

/**
 * Builds semantic crawlable HTML summary & 96-game internal link directory for search bots
 * and AI crawlers inspecting raw HTML before client JS hydration.
 */
export function buildCrawlableCatalogHtml(params: {
  routeSeo: ResolvedUrlRouteSeo;
  portalDomain?: string;
}): string {
  const portalDomain = params.portalDomain || PORTAL_HOST;
  const baseOrigin = `https://${portalDomain}`;
  const { routeSeo } = params;
  const game = routeSeo.activeGame;

  const groupedByCategory = new Map<GameCategory, GameRecord[]>();
  for (const g of BUILTIN_GAMES_CATALOG) {
    const list = groupedByCategory.get(g.category) || [];
    list.push(g);
    groupedByCategory.set(g.category, list);
  }

  const categorySectionsHtml = Array.from(groupedByCategory.entries())
    .map(([category, games]) => {
      const catLabel = escapeHtml(CATEGORY_LABELS_ID[category] || category);
      const itemsHtml = games
        .map(
          (g) =>
            `<li><a href="${baseOrigin}/play/${escapeHtml(g.slug)}">${escapeHtml(
              g.title
            )}</a> — ${escapeHtml(g.subtitle || g.description.slice(0, 110))}</li>`
        )
        .join('\n          ');
      return `      <section>
        <h3>${catLabel} (${games.length} Game)</h3>
        <ul>
          ${itemsHtml}
        </ul>
      </section>`;
    })
    .join('\n');

  const ecosystemLinksHtml = VZ_ECOSYSTEM_SERVICES.map(
    (svc) =>
      `<li><a href="${escapeHtml(svc.url)}">${escapeHtml(svc.name)} (${escapeHtml(
        svc.host
      )})</a> — ${escapeHtml(svc.summaryId)}</li>`
  ).join('\n          ');

  const gameTitleEn =
    game && game.builtinKey ? getBuiltinGameTitle(game.builtinKey, 'en', game.title) : '';
  const gameHintId =
    game && game.builtinKey ? getBuiltinGameHint(game.builtinKey, 'id', game.subtitle) : '';

  const activeGameSectionHtml = game
    ? `    <article>
      <h1>${escapeHtml(game.title)}${
        gameTitleEn && gameTitleEn !== game.title ? ` (${escapeHtml(gameTitleEn)})` : ''
      }</h1>
      <p>${escapeHtml(game.description || game.subtitle)}</p>
      <ul>
        <li>URL Kanonikal: <a href="${escapeHtml(routeSeo.canonicalUrl)}">${escapeHtml(
        routeSeo.canonicalUrl
      )}</a></li>
        <li>Kategori: ${escapeHtml(CATEGORY_LABELS_ID[game.category] || game.category)}</li>
        <li>Bahasa Tersedia: Bahasa Indonesia (id), English (en), Basa Jawa (jv), Basa Sunda (su), العربية (ar)</li>
        <li>Mode Permainan: ${
          game.multiplayer
            ? 'Triple-Mode (1P vs AI, 2P Lokal Satu Layar, & Multiplayer Online Real-Time)'
            : 'Single-Player Interaktif & Skor Langsung'
        }</li>
        ${gameHintId ? `<li>Aturan Singkat: ${escapeHtml(gameHintId)}</li>` : ''}
      </ul>
    </article>`
    : `    <header>
      <h1>${escapeHtml(routeSeo.title)}</h1>
      <p>${escapeHtml(routeSeo.description)}</p>
    </header>`;

  return `<noscript id="vz-ssr-seo-catalog" data-vz-seo-ssr="true">
  <main>
${activeGameSectionHtml}
    <nav aria-label="Navigasi Utama VZ Games">
      <h2>Halaman Utama &amp; Fitur Portal VZ Games (${escapeHtml(portalDomain)})</h2>
      <ul>
        <li><a href="${baseOrigin}/">Beranda Portal 96+ Mini-Games VZ Games</a></li>
        <li><a href="${baseOrigin}/studio">HTML5 &amp; PWA Creator Studio (Publikasi ke *.game.vz.gay)</a></li>
        <li><a href="${baseOrigin}/collections">Koleksi Playlist, Favorit &amp; Riwayat Main</a></li>
        <li><a href="${baseOrigin}/offline">Manajer Offline &amp; Sinkronisasi Bertahap</a></li>
        <li><a href="${baseOrigin}/routing">Peta Subdomain *.game.vz.gay &amp; Direktori 96+ Game</a></li>
        <li><a href="${baseOrigin}/changelog">Catatan Rilis ${escapeHtml(APP_CURRENT_VERSION)} &amp; Riwayat Versi</a></li>
        <li><a href="${baseOrigin}/legal/terms">Ketentuan Layanan &amp; Pusat Legal</a></li>
        <li><a href="${baseOrigin}/legal/privacy">Kebijakan Privasi &amp; Kepatuhan UU PDP</a></li>
        <li><a href="${baseOrigin}/llms.txt">Dokumentasi Ringkas AI &amp; LLM (llms.txt)</a></li>
        <li><a href="${baseOrigin}/llms-full.txt">Referensi Teknis Lengkap AI &amp; LLM (llms-full.txt)</a></li>
        <li><a href="${baseOrigin}/sitemap.xml">Peta Situs XML (sitemap.xml)</a></li>
      </ul>
    </nav>
    <section aria-label="Katalog Lengkap 96 Mini-Game Bawaan VZ Games">
      <h2>Katalog Lengkap ${BUILTIN_GAMES_CATALOG.length} Mini-Game Bawaan VZ Games (5 Bahasa &amp; Multiplayer)</h2>
${categorySectionsHtml}
    </section>
    <section aria-label="Ekosistem Portal Utama vz.gay">
      <h2>Direktori Layanan Ekosistem Portal Utama vz.gay (PT Galeri Langkah Bahagia Yuwana)</h2>
      <ul>
          ${ecosystemLinksHtml}
      </ul>
    </section>
  </main>
</noscript>`;
}

/**
 * Rewrites raw index.html on the server / Cloudflare Edge Worker so search engine bots
 * and AI crawlers immediately receive route-specific <title>, <meta name="description">,
 * <link rel="canonical">, OpenGraph/Twitter tags, Schema.org JSON-LD (96 games + VideoGame),
 * optional Google Search Console verification tag, and the crawlable HTML catalog.
 */
export function injectSeoIntoHtmlDocument(
  rawHtml: string,
  params: {
    url: string | URL;
    hostOverride?: string | null;
    customGame?: GameRecord | null;
    sharedCollectionTitle?: string | null;
    lang?: Language;
    portalDomain?: string;
    googleSiteVerification?: string;
  }
): { html: string; routeSeo: ResolvedUrlRouteSeo } {
  const portalDomain = params.portalDomain || PORTAL_HOST;
  const routeSeo = resolveRouteSeoFromUrl({
    url: params.url,
    hostOverride: params.hostOverride,
    customGame: params.customGame,
    sharedCollectionTitle: params.sharedCollectionTitle,
    lang: params.lang,
    portalDomain,
  });

  const safeTitle = escapeHtml(routeSeo.title);
  const safeDesc = escapeHtml(routeSeo.description);
  const safeKeywords = escapeHtml(routeSeo.keywords);
  const safeCanonical = escapeHtml(routeSeo.canonicalUrl);
  const safeRobots = escapeHtml(routeSeo.robots);
  const safeVerification = (params.googleSiteVerification || '').trim()
    ? escapeHtml((params.googleSiteVerification || '').trim())
    : '';

  let html = rawHtml;

  // 1. Replace <title>...</title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  // 2. Replace meta description, keywords, robots
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="keywords"[\s\S]*?\/>/i,
    `<meta name="keywords" content="${safeKeywords}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );

  // 3. Replace canonical link
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );

  // 4. Replace OpenGraph & Twitter tags
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  // 5. Ensure <link rel="alternate" type="text/markdown" href="/llms.txt"> & /llms-full.txt exist
  if (!html.includes('href="/llms.txt"')) {
    const llmsLinks = [
      '    <link rel="alternate" type="text/markdown" href="/llms.txt" title="LLMs Information (VZ Games)" />',
      '    <link rel="alternate" type="text/markdown" href="/llms-full.txt" title="LLMs Full Reference (VZ Games 96+ Catalog)" />',
    ].join('\n');
    html = html.replace(/(<link\s+rel="canonical"[^>]*\/>)/i, `$1\n${llmsLinks}`);
  }

  // 6. Optional Google Search Console verification tag
  if (safeVerification && !html.includes('name="google-site-verification"')) {
    html = html.replace(
      /(<meta\s+name="robots"[^>]*\/>)/i,
      `$1\n    <meta name="google-site-verification" content="${safeVerification}" />`
    );
  }

  // 7. Replace root Schema.org JSON-LD with full 96-game graph + route-specific VideoGame JSON-LD
  const rootJsonLdString = JSON.stringify(buildPortalRootJsonLd(portalDomain)).replace(
    /<\/script/gi,
    '<\\/script'
  );
  const routeJsonLdScript = routeSeo.jsonLd
    ? `\n    <script id="vz-dynamic-seo-jsonld" type="application/ld+json">${JSON.stringify(
        routeSeo.jsonLd
      ).replace(/<\/script/gi, '<\\/script')}</script>`
    : '';

  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${rootJsonLdString}</script>${routeJsonLdScript}`
  );

  // 8. Inject or replace crawlable <noscript id="vz-ssr-seo-catalog"> block
  const catalogBlock = buildCrawlableCatalogHtml({ routeSeo, portalDomain });
  if (html.includes('id="vz-ssr-seo-catalog"')) {
    html = html.replace(
      /<noscript\s+id="vz-ssr-seo-catalog"[\s\S]*?<\/noscript>/i,
      catalogBlock
    );
  } else {
    html = html.replace(
      /(<div\s+id="root"><\/div>)/i,
      `$1\n    ${catalogBlock}`
    );
  }

  return { html, routeSeo };
}

/**
 * Generates robots.txt welcoming Googlebot, Bingbot, and AI/LLM search crawlers
 * while protecting /api/* and owner-only moderation routes.
 */
export function buildRobotsTxt(portalDomain = PORTAL_HOST): string {
  const baseOrigin = `https://${portalDomain}`;
  const lines: string[] = [
    `# VZ Games (${portalDomain}) — Robots & AI Crawler Policy`,
    '# Managed by PT Galeri Langkah Bahagia Yuwana (galbay) · Ecosystem: https://vz.gay',
    `# LLMs Summary: ${baseOrigin}/llms.txt (alias: ${baseOrigin}/llvm.txt)`,
    `# LLMs Full Reference: ${baseOrigin}/llms-full.txt (alias: ${baseOrigin}/llvm-full.txt)`,
    `# XML Sitemap: ${baseOrigin}/sitemap.xml`,
    '',
    'User-agent: *',
    'Allow: /',
    'Allow: /play/',
    'Allow: /studio',
    'Allow: /collections',
    'Allow: /c/',
    'Allow: /offline',
    'Allow: /routing',
    'Allow: /changelog',
    'Allow: /legal/',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
    'Allow: /llvm.txt',
    'Allow: /llvm-full.txt',
    'Allow: /.well-known/llms.txt',
    'Allow: /.well-known/llms-full.txt',
    'Disallow: /api/',
    'Disallow: /moderation',
    'Disallow: /cloudflare',
    '',
  ];

  for (const bot of AI_AND_SEARCH_CRAWLERS) {
    lines.push(`User-agent: ${bot}`);
    lines.push('Allow: /');
    lines.push('Allow: /play/');
    lines.push('Allow: /llms.txt');
    lines.push('Allow: /llms-full.txt');
    lines.push('Allow: /llvm.txt');
    lines.push('Allow: /llvm-full.txt');
    lines.push('Disallow: /api/');
    lines.push('Disallow: /moderation');
    lines.push('Disallow: /cloudflare');
    lines.push('');
  }

  lines.push(`Sitemap: ${baseOrigin}/sitemap.xml`);
  return lines.join('\n');
}

export interface SitemapExtraGameEntry {
  slug: string;
  routingKind?: 'mini' | 'standalone';
  standaloneApproved?: boolean;
  updatedAt?: string;
}

/**
 * Generates rich XML sitemap with <lastmod>, <changefreq>, and <priority>
 * covering all portal routes, /llms.txt, /llms-full.txt, all 96 built-in games,
 * and approved community/standalone games.
 */
export function buildSitemapXml(params?: {
  portalDomain?: string;
  wildcardDomain?: string;
  extraGames?: SitemapExtraGameEntry[];
  lastmodDate?: string;
}): string {
  const portalDomain = params?.portalDomain || PORTAL_HOST;
  const wildcardDomain = params?.wildcardDomain || GAME_WILDCARD_BASE;
  const baseOrigin = `https://${portalDomain}`;
  const defaultLastmod = (params?.lastmodDate || '2026-12-01').slice(0, 10);

  const entries: Array<{
    loc: string;
    lastmod: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
    priority: string;
  }> = [
    { loc: `${baseOrigin}/`, lastmod: defaultLastmod, changefreq: 'daily', priority: '1.0' },
    { loc: `${baseOrigin}/studio`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: `${baseOrigin}/collections`, lastmod: defaultLastmod, changefreq: 'daily', priority: '0.8' },
    { loc: `${baseOrigin}/offline`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.8' },
    { loc: `${baseOrigin}/routing`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.8' },
    { loc: `${baseOrigin}/changelog`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.7' },
    { loc: `${baseOrigin}/legal/terms`, lastmod: defaultLastmod, changefreq: 'monthly', priority: '0.5' },
    { loc: `${baseOrigin}/legal/privacy`, lastmod: defaultLastmod, changefreq: 'monthly', priority: '0.5' },
    { loc: `${baseOrigin}/legal/storage`, lastmod: defaultLastmod, changefreq: 'monthly', priority: '0.5' },
    { loc: `${baseOrigin}/legal/abuse`, lastmod: defaultLastmod, changefreq: 'monthly', priority: '0.5' },
    { loc: `${baseOrigin}/llms.txt`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.8' },
    { loc: `${baseOrigin}/llms-full.txt`, lastmod: defaultLastmod, changefreq: 'weekly', priority: '0.8' },
  ];

  const seenLocs = new Set<string>(entries.map((e) => e.loc));

  for (const game of BUILTIN_GAMES_CATALOG) {
    const loc = `${baseOrigin}/play/${game.slug}`;
    if (!seenLocs.has(loc)) {
      seenLocs.add(loc);
      const lastmod = (game.updatedAt || defaultLastmod).slice(0, 10);
      entries.push({
        loc,
        lastmod,
        changefreq: 'weekly',
        priority: game.featured ? '0.9' : '0.8',
      });
    }
  }

  for (const extra of params?.extraGames || []) {
    const cleanSlug = normalizeSlug(extra.slug);
    if (!cleanSlug) continue;
    const lastmod = (extra.updatedAt || defaultLastmod).slice(0, 10);
    const portalLoc = `${baseOrigin}/play/${cleanSlug}`;
    if (!seenLocs.has(portalLoc)) {
      seenLocs.add(portalLoc);
      entries.push({
        loc: portalLoc,
        lastmod,
        changefreq: 'weekly',
        priority: '0.7',
      });
    }
    if (extra.routingKind === 'standalone' && extra.standaloneApproved) {
      const standaloneLoc = `https://${cleanSlug}.${wildcardDomain}/`;
      if (!seenLocs.has(standaloneLoc)) {
        seenLocs.add(standaloneLoc);
        entries.push({
          loc: standaloneLoc,
          lastmod,
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    }
  }

  const urlNodes = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeHtml(entry.loc)}</loc>\n    <lastmod>${escapeHtml(
          entry.lastmod
        )}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${
          entry.priority
        }</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>`;
}

/**
 * Generates /llms.txt (and /llvm.txt, /.well-known/llms.txt) following the llmstxt.org standard
 * and matching the structure of github.com/nabhan-rp/vzmail.
 */
export function buildLlmsTxt(portalDomain = PORTAL_HOST): string {
  const baseOrigin = `https://${portalDomain}`;
  const gameLines = BUILTIN_GAMES_CATALOG.map((g, idx) => {
    const catLabel = CATEGORY_LABELS_ID[g.category] || g.category;
    const titleEn = g.builtinKey ? getBuiltinGameTitle(g.builtinKey, 'en', g.title) : g.title;
    const mpBadge = g.multiplayer ? ' · Multiplayer Online & Lokal' : '';
    return `${idx + 1}. [${g.title}${
      titleEn && titleEn !== g.title ? ` / ${titleEn}` : ''
    }](${baseOrigin}/play/${g.slug}): ${g.subtitle || g.description} (${catLabel} · 5 Bahasa: ID/EN/JV/SU/AR${mpBadge})`;
  }).join('\n');

  const ecosystemLines = VZ_ECOSYSTEM_SERVICES.map(
    (svc) => `- [${svc.name} (${svc.host})](${svc.url}): ${svc.summaryId}`
  ).join('\n');

  return `# VZ Games (${portalDomain} & *.${GAME_WILDCARD_BASE})

> **VZ Games** (\`${baseOrigin}\`) adalah portal mini-games berbasis peramban (browser) lintas usia (remaja, dewasa, dan lansia) sekaligus studio kreator game HTML5 & PWA interaktif di bawah ekosistem subdomain \`*.${GAME_WILDCARD_BASE}\`, berjalan berdampingan dengan **VZ Play** (\`https://play.vz.gay\`) di bawah naungan ekosistem SaaS multi-fitur **Portal Utama vz.gay** (**PT Galeri Langkah Bahagia Yuwana / galbay**).

## Ringkasan Layanan & Identitas Resmi
- **Nama Layanan**: VZ Games (\`games.vz.gay\` dan \`*.game.vz.gay\`)
- **Layanan Terkait**: VZ Play (\`https://play.vz.gay\`) — direktori game ringan dan aplikasi utilitas web interaktif
- **Pengelola & Badan Hukum**: PT Galeri Langkah Bahagia Yuwana (\`galbay\`) — Ekosistem Portal Utama \`https://vz.gay\`
- **Versi Aplikasi Saat Ini**: \`${APP_CURRENT_VERSION}\`
- **Total Mini-Game Bawaan**: **${BUILTIN_GAMES_CATALOG.length} Mini-Game Interaktif** lintas 11 kategori
- **Dukungan Bahasa Antarmuka & Dalam Game**:
  - **Portal Utama**: Dwi-bahasa (Bahasa Indonesia \`id\` & English \`en\`)
  - **Seluruh 96 Mini-Game Bawaan (\`/play/*\`)**: **5 Bahasa Penuh** — Bahasa Indonesia (\`id\`), English (\`en\`), Basa Jawa (\`jv\`), Basa Sunda (\`su\`), dan Bahasa Arab (\`ar\` dengan tata letak RTL)
- **Mesin Suara (5-Language Neural Voiceover)**:
  - Karakter suara **Wanita & Pria** dengan failover dua arah otomatis antara **Microsoft Azure Cognitive Speech Neural** (\`id-ID-GadisNeural\`/\`ArdiNeural\`, \`en-US-JennyNeural\`/\`GuyNeural\`, \`jv-ID-SitiNeural\`/\`DimasNeural\`, \`su-ID-TutiNeural\`/\`JajangNeural\`, \`ar-SA-ZariyahNeural\`/\`HamedNeural\`) dan **Google Gemini 2.5 Flash Preview TTS**, diputar via Web Audio API (\`AudioContext.decodeAudioData\`).
- **Mode Permainan (Triple-Mode Architecture)**:
  - **1P Solo vs AI**: Lawan bot AI adaptif langsung di browser
  - **2P Lokal Satu Layar**: Bermain berdua di satu perangkat (Pass & Play / Split Touch)
  - **Multiplayer Online Real-Time**: Ruang permainan WebSocket / Cloudflare Durable Objects (2–8 pemain) dengan pembuatan ruang berautentikasi SSO (\`accounts.vz.gay\`) dan bergabung cepat via Kode Akses 6 Karakter.

## Navigasi Utama & Dokumentasi AI
- [Beranda Portal VZ Games](${baseOrigin}/): Katalog utama 96+ mini-games, Tantangan Harian (Daily Challenge), dan Papan Skor Langsung.
- [HTML5 & PWA Creator Studio](${baseOrigin}/studio): IDE berbasis web untuk membangun game HTML5/CSS/JS, menguji di sandbox, mengekspor paket PWA mandiri, dan mempublikasikan ke \`${baseOrigin}/play/<slug>\` atau subdomain mandiri \`https://<slug>.${GAME_WILDCARD_BASE}\`.
- [Koleksi Playlist, Favorit & Riwayat Main](${baseOrigin}/collections): Buat playlist game kustom dan bagikan via tautan publik \`${baseOrigin}/c/<kode>\`.
- [Manajer Offline & Progressive Drip-Sync](${baseOrigin}/offline): Simpan game pilihan untuk dimainkan 100% tanpa internet dengan kontrol kuota penyimpanan aman.
- [Peta Subdomain & Matriks Rute](${baseOrigin}/routing): Dokumentasi rute \`${baseOrigin}/play/*\` dan kebijakan subdomain \`*.${GAME_WILDCARD_BASE}\`.
- [Catatan Rilis & Riwayat Versi](${baseOrigin}/changelog): Riwayat pembaruan lengkap hingga \`${APP_CURRENT_VERSION}\`.
- [Pusat Legal, Privasi UU PDP & Pelaporan](${baseOrigin}/legal/terms): Ketentuan layanan, kebijakan privasi UU PDP, transparansi penyimpanan, dan pelaporan penyalahgunaan.
- [Referensi Lengkap AI & LLM (llms-full.txt)](${baseOrigin}/llms-full.txt): Dokumentasi arsitektur penuh dan spesifikasi lengkap ke-${BUILTIN_GAMES_CATALOG.length} game.
- [Peta Situs XML (sitemap.xml)](${baseOrigin}/sitemap.xml): Daftar seluruh URL kanonikal untuk mesin pencari.

## Katalog Lengkap ${BUILTIN_GAMES_CATALOG.length} Mini-Game Bawaan (\`${baseOrigin}/play/<slug>\`)
${gameLines}

## Ekosistem Portal Utama vz.gay (PT Galeri Langkah Bahagia Yuwana)
${ecosystemLines}
`;
}

/**
 * Generates /llms-full.txt (and /llvm-full.txt, /.well-known/llms-full.txt) containing
 * complete technical architecture, API contracts, voiceover/translation details,
 * full 96-game metadata specifications, and ecosystem integration map.
 */
export function buildLlmsFullTxt(portalDomain = PORTAL_HOST): string {
  const baseOrigin = `https://${portalDomain}`;

  const groupedByCategory = new Map<GameCategory, GameRecord[]>();
  for (const g of BUILTIN_GAMES_CATALOG) {
    const list = groupedByCategory.get(g.category) || [];
    list.push(g);
    groupedByCategory.set(g.category, list);
  }

  const detailedCategorySections = Array.from(groupedByCategory.entries())
    .map(([category, games]) => {
      const catLabel = CATEGORY_LABELS_ID[category] || category;
      const rows = games
        .map((g, idx) => {
          const audiences = (g.audiences || []).join(', ');
          const titleEn = g.builtinKey ? getBuiltinGameTitle(g.builtinKey, 'en', g.title) : g.title;
          const hintId = g.builtinKey ? getBuiltinGameHint(g.builtinKey, 'id', g.subtitle) : '';
          const hintEn = g.builtinKey ? getBuiltinGameHint(g.builtinKey, 'en', g.subtitle) : '';
          const mpText = g.multiplayer
            ? `Triple-Mode (1P vs AI, 2P Lokal, Online Room WebSocket — mode: \`${
                g.multiplayer
              }\`, maks: ${g.maxPlayers || 2}P)`
            : '1P Interaktif + Skor Langsung';
          return [
            `#### ${idx + 1}. ${g.title}${
              titleEn && titleEn !== g.title ? ` (${titleEn})` : ''
            }`,
            `- **Slug & URL Kanonikal**: \`${g.slug}\` -> ${baseOrigin}/play/${g.slug}`,
            `- **Ringkasan ID**: ${g.subtitle} — ${g.description}`,
            `- **Kategori**: \`${g.category}\` (${catLabel}) · **Segmen Usia**: \`${audiences}\` · **Versi**: \`${g.version}\``,
            `- **Bahasa & Voiceover**: 5 Bahasa (\`id\`, \`en\`, \`jv\`, \`su\`, \`ar\`) + Voiceover Neural Wanita/Pria`,
            `- **Mode Permainan**: ${mpText}`,
            hintId ? `- **Panduan & Aturan (ID)**: ${hintId}` : null,
            hintEn && hintEn !== hintId ? `- **Guide & Rules (EN)**: ${hintEn}` : null,
          ]
            .filter(Boolean)
            .join('\n');
        })
        .join('\n\n');

      return `### Kategori: ${catLabel} (\`${category}\` — ${games.length} Game)\n\n${rows}`;
    })
    .join('\n\n---\n\n');

  const ecosystemTable = VZ_ECOSYSTEM_SERVICES.map(
    (svc) => `| **${svc.name}** | \`${svc.host}\` | ${svc.url} | ${svc.category} | ${svc.summaryId} |`
  ).join('\n');

  return `# VZ Games — Referensi Teknis & Katalog Lengkap (${portalDomain} / *.${GAME_WILDCARD_BASE})

> Dokumen ini (\`${baseOrigin}/llms-full.txt\`, juga tersedia di \`${baseOrigin}/llvm-full.txt\` dan \`${baseOrigin}/.well-known/llms-full.txt\`) adalah referensi teknis menyeluruh untuk mesin pencari, asisten AI, dan crawler LLM mengenai arsitektur, katalog ${BUILTIN_GAMES_CATALOG.length} game, sistem multibahasa, multiplayer real-time, dan integrasi ekosistem **VZ Games** di bawah **PT Galeri Langkah Bahagia Yuwana (galbay)**.

---

## 1. Ikhtisar Arsitektur & Infrastruktur Edge
- **Domain Utama Portal**: \`https://${portalDomain}\`
- **Subdomain Game Mandiri (Wildcard)**: \`https://<slug>.${GAME_WILDCARD_BASE}\`
- **Direktori Ekosistem Terkait**: \`https://play.vz.gay\` (VZ Play) & \`https://vz.gay\` (Portal Utama)
- **Pengelola Resmi**: PT Galeri Langkah Bahagia Yuwana (\`galbay\`)
- **Versi Rilis**: \`${APP_CURRENT_VERSION}\`
- **Stack Infrastruktur Cloudflare**:
  - **Cloudflare Worker Edge**: Menangani perutean multi-host (\`games.vz.gay\` vs \`*.game.vz.gay\`), injeksi SEO SSR per-rute, proxy TTS & terjemahan, serta API katalog publik.
  - **Cloudflare D1 (\`GAMES_DB\`)**: Penyimpanan relasional untuk game komunitas, papan skor (leaderboard), koleksi playlist publik (\`/c/<kode>\`), favorit, riwayat bermain, laporan penyalahgunaan, dan daftar putih (whitelist) subdomain mandiri.
  - **Cloudflare KV (\`GAMES_KV\`)**: Cache resolusi host cepat untuk subdomain \`*.game.vz.gay\`.
  - **Cloudflare R2 (\`GAMES_R2\`)**: Penyimpanan bundle kode sumber game kreator (\`HTML/CSS/JS\` + aset audio) serta cache bersama (shared edge cache) untuk audio voiceover WAV (\`tts-cache/v3/*.wav\`) dan kamus terjemahan 5 bahasa (\`i18n-cache/v1/*.json\`).
  - **Cloudflare Durable Objects (\`GAME_ROOMS\` / \`MultiplayerRoomDO\`)**: Server WebSocket otoritatif untuk ruang permainan multiplayer real-time (2 hingga 8 pemain).
  - **Autentikasi SSO Terpadu**: Terhubung dengan \`https://accounts.vz.gay\` (\`myaccount.vz.gay\`) untuk penerbitan game di Creator Studio, pembuatan ruang Host Multiplayer Online, dan sinkronisasi koleksi lintas perangkat.

---

## 2. Sistem 5 Bahasa & Hybrid Neural Voiceover TTS
Seluruh **${BUILTIN_GAMES_CATALOG.length} mini-game bawaan** di dalam rute \`${baseOrigin}/play/<slug>\` mendukung penuh 5 bahasa baik untuk teks antarmuka dalam game maupun sulih suara (voiceover):
1. **Bahasa Indonesia (\`id\` / \`id-ID\`)**:
   - Suara Azure Neural: \`id-ID-GadisNeural\` (Wanita) & \`id-ID-ArdiNeural\` (Pria)
   - Suara Gemini TTS: \`Kore\` (Wanita) & \`Puck\` (Pria)
2. **English (\`en\` / \`en-US\`)**:
   - Suara Azure Neural: \`en-US-JennyNeural\` (Wanita) & \`en-US-GuyNeural\` (Pria)
   - Suara Gemini TTS: \`Zephyr\` (Wanita) & \`Puck\` (Pria)
3. **Basa Jawa (\`jv\` / \`jv-ID\` / \`jw-ID\`)**:
   - Suara Azure Neural: \`jv-ID-SitiNeural\` (Wanita) & \`jv-ID-DimasNeural\` (Pria)
   - Suara Gemini TTS: \`Leda\` (Wanita) & \`Charon\` (Pria)
4. **Basa Sunda (\`su\` / \`su-ID\`)**:
   - Suara Azure Neural: \`su-ID-TutiNeural\` (Wanita) & \`su-ID-JajangNeural\` (Pria)
   - Suara Gemini TTS: \`Aoede\` (Wanita) & \`Orus\` (Pria)
5. **Bahasa Arab (\`ar\` / \`ar-SA\`, RTL)**:
   - Suara Azure Neural: \`ar-SA-ZariyahNeural\` (Wanita) & \`ar-SA-HamedNeural\` (Pria)
   - Suara Gemini TTS: \`Aoede\` (Wanita) & \`Fenrir\` (Pria)

### Mekanisme Failover & Cache Audio (\`POST /api/voiceover/tts\`)
- **Isolasi Cache v3**: Kunci cache SHA-256 memisahkan provider (\`azure\` vs \`gemini\`) dan karakter suara (\`female\` vs \`male\`) agar aksen tidak pernah bercampur.
- **Bidirectional Failover**: Jika Azure Speech dan Gemini API Key keduanya dikonfigurasi, sistem memantau kesehatan tiap layanan (\`TtsProviderHealthTracker\`) dan otomatis beralih tanpa jeda jika salah satu layanan mengalami gangguan atau kuota habis.
- **Pemutaran Web Audio API**: Audio WAV (24 kHz, 16-bit mono PCM RIFF) didekode melalui \`AudioContext.decodeAudioData\` sehingga bebas dari pemblokiran autoplay pada Chrome Android dan PWA.
- **Perlindungan Logat Lokal**: Pada fallback \`window.speechSynthesis\`, sistem memblokir suara OS berbahasa Inggris (\`en-*\`) agar tidak pernah membacakan teks bahasa Indonesia, Jawa, Sunda, atau Arab.

---

## 3. Spesifikasi Lengkap ${BUILTIN_GAMES_CATALOG.length} Mini-Game Bawaan VZ Games

${detailedCategorySections}

---

## 4. HTML5 & PWA Creator Studio (\`${baseOrigin}/studio\`)
- **Mode Perutean Ganda**:
  1. **In-Portal Mini-Game (\`routingKind: "mini"\`)**: Dipublikasikan langsung ke \`${baseOrigin}/play/<slug>\`.
  2. **Standalone Subdomain (\`routingKind: "standalone"\`)**: Dipublikasikan ke subdomain terisolasi \`https://<slug>.${GAME_WILDCARD_BASE}\` dengan Content-Security-Policy ketat dan persetujuan whitelist pemilik/kreator.
- **Jembatan Runtime (\`window.vzGamesBridge\`)**:
  - \`window.vzGamesBridge.reportScore(score, label)\`: Mengirim skor ke papan peringkat global VZ Games.
  - \`window.vzGamesBridge.multiplayer\`: Jembatan sinkronisasi gerakan dan state multiplayer real-time.
  - \`window.vzAudio\`: Mesin synthesizer dan pemutar sampel audio multi-kanal (\`master\`, \`ui\`, \`sfx\`, \`bgm\`).
- **Ekspor Paket PWA Mandiri**: Kreator dapat mengunduh paket ZIP/bundle aplikasi PWA siap pasang lengkap dengan \`manifest.webmanifest\`, \`sw.js\`, dan \`index.html\`.

---

## 5. Endpoint Publik & SEO
- \`GET ${baseOrigin}/\`: Portal utama VZ Games (SSR SEO + JSON-LD 96 game).
- \`GET ${baseOrigin}/play/:slug\`: Halaman arena bermain untuk masing-masing dari 96+ game (SSR SEO + JSON-LD \`VideoGame\` + \`BreadcrumbList\`).
- \`GET ${baseOrigin}/c/:shareCode\`: Halaman publik playlist koleksi game yang dibagikan pengguna.
- \`GET ${baseOrigin}/robots.txt\`: Kebijakan crawler mesin pencari & bot AI.
- \`GET ${baseOrigin}/sitemap.xml\`: Peta situs XML dinamis dengan \`<lastmod>\`, \`<changefreq>\`, dan \`<priority>\`.
- \`GET ${baseOrigin}/llms.txt\` (alias: \`/llvm.txt\`, \`/.well-known/llms.txt\`): Ringkasan terstruktur untuk LLM & agen AI.
- \`GET ${baseOrigin}/llms-full.txt\` (alias: \`/llvm-full.txt\`, \`/.well-known/llms-full.txt\`): Referensi teknis lengkap & katalog 96 game.
- \`GET ${baseOrigin}/api/games\`: Endpoint JSON katalog publik seluruh game yang dipublikasikan.
- \`GET ${baseOrigin}/api/scores\`: Endpoint JSON papan skor global.
- \`GET ${baseOrigin}/api/health\`: Status kesehatan layanan VZ Games.

---

## 6. Peta Lengkap Ekosistem Portal Utama vz.gay (PT Galeri Langkah Bahagia Yuwana)

| Nama Layanan | Domain / Subdomain | URL Kanonikal | Kategori | Fungsi Utama |
| :--- | :--- | :--- | :--- | :--- |
${ecosystemTable}
`;
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertAlternateMarkdownLink(href: string, title: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector(
    `link[rel="alternate"][href="${href}"]`
  ) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('type', 'text/markdown');
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
  link.setAttribute('title', title);
}

function upsertDynamicJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const scriptId = 'vz-dynamic-seo-jsonld';
  const existing = document.getElementById(scriptId);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function applyDocumentSeo(params: {
  activeView: ActiveView;
  activeGame: GameRecord | null;
  activeShareCode?: string | null;
  sharedCollectionTitle?: string | null;
  legalTab: LegalTab;
  lang: Language;
}): void {
  if (typeof document === 'undefined') return;
  const seo = buildSeoPayload(params);
  document.title = seo.title;
  document.documentElement.lang = params.lang;
  upsertMeta('name', 'robots', seo.robots);
  upsertMeta('name', 'description', seo.description);
  upsertMeta('name', 'keywords', seo.keywords);
  upsertMeta('property', 'og:type', seo.ogType);
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.canonicalUrl);
  upsertMeta('property', 'og:image', OG_IMAGE_URL);
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', OG_IMAGE_URL);
  upsertCanonical(seo.canonicalUrl);
  upsertAlternateMarkdownLink('/llms.txt', 'LLMs Information (VZ Games)');
  upsertAlternateMarkdownLink('/llms-full.txt', 'LLMs Full Reference (VZ Games 96+ Catalog)');
  upsertDynamicJsonLd(seo.jsonLd);
}
