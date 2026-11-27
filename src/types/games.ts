export type Language = 'id' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Core routing distinction required by vz.gay Games architecture:
 * - 'mini'       -> Hosted directly inside games.vz.gay (/play/:slug), NEVER leaves subdomain
 * - 'standalone' -> Dedicated sub-subdomain (<slug>.game.vz.gay)
 */
export type GameRoutingKind = 'mini' | 'standalone';

export type GameCategory =
  | 'word_language'
  | 'logic_puzzle'
  | 'arcade_reflex'
  | 'strategy_board'
  | 'memory_focus'
  | 'narrative_interactive';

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
  | 'tangga-kata-ceria';

export interface GameRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  routingKind: GameRoutingKind;
  category: GameCategory;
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
  createdAt: string;
  updatedAt: string;
}

export interface ScoreEntry {
  id: string;
  gameSlug: string;
  playerName: string;
  playerSub?: string;
  score: number;
  metricLabel: string;
  createdAt: string;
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
  | 'play_mini'
  | 'standalone_host'
  | 'studio'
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
