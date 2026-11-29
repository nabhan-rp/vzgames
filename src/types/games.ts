export type Language = 'id' | 'en';
export type GameLanguage = 'id' | 'en' | 'jv' | 'su' | 'ar';
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Core routing distinction required by vz.gay Games architecture:
 * - 'mini'       -> Hosted directly inside games.vz.gay (/play/:slug), NEVER leaves subdomain
 * - 'standalone' -> Dedicated sub-subdomain (<slug>.game.vz.gay)
 */
export type GameRoutingKind = 'mini' | 'standalone';

export type GameCategory =
  | 'arcade_reflex'
  | 'action_shooter'
  | 'strategy_board'
  | 'card_casino'
  | 'education_quiz'
  | 'casual_relax'
  | 'logic_puzzle'
  | 'word_language'
  | 'memory_focus'
  | 'simulation_tycoon'
  | 'narrative_interactive';

export type GameComplexity = 'simple' | 'medium' | 'complex';

export type AudienceSegment = 'all_ages' | 'kids' | 'teens' | 'adults' | 'seniors';

export type GamePublishStatus = 'published' | 'draft' | 'unlisted';

export type BuiltinGameKey =
  | 'kata-nusantara'
  | 'cari-kata'
  | 'taktik-2048'
  | 'neon-orbit'
  | 'sudoku-klasik'
  | 'sandi-memori'
  | 'ranjau-logika'
  | 'reversi-duel'
  | 'catur-mini'
  | 'nonogram-piksel'
  | 'hitung-cepat'
  | 'solitaire-santai'
  | 'kuis-nusantara'
  | 'tts-mini'
  | 'ular-neon'
  | 'pemecah-bata'
  | 'dam-taktis'
  | 'jaringan-energi'
  | 'duel-kartu-strategi'
  | 'kerajaan-nusantara'
  | 'benteng-nusantara'
  | 'congklak-nusantara'
  | 'balok-jatuh'
  | 'mahjong-santuy'
  | 'empat-beruntun'
  | 'gudang-logika'
  | 'terbang-nusantara'
  | 'tangkap-bintang'
  | 'cocok-kartu-satwa'
  | 'kanvas-piksel'
  | 'tangga-kata-ceria'
  | 'batu-gunting-strategi'
  | 'tebak-bendera-dunia'
  | 'bubble-pop-ceria'
  | 'blackjack-21'
  | 'penjaga-galaksi'
  | 'uno-warna-nusantara'
  | 'lab-kimia-unsur'
  | 'lampu-logika'
  | 'arena-bertahan-aksi'
  | 'warung-kopi-tycoon'
  | 'gomoku-lima-baris'
  | 'perang-armada-laut'
  | 'tic-tac-toe-duel'
  | 'dots-and-boxes'
  | 'duel-pong-neon'
  | 'math-duel-arena'
  | 'ular-tangga-nusantara'
  | 'ludo-mini-nusantara'
  | 'bom-taktis-arena'
  | 'undercover-kata-rahasia'
  | 'kuis-pesta-pertempuran'
  | 'balap-ketik-cepat'
  | 'tank-taktis-pvp'
  | 'rebutan-kubah-neon'
  | 'duel-meriam-artileri'
  | 'heksagon-penakluk'
  | 'perang-kartu-tinggi'
  | 'duel-geografi-nusantara'
  | 'pancing-laguna-santai'
  | 'kode-rahasia-master'
  | 'rantai-kata-duel'
  | 'duel-memori-pasangan'
  | 'bursa-rempah-niaga'
  | 'sidang-dewan-kerajaan'
  | 'lentera-kilat'
  | 'benteng-gurun-badai'
  | 'kafilah-jalur-sutra'
  | 'dek-hikayat-elemen'
  | 'bintang-ilmu-falak'
  | 'taman-mozaik-batik'
  | 'neraca-timbangan-emas'
  | 'jembatan-lima-bahasa'
  | 'pola-gamelan-oud'
  | 'bandar-rempah-kopi'
  | 'hikayat-dua-samudra'
  | 'layang-angin-senja'
  | 'panah-surya-oasis'
  | 'kapal-pinisi-badai'
  | 'catur-benteng-keraton'
  | 'kartu-sultan-pasar'
  | 'domino-bintang-lima'
  | 'jelajah-herbal-rempah'
  | 'hitung-hisab-kilat'
  | 'racik-teh-rempah'
  | 'kolam-koi-teratai'
  | 'gerbang-sandi-astrolab'
  | 'labirin-cahaya-cermin'
  | 'peribahasa-lima-basa'
  | 'susun-aksara-pasar'
  | 'pasangan-motif-tenun'
  | 'jejak-bintang-pelaut'
  | 'kebun-kurma-cengkeh'
  | 'bengkel-batik-keramik'
  | 'musafir-seribu-kota'
  | 'sidang-penjaga-pustaka';

