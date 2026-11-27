import type { Language } from '../types/games';

export interface LegalSection {
  id: string;
  title: Record<Language, string>;
  paragraphs: Record<Language, string[]>;
}

export interface SubProcessorItem {
  provider: string;
  role: Record<Language, string>;
  dataStored: Record<Language, string>;
  policyUrl: string;
}

export interface ChangelogItem {
  version: string;
  date: string;
  status: 'under_development';
  category: 'portal' | 'games' | 'studio' | 'infra';
  title: Record<Language, string>;
  notes: Record<Language, string[]>;
}

export const LEGAL_TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'operator',
    title: {
      id: '1. Identitas Operator & Ruang Lingkup Layanan',
      en: '1. Operator Identity & Service Scope',
    },
    paragraphs: {
      id: [
        'VZ Games (games.vz.gay dan subdomain wildcard *.game.vz.gay) dioperasikan oleh PT Galeri Langkah Bahagia Yuwana (galbay) dengan dukungan infrastruktur sponsor JajanServer (jajanserver.com).',
        'Layanan ini menyediakan portal mini-games lintas usia (remaja, dewasa, dan lansia) yang dijalankan langsung pada games.vz.gay serta studio publikasi game mandiri berbasis web pada *.game.vz.gay.',
      ],
      en: [
        'VZ Games (games.vz.gay and wildcard subdomains *.game.vz.gay) is operated by PT Galeri Langkah Bahagia Yuwana (galbay) with global infrastructure sponsorship from JajanServer (jajanserver.com).',
        'The platform offers multi-generation browser mini-games directly inside games.vz.gay alongside a creator studio for publishing isolated standalone HTML5 games on *.game.vz.gay.',
      ],
    },
  },
  {
    id: 'tld-compliance',
    title: {
      id: '2. Kepatuhan Registri TLD .gay (GoDaddy) & ccTLD .li (SWITCH)',
      en: '2. TLD .gay (GoDaddy Registry) & ccTLD .li (SWITCH) Compliance',
    },
    paragraphs: {
      id: [
        'Seluruh konten game, komentar, aset media, dan kode yang diterbitkan di games.vz.gay dan *.game.vz.gay wajib mematuhi .gay Rights Protections Policy (GoDaddy Registry): dilarang keras memuat ujaran kebencian, pelecehan, doxxing, eksploitasi, atau konten yang membahayakan komunitas.',
        'Integrasi identitas komunikasi ekosistem yang menggunakan ccTLD .li (@imy.li / SWITCH Registry Liechtenstein) tunduk pada kebijakan anti-phishing, anti-malware, dan pencegahan penyalahgunaan domain lintas batas.',
      ],
      en: [
        'All games, metadata, assets, and code published to games.vz.gay and *.game.vz.gay must comply with the GoDaddy Registry .gay Rights Protections Policy: hate speech, harassment, doxxing, exploitation, or harmful content is strictly prohibited.',
        'Ecosystem communication bridges using ccTLD .li (@imy.li / SWITCH Registry Liechtenstein) remain bound by strict anti-phishing, anti-malware, and domain abuse prevention rules.',
      ],
    },
  },
  {
    id: 'ugc-sandbox',
    title: {
      id: '3. Konten Buatan Kreator (UGC), Hak Cipta & Keamanan Kode',
      en: '3. Creator UGC, Copyright & Sandbox Code Rules',
    },
    paragraphs: {
      id: [
        'Kreator bertanggung jawab penuh atas lisensi kode sumber, grafis, dan audio yang diunggah melalui Studio Kreator. Dilarang mengunggah skrip pencuri sesi, penambang kripto, phishing, atau konten pelanggar hak cipta (DMCA).',
        'Demi keamanan pemain, seluruh game kreator dijalankan di dalam isolasi sandbox ketat (iframe sandbox="allow-scripts" tanpa allow-same-origin serta Content-Security-Policy ketat pada subdomain *.game.vz.gay).',
      ],
      en: [
        'Creators retain responsibility for licensing of code, artwork, and audio uploaded via Creator Studio. Credential harvesting, crypto-mining, phishing, and copyright-infringing (DMCA) uploads are strictly forbidden.',
        'To protect players, user-authored games execute inside strict sandbox isolation (iframe sandbox="allow-scripts" without allow-same-origin plus restrictive Content-Security-Policy headers on *.game.vz.gay).',
      ],
    },
  },
  {
    id: 'indonesia-law',
    title: {
      id: '4. Kepatuhan Hukum Republik Indonesia (UU PDP, UU ITE & PSE Komdigi)',
      en: '4. Republic of Indonesia Regulatory Compliance (UU PDP, UU ITE & PSE Komdigi)',
    },
    paragraphs: {
      id: [
        'Pemrosesan data pribadi akun SSO dan pelaporan konten melanggar hukum mengikuti ketentuan Undang-Undang Pelindungan Data Pribadi (UU No. 27 Tahun 2022), UU ITE beserta perubahannya, serta tata kelola Penyelenggara Sistem Elektronik (PP PSTE / PSE Lingkup Privat Komdigi).',
        'Laporan takedown atas konten berbahaya atau pelanggaran hak cipta dapat dikirim kapan saja melalui tab Lapor Abuse / DMCA atau melalui email abuse@imy.li dan legal@vz.gay.',
      ],
      en: [
        'Personal data handling for SSO accounts and takedown workflows adhere to Indonesia’s Personal Data Protection Law (UU PDP No. 27/2022), the Electronic Information and Transactions Law (UU ITE), and Private Electronic System Operator (PSE Komdigi) obligations.',
        'Abuse, malicious code, or DMCA takedown requests can be submitted anytime via the Report Abuse tab or emailed to abuse@imy.li and legal@vz.gay.',
      ],
    },
  },
];

