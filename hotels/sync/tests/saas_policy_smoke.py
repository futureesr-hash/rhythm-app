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

    # Stage 4: asset and warranty updates are hotel-scoped, role-gated and audited.
    assert "path === '/api/saas/assets' && ['GET','POST','PATCH'].includes(req.method)" in source
    assert "SELECT id,asset_code,name,category,location,status,notes FROM saas_assets WHERE id=? AND hotel_id=?" in source
    assert "UPDATE saas_assets SET asset_code=?,name=?,category=?,location=?,status=?,notes=?,updated_at=? WHERE id=? AND hotel_id=?" in source
    assert "asset.updated" in source
    assert "path === '/api/saas/warranties' && ['GET','POST','PATCH'].includes(req.method)" in source
    assert "SELECT id,asset_id,supplier,reference_number,starts_at,expires_at,notes FROM saas_asset_warranties WHERE id=? AND hotel_id=?" in source
    assert "UPDATE saas_asset_warranties SET supplier=?,reference_number=?,starts_at=?,expires_at=?,notes=?,updated_at=? WHERE id=? AND hotel_id=?" in source
    assert "warranty.updated" in source
    # Portal exposes edit/save controls for both inventory records and warranties.
    portal = (WORKER.parent.parent / "saas" / "index.html").read_text(encoding="utf-8")
    assert "data-asset-save" in portal
    assert "data-warranty-save" in portal
    assert "'/api/saas/assets','PATCH'" in portal
    assert "'/api/saas/warranties','PATCH'" in portal

    # All operational lists expose bounded page size and total-count metadata.
    for key in ("assets", "tasks", "warranties", "records", "invitations", "members"):
        assert f"{key}:rows.results||[]" in source or f"{key}:rows.results || []" in source
    # Purchase requests are normalized into a local array so line items can be attached.
    assert "const requests=rows.results||[]" in source
    assert "return json({ok:true,requests,pagination:" in source
    assert source.count("pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}") >= 7

    # Downgrade grace is recorded and enforced for excess hotels and users.
    assert "CREATE TABLE IF NOT EXISTS saas_limit_graces" in (WORKER.parent / "migrations" / "0004_plan_downgrade_grace.sql").read_text(encoding="utf-8")
    assert "organizationWriteEntitlement" in source
    assert "userRows.length >= Number(sub.user_limit)" in source
    assert "organizationWriteEntitlement(db,invitationHotel.organization_id,a.user.user_id,invitation.hotel_id)" in source
    assert "30*86400000" in source
    assert "subscription/change-plan" in source
    # Customer hotel admins cannot change their own plan without a server-side billing credential.
    assert "env.SAAS_BILLING_ADMIN_TOKEN" in source
    assert "x-rhythm-billing-token" in source
    assert "billing_provider_required" in source
    assert "current.plan_id === target.id" in source
    # Pending invitation seats are included in downgrade usage without double-counting existing org users.
    assert "COUNT(DISTINCT lower(i.email))" in source
    assert "pendingUsage" in source
    assert "hotel_limit_grace_expired" in source
    assert "user_limit_grace_expired" in source

    # Server-side search is applied to both page rows and total counts.
    for route in ("assets", "tasks", "purchase-requests", "warranties", "maintenance", "members", "invitations"):
        start = source.find("if (path === '/api/saas/" + route + "'")
        assert start >= 0, route
        next_section = source.find("/* ---------- SaaS:", start + 1)
        block = source[start:next_section if next_section >= 0 else len(source)]
        assert "url.searchParams.get('q')" in block, route
        assert "SELECT COUNT(*) AS n" in block, route
        assert block.count("WHERE '+where") >= 2, route

    # CORS no longer reflects arbitrary origins; only configured exact origins pass.
    assert "env.CORS_ORIGINS" in source
    assert "'access-control-allow-origin': origin" in source
    assert "'access-control-allow-origin': '*'" not in source

    # Server exceptions do not disclose internal exception messages.
    assert "detail: String(e" not in source
    assert "error: 'server_error' }, 500" in source

    # Stage 5 task workflow is hotel-scoped, membership-validated and audited.
    assert "SELECT id,status,assigned_user_id FROM saas_tasks WHERE id=? AND hotel_id=?" in source
    assert "assignee_not_hotel_member" in source
    assert "'task.updated','task'" in source
    assert "'task.created','task'" in source
    assert "previousStatus:task.status" in source
    assert "previousAssigneeId:task.assigned_user_id||null" in source
    portal = (WORKER.parent.parent / "saas" / "index.html").read_text(encoding="utf-8")
    assert "includes(currentRole)?" in portal
    assert "data-task-save" in portal

    # Stage 6: purchase and maintenance lifecycle changes are hotel-scoped and audited.
    assert "'purchase_request.created','purchase_request'" in source
    assert "'purchase_request.status_changed','purchase_request'" in source
    assert "previousStatus:current.status,status:next" in source
    assert "invalid_purchase_status_transition" in source
    assert "'maintenance.created','maintenance'" in source
    assert "'maintenance.updated','maintenance'" in source
    assert "invalid_maintenance_status_transition" in source
    assert "previousStatus:record.status,status" in source
    assert "SELECT id,status,action_taken,assigned_to,completed_at FROM saas_maintenance WHERE id=? AND hotel_id=?" in source
    # Purchase request details: supplier, priority, price, unit and asset relation.
    assert "saas_purchase_request_details(request_id,supplier)" in source
    assert "SELECT d.supplier FROM saas_purchase_request_details d WHERE d.request_id=r.id" in source
    assert "estimatedUnitPriceMinor" in source
    assert "relatedAssetId" in source
    assert "supplier:f.supplier" in portal
    assert 'name="priority"' in portal
    assert 'name="estimatedUnitPrice"' in portal
    assert 'name="relatedAssetId"' in portal
    assert "purchaseAsset" in portal

    # Stage 7: audit log reads are scoped to the active hotel and privileged roles.
    audit_start = source.find("if (path === '/api/saas/audit-events' && req.method === 'GET')")
    assert audit_start >= 0
    audit_end = source.find("/* ---------- SaaS: إدارة أعضاء الفندق ---------- */", audit_start)
    audit_route = source[audit_start:audit_end]
    assert "hotelAccess(db,a.user.user_id,hotelId)" in audit_route
    assert "['hotel_admin','manager'].includes(access.role)" in audit_route
    assert "e.hotel_id=?" in audit_route
    assert "ORDER BY e.created_at DESC,e.id DESC LIMIT ? OFFSET ?" in audit_route
    assert "pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}" in audit_route
    assert "LEFT JOIN saas_users u ON u.id=e.actor_user_id" in audit_route
    assert "data-tab=\"audit\"" in portal
    assert "async function loadAudit()" in portal
    assert "'/api/saas/audit-events'" in portal
    assert "auditSearch" in portal

    print("PASS: SaaS organization limits, subscription gates, invitation cancellation, pagination, CORS and error policy.")


if __name__ == "__main__":
    main()
