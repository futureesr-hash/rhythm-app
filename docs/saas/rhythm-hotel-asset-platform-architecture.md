# RHYTHM Hotels — Hotel Asset & Operations Platform
## Architecture decision and Staging implementation plan

**Status:** Proposed architecture; documentation only.  
**Target:** Staging environment only.  
**Baseline:** unified SaaS/survey integration branch `staging/rhythm-unified-20261218` (PR #64).  
**Product scope approved:** all hotel assets, with operational cost tracking for assets, maintenance and purchasing. This is not a full hotel accounting/ERP system.

---

## 1. Product boundary

RHYTHM is the central service operator and SaaS platform. Each hotel is an isolated tenant workspace.

Two experiences share one application and one controlled data model:

1. **RHYTHM Central (operator workspace):** manage hotel accounts, projects, surveys, design approvals, fabrication, installation, handover, asset lifecycle, service requests, warranties, maintenance, purchasing and cross-hotel operational reporting.
2. **Hotel Portal (tenant workspace):** hotel-authorized users manage their own asset register, departments/locations, stocktake, maintenance calendar and requests, warranties, purchase requests, operating costs and reports.

The hotel portal is not a public unauthenticated link. RHYTHM issues an invitation/activation URL; the recipient must authenticate and hold an active membership for that hotel. A hotel-specific route/slug is a locator, never an authorization credential.

### Tenant isolation invariants

- Every hotel-owned row carries `hotel_id` (directly or through a parent whose hotel ownership is checked).
- Every read, write, export, QR lookup and background job is scoped to the authenticated user's active hotel membership.
- Composite foreign keys should bind child records to the same hotel wherever practical.
- A hotel user cannot enumerate other hotels, organizations, users, costs or documents.
- RHYTHM cross-hotel access is through explicit operator roles/permissions and is audited; it must not be inferred from a hotel membership.
- Invite tokens are random, single-use, expiry-bound, stored as hashes, revocable and rate-limited. Never put a session token or permanent secret in the hotel URL.
- Do not expose private storage keys or internal supplier/company-only fields to the hotel portal.

## 2. Navigation and modules

### RHYTHM Central
1. Overview
2. Hotels & tenant access
3. Projects & work orders
4. Field survey / Wayfinding
5. Design & approvals
6. Fabrication
7. Installation & handover
8. Asset register
9. Stocktake campaigns
10. Maintenance & service desk
11. Warranties
12. Purchasing & suppliers
13. Operational costs
14. Reports & audit log
15. Users, roles and platform settings

### Hotel Portal
1. Hotel dashboard
2. Asset register (all asset categories)
3. Locations / departments
4. QR labels and asset profile
5. Stocktake schedule and results
6. Maintenance calendar and requests
7. Warranty register and expiry alerts
8. Purchase requests and receiving
9. Asset / maintenance / purchasing costs
10. Reports, documents and hotel users

The hotel can configure hotel departments, asset categories, locations, stocktake frequency and maintenance plans within its permissions. RHYTHM controls platform-wide configuration and its own delivery/service records.

## 3. Core data model

Existing tables must be reused where their semantics fit; do not create parallel duplicate registers.

| Domain | Existing baseline | Required evolution |
|---|---|---|
| Tenants & access | `saas_organizations`, `saas_hotels`, `saas_users`, `saas_memberships`, `saas_sessions` | Add invitation lifecycle and explicit operator/platform role mapping if absent. Keep hotel membership as tenant boundary. |
| Asset register | `saas_assets` | Extend into a full asset master: category/subcategory, serial/model, manufacturer/supplier, department/location, acquisition and commissioning dates, cost/currency, condition, criticality, lifecycle status, QR public identifier, parent/child relationship, source project/survey reference, attachments. |
| Warranties | `saas_asset_warranties` | Add coverage scope, provider, document reference, claim status/history, reminder state and audit trail. Multiple warranty records per asset must be supported. |
| Field survey | `saas_survey_zones`, `saas_survey_records`, `saas_survey_photos` | Keep survey records as field observations. Add an explicit reviewed conversion/link to `saas_assets`; never silently treat every survey record as a permanent asset. |
| Tasks | `saas_tasks` | Reuse for assignments and due dates; add typed links to maintenance, stocktake, installation and asset work where needed. |
| Maintenance | `saas_maintenance` | Add request number, source, fault/inspection details, SLA/priority, assigned team/vendor, planned dates, downtime, labor/parts/other cost totals, resolution/acceptance, attachments and repeat schedule linkage. |
| Purchasing | `saas_purchase_requests`, `saas_purchase_request_items`, `saas_purchase_request_details` | Add approval trail, quote comparisons, purchase order/receipt lifecycle, supplier references, received quantities and actual unit costs. |
| Stocktake | Not present as a dedicated campaign model | Add campaigns, scoped asset lines, scan/verification results, discrepancy reasons, approvals and close-out snapshot. |
| Preventive maintenance | Not present as a dedicated plan model | Add maintenance plans, recurring schedule rules and generated work orders. |
| Cost tracking | Purchase estimates exist; complete cost ledger not present | Add append-only cost entries linked to asset, maintenance, purchase/receipt or project; store amount in integer minor units plus ISO currency. |
| Audit | `saas_audit_events` | Record create/update/approve/close/export/invite/role changes and cost changes with actor, hotel, entity and timestamp. |

### Proposed new logical entities (migration design to be reviewed separately)

- `saas_hotel_invites`: hotel_id, email, role, token_hash, expires_at, accepted_at, revoked_at, created_by.
- `saas_asset_categories` and `saas_hotel_locations`: tenant-configurable taxonomy and hierarchy.
- `saas_asset_events`: append-only lifecycle timeline (commissioned, moved, inspected, repaired, warranty claim, retired).
- `saas_stocktake_campaigns` and `saas_stocktake_lines`: scheduled count and per-asset verification.
- `saas_maintenance_plans`: recurring preventive maintenance definitions.
- `saas_maintenance_cost_items`: labor, materials, parts, travel and external service lines.
- `saas_purchase_orders`, `saas_purchase_order_items`, `saas_goods_receipts`: approved purchasing and receiving.
- `saas_cost_entries`: normalized operational cost ledger with hotel_id, asset_id (nullable), source_type/source_id, cost_type, amount_minor, currency, incurred_at, supplier and notes.
- `saas_asset_documents`: private document metadata for invoices, manuals, warranties and handover files.

All proposed tables require hotel-scoped indexes, appropriate uniqueness, check constraints, foreign keys and audit coverage. Exact DDL belongs in a later additive migration PR after schema review.

## 4. Asset lifecycle and Wayfinding integration

### Universal asset record
An asset is a durable hotel-owned record, regardless of whether it is a sign, furniture, equipment, appliance, IT item, safety item or other hotel property.

Minimum required fields:
- Asset code (unique within hotel), name, category and description.
- Hotel, department, building/floor/zone/location.
- Status: draft, active, under_maintenance, damaged, missing, retired, disposed.
- Condition and criticality.
- Manufacturer, model, serial number and supplier (where applicable).
- Acquisition, installation/commissioning and retirement dates.
- Acquisition/installation cost and currency (if known).
- Warranty coverage and attachments.
- QR identifier and asset timeline.

### Survey-to-asset conversion
1. Engineer creates a survey record under the existing field-survey workflow.
2. Reviewer checks the location, measurements, photos and classification.
3. For a new physical item, authorized user chooses **Create asset from survey**.
4. The system creates or links exactly one asset and stores a source reference to the survey record.
5. Existing asset updates require an explicit match/review; duplicate detection uses hotel + code/serial/location and human confirmation.
6. Signage-specific dimensions, materials, lighting, visibility and sign category remain in the signage survey/detail domain and are linked to the universal asset profile.

This preserves the specialist Wayfinding workflow while making the resulting sign a normal managed hotel asset.

## 5. Operational workflows

### Hotel onboarding and access
RHYTHM creates/activates hotel tenant → sets hotel code and workspace → invites hotel administrator → administrator accepts invitation and sets credentials → adds department users with least-privilege roles. The portal route may be human-readable, but authorization always comes from session + active membership.

### Stocktake
Hotel schedules campaign → chooses departments/categories/locations → assigns counters → scans QR or searches asset code → records found/not found/damaged/moved/new → reviewer resolves discrepancies → manager approves and closes → immutable result snapshot and report are retained. Reconciliation must not delete asset history.

### Maintenance
Hotel or RHYTHM raises request → asset and fault are selected → priority/SLA assigned → work scheduled → technician records diagnosis, labor, parts, photos and action → hotel accepts/requests rework → close → asset condition, timeline and costs update. Preventive plan generates future scheduled work; overdue and warranty-expiry alerts appear on dashboards.

### Warranty
Warranty is a dated coverage record attached to an asset, not a single field on the asset. Support multiple coverage components/providers. Alert before expiry (configurable lead times), record claims and decisions, and distinguish covered cost from chargeable work.

### Purchasing and cost tracking
Hotel raises purchase request → approval policy → supplier quotations → purchase order → partial/full receipt → invoice/actual cost entry → cost allocation to asset/maintenance/project. Estimated and actual costs remain distinct. Use integer minor currency units and explicit currency; never store formatted currency strings as arithmetic values.

## 6. Roles and permission model

| Role | Typical permissions |
|---|---|
| RHYTHM platform admin | Platform configuration, tenant lifecycle, authorized cross-hotel oversight. |
| RHYTHM project/operations manager | Assigned hotels/projects, surveys, approvals, fabrication, installation, service and reports. |
| RHYTHM engineer/technician | Assigned survey, inspection, maintenance and installation tasks; no tenant administration. |
| Hotel administrator | All modules and user access within their hotel. |
| Hotel asset/facility manager | Asset register, stocktake, maintenance plans and operational reports. |
| Hotel procurement/finance viewer | Purchase workflow and permitted cost reports; no unrelated technical administration. |
| Hotel technician | Assigned inspections, scans and maintenance work; limited asset edits. |
| Hotel viewer/auditor | Read-only access to explicitly permitted hotel records and reports. |

The current membership roles (`hotel_admin`, `manager`, `engineer`, `technician`, `viewer`) are a starting point, not sufficient evidence that every new permission is already enforced. Introduce explicit permission checks server-side; hiding a button is not authorization.

## 7. Dashboards and alerts

### RHYTHM Central KPIs
Active hotels, active projects, survey coverage, awaiting approvals, fabrication/installation backlog, overdue work orders, open service requests, warranty exposure, stocktake completion, purchasing commitments and operational service revenue/cost (only where data is authorized).

### Hotel KPIs
Total active assets, assets by category/location/condition, missing/damaged assets, stocktake completion, open/overdue maintenance, upcoming preventive jobs, warranties expiring, pending purchase requests, committed vs actual maintenance/purchase costs.

Alerts should be generated from persisted due dates and rules, deduplicated, acknowledged and auditable. Do not rely only on browser timers.

## 8. Staging delivery plan

### Phase 0 — Baseline and safety
- Use PR #64 integration branch as the development baseline.
- Confirm the Staging D1 database, current applied migration history and backup artifact before any migration.
- Do not modify Production database, Worker, Pages or secrets.
- Keep this architecture document as a documentation-only review first.

### Phase 1 — Tenant onboarding and hotel portal shell
- Hotel code/workspace route, invite/activation lifecycle, membership and server-side permission matrix.
- RHYTHM hotel directory and hotel-specific portal shell.
- Verify that guessed hotel IDs/codes and direct API calls cannot cross tenant boundaries.

### Phase 2 — Universal asset register
- Extend existing `saas_assets` rather than create another asset table.
- Asset categories, locations, profile, attachments metadata, QR identifier, event timeline.
- Explicit conversion/linking from approved survey records to assets.
- Import/export template and duplicate handling.

### Phase 3 — Stocktake
- Campaigns, scheduling, assignment, QR scan/manual search, discrepancy review and signed-off reports.
- Recurrence and overdue alerts.

### Phase 4 — Maintenance and warranties
- Preventive plans, generated work orders, corrective requests, technician execution and hotel acceptance.
- Warranty coverage, claim workflow and expiry alerts.

### Phase 5 — Purchasing and operational cost ledger
- Quote/approval/order/receipt workflow.
- Estimated vs actual cost records, allocation and budget reports.
- Keep financial permissions separate from general asset access.

### Phase 6 — Integration, dashboards and acceptance
- Unified RHYTHM overview and hotel dashboard.
- Notifications, audit trail, exports, mobile QA and tenant isolation/security regression suite.
- Pilot with one Staging hotel using synthetic/demo data before inviting any real hotel.

Each phase is a separate small PR with additive migration, endpoint validation, UI tests and rollback notes. No production rollout is included in this plan.

## 9. Acceptance criteria

1. RHYTHM can create a hotel workspace and invite an administrator without sharing a permanent public secret.
2. Hotel A cannot read, modify, search, export or infer Hotel B data through UI or direct API calls.
3. Hotel administrator can create and maintain assets in multiple categories and locations.
4. An approved survey record can be converted to one asset without losing survey-specific data or creating duplicates.
5. Every asset has a traceable timeline and optional QR access that still requires authorized session access.
6. Stocktake campaigns preserve expected-vs-found results, discrepancies, reviewer and close date.
7. Preventive maintenance schedules create traceable work orders; corrective requests can be assigned, executed and accepted.
8. Warranty coverage and expiry reminders work per asset and support claims.
9. Purchase requests distinguish estimate, approval, order, receipt and actual costs.
10. Cost reports reconcile to source records and retain currency, timestamps and audit actor.
11. Hotel users see only their allowed modules; RHYTHM roles see only their authorized operational scope.
12. All changes are tested in Staging with a backup and a documented rollback path before any production discussion.

## 10. Explicit non-goals for this release

- Full hotel general ledger, payroll, revenue management or statutory accounting.
- Public anonymous asset pages or bearer-token hotel links.
- Automatic production migration/deployment.
- Public image hosting. Private file delivery/storage needs a separately reviewed Staging design.
- Silent conversion of every survey row into an asset.
- Depreciation/accounting valuation unless separately scoped and approved.

---

**Next implementation unit:** Phase 1 tenant onboarding and portal shell, followed by Phase 2 asset register extension. Do not apply migrations or deploy a Worker until the migration chain and Staging backup are verified.
