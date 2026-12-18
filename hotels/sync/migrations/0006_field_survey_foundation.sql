-- RHYTHM field survey foundation.
-- Additive only: keep survey inventory separate from the existing asset register.

CREATE TABLE IF NOT EXISTS saas_survey_zones (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  zone_code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (hotel_id, zone_code),
  UNIQUE (id, hotel_id),
  FOREIGN KEY (hotel_id) REFERENCES saas_hotels(id)
);
CREATE INDEX IF NOT EXISTS saas_survey_zones_hotel_order
  ON saas_survey_zones(hotel_id, status, sort_order, name);

CREATE TABLE IF NOT EXISTS saas_survey_records (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  zone_id TEXT NOT NULL,
  sign_code TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  location TEXT NOT NULL,
  sub_location TEXT,
  sign_point TEXT,
  width REAL CHECK (width IS NULL OR width > 0),
  height REAL CHECK (height IS NULL OR height > 0),
  depth REAL CHECK (depth IS NULL OR depth > 0),
  measurement_unit TEXT NOT NULL DEFAULT 'cm' CHECK (measurement_unit IN ('mm','cm','m')),
  material TEXT,
  lighting TEXT CHECK (lighting IS NULL OR lighting IN ('none','internal','external','reflective','other')),
  power_point TEXT,
  visibility_distance REAL CHECK (visibility_distance IS NULL OR visibility_distance >= 0),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','reviewed','changes_requested','approved')),
  assigned_to TEXT,
  notes TEXT,
  latitude REAL,
  longitude REAL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (hotel_id, sign_code),
  UNIQUE (id, hotel_id),
  FOREIGN KEY (hotel_id) REFERENCES saas_hotels(id),
  FOREIGN KEY (zone_id, hotel_id) REFERENCES saas_survey_zones(id, hotel_id)
);
CREATE INDEX IF NOT EXISTS saas_survey_records_zone_status
  ON saas_survey_records(hotel_id, zone_id, status, priority);
CREATE INDEX IF NOT EXISTS saas_survey_records_assignee
  ON saas_survey_records(hotel_id, assigned_to, status);

CREATE TABLE IF NOT EXISTS saas_survey_photos (
  id TEXT PRIMARY KEY,
  hotel_id TEXT NOT NULL,
  survey_record_id TEXT NOT NULL,
  photo_type TEXT NOT NULL CHECK (photo_type IN ('before','after','issue','reference')),
  storage_key TEXT NOT NULL,
  caption TEXT,
  uploaded_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (hotel_id) REFERENCES saas_hotels(id),
  FOREIGN KEY (survey_record_id, hotel_id)
    REFERENCES saas_survey_records(id, hotel_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS saas_survey_photos_record
  ON saas_survey_photos(hotel_id, survey_record_id, created_at);
