-- Cloudflare D1 SQLite Schema for VZ Games (games.vz.gay & *.game.vz.gay)

CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  routing_kind TEXT NOT NULL CHECK (routing_kind IN ('mini', 'standalone')),
  category TEXT NOT NULL,
  audiences_json TEXT NOT NULL DEFAULT '["all_ages"]',
  senior_friendly INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('published', 'draft', 'unlisted')) DEFAULT 'published',
  builtin_key TEXT DEFAULT NULL,
  external_subdomain_url TEXT DEFAULT NULL,
  alt_domain TEXT DEFAULT NULL,
  r2_bundle_key TEXT DEFAULT NULL,
  source_html TEXT DEFAULT NULL,
  source_css TEXT DEFAULT NULL,
  source_js TEXT DEFAULT NULL,
  cover_theme TEXT NOT NULL DEFAULT 'cobalt',
  icon_name TEXT NOT NULL DEFAULT 'gamepad-2',
  version TEXT NOT NULL DEFAULT '1.0.0',
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_email TEXT NOT NULL DEFAULT '',
  plays_count INTEGER NOT NULL DEFAULT 0,
  avg_minutes INTEGER NOT NULL DEFAULT 5,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_games_routing_status ON games (routing_kind, status);
CREATE INDEX IF NOT EXISTS idx_games_author ON games (author_id);

CREATE TABLE IF NOT EXISTS game_scores (
  id TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  player_name TEXT NOT NULL,
  player_sub TEXT DEFAULT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  metric_label TEXT NOT NULL DEFAULT 'Poin',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_scores_slug ON game_scores (game_slug, score DESC);

CREATE TABLE IF NOT EXISTS abuse_reports (
  ticket_id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  target_url TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  details TEXT NOT NULL,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS standalone_requests (
  ticket_id TEXT PRIMARY KEY,
  game_id TEXT DEFAULT NULL,
  game_slug TEXT NOT NULL,
  game_title TEXT NOT NULL,
  requester_sub TEXT DEFAULT NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  reason TEXT NOT NULL,
  cloudflare_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  admin_note TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_standalone_requests_status ON standalone_requests (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_standalone_requests_email ON standalone_requests (requester_email);

CREATE TABLE IF NOT EXISTS standalone_whitelist (
  email TEXT PRIMARY KEY,
  user_sub TEXT DEFAULT NULL,
  note TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL,
  approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_favorites (
  user_sub TEXT NOT NULL,
  game_slug TEXT NOT NULL,
  added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_sub, game_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_favorites_user ON user_favorites (user_sub, added_at DESC);

CREATE TABLE IF NOT EXISTS user_play_history (
  user_sub TEXT NOT NULL,
  game_slug TEXT NOT NULL,
  first_played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  play_count INTEGER NOT NULL DEFAULT 1,
  last_score INTEGER DEFAULT NULL,
  last_metric_label TEXT DEFAULT NULL,
  PRIMARY KEY (user_sub, game_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_play_history_user ON user_play_history (user_sub, last_played_at DESC);

CREATE TABLE IF NOT EXISTS game_collections (
  id TEXT PRIMARY KEY,
  share_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_theme TEXT NOT NULL DEFAULT 'cobalt',
  visibility TEXT NOT NULL CHECK (visibility IN ('public', 'private')) DEFAULT 'private',
  game_slugs_json TEXT NOT NULL DEFAULT '[]',
  owner_sub TEXT DEFAULT NULL,
  owner_name TEXT NOT NULL DEFAULT 'Pemain VZ Games',
  is_favorites_snapshot INTEGER NOT NULL DEFAULT 0,
  source_share_code TEXT DEFAULT NULL,
  clone_count INTEGER NOT NULL DEFAULT 0,
  manage_token TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_game_collections_owner ON game_collections (owner_sub, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_collections_share ON game_collections (share_code, visibility);

