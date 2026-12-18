-- Keep optional supplier details separate so this migration is safe to replay.
CREATE TABLE IF NOT EXISTS saas_purchase_request_details (
  request_id TEXT PRIMARY KEY,
  supplier TEXT,
  FOREIGN KEY (request_id) REFERENCES saas_purchase_requests(id) ON DELETE CASCADE
);
