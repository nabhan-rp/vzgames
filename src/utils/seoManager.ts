import { APP_CURRENT_VERSION } from '../data/legalData';
import type { ActiveView, GameRecord, Language, LegalTab } from '../types/games';
import { resolveGameDestination } from './routingEngine';

const DEFAULT_TITLE = 'VZ Games — Portal Mini-Games & Creator Studio · games.vz.gay';
const DEFAULT_DESCRIPTION =
  'Portal 21+ mini-games web lintas usia (remaja, dewasa, dan lansia) di games.vz.gay — dari strategi taktis, tower defense, simulasi kerajaan hingga teka-teki santai — serta studio publikasi ke *.game.vz.gay.';
const BASE_ORIGIN = 'https://games.vz.gay';
const OG_IMAGE_URL = `${BASE_ORIGIN}/og-cover.png?v=050`;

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

export function buildSeoPayload(params: {
  activeView: ActiveView;
  activeGame: GameRecord | null;
  activeShareCode?: string | null;
  legalTab: LegalTab;
  lang: Language;
}): {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  jsonLd: Record<string, unknown> | null;
} {
  const { activeView, activeGame, activeShareCode, legalTab, lang } = params;

  if ((activeView === 'play_mini' || activeView === 'standalone_host') && activeGame) {
    const dest = resolveGameDestination(activeGame);
    const title = `${activeGame.title} — ${lang === 'id' ? 'Main Gratis di VZ Games' : 'Play Free on VZ Games'}`;
    const rawDesc = activeGame.description || activeGame.subtitle || DEFAULT_DESCRIPTION;
    const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
    const canonicalUrl = dest.productionUrl;

    return {
      title,
      description,
      canonicalUrl,
      robots: 'index, follow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        name: activeGame.title,
        description,
        url: canonicalUrl,
        image: OG_IMAGE_URL,
        inLanguage: ['id', 'en'],
        genre: activeGame.category,
        softwareVersion: activeGame.version || '1.0.0',
        gamePlatform: ['Web Browser', 'Mobile Web'],
        applicationCategory: 'Game',
        operatingSystem: 'All',
        author: {
          '@type': 'Person',
          name: activeGame.authorName,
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
              item: `${BASE_ORIGIN}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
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
          ? 'Koleksi, Favorit & Riwayat Main · VZ Games'
          : 'Collections, Favorites & Play History · VZ Games',
      description:
        lang === 'id'
          ? 'Kelola playlist game, daftar favorit, tautan berbagi publik /c/kode, unduhan offline per playlist, dan riwayat bermain di games.vz.gay.'
          : 'Manage game playlists, favorites, shareable public /c/code lists, batch offline downloads, and play history on games.vz.gay.',
      canonicalUrl: `${BASE_ORIGIN}/collections`,
      robots: 'index, follow',
      jsonLd: null,
    };
  }

  if (activeView === 'shared_collection') {
    const code = (activeShareCode || '').trim();
    return {
      title:
        lang === 'id'
          ? `Koleksi Game Publik ${code ? `(${code}) ` : ''}· VZ Games`
          : `Shared Game Collection ${code ? `(${code}) ` : ''}· VZ Games`,
      description:
        lang === 'id'
          ? 'Jelajahi, mainkan langsung, atau simpan salinan playlist game pilihan yang dibagikan di VZ Games.'
          : 'Explore, play instantly, or clone this curated game playlist shared on VZ Games.',
      canonicalUrl: code ? `${BASE_ORIGIN}/c/${encodeURIComponent(code)}` : `${BASE_ORIGIN}/collections`,
      robots: 'index, follow',
      jsonLd: null,
    };
  }

  if (activeView === 'studio') {
    return {
      title:
        lang === 'id'
          ? 'Studio Kreator HTML5 — Terbitkan Game ke *.game.vz.gay · VZ Games'
          : 'HTML5 Creator Studio — Publish Games to *.game.vz.gay · VZ Games',
      description:
        lang === 'id'
          ? 'Buat, pratinjau, dan publikasikan mini-game di games.vz.gay atau game web mandiri ke subdomain *.game.vz.gay dengan Auth0 SSO.'
          : 'Build, preview, and publish HTML5 mini-games on games.vz.gay or standalone web games on *.game.vz.gay with Auth0 SSO.',
      canonicalUrl: `${BASE_ORIGIN}/studio`,
      robots: 'index, follow',
      jsonLd: null,
    };
  }

  if (activeView === 'offline_manager') {
    return {
      title:
        lang === 'id'
          ? 'Manajer Offline & Sinkronisasi Bertahap · VZ Games'
          : 'Offline Manager & Progressive Sync · VZ Games',
      description:
        lang === 'id'
          ? 'Pilih game yang ingin disimpan offline, atur kuota aman, Smart Sync, unduh per kategori, dan kelola antrean bertahap tanpa bikin lemot.'
          : 'Select games to cache offline, configure safe storage quotas, Smart Sync, batch category downloads, and progressive drip-sync queues.',
      canonicalUrl: `${BASE_ORIGIN}/offline`,
      robots: 'index, follow',
      jsonLd: null,
    };
  }

  if (activeView === 'routing_matrix') {
    return {
      title:
        lang === 'id'
          ? 'Peta Subdomain *.game.vz.gay & Direktori 21+ Game · VZ Games'
          : 'Subdomain Map *.game.vz.gay & 21+ Game Directory · VZ Games',
      description:
        lang === 'id'
          ? 'Lihat peta rute 21+ mini-games di games.vz.gay serta daftar subdomain mandiri *.game.vz.gay.'
          : 'Explore 21+ in-portal mini-game routes on games.vz.gay and dedicated *.game.vz.gay standalone game subdomains.',
      canonicalUrl: `${BASE_ORIGIN}/routing`,
      robots: 'index, follow',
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
      canonicalUrl: `${BASE_ORIGIN}/moderation`,
      robots: 'noindex, nofollow',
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
      canonicalUrl: `${BASE_ORIGIN}/cloudflare`,
      robots: 'noindex, nofollow',
      jsonLd: null,
    };
  }

  if (activeView === 'legal') {
    return {
      title:
        lang === 'id'
          ? 'Pusat Legal, Privasi & Pelaporan Penyalahgunaan · VZ Games'
          : 'Legal, Privacy & Abuse Reporting Center · VZ Games',
      description:
        lang === 'id'
          ? 'Ketentuan layanan, kebijakan privasi UU PDP, transparansi penyimpanan, dan pelaporan penyalahgunaan ekosistem VZ Games.'
          : 'Terms of service, privacy policy, storage transparency, and abuse reporting for VZ Games.',
      canonicalUrl: `${BASE_ORIGIN}/legal/${legalTab}`,
      robots: 'index, follow',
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
          ? `Riwayat pengembangan bertahap v0.1.0-dev hingga ${APP_CURRENT_VERSION}: 96 mini-game portal, 31 game 5 bahasa, Multiplayer Online, PWA Multi-OS, Mode Offline Bertahap, Koleksi & Berbagi /c/kode, Riwayat Main, serta Penguncian Standalone URL.`
          : `Phased release history from v0.1.0-dev through ${APP_CURRENT_VERSION}: 96 portal mini-games, 31 five-language games, Online Multiplayer, Multi-OS PWA, Progressive Offline Mode, Shareable Collections (/c/code), Play History, and Standalone URL Gating.`,
      canonicalUrl: `${BASE_ORIGIN}/changelog`,
      robots: 'index, follow',
      jsonLd: null,
    };
  }

  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    canonicalUrl: `${BASE_ORIGIN}/`,
    robots: 'index, follow',
    jsonLd: null,
  };
}

export function applyDocumentSeo(params: {
  activeView: ActiveView;
  activeGame: GameRecord | null;
  activeShareCode?: string | null;
  legalTab: LegalTab;
  lang: Language;
}): void {
  if (typeof document === 'undefined') return;
  const seo = buildSeoPayload(params);
  document.title = seo.title;
  document.documentElement.lang = params.lang;
  upsertMeta('name', 'robots', seo.robots);
  upsertMeta('name', 'description', seo.description);
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.canonicalUrl);
  upsertMeta('property', 'og:image', OG_IMAGE_URL);
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', OG_IMAGE_URL);
  upsertCanonical(seo.canonicalUrl);
  upsertDynamicJsonLd(seo.jsonLd);
}
