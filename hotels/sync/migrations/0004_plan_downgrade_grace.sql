-- Track the 30-day grace period after a subscription downgrade.
-- Rows are replaced on each plan change; no operational/customer data is deleted.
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
CREATE INDEX IF NOT EXISTS saas_limit_graces_expiry
  ON saas_limit_graces(ends_at);
