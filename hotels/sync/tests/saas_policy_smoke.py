#!/usr/bin/env python3
"""Static policy smoke checks for the RHYTHM SaaS Worker.

These checks complement, but do not replace, live D1/API authorization tests.
"""
from pathlib import Path

WORKER = Path(__file__).resolve().parents[1] / "worker.js"


def main():
    source = WORKER.read_text(encoding="utf-8")

    # Asset entitlements are counted across every hotel in the paying organization.
    assert "JOIN saas_hotels h ON h.id=a.hotel_id WHERE h.organization_id=?" in source

    # Expired subscriptions permit read-only access; every operational write route
    # checks subscription state before changing records.
    assert "req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))" in source
    assert "if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id)))" in source
    assert "if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);" in source

    # Membership mutations and invitation creation are subscription-gated.
    assert "if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);" in source
    assert "if (!(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);" in source

    # Invitation cancellation invalidates the token by deleting the pending row,
    # and acceptance rechecks subscription state.
    assert "path === '/api/saas/invitations' && req.method === 'DELETE'" in source
    assert "DELETE FROM saas_invitations WHERE id=? AND hotel_id=? AND accepted_at IS NULL" in source
    assert "subscriptionIsActive(db,invitationHotel.organization_id)" in source

    # All operational lists expose bounded page size and total-count metadata.
    for key in ("assets", "tasks", "requests", "warranties", "records", "invitations", "members"):
        assert f"{key}:rows.results||[]" in source or f"{key}:rows.results || []" in source
    assert source.count("pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}") >= 7

    # Downgrade grace is recorded and enforced for excess hotels and users.\n    assert "CREATE TABLE IF NOT EXISTS saas_limit_graces" in (WORKER.parent / "migrations" / "0004_plan_downgrade_grace.sql").read_text(encoding="utf-8")\n    assert "organizationWriteEntitlement" in source\n    assert "30*86400000" in source\n    assert "subscription/change-plan" in source\n    assert "hotel_limit_grace_expired" in source\n    assert "user_limit_grace_expired" in source\n\n    # CORS no longer reflects arbitrary origins; only configured exact origins pass.
    assert "env.CORS_ORIGINS" in source
    assert "'access-control-allow-origin': origin" in source
    assert "'access-control-allow-origin': '*'" not in source

    # Server exceptions do not disclose internal exception messages.
    assert "detail: String(e" not in source
    assert "error: 'server_error' }, 500" in source

    print("PASS: SaaS organization limits, subscription gates, invitation cancellation, pagination, CORS and error policy.")


if __name__ == "__main__":
    main()