export const LEGAL_PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'data-collected',
    title: {
      id: '1. Data yang Diproses',
      en: '1. Data We Process',
    },
    paragraphs: {
      id: [
        'Pemain anonim dapat memainkan seluruh mini-games tanpa wajib masuk akun; preferensi tema, bahasa, mode ramah mata, dan progres tantangan harian disimpan lokal di perangkat Anda.',
        'Saat Anda masuk menggunakan Auth0 SSO (accounts.vz.gay) untuk membuat atau mengunggah game di Studio Kreator, kami memproses pengenal subjek (sub), nama tampilan, dan alamat email terverifikasi untuk kepemilikan karya dan pencatatan skor.',
      ],
      en: [
        'Guest players can play all mini-games without signing in; theme, language, comfort reading mode, and daily challenge progress stay locally on your device.',
        'When signing in via Auth0 SSO (accounts.vz.gay) to create or upload games in Creator Studio, we process your verified subject ID (sub), display name, and email solely for creator ownership and leaderboard attribution.',
      ],
    },
  },
  {
    id: 'rights',
    title: {
      id: '2. Hak Subjek Data (UU PDP)',
      en: '2. Data Subject Rights (UU PDP)',
    },
    paragraphs: {
      id: [
        'Anda berhak mengakses, memperbarui, mengunduh salinan kode game Anda, atau menghapus karya beserta data akun kapan saja. Permintaan penghapusan data lintas layanan dapat disampaikan ke privacy@vz.gay.',
      ],
      en: [
        'You have the right to access, edit, export your game bundles, or delete published games and profile data at any time. Cross-service erasure requests may be directed to privacy@vz.gay.',
      ],
    },
  },
];

export const SUB_PROCESSORS: SubProcessorItem[] = [
  {
    provider: 'Cloudflare (Workers, D1, R2, KV)',
    role: {
      id: 'Routing Edge, Hosting Portal games.vz.gay & Wildcard *.game.vz.gay, Basis Data D1 & Penyimpanan Bundel Game R2',
      en: 'Edge Routing, games.vz.gay & *.game.vz.gay Wildcard Runtime, D1 SQLite & R2 Game Bundle Storage',
    },
    dataStored: {
      id: 'Metadata katalog game, bundel HTML/CSS/JS kreator (R2), skor permainan, tiket laporan abuse',
      en: 'Game catalog metadata, creator HTML/CSS/JS bundles (R2), high scores, abuse report tickets',
    },
    policyUrl: 'https://www.cloudflare.com/privacypolicy/',
  },
  {
    provider: 'Auth0 / Okta (accounts.vz.gay)',
    role: {
      id: 'Penyedia Identitas Tunggal (SSO) Tenant galbay',
      en: 'Single Sign-On Identity Provider (galbay tenant)',
    },
    dataStored: {
      id: 'Kredensial login terenkripsi, token OIDC PKCE (disimpan di memori browser, tidak di localStorage)',
      en: 'Encrypted login credentials, OIDC PKCE tokens (kept in browser memory, never localStorage)',
    },
    policyUrl: 'https://www.okta.com/privacy-policy/',
  },
  {
    provider: 'Brevo Transactional Email API (imy.li)',
    role: {
      id: 'Pengiriman Notifikasi Moderasi & Tanda Terima Tiket Laporan Abuse',
      en: 'Moderation Alert & Abuse Report Ticket Confirmation Delivery',
    },
    dataStored: {
      id: 'Alamat email pelapor, nomor tiket VZG-YYYY-XXXXXX, metadata laporan (dikirim via noreply@imy.li ke abuse@imy.li & legal@vz.gay)',
      en: 'Reporter email address, VZG-YYYY-XXXXXX ticket ID, report metadata (sent via noreply@imy.li to abuse@imy.li & legal@vz.gay)',
    },
    policyUrl: 'https://www.brevo.com/legal/privacypolicy/',
  },
  {
    provider: 'Browser Local Storage (Perangkat Pengguna)',
    role: {
      id: 'Preferensi Aksesibilitas & Progres Lokal',
      en: 'Accessibility Preferences & Local Play Progress',
    },
    dataStored: {
      id: 'Tema terang/gelap, bahasa ID/EN, mode ramah lansia, rekor skor lokal',
      en: 'Light/dark theme, ID/EN language, senior comfort mode, local personal bests',
    },
    policyUrl: 'https://vz.gay',
  },
];

