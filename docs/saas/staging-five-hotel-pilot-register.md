# RHYTHM Central — Five-hotel pilot register (demo data)

**Environment:** Staging planning only  
**Status:** Demonstration register; NOT created in the live SaaS database.  
**Links:** The routes below are proposed tenant routes and are NOT active login links. Do not send them to hotels.

| Hotel code | Demo hotel workspace | Proposed portal route | Pilot scope |
|---|---|---|---|
| RH-HOT-001 | Rixos Sharm El Sheikh (demo) | `/h/RH-HOT-001` | Signage + full hotel asset inventory |
| RH-HOT-002 | Mövenpick Resort Sharm El Sheikh (demo) | `/h/RH-HOT-002` | Signage, public areas, room assets |
| RH-HOT-003 | Ghazala Hotel (demo) | `/h/RH-HOT-003` | Wayfinding survey + asset register |
| RH-HOT-004 | Selectum (Red Sea demo workspace) | `/h/RH-HOT-004` | Asset inventory + maintenance pilot |
| RH-HOT-005 | Red Sea Resort Demo 05 | `/h/RH-HOT-005` | Stocktake, warranties and purchasing pilot |

Names are used as demo labels only; no customer relationship, authorization, asset data or invitation is implied.

## Demo operations queue (synthetic examples)

| Hotel | Current pilot focus | RHYTHM operator action | Hotel-side action | Review cadence |
|---|---|---|---|---|
| RH-HOT-001 | Initial signage and asset baseline | Prepare survey zones and asset-import template | Nominate hotel admin and asset owner | Weekly |
| RH-HOT-002 | Public-area and guest-room asset taxonomy | Configure categories and location hierarchy | Validate departments and locations | Weekly |
| RH-HOT-003 | Convert approved survey items to assets | Review survey-to-asset mapping and duplicate checks | Verify physical inventory | Twice weekly during survey |
| RH-HOT-004 | Maintenance pilot | Configure request types, priority and SLA rules | Assign maintenance coordinator | Weekly |
| RH-HOT-005 | Stocktake and warranty pilot | Prepare stocktake campaign and warranty register | Confirm asset list and warranty documents | Weekly |

These are proposed pilot tasks, not actual work orders or live hotel statuses. No inventory counts, maintenance incidents, warranties or financial amounts have been fabricated.

## Activation checklist per hotel

1. RHYTHM admin creates tenant and unique hotel code in Staging.
2. Confirm legal/customer name and authorized hotel administrator email.
3. Create a single-use, expiring invitation; send only after explicit authorization.
4. Hotel admin accepts and sets credentials; MFA policy follows platform security design.
5. Configure departments, buildings, floors, zones and asset categories.
6. Import or survey assets; review duplicates before creating permanent asset records.
7. Configure stocktake calendar, preventive maintenance plans and warranty reminders.
8. Enable purchase requests and cost visibility only for authorized hotel roles.
9. Run tenant-isolation tests before sharing the active portal URL.

## RHYTHM Central operator checklist

For each tenant, the platform operator dashboard should show:
- onboarding status and missing setup items;
- survey coverage and assets awaiting review;
- stocktake campaigns due/overdue;
- maintenance requests by priority and SLA;
- preventive jobs due/overdue;
- warranties approaching expiry;
- purchase requests awaiting approval/receipt;
- estimated vs actual operational costs;
- audit events and last activity.

The operator must not invent live progress. Each metric is computed from persisted tenant records and must show an empty/“not configured” state until real data exists.

## Important limitation

The current SaaS work is still under review in GitHub PRs. This document does not provision tenants, create portal accounts, issue invitations, generate active links, or connect to a live hotel database. Those actions require the Phase 1 tenant onboarding implementation and verified Staging deployment.
