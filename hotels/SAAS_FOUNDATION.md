# RHYTHM Hotels SaaS — Foundation

This folder documents the multi-tenant SaaS foundation being added alongside the existing hotel field-survey application.

## Tenant model

- **Organization**: the paying customer account (hotel group or operator).
- **Hotel**: an individual property belonging to an organization.
- **User**: one login identity, which can be a member of more than one hotel.
- **Membership**: the user's role and access within one hotel.
- **Subscription**: the organization's plan, billing period, limits and status.

Hotel data must always be scoped through the authenticated user's active hotel membership. A client-supplied `hotel_id` is never proof of access.

## Roles

- `hotel_admin`: manage hotel settings, members and operational data.
- `manager`: manage operations, priorities, approvals and reports.
- `engineer`: manage asset records, tasks, maintenance and technical review.
- `technician`: execute assigned surveys and maintenance work.
- `viewer`: read-only access to permitted hotel records.

Platform administration is separate from hotel membership and must be enforced server-side.

## Database foundation

The additive migrations `sync/migrations/0001_saas_foundation.sql`, `0002_identity_and_hotel_operations.sql`, and `0003_assets_and_warranties.sql` introduce:
- namespaced organization, plan, subscription and invitation records;
- user identities, password/session records, hotel memberships and operational records;
- hotel asset inventory, warranty records and an audit-event log.

The repository's existing account and operations tables (including users, hotel accounts, memberships, subscriptions, tasks, purchase requests and maintenance) are not redefined here. Their live D1 schemas must be inspected and reconciled before adding indexes, constraints or API logic. The existing `rooms`, `devices`, `items` and `seqs` sync tables are retained.

## Implemented API foundation in this branch

The Worker contains first-pass routes for registration, login, session lookup/logout, assets, tasks, purchase requests, maintenance, warranties, hotel members and invitations. All hotel operations resolve an active membership server-side and scope records to that hotel. Asset entitlements are counted across the full paying organization, not per property. After subscription expiry, operational records remain readable while create/update operations are blocked; membership mutations and invitation acceptance are also blocked. Pending invitations can be cancelled, invalidating their token and freeing the reserved seat. Operational lists support bounded page sizes and return total-count/page metadata. The customer portal is available at `hotels/saas/` and provides an Arabic, mobile-friendly first pass for these workflows.

## CI validation

GitHub Actions runs JavaScript syntax validation and a SQLite migration smoke test when Worker, migration or test files change. This verifies syntax and repeatable table/plan creation on a local SQLite database; it does not verify live Cloudflare D1 behavior, API authorization, tenant isolation or browser workflows.

## Deployment safety

A separate staging-only deployment procedure is documented in [STAGING_RUNBOOK.md](sync/STAGING_RUNBOOK.md). It requires a newly created D1 database named `rhythm-hotels-staging`, a verified database ID, a pre-migration export, and a separate Wrangler config. The existing `sync/wrangler.toml` points to the production database and must not be used for staging migrations or deployment.

No production database migration, Worker deployment, PR merge or production data change is performed by this branch update.

## Security and release status

This is an implementation foundation, not a production-ready authentication or billing release. Before real customer onboarding:
- configure `CORS_ORIGINS` as a comma-separated exact-origin allowlist for the intended portal and legacy client origins; unlisted browser origins receive no CORS permission;
- add email verification, password reset and account recovery;
- complete subscription entitlement enforcement for hotel/user limits and paid features;
- complete hotel creation/switching and expose all operational update endpoints in the portal UI;
- add comprehensive audit writes for sensitive mutations and stronger abuse controls;
- test tenant isolation, invalid/expired/revoked sessions, invitations and concurrent requests against staging;
- review backups, recovery and security configuration.

Plan prices are placeholders (zero) and no payment gateway is connected. The 14-day trial is a technical default only; commercial pricing and payment collection are not active.