export const CHANGELOG_ENTRIES: ChangelogItem[] = [
  {
    version: 'v0.5.0-dev',
    date: '2026-11-26',
    status: 'under_development',
    category: 'games',
    title: {
      id: '5 Game Strategi & Simulasi Kompleks, Emblem Kubus Kristal Isometrik & SEO 21+ Game',
      en: '5 Complex Strategy & Simulation Games, Isometric Crystal Cube Emblem & 21+ Game SEO',
    },
    notes: {
      id: [
        'Menambahkan 5 mini-game bawaan kompleks tanpa ketergantungan skema D1: Benteng Nusantara TD (Tower Defense 5 gelombang dengan 3 tipe menara & upgrade), Duel Kartu Taktis (Deck-builder & pertarungan kartu 3 babak boss dengan sistem Energi, Perisai, dan Racun), Tahta Kerajaan Nusantara (Simulasi kebijakan 4 pilar kerajaan & infrastruktur selama 12 musim), Jaringan Energi Kuantum (Puzzle sirkuit aliran listrik BFS multi-sektor), dan Dam Taktis 8×8 (Catur Dam dengan aturan wajib makan, lompatan beruntun, promosi Raja Dam, dan AI 2-ply).',
        'Memperbarui identitas visual logo, favicon (.svg, .ico, .png), Apple Touch Icon, dan kartu OpenGraph VZ Games menjadi emblem Kubus Kristal / Blok Isometrik Portal Game yang berbeda dari monogram huruf VZ utama.',
        'Mengoptimalkan metadata SEO, OpenGraph, Twitter Card, Schema.org JSON-LD (ItemList 21 mini-games + BreadcrumbList + VideoGame), serta cakupan rute /sitemap.xml.',
      ],
      en: [
        'Added 5 deeper built-in client-only mini-games with zero D1 schema overhead: Benteng Nusantara TD (5-wave grid Tower Defense with 3 upgradeable tower types), Duel Kartu Taktis (3-boss turn-based deck-builder with Energy, Shield, and Poison), Tahta Kerajaan Nusantara (12-season 4-pillar kingdom policy simulator), Jaringan Energi Kuantum (multi-sector BFS power circuit puzzle), and Dam Taktis 8×8 (Draughts with mandatory multi-jump captures, King promotion, and 2-ply bot AI).',
        'Redesigned the VZ Games brand logo, favicons (.svg, .ico, .png), Apple Touch Icon, and OpenGraph social card into a distinct Isometric Crystal Cube Game Portal emblem.',
        'Upgraded SEO metadata, OpenGraph, Twitter Cards, Schema.org JSON-LD (21-item ItemList + BreadcrumbList + VideoGame), and /sitemap.xml coverage.',
      ],
    },
  },
  {
    version: 'v0.4.0-dev',
    date: '2026-11-26',
    status: 'under_development',
    category: 'infra',
    title: {
      id: 'Notifikasi Email Brevo (imy.li) & Konsol Moderasi Laporan Abuse Khusus Pemilik',
      en: 'Brevo Transactional Email (imy.li) & Owner-Only Abuse Moderation Inbox',
    },
    notes: {
      id: [
        'Mengintegrasikan Brevo Transactional Email API v3 (pengirim default noreply@imy.li) pada endpoint /api/legal/abuse-report untuk mengirim notifikasi instan ke tim moderasi (abuse@imy.li & legal@vz.gay) sekaligus tanda terima konfirmasi ke email pelapor.',
        'Menambahkan tab khusus pemilik "Laporan Abuse" (/moderation) yang diproteksi ketat dengan token Auth0 SSO terverifikasi (nabhanraflipratama.id@gmail.com) lengkap dengan pencarian tiket, filter kategori pelanggaran, dan aksi hapus tiket dari Cloudflare D1.',
        'Menerapkan sanitasi HTML & pembersihan CRLF header pada seluruh payload email laporan untuk mencegah injeksi header dan XSS.',
      ],
      en: [
        'Integrated Brevo Transactional Email API v3 (default sender noreply@imy.li) into /api/legal/abuse-report to dispatch instant alerts to abuse@imy.li & legal@vz.gay alongside a ticket confirmation receipt to the reporter.',
        'Built an owner-only "Abuse Reports" moderation console (/moderation) strictly guarded by verified Auth0 SSO token checks for nabhanraflipratama.id@gmail.com with search, category filters, and D1 ticket deletion.',
        'Enforced strict HTML escaping and CRLF header stripping across all transactional email payloads.',
      ],
    },
  },
  {
    version: 'v0.3.0-dev',
    date: '2026-11-26',
    status: 'under_development',
    category: 'portal',
    title: {
      id: 'Ekspansi 10 Mini-Game Klasik Non-D1, Optimasi Mobile Touch & Sitemap Dinamis',
      en: '10 Classic Non-D1 Mini-Games, Mobile Touch Optimization & Dynamic Sitemap',
    },
    notes: {
      id: [
        'Menambahkan 10 mini-game klasik dan Nusantara langsung di kode klien: Ranjau Logika (Minesweeper), Reversi Taktis, Catur Mini 5×6, Nonogram Piksel, Hitung Cepat, Solitaire Santai, Kuis Nusantara, Teka-Teki Silang Mini (3 edisi), Ular Neon, dan Pemecah Bata.',
        'Menggabungkan katalog game komunitas D1 terbaru di urutan atas dengan seluruh game bawaan (mergeCatalogWithSeeds) agar game bawaan tidak pernah hilang.',
        'Menambahkan kontrol sentuh perangkat seluler (D-pad, tombol aksi layar, dan slider), banner saran rotasi layar horizontal otomatis (MobileOrientationBanner), serta manajemen SEO per rute.',
      ],
      en: [
        'Added 10 client-side classic and archipelago mini-games: Minesweeper, Reversi, Mini Chess 5×6, Nonogram, Fast Math, Klondike Solitaire, Archipelago Trivia, Mini Crossword (3 editions), Neon Snake, and Brick Breaker.',
        'Implemented non-destructive catalog merging (mergeCatalogWithSeeds) placing newest D1 community games first while retaining all built-in games.',
        'Added mobile touch controls, automatic landscape orientation banners for wide-board games, and dynamic per-route SEO management.',
      ],
    },
  },
  {
    version: 'v0.2.0-dev',
    date: '2026-11-25',
    status: 'under_development',
    category: 'studio',
    title: {
      id: 'Creator Studio, Upload Bundel HTML5 & Isolasi Sandbox *.game.vz.gay',
      en: 'Creator Studio, HTML5 Bundle Upload & *.game.vz.gay Sandbox Isolation',
    },
    notes: {
      id: [
        'Menambahkan Studio Kreator dengan editor kode HTML/CSS/JS, 3 template siap pakai, unggah file lokal (<=512KB), serta pratinjau iframe sandbox ketat.',
        'Menerapkan aturan routing dinamis: Mini-Game tetap berada di games.vz.gay/play/:slug, sedangkan game mandiri otomatis dipetakan ke <slug>.game.vz.gay.',
        'Menyediakan artefak Cloudflare Workers (wrangler.toml, schema.sql D1, worker-games.ts) dan Pusat Legal + Formulir Laporan Abuse.',
      ],
      en: [
        'Launched Creator Studio with HTML/CSS/JS editor, 3 starter templates, local file upload (<=512KB), and strict sandboxed iframe preview.',
        'Implemented dynamic routing: Mini-Games stay inside games.vz.gay/play/:slug while standalone games map automatically to <slug>.game.vz.gay.',
        'Added Cloudflare Workers deployment artifacts (wrangler.toml, D1 schema.sql, worker-games.ts) plus Legal Center and Abuse Report API.',
      ],
    },
  },
  {
    version: 'v0.1.0-dev',
    date: '2026-11-18',
    status: 'under_development',
    category: 'games',
    title: {
      id: 'Rilis Awal 6 Mini-Games Lintas Usia (Remaja, Dewasa & Lansia)',
      en: 'Initial 6 Multi-Generation Mini-Games (Teens, Adults & Seniors)',
    },
    notes: {
      id: [
        'Membangun 6 mini-games bawaan tanpa keluar subdomain: Kata Nusantara, Cari Kata Santai (bantuan 4 tingkat), Orbit Reflex (Canvas 2D), Taktik 2048+, Sudoku Klasik (6×6 & 9×9), dan Sandi Memori Pro.',
        'Menyediakan Mode Ramah Mata (skala huruf besar & kontras tinggi), sistem Tantangan Harian, serta integrasi tautan silang dengan play.vz.gay.',
      ],
      en: [
        'Built 6 in-portal mini-games with zero subdomain exit: Kata Nusantara, Cari Kata Santai (4-tier hints), Orbit Reflex (Canvas 2D), Taktik 2048+, Sudoku Klasik (6×6 & 9×9), and Sandi Memori Pro.',
        'Added Comfort Reading Mode (large type & high contrast), Daily Challenge system, and cross-linking with play.vz.gay.',
      ],
    },
  },
];