export interface GameRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  routingKind: GameRoutingKind;
  category: GameCategory;
  complexity?: GameComplexity;
  multiplayer?: 'local' | 'online';
  maxPlayers?: number;
  audiences: AudienceSegment[];
  seniorFriendly: boolean;
  status: GamePublishStatus;
  builtinKey?: BuiltinGameKey;
  /** External live URL if already deployed separately on *.game.vz.gay (e.g. inkframeflipbook.game.vz.gay) */
  externalSubdomainUrl?: string;
  altDomain?: string;
  /** Creator-authored HTML5/CSS/JS single-bundle source (stored in R2/D1 in Cloudflare production) */
  sourceHtml?: string;
  sourceCss?: string;
  sourceJs?: string;
  /** Accent palette key for procedural thumbnail art */
  coverTheme: 'cobalt' | 'emerald' | 'amber' | 'slate' | 'rose' | 'teal';
  iconName: string;
  version: string;
  authorId: string;
  authorName: string;
  authorEmail: string;
  playsCount: number;
  avgMinutes: number;
  featured?: boolean;
  /** True when the game's author is officially approved (Core Studio, Admin Owner, or Whitelisted) for *.game.vz.gay */
  standaloneApproved?: boolean;
  /** True when a legacy community game previously stored as standalone is safely redirected to /play/:slug */
  legacyStandaloneRedirected?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreEntry {
  id: string;
  clientRunId?: string;
  gameSlug: string;
  playerName: string;
  playerSub?: string;
  ownerType?: 'sso' | 'guest';
  ownerKey?: string;
  score: number;
  metricLabel: string;
  createdAt: string;
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface DailyChallenge {
  dateKey: string;
  gameSlug: string;
  gameTitle: string;
  targetScore: number;
  rewardPoints: number;
  descriptionId: string;
  descriptionEn: string;
}

export interface AuthUser {
  isAuthenticated: boolean;
  sub: string;
  name: string;
  email: string;
  role: 'creator' | 'guest';
  provider: 'auth0' | 'local-preview';
}

export type ActiveView =
  | 'hub'
  | 'collections'
  | 'shared_collection'
  | 'play_mini'
  | 'standalone_host'
  | 'studio'
  | 'offline_manager'
  | 'routing_matrix'
  | 'abuse_inbox'
  | 'cloudflare_stack'
  | 'legal'
  | 'changelog';

export type LegalTab = 'terms' | 'privacy' | 'storage' | 'abuse';

export interface ResolvedHostContext {
  rawHost: string;
  mode: 'portal' | 'standalone_game';
  gameSlug: string | null;
  canonicalOrigin: string;
}

export interface AbuseReportPayload {
  category: 'gay_rights' | 'li_phishing_spam' | 'dmca_copyright' | 'pdp_privacy' | 'malicious_code';
  targetUrl: string;
  reporterEmail: string;
  details: string;
}

export interface AbuseReportRecord extends AbuseReportPayload {
  ticketId: string;
  submittedAt: string;
}

export interface AbuseEmailDeliveryStatus {
  configured: boolean;
  moderationNotified: boolean;
  reporterConfirmed: boolean;
}

export type StandaloneRequestStatus = 'pending' | 'approved' | 'rejected';

export interface StandaloneAccessRequestPayload {
  gameId?: string;
  gameSlug: string;
  gameTitle: string;
  requesterName: string;
  requesterEmail: string;
  reason: string;
  cloudflareNotes?: string;
}

export interface StandaloneAccessRequestRecord extends StandaloneAccessRequestPayload {
  ticketId: string;
  requesterSub?: string;
  status: StandaloneRequestStatus;
  adminNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface StandaloneWhitelistEntry {
  email: string;
  userSub?: string;
  note?: string;
  approvedBy: string;
  approvedAt: string;
}

export interface StandaloneAccessStatus {
  canPublishStandalone: boolean;
  source: 'admin' | 'whitelist' | 'none';
  myRequests: StandaloneAccessRequestRecord[];
}

export type CollectionVisibility = 'public' | 'private';

export type CollectionCoverTheme = GameRecord['coverTheme'];

export interface FavoriteItem {
  gameSlug: string;
  addedAt: string;
}

export interface PlayHistoryEntry {
  gameSlug: string;
  firstPlayedAt: string;
  lastPlayedAt: string;
  playCount: number;
  lastScore?: number;
  lastMetricLabel?: string;
}

export interface GameCollectionRecord {
  id: string;
  shareCode: string;
  title: string;
  description: string;
  coverTheme: CollectionCoverTheme;
  visibility: CollectionVisibility;
  gameSlugs: string[];
  ownerSub?: string;
  ownerName: string;
  isFavoritesSnapshot?: boolean;
  sourceShareCode?: string;
  cloneCount: number;
  /** Local-only guest management token for updating/deleting guest-published public snapshots */
  manageToken?: string;
  /** True when synced/published to backend server */
  syncedToServer?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserLibrarySnapshot {
  favorites: FavoriteItem[];
  history: PlayHistoryEntry[];
  collections: GameCollectionRecord[];
  updatedAt: string;
}
