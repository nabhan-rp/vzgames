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

export type ReleaseChannel = 'dev' | 'alpha' | 'beta';

export interface ChangelogItem {
  version: string;
  channel: ReleaseChannel;
  date: string;
  status: 'under_development';
  category: 'portal' | 'games' | 'studio' | 'infra';
  title: Record<Language, string>;
  summary?: Record<Language, string>;
  notes: Record<Language, string[]>;
}

export const APP_CURRENT_VERSION = 'v0.9.6-beta.3';
export const APP_CURRENT_CHANNEL: ReleaseChannel = 'beta';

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
    version: 'v0.9.6-beta.3',
    channel: 'beta',
    date: '2026-11-29',
    status: 'under_development',
    category: 'portal',
    title: {
      id: 'Koleksi & Playlist Publik (/c/kode), Favorit, Riwayat Main, serta Penguncian Standalone URL Komunitas',
      en: 'Collections & Shareable Playlists (/c/code), Favorites, Play History & Community Standalone URL Lock',
    },
    summary: {
      id: 'Menghadirkan manajemen koleksi game personal & publik dengan tautan berbagi dan salinan 1-klik, riwayat bermain otomatis, unduh offline satu playlist sekaligus, serta penguncian publikasi komunitas ke /play/$slug yang aman terhadap wildcard SSL Cloudflare.',
      en: 'Introduces personal and shareable game playlists with 1-click cloning, automatic play history, batch offline playlist downloads, and safe /play/$slug community publishing with Admin-approved Standalone URL requests.',
    },
    notes: {
      id: [
        '[Ditambahkan] Halaman Koleksi (/collections) dan tombol cepat Favorit (hati) serta + Playlist di setiap kartu game maupun bilah atas arena: susun playlist kustom, ubah tema aksen, dan atur ulang urutan game dengan seret-lepas (drag-and-drop) atau tombol panah naik-turun.',
        '[Berbagi & Privasi] Pengaturan privasi Publik vs Pribadi pada setiap playlist serta fitur Bagikan Daftar Favorit dengan tautan singkat /c/kode — daftar publik dapat langsung dilihat tanpa login, dimainkan, dan disalin ke koleksi sendiri lewat tombol Simpan Salinan.',
        '[Riwayat & Beranda] Pelacakan otomatis Riwayat Main (jumlah sesi, waktu relatif, dan skor terakhir) yang tampil sebagai strip "Terakhir Dimainkan" di beranda serta halaman Riwayat lengkap dengan opsi hapus per item atau bersihkan semua riwayat.',
        '[Offline & Sinkron] Tombol Unduh Offline Playlist / Semua Favorit untuk mengantrekan seluruh mini-game /play/* ke Manajer Offline secara bertahap; data tersimpan lokal untuk tamu dan otomatis tergabung serta tersinkronisasi dua arah saat masuk dengan Auth0 SSO.',
        '[Studio & SSL] Mengunci default publikasi game komunitas ke rute aman games.vz.gay/play/$slug (dan mengarahkan otomatis game komunitas lama) untuk mencegah kendala SSL subdomain tingkat-4 Cloudflare *.game.vz.gay, sementara Admin Owner & kreator terverifikasi tetap mendukung mode Standalone.',
        '[Moderasi & Email] Menambahkan formulir "Kirim Request Akses Standalone URL" di tab Pengaturan IDE maupun tabel Managed Games Studio yang mengirim notifikasi via Brevo API dan masuk ke antrean Whitelist pada Inbox Moderasi Admin (/moderation).',
      ],
      en: [
        '[Added] Dedicated Collections page (/collections) plus quick Favorite and + Playlist buttons on every game card and in-game arena toolbar: organize custom playlists, pick accent themes, and reorder games via drag-and-drop or up/down arrow controls.',
        '[Sharing & Privacy] Per-playlist Public vs Private visibility toggle and Share Favorites snapshot links at /c/code — public lists are viewable without sign-in and support 1-click Save Copy (Clone) into a player\'s own library.',
        '[History & Home] Automatic Play History tracking (session count, relative timestamp, and latest score) surfaced as a "Recently Played" home strip and full History tab with single-item removal and two-step Clear All controls.',
        '[Offline & Sync] One-click Download Playlist Offline / Download All Favorites actions feeding cacheable /play/* titles into the Offline Manager queue; works locally for guests and automatically merges and syncs two-way when signing in with Auth0 SSO.',
        '[Studio & SSL] Locked default community game publishing to safe games.vz.gay/play/$slug routes (with automatic safe redirect for legacy community standalone titles) to avoid Cloudflare level-4 subdomain SSL failures, while keeping Standalone publishing active for Admin Owner and whitelisted creators.',
        '[Moderation & Email] Added "Request Standalone URL Access" forms in Studio IDE Settings and Managed Games tables that dispatch Brevo notification emails and queue approval requests inside the Admin Moderation Inbox (/moderation) whitelist workflow.',
      ],
    },
  },
  {
    version: 'v0.9.5-beta.2',
    channel: 'beta',
    date: '2026-11-29',
    status: 'under_development',
    category: 'portal',
    title: {
      id: 'Mode Offline Bertahap & Selektif: App-Shell-Only, 4 Profil Sync, Kuota Aman & Manajer Offline (/offline)',
      en: 'Selective Progressive Offline Mode: App-Shell-Only, 4 Sync Profiles, Safe Quota & Offline Manager (/offline)',
    },
    summary: {
      id: 'Menghilangkan lag saat pertama kali membuka situs dengan menghentikan precache massal 60+ modul game dan menggantinya dengan antrean unduh bertahap berbatas kuota aman untuk game bawaan maupun ribuan game komunitas.',
      en: 'Eliminates first-visit lag by replacing bulk 60+ game module precaching with a selective, quota-guarded progressive drip-sync engine for both built-in and community games.',
    },
    notes: {
      id: [
        '[Performa] Mengubah strategi Service Worker Workbox menjadi App-Shell-Only (hanya inti portal, ikon aplikasi, dan rute shell) dengan CacheFirst runtime cache (vz-game-chunks-v1) per modul game — pengunjung pertama bebas dari lag unduhan massal.',
        '[Ditambahkan] 4 Profil Sinkronisasi Offline: (1) Manual — Inti Portal Saja (default teringan), (2) Otomatis Game Dimainkan, (3) Smart Sync Bertahap (5 game populer yang dapat dikustomisasi + game yang paling sering dimainkan), dan (4) Semua Game Bertahap (otomatis ikut mengantrekan game baru yang terbit).',
        '[Kuota & Skala] Dukungan penuh game bawaan (96 mini-game /play/*) serta bundel HTML/CSS/JS game upload komunitas di IndexedDB dengan perlindungan batas kuota aman (25–500 MB), batas maksimum game komunitas (25/150/500/batas MB) agar katalog ribuan game tetap ringan, serta isolasi host mandiri *.game.vz.gay.',
        '[Kontrol Pintar] Pembatasan kecepatan adaptif (otomatis menjeda antrean latar belakang saat pengguna sedang bermain di arena), jeda otomatis saat mode Hemat Data (Save-Data), koneksi lambat (2G), atau kuota penuh, ukuran batch & jeda antar siklus yang dapat diatur, serta unduh/hapus massal di seluruh 11 kategori.',
        '[Ditingkatkan] Tiga titik kontrol antarmuka: tombol Simpan/Offline langsung di setiap kartu game dan bilah arena, Drawer Manajer Offline cepat di header untuk pantau & jeda antrean, serta halaman khusus Manajer Offline (/offline) lengkap dengan tabel katalog multi-pilih.',
      ],
      en: [
        '[Performance] Switched Workbox precaching to App-Shell-Only (core portal shell & icons) paired with on-demand CacheFirst runtime caching (vz-game-chunks-v1) per game chunk — eliminating initial mass-download lag on first visit.',
        '[Added] 4 Offline Sync Profiles: (1) Manual — App Shell Only (lightest default), (2) Auto-Cache Played Games, (3) Smart Gradual Sync (5 customizable popular picks + most frequently played titles), and (4) All Games Progressive (auto-queues newly published titles).',
        '[Quota & Scale] Supports both the 96 built-in /play/* mini-games and community HTML/CSS/JS bundles persisted in IndexedDB, guarded by configurable safe MB quotas (25–500 MB) and community game caps (25/150/500/MB cap) so catalogs with thousands of community uploads never bloat storage, while keeping *.game.vz.gay standalone hosts separate.',
        '[Smart Controls] Adaptive play-time throttling (auto-pauses background queue while actively playing inside a game arena), automatic pause on Data Saver (Save-Data), 2G links, or quota cap, configurable batch size & cycle delay, plus batch download/clear across all 11 categories.',
        '[Improved] Three synchronized UI access points: per-card & arena Save/Offline buttons, a quick Offline Manager Drawer in the header for live queue controls, and a dedicated /offline management dashboard with multi-select catalog tables.',
      ],
    },
  },
  {
    version: 'v0.9.0-beta.1',
    channel: 'beta',
    date: '2026-11-28',
    status: 'under_development',
    category: 'games',
    title: {
      id: 'Sistem Jeda Universal 96 Mini-Game (/play/*) & Perbaikan Sinkronisasi Papan Skor Tamu + SSO',
      en: 'Universal Pause for All 96 Mini-Games (/play/*) & Guest + SSO Leaderboard Sync Fix',
    },
    summary: {
      id: 'Jeda terpadu untuk seluruh mini-game portal (offline & multiplayer online) serta pemulihan update papan skor langsung di Cloudflare D1 & WebSocket.',
      en: 'Unified pause across every portal mini-game (offline & online multiplayer) plus direct leaderboard updates across Cloudflare D1 & WebSocket.',
    },
    notes: {
      id: [
        '[Ditambahkan] Fitur Jeda (Pause) universal untuk seluruh 96 mini-game bawaan & komunitas di bawah /play/* (terpisah dari game mandiri *.game.vz.gay), lengkap dengan pintasan tombol P / Escape, penghentian sementara timer/loop game & audio, serta pilihan Lanjutkan, Mulai Ulang, atau Keluar ke Portal.',
        '[Ditambahkan] Mode Jeda & Presensi Multiplayer Online di WebSocket & Durable Objects: menampilkan status real-time saat pemain sedang menjeda permainan, terputus sementara, atau keluar dari ruangan, serta memberi pemain lain yang masih bertahan pilihan untuk Menunggu di Ruangan, Melanjutkan (bila memenuhi syarat), atau Keluar Ruangan.',
        '[Diperbaiki] Bug papan skor yang hanya menampilkan data contoh saat muat ulang: layanan sinkronisasi kini langsung mengambil skor aktual via GET /api/scores (no-store), mendorong skor pemain tamu maupun SSO secara instan via WebSocket atau fallback HTTP (/api/scores/sync & /api/scores), serta memprioritaskan skor pemain asli di atas data contoh bawaan.',
        '[Ditingkatkan] Menata ulang riwayat rilis Changelog secara bertahap dari fase dev → alpha → beta dengan filter saluran rilis dan kategori.',
      ],
      en: [
        '[Added] Universal Pause system across all 96 built-in & community mini-games hosted under /play/* (excluding standalone *.game.vz.gay hosts), complete with P / Escape shortcuts, timer/loop & audio suspension, and Resume, Restart, or Exit to Portal actions.',
        '[Added] Online Multiplayer Pause & Room Presence over WebSocket & Durable Objects: broadcasts live status when a player pauses, disconnects, or leaves the room, allowing remaining players to Wait in Room, Continue when permitted, or Leave Room cleanly.',
        '[Fixed] Leaderboard bug showing only seed demo scores after refresh: sync service now hydrates live GET /api/scores (no-store) immediately, pushes guest & SSO scores instantly via WebSocket or automatic HTTP fallback (/api/scores/sync & /api/scores), and always ranks real player scores ahead of baseline demo entries.',
        '[Improved] Structured phased release history from dev → alpha → beta with release channel and category filters.',
      ],
    },
  },
  {
    version: 'v0.8.5-beta.2',
    channel: 'beta',
    date: '2026-11-27',
    status: 'under_development',
    category: 'infra',
    title: {
      id: 'Voiceover 5 Bahasa (Antrean Prioritas + Auto-Ducking) & Sinkronisasi Skor Offline-First Terisolasi SSO',
      en: '5-Language Voiceover (Priority Queues + Auto-Ducking) & SSO-Partitioned Offline-First Score Sync',
    },
    summary: {
      id: 'Ekstensi soundEngine untuk narasi 5 bahasa dan ketahanan papan skor saat bermain tanpa internet dengan isolasi keamanan per akun SSO.',
      en: '5-language narration extension in soundEngine and offline-resilient leaderboard caching with strict per-SSO account partitioning.',
    },
    notes: {
      id: [
        '[Ditambahkan] Saluran audio Voiceover & Narasi 5 bahasa (Indonesia, Inggris, Jawa, Sunda, Arab) dengan mode hibrida (aset audio terdaftar → Web Speech TTS → cadangan nada tonal budaya), antrean prioritas terisolasi per bahasa, BGM auto-ducking, serta sakelar Narasi Interaksi Menu.',
        '[Ditambahkan] Layanan sinkronisasi papan skor local-first berbasis IndexedDB (dengan fallback localStorage) yang otomatis mendorong skor offline ke server melalui WebSocket saat koneksi kembali pulih, lengkap dengan status antrean dan tombol Sinkronkan manual.',
        '[Keamanan] Memberikan partisi cache unik per akun SSO (sso:<sub-id>) serta verifikasi kepemilikan ketat di server & deduplikasi ID permainan unik agar login/logout atau pergantian akun di perangkat yang sama tidak pernah menimpa atau mencampur progres, sementara pemain tamu tetap bebas bermain tanpa ID akun.',
      ],
      en: [
        '[Added] 5-language Voiceover & Narration audio channel (Indonesian, English, Javanese, Sundanese, Arabic) using hybrid playback (registered audio assets → Web Speech TTS → culturally tuned tonal fallback), language-isolated priority queues, automatic BGM ducking, and a Menu Narration toggle.',
        '[Added] Local-first leaderboard synchronization backed by IndexedDB (with localStorage fallback) that automatically pushes queued offline runs over WebSocket upon reconnect, alongside pending indicators and a manual Sync Now button.',
        '[Security] Enforced unique per-SSO local cache partitions (sso:<sub-id>), strict server-side ownership checks, and idempotent run-ID deduplication so switching or logging out of SSO accounts never overrides or leaks progress, while guest players remain frictionless.',
      ],
    },
  },
  {
    version: 'v0.8.0-beta.1',
    channel: 'beta',
    date: '2026-11-27',
    status: 'under_development',
    category: 'portal',
    title: {
      id: 'Upgrade PWA Multi-OS Penuh (Android, iOS/iPadOS, macOS, Windows, Linux) & Ekspor PWA di Studio',
      en: 'Full Multi-OS PWA Upgrade (Android, iOS/iPadOS, macOS, Windows, Linux) & Studio PWA Export',
    },
    summary: {
      id: 'Pemasangan aplikasi lintas sistem operasi dengan dialog pratinjau kaya, pintasan ikon cepat, dan ekspor paket PWA mandiri dari Creator Studio.',
      en: 'Cross-OS app installability with Richer Install UI, app shortcuts, single-window desktop focus, and standalone PWA ZIP export in Creator Studio.',
    },
    notes: {
      id: [
        '[Ditambahkan] Deteksi platform adaptif (Android, iPhone, iPadOS 13+, macOS Safari Add to Dock, Windows/Linux) lengkap dengan tombol Pasang Aplikasi di toolbar/menu seluler dan panduan instalasi terpadu.',
        '[Ditambahkan] Pintasan ikon cepat (Studio Kreator & Tantangan Harian), pencegahan jendela ganda desktop (launch_handler focus-existing), dialog instalasi kaya (Richer Install UI), serta notifikasi pembaruan versi Service Worker yang aman terhadap koneksi WebSocket.',
        '[Ditambahkan] Fitur ekspor paket PWA mandiri (.zip berisi index.html, manifest.webmanifest, sw.js, dan ikon PNG) langsung dari Studio Kreator.',
      ],
      en: [
        '[Added] Adaptive OS detection (Android, iPhone, iPadOS 13+, macOS Safari Add to Dock, Windows/Linux) with persistent Install App actions in toolbar and mobile menus.',
        '[Added] App icon shortcuts (Creator Studio & Daily Challenge), desktop single-window focus (launch_handler), Richer Install UI screenshots, and WebSocket-safe Service Worker update prompts.',
        '[Added] Standalone PWA ZIP exporter directly inside Creator Studio bundling index.html, manifest.webmanifest, sw.js, and PNG icons.',
      ],
    },
  },
  {
    version: 'v0.7.0-beta.1',
    channel: 'beta',
    date: '2026-11-26',
    status: 'under_development',
    category: 'games',
    title: {
      id: '31 Game Budaya Nusantara & Timur Tengah (5 Bahasa + RTL Arab) — Total 96 Mini-Game di 11 Kategori',
      en: '31 Nusantara & Middle East Cultural Games (5 Languages + Arabic RTL) — 96 Portal Mini-Games Across 11 Categories',
    },
    summary: {
      id: 'Gelombang ekspansi besar (11 game Gelombang 1 + 20 game Gelombang 2) mendukung Triple Mode dan 5 bahasa in-game dengan tata letak RTL otomatis.',
      en: 'Major two-wave cultural expansion (11 Wave 1 + 20 Wave 2) supporting Triple Mode and 5 in-game languages with automatic Arabic RTL.',
    },
    notes: {
      id: [
        '[Ditambahkan] 11 game Gelombang 1 dan 20 game Gelombang 2 bertema hangat Nusantara & Timur Tengah yang terbagi merata di seluruh 11 kategori katalog (Arcade, Aksi, Strategi, Kartu, Edukasi, Kasual, Logika, Bahasa, Memori, Simulasi, dan Narasi).',
        '[Ditambahkan] Pemilih 5 bahasa langsung di Arena Game (Indonesia, Inggris, Jawa, Sunda, dan Arab) dengan gaya tutur kontekstual (santai untuk aksi, halus untuk narasi) serta perubahan arah tata letak RTL otomatis untuk bahasa Arab.',
        '[Ditingkatkan] Seluruh 31 game budaya mendukung Triple Mode penuh: Solo vs Bot, Lokal di 1 perangkat, dan Multiplayer Online melalui ruang kode akses.',
      ],
      en: [
        '[Added] 11 Wave 1 and 20 Wave 2 warm Nusantara & Middle East themed games distributed evenly across all 11 catalog categories.',
        '[Added] In-arena 5-language switcher (Indonesian, English, Javanese, Sundanese, Arabic) with adaptive register (casual for action, refined for narrative) and automatic Arabic RTL rendering.',
        '[Improved] Full Triple Mode support (Solo vs Bot, Local pass-and-play, and Online WebSocket Multiplayer) across all 31 cultural games.',
      ],
    },
  },
  {
    version: 'v0.6.5-alpha.3',
    channel: 'alpha',
    date: '2026-11-26',
    status: 'under_development',
    category: 'studio',
    title: {
      id: 'Mixer Audio 4 Saluran, Studio Builder Visual + Audio & Multiplayer Game Komunitas',
      en: '4-Channel Audio Mixer, Visual Studio Builder + Audio Uploads & Community Multiplayer',
    },
    summary: {
      id: 'Kontrol audio independen per saluran dan peningkatan besar Creator Studio dari editor kode menjadi builder visual dengan dukungan aset suara.',
      en: 'Independent per-channel audio controls and major Creator Studio upgrade with visual drag-and-drop builder, audio assets, and custom room relay.',
    },
    notes: {
      id: [
        '[Ditambahkan] Mesin audio sintetis Web Audio (soundEngine) dengan 4 saluran terpisah (Master, BGM Prosedural per genre, SFX Aksi, dan Klik UI) beserta kontrol popover adaptif desktop & bottom-sheet seluler.',
        '[Ditambahkan] Mode Visual Builder & Blok Logika di Studio Kreator, unggah aset audio (MP3/WAV/OGG) hingga bundel 1.5 MB, serta jembatan Multiplayer Online (community-custom) untuk game buatan kreator.',
      ],
      en: [
        '[Added] Procedural Web Audio engine (soundEngine) with 4 independent channels (Master, genre-matched BGM, Action SFX, UI Clicks) and responsive popover/bottom-sheet mixer controls.',
        '[Added] Visual Scene Builder & Logic Blocks in Creator Studio, audio asset uploads up to 1.5 MB bundles, and an Online Multiplayer room relay bridge for community-built games.',
      ],
    },
  },
  {
    version: 'v0.6.0-alpha.2',
    channel: 'alpha',
    date: '2026-11-25',
    status: 'under_development',
    category: 'games',
    title: {
      id: 'Multiplayer Real-Time WebSocket & Durable Objects (2–8 Pemain) + 11 Game Triple-Mode',
      en: 'Real-Time WebSocket & Durable Objects Multiplayer (2–8 Players) + 11 Triple-Mode Games',
    },
    summary: {
      id: 'Infrastruktur ruang bermain real-time dengan aturan Host SSO + Kode Akses Tamu 6 karakter serta 21+ game PvP & pesta.',
      en: 'Server-authoritative multiplayer rooms with Host SSO + 6-char Guest Access Code rules alongside 21+ PvP and party titles.',
    },
    notes: {
      id: [
        '[Ditambahkan] Mesin ruangan server-authoritative di Express WebSocket (/ws/multiplayer) dan Cloudflare Durable Objects (MultiplayerRoomDO) dengan dukungan 2 hingga 8 pemain.',
        '[Keamanan] Aturan akses ruang multiplayer: Pembuat ruangan (Host) wajib masuk dengan Auth0 SSO, sedangkan teman/peserta lain dapat langsung bergabung memakai Kode Akses 6 karakter tanpa perlu login.',
        '[Ditambahkan] 10 game Multiplayer PvP & Party (Tic-Tac-Toe Duel, Dots & Boxes, Duel Pong, Math Duel, Ular Tangga, Ludo Mini, Undercover, Kuis Pesta, Balap Ketik, Tank Taktis) serta 11 game Triple-Mode lintas 11 kategori.',
      ],
      en: [
        '[Added] Server-authoritative room manager across Express WebSocket (/ws/multiplayer) and Cloudflare Durable Objects (MultiplayerRoomDO) supporting 2 to 8 players.',
        '[Security] Enforced room access policy: Hosts must authenticate with Auth0 SSO to create rooms, while guests can join immediately with a 6-character access code.',
        '[Added] 10 Multiplayer PvP & Party games plus 11 Triple-Mode titles spanning all 11 genres.',
      ],
    },
  },
  {
    version: 'v0.5.0-alpha.1',
    channel: 'alpha',
    date: '2026-11-24',
    status: 'under_development',
    category: 'games',
    title: {
      id: 'Ekspansi 27 Game Strategi, Klasik & Lintas Genre, Emblem Kubus Kristal & Paginasi Katalog',
      en: '27 Strategy, Classic & Cross-Genre Games, Isometric Crystal Emblem & Paginated Catalog',
    },
    summary: {
      id: 'Transisi dari fase dev ke alpha dengan katalog besar lintas tingkat kompleksitas, emblem visual baru, dan paginasi katalog.',
      en: 'Transition from dev to alpha with expanded multi-tier catalog, redesigned crystal cube identity, and catalog pagination.',
    },
    notes: {
      id: [
        '[Ditambahkan] 5 game strategi & simulasi kompleks (Benteng Nusantara TD, Duel Kartu Taktis, Tahta Kerajaan Nusantara, Jaringan Energi Kuantum, Dam Taktis 8×8), 10 game klasik arcade/keluarga (Congklak, Tetris/Balok Jatuh, Mahjong, Connect 4, Sokoban, Flappy, dll.), serta 12 game lintas genre (Suit, Tebak Bendera, Bubble Pop, Blackjack 21, Uno Warna, Lab Kimia, Coffee Tycoon, Gomoku, Perang Armada, dll.).',
        '[Ditingkatkan] Memperbarui identitas visual logo, favicon, dan kartu OpenGraph menjadi emblem Kubus Kristal Isometrik VZ Games serta menambahkan filter kompleksitas & paginasi katalog (5/10/25/50/100/ALL).',
      ],
      en: [
        '[Added] 5 deep strategy/sim games, 10 arcade & family classics (Congklak, Falling Blocks, Mahjong, Connect 4, Sokoban, etc.), and 12 cross-genre games (Blackjack 21, Color Uno, Chemistry Lab, Coffee Tycoon, Gomoku, Battleship, etc.).',
        '[Improved] Introduced the Isometric Crystal Cube VZ Games emblem, complexity tier filters, and configurable catalog pagination (5/10/25/50/100/ALL).',
      ],
    },
  },
  {
    version: 'v0.4.0-dev',
    channel: 'dev',
    date: '2026-11-23',
    status: 'under_development',
    category: 'infra',
    title: {
      id: 'Notifikasi Email Brevo (imy.li) & Konsol Moderasi Laporan Abuse Khusus Pemilik',
      en: 'Brevo Transactional Email (imy.li) & Owner-Only Abuse Moderation Inbox',
    },
    notes: {
      id: [
        '[Ditambahkan] Integrasi Brevo Transactional Email API v3 (pengirim noreply@imy.li) pada endpoint /api/legal/abuse-report untuk mengirim notifikasi instan ke tim moderasi sekaligus tanda terima tiket ke pelapor.',
        '[Keamanan] Konsol khusus pemilik "Laporan Abuse" (/moderation) yang diproteksi ketat oleh verifikasi token Auth0 SSO pemilik portal beserta sanitasi HTML & CRLF pada payload email.',
      ],
      en: [
        '[Added] Brevo Transactional Email API v3 integration (noreply@imy.li) on /api/legal/abuse-report sending moderation alerts and reporter ticket receipts.',
        '[Security] Owner-only Abuse Reports console (/moderation) strictly guarded by verified Auth0 SSO token checks alongside HTML escaping and CRLF header sanitization.',
      ],
    },
  },
  {
    version: 'v0.3.0-dev',
    channel: 'dev',
    date: '2026-11-22',
    status: 'under_development',
    category: 'portal',
    title: {
      id: 'Ekspansi 10 Mini-Game Klasik, Kontrol Sentuh Seluler & Manajemen SEO Dinamis',
      en: '10 Classic Mini-Games, Mobile Touch Controls & Dynamic SEO Management',
    },
    notes: {
      id: [
        '[Ditambahkan] 10 mini-game klasik Nusantara & logika: Ranjau Logika, Reversi Duel, Catur Mini 5×6, Nonogram Piksel, Hitung Cepat, Solitaire Santai, Kuis Nusantara, TTS Mini, Ular Neon, dan Pemecah Bata.',
        '[Ditingkatkan] Penggabungan katalog non-destruktif (mergeCatalogWithSeeds), kontrol sentuh seluler, banner saran rotasi layar horizontal, serta SEO dinamis per rute & /sitemap.xml.',
      ],
      en: [
        '[Added] 10 classic & logic mini-games: Minesweeper, Reversi, Mini Chess 5×6, Nonogram, Fast Math, Solitaire, Archipelago Trivia, Mini Crossword, Neon Snake, and Brick Breaker.',
        '[Improved] Non-destructive catalog merging, mobile touch controls, landscape rotation guidance, and dynamic per-route SEO & /sitemap.xml.',
      ],
    },
  },
  {
    version: 'v0.2.0-dev',
    channel: 'dev',
    date: '2026-11-20',
    status: 'under_development',
    category: 'studio',
    title: {
      id: 'Creator Studio HTML5, Isolasi Sandbox *.game.vz.gay & Infrastruktur Cloudflare D1/R2',
      en: 'HTML5 Creator Studio, *.game.vz.gay Sandbox Isolation & Cloudflare D1/R2 Stack',
    },
    notes: {
      id: [
        '[Ditambahkan] Studio Kreator dengan editor HTML/CSS/JS, 3 template siap pakai, unggah berkas lokal, dan pratinjau iframe sandbox ketat.',
        '[Ditambahkan] Pemetaan routing dinamis (games.vz.gay/play/:slug untuk mini-game & <slug>.game.vz.gay untuk game mandiri), skema Cloudflare Workers/D1/R2, Auth0 SSO, serta Pusat Legal UU PDP & DMCA.',
      ],
      en: [
        '[Added] Creator Studio with HTML/CSS/JS editor, 3 starter templates, local file upload, and strict sandboxed iframe preview.',
        '[Added] Dynamic routing rules (games.vz.gay/play/:slug vs <slug>.game.vz.gay), Cloudflare Workers/D1/R2 artifacts, Auth0 SSO, and Legal Center (UU PDP & DMCA).',
      ],
    },
  },
  {
    version: 'v0.1.0-dev',
    channel: 'dev',
    date: '2026-11-18',
    status: 'under_development',
    category: 'games',
    title: {
      id: 'Rilis Perdana Portal VZ Games & 6 Mini-Games Lintas Usia',
      en: 'Initial VZ Games Portal Release & 6 Multi-Generation Mini-Games',
    },
    notes: {
      id: [
        '[Ditambahkan] Fondasi portal games.vz.gay beserta 6 mini-game bawaan pertama: Kata Nusantara, Cari Kata Santai, Orbit Reflex, Taktik 2048+, Sudoku Klasik (6×6 & 9×9), dan Sandi Memori Pro.',
        '[Ditambahkan] Mode Ramah Mata (skala huruf besar & kontras tinggi), sistem Tantangan Harian, tema terang/gelap, dan tautan lintas ekosistem vz.gay.',
      ],
      en: [
        '[Added] Core games.vz.gay portal with the first 6 built-in mini-games: Kata Nusantara, Cari Kata Santai, Orbit Reflex, Taktik 2048+, Sudoku Klasik (6×6 & 9×9), and Sandi Memori Pro.',
        '[Added] Comfort Reading Mode (large type & high contrast), Daily Challenge system, light/dark themes, and vz.gay ecosystem links.',
      ],
    },
  },
];
