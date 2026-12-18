#!/usr/bin/env python3
"""SQLite smoke test for the additive RHYTHM SaaS D1 migrations."""
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = sorted((ROOT / "migrations").glob("*.sql"))
REQUIRED = {
    "saas_organizations", "saas_subscription_plans", "saas_subscriptions",
    "saas_users", "saas_hotels", "saas_memberships", "saas_sessions",
    "saas_tasks", "saas_purchase_requests", "saas_purchase_request_items",
    "saas_maintenance", "saas_assets", "saas_asset_warranties",
    "saas_invitations", "saas_audit_events", "saas_limit_graces",
    "saas_purchase_request_details", "saas_survey_zones",
    "saas_survey_records", "saas_survey_photos",
}

def main():
    assert MIGRATIONS, "No migration files found"
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for migration in MIGRATIONS:
        db.executescript(migration.read_text(encoding="utf-8"))

    tables = {
        row[0] for row in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        )
    }
    missing = REQUIRED - tables
    assert not missing, f"Missing tables: {sorted(missing)}"

    plans = db.execute(
        "SELECT code, hotel_limit, user_limit, asset_limit "
        "FROM saas_subscription_plans ORDER BY code"
    ).fetchall()
    assert {row[0] for row in plans} == {"starter", "pro", "enterprise"}, plans
    assert all(row[1] > 0 and row[2] > 0 and row[3] > 0 for row in plans), plans

    # Survey inventory is isolated from the existing asset register.
    survey_columns = {row[1] for row in db.execute("PRAGMA table_info(saas_survey_records)")}
    assert {"hotel_id", "zone_id", "sign_code", "width", "height", "material", "lighting", "assigned_to", "latitude", "longitude"} <= survey_columns
    asset_columns = {row[1] for row in db.execute("PRAGMA table_info(saas_assets)")}
    assert "zone_id" not in asset_columns and "sign_code" not in asset_columns

    # Replaying additive migrations must not fail or duplicate seeded plans.
    for migration in MIGRATIONS:
        db.executescript(migration.read_text(encoding="utf-8"))
    assert db.execute("SELECT COUNT(*) FROM saas_subscription_plans").fetchone()[0] == 3

    print(f"PASS: {len(MIGRATIONS)} migrations; {len(REQUIRED)} required SaaS tables; 3 plans; survey isolation.")

if __name__ == "__main__":
    main()
