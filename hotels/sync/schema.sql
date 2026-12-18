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

CREATE TABLE IF NOT EXISTS saas_assets (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  asset_code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','damaged','under_maintenance','retired')),
  notes TEXT,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(hotel_id, asset_code)
);
CREATE INDEX IF NOT EXISTS saas_assets_hotel_status ON saas_assets(hotel_id,status);

-- Identity and tenant boundary for the SaaS API.
CREATE TABLE IF NOT EXISTS saas_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_login_at INTEGER
);
CREATE TABLE IF NOT EXISTS saas_hotels (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','archived')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_hotels_org ON saas_hotels(organization_id);

CREATE TABLE IF NOT EXISTS saas_memberships (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  hotel_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('hotel_admin','manager','engineer','technician','viewer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','suspended')),
  created_at INTEGER NOT NULL,
  UNIQUE(user_id, hotel_id)
);
CREATE INDEX IF NOT EXISTS saas_memberships_user ON saas_memberships(user_id, status);
CREATE INDEX IF NOT EXISTS saas_memberships_hotel ON saas_memberships(hotel_id, status);

CREATE TABLE IF NOT EXISTS saas_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS saas_sessions_user_expiry ON saas_sessions(user_id, expires_at);

CREATE TABLE IF NOT EXISTS saas_auth_attempts (
  email TEXT NOT NULL COLLATE NOCASE,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_auth_attempts_email_time ON saas_auth_attempts(email, attempted_at);

CREATE TABLE IF NOT EXISTS saas_tasks (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','blocked','completed','cancelled')),
  assigned_user_id TEXT,
  due_at INTEGER,
  related_asset_id TEXT,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_tasks_hotel_status_due ON saas_tasks(hotel_id,status,due_at);

CREATE TABLE IF NOT EXISTS saas_purchase_requests (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  request_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','ordered','received','cancelled')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  reason TEXT,
  requested_by TEXT NOT NULL,
  reviewed_by TEXT,
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(hotel_id,request_number)
);
CREATE TABLE IF NOT EXISTS saas_purchase_request_items (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  description TEXT NOT NULL,
  quantity REAL NOT NULL CHECK (quantity > 0),
  unit TEXT,
  estimated_unit_price_minor INTEGER,
  related_asset_id TEXT
);
CREATE INDEX IF NOT EXISTS saas_purchase_items_request ON saas_purchase_request_items(request_id);
CREATE TABLE IF NOT EXISTS saas_purchase_request_details (
  request_id TEXT PRIMARY KEY,
  supplier TEXT,
  FOREIGN KEY (request_id) REFERENCES saas_purchase_requests(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saas_maintenance (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  asset_id TEXT NOT NULL,
  maintenance_type TEXT NOT NULL CHECK (maintenance_type IN ('preventive','corrective','inspection')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','scheduled','in_progress','completed','cancelled')),
  issue_description TEXT,
  action_taken TEXT,
  reported_by TEXT NOT NULL,
  assigned_to TEXT,
  scheduled_at INTEGER,
  completed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_maintenance_hotel_status ON saas_maintenance(hotel_id,status);

CREATE TABLE IF NOT EXISTS saas_registration_attempts (
  ip_hash TEXT NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_registration_ip_time ON saas_registration_attempts(ip_hash,attempted_at);


-- Plan downgrade grace tracking.

CREATE TABLE IF NOT EXISTS saas_limit_graces (
  organization_id TEXT NOT NULL,
  dimension TEXT NOT NULL CHECK (dimension IN ('hotels','users')),
  limit_value INTEGER NOT NULL CHECK (limit_value > 0),
  started_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  source_subscription_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (organization_id, dimension)
);
CREATE INDEX IF NOT EXISTS saas_limit_graces_expiry ON saas_limit_graces(ends_at);
