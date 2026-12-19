# RHYTHM unified integration — Staging decision record

**Date:** 2026-12-19  
**Status:** Draft integration baseline; no merge or deployment  
**Base:** `main` at `1e055318d489c7dcbd48019e3a88adda52a84c82`

## 1. Current repository reality

The current `main` application is `supabase-portal/index.html` (build marker: `2026-12-19.7`). It already contains the operational hotel portal experience and data flows for survey, assets, tasks, maintenance, purchasing, projects, reports, hotels, team, subscriptions, activity and settings. The portal calls the existing Supabase-backed REST/data layer (for example, purchase requests and purchase request items).

The separate `hotels/saas/` D1/Cloudflare SaaS application is not present on `main`. Its survey foundation (PR #49 and its dependent UI chain) is still an open draft stack, not a deployable addition to the current application. The legacy `hotels/sync/worker.js` and its D1 schema are a device/room sync service, not the newer SaaS API.

## 2. Architecture decision

Use the current `supabase-portal/` application and its existing authenticated Supabase data boundary as the canonical application for the unified RHYTHM hotel platform.

Do **not** copy the separate D1 portal wholesale into `main`, do not point the current portal at the legacy sync Worker, and do not introduce a second tenant/authentication system. Port capabilities by feature into the canonical portal, with additive database changes and explicit hotel-scoped authorization checks. Any backend/schema change must be separately reviewed before it can be applied to Staging.

The product boundary remains:
- RHYTHM Central: cross-hotel operator workspace, projects, survey oversight, approvals, procurement and reporting.
- Hotel Portal: authenticated, tenant-isolated hotel workspace for its own assets, stocktake, warranties, maintenance, purchasing and reports.
- Operational cost tracking is limited to assets, maintenance and purchasing; this is not a full hotel accounting system.

## 3. Feature integration map

| Capability | Main baseline | Integration treatment |
|---|---|---|
| Field survey | Existing survey page and data flow | Preserve current working flow; map approved survey records to permanent assets explicitly |
| Asset register | Existing assets page and warranty indicators | Extend taxonomy, lifecycle and asset history without replacing existing records |
| Maintenance | Existing maintenance page and request flow | Add preventive schedules, SLA/priority, parts and cost links incrementally |
| Warranty | Existing asset warranty display | Add supplier/certificate, start/end dates and configurable 90/30/7/expiry alerts |
| Purchasing | Existing purchase request workflow | Extend into supplier RFQ, quote comparison and approval gates; no automatic PO |
| New-build projects | Existing projects page | Add pre-opening project stages, buildings/zones, signage BOQ and tender packages |
| Stocktake | Not confirmed in current page map | Add a hotel-scoped count/reconciliation workflow |
| Audit | Existing activity area | Ensure material state changes are attributable and tenant-scoped |
| Hotel tenancy | Existing hotels/team areas | Verify membership and role boundaries before adding tenant activation routes |

## 4. New-build and supplier workflow

New-build projects remain separate from operational hotel status while retaining a controlled transition to an active hotel workspace. The workflow is: project registration → drawings/specification revisions → zones and signage schedule/BOQ → budget → RFQ draft → supplier quotations → technical/commercial comparison → client authorization → purchase order → fabrication/installation → snagging → handover → explicit asset registration and warranty activation.

RFQs, supplier invitations, emails, purchase orders and asset conversion must remain non-operative until their authenticated backend endpoints, authorization rules and audit events are implemented and tested. A preview or local browser record is not a real transaction.

## 5. Tenant security invariants

- Every tenant-owned record is scoped to the authenticated hotel membership on the server, not merely filtered in the browser.
- A hotel slug or route is a locator, never an authorization secret.
- Invitation links must be single-use, expiring and backed by hashed tokens; recipient authentication and active membership are required.
- Cross-hotel reads, writes, exports, photo access and background jobs must be denied.
- Role permissions and audit events are enforced server-side.
- Survey-to-asset conversion is an explicit reviewed action with duplicate checks; it is never an implicit bulk conversion.

## 6. Staging implementation sequence

1. Map the current Supabase schema, RLS policies, RPC/functions, storage policies and portal data helpers. Record verified table/column names before changing code.
2. Add automated checks/fixtures for tenant isolation and existing portal flows.
3. Deliver a small additive integration slice for warranty metadata and alert rules.
4. Deliver maintenance scheduling and asset-linked costs.
5. Deliver stocktake and reconciliation.
6. Extend purchasing into supplier RFQ and quote evaluation with approval gates.
7. Extend projects into pre-opening BOQ and handover.
8. Complete role/tenant security review and mobile acceptance testing.

Each slice is a separate Draft PR and Staging-only change. Database migrations and deployments require explicit review/approval. No Production access, migration, deployment, or merge is authorized by this document.

## 7. Explicitly excluded from this baseline

- Merging the old stacked PR #48–#63 D1 application into the current portal.
- Treating the five sample hotel records/routes in PR #65 as live tenant accounts.
- Treating PR #66 localStorage preview as a live project/RFQ module.
- Applying migrations, deploying Workers/Pages, sending supplier invitations/RFQs, issuing purchase orders, or changing Production data.
