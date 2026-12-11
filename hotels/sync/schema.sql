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
