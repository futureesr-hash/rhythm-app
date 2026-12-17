import sqlite3
import uuid

def run():
    db = sqlite3.connect(":memory:")
    db.executescript("""
      CREATE TABLE saas_subscription_plans(id TEXT PRIMARY KEY, hotel_limit INTEGER NOT NULL);
      CREATE TABLE saas_subscriptions(id TEXT PRIMARY KEY, organization_id TEXT, plan_id TEXT,
        status TEXT, current_period_end INTEGER, created_at INTEGER);
      CREATE TABLE saas_hotels(id TEXT PRIMARY KEY, organization_id TEXT, name TEXT,
        status TEXT, created_at INTEGER, updated_at INTEGER);
      CREATE TABLE saas_memberships(id TEXT PRIMARY KEY, user_id TEXT, hotel_id TEXT,
        role TEXT, status TEXT, created_at INTEGER);
    """)
    db.executemany("INSERT INTO saas_subscription_plans VALUES(?,?)",
                   [("starter", 1), ("pro", 3), ("enterprise", 50)])
    db.executemany("INSERT INTO saas_subscriptions VALUES(?,?,?,?,?,?)", [
        ("sub-starter", "org-starter", "starter", "trialing", 9999999999999, 1),
        ("sub-pro", "org-pro", "pro", "active", 9999999999999, 1),
    ])
    db.execute("INSERT INTO saas_hotels VALUES(?,?,?,?,?,?)",
               ("h1", "org-starter", "Starter Hotel", "active", 1, 1))

    def create(org, limit, name):
        hotel_id, member_id = str(uuid.uuid4()), str(uuid.uuid4())
        db.execute(
            "INSERT INTO saas_hotels(id,organization_id,name,status,created_at,updated_at) "
            "SELECT ?,?,?,?, ?, ? WHERE "
            "(SELECT COUNT(*) FROM saas_hotels WHERE organization_id=? AND status=?) < ?",
            (hotel_id, org, name, "active", 10, 10, org, "active", limit),
        )
        db.execute(
            "INSERT INTO saas_memberships(id,user_id,hotel_id,role,status,created_at) "
            "SELECT ?,?,?,?, ?, ? WHERE EXISTS "
            "(SELECT 1 FROM saas_hotels WHERE id=? AND organization_id=?)",
            (member_id, "admin", hotel_id, "hotel_admin", "active", 10, hotel_id, org),
        )
        return hotel_id, db.execute("SELECT changes()").fetchone()[0]

    # Starter already has its one allowed hotel: second hotel must be rejected.
    denied_id, _ = create("org-starter", 1, "Starter Hotel 2")
    assert db.execute("SELECT COUNT(*) FROM saas_hotels WHERE organization_id='org-starter'").fetchone()[0] == 1
    assert db.execute("SELECT COUNT(*) FROM saas_memberships WHERE hotel_id=?", (denied_id,)).fetchone()[0] == 0

    # Pro allows three hotels; each created hotel gets an admin membership.
    for name in ("Pro Hotel 1", "Pro Hotel 2", "Pro Hotel 3"):
        hotel_id, _ = create("org-pro", 3, name)
        assert db.execute("SELECT COUNT(*) FROM saas_memberships WHERE hotel_id=?", (hotel_id,)).fetchone()[0] == 1
    denied_id, _ = create("org-pro", 3, "Pro Hotel 4")
    assert db.execute("SELECT COUNT(*) FROM saas_hotels WHERE organization_id='org-pro'").fetchone()[0] == 3
    assert db.execute("SELECT COUNT(*) FROM saas_memberships WHERE hotel_id=?", (denied_id,)).fetchone()[0] == 0
    print("PASS: Starter limit=1; Pro limit=3; hotel creation and admin membership are capped.")

if __name__ == "__main__":
    run()
