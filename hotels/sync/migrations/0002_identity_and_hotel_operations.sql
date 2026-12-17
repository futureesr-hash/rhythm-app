CREATE TABLE IF NOT EXISTS saas_registration_attempts (
  ip_hash TEXT NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS saas_registration_ip_time ON saas_registration_attempts(ip_hash,attempted_at);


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

INSERT OR IGNORE INTO saas_subscription_plans
(id,code,name,description,billing_period,price_minor,currency,hotel_limit,user_limit,asset_limit,features_json,is_active,created_at,updated_at)
VALUES
('plan_starter','starter','Starter','باقة بداية لفندق واحد','monthly',0,'EGP',1,5,500,'{"inventory":true,"tasks":true,"maintenance":true,"warranties":true,"reports":true}',1,0,0),
('plan_pro','pro','Professional','باقة تشغيل احترافية للفنادق','monthly',0,'EGP',3,25,5000,'{"inventory":true,"tasks":true,"maintenance":true,"warranties":true,"reports":true,"purchasing":true,"advanced_reports":true}',1,0,0),
('plan_enterprise','enterprise','Enterprise','باقة مجموعات الفنادق','yearly',0,'EGP',50,500,100000,'{"inventory":true,"tasks":true,"maintenance":true,"warranties":true,"reports":true,"purchasing":true,"advanced_reports":true,"multi_property":true,"priority_support":true}',1,0,0);
