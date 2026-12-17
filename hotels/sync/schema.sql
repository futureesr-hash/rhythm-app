CREATE TABLE IF NOT EXISTS rooms(
  code TEXT PRIMARY KEY,
  name TEXT,
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS devices(
  id TEXT PRIMARY KEY,
  room_code TEXT NOT NULL,
  name TEXT,
  token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_seen INTEGER,
  revoked INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS items(
  room_code TEXT NOT NULL,
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  payload TEXT,
  upd INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  deleted INTEGER DEFAULT 0,
  PRIMARY KEY(room_code, kind, item_id)
);
CREATE TABLE IF NOT EXISTS seqs(room_code TEXT PRIMARY KEY, v INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS joinfails(room_code TEXT, ts INTEGER);
CREATE INDEX IF NOT EXISTS items_room_seq ON items(room_code, seq);
CREATE INDEX IF NOT EXISTS joinfails_code_ts ON joinfails(room_code, ts);

-- RHYTHM SaaS extension.
-- Namespaced tables avoid assuming the shape of existing customer/account tables.

CREATE TABLE IF NOT EXISTS saas_organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','cancelled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saas_subscription_plans (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  billing_period TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_period IN ('monthly','yearly')),
  price_minor INTEGER NOT NULL DEFAULT 0 CHECK (price_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'EGP',
  hotel_limit INTEGER NOT NULL DEFAULT 1 CHECK (hotel_limit > 0),
  user_limit INTEGER NOT NULL DEFAULT 5 CHECK (user_limit > 0),
  asset_limit INTEGER NOT NULL DEFAULT 500 CHECK (asset_limit > 0),
  features_json TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saas_subscriptions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('trialing','active','past_due','cancelled','expired')),
  starts_at INTEGER NOT NULL,
  current_period_start INTEGER NOT NULL,
  current_period_end INTEGER NOT NULL,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  external_customer_id TEXT,
  external_subscription_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_subscriptions_org_status
  ON saas_subscriptions(organization_id, status);

CREATE TABLE IF NOT EXISTS saas_invitations (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL CHECK (role IN ('hotel_admin','manager','engineer','technician','viewer')),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  accepted_at INTEGER,
  created_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_invitations_hotel_email
  ON saas_invitations(hotel_id, email);

CREATE TABLE IF NOT EXISTS saas_asset_warranties (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  asset_id TEXT NOT NULL,
  supplier TEXT,
  reference_number TEXT,
  starts_at INTEGER,
  expires_at INTEGER,
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_warranties_hotel_expiry
  ON saas_asset_warranties(hotel_id, expires_at);

CREATE TABLE IF NOT EXISTS saas_audit_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  hotel_id TEXT,
  actor_user_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_audit_org_created
  ON saas_audit_events(organization_id, created_at);
