-- RHYTHM SaaS: hotel asset inventory and warranty records.
-- Additive migration; does not alter legacy survey or sync tables.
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
