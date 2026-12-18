# RHYTHM Hotels SaaS — Staging deployment runbook

This runbook is for a **new, isolated Cloudflare D1 database only**. It must never be pointed at the existing `rhythm-hotels-sync` production database.

## Current deployment boundary

- Existing production D1 database name: `rhythm-hotels-sync`.
- Existing production database ID is already stored in `wrangler.toml`.
- Do not edit `wrangler.toml`, run migrations against it, or deploy the production Worker as part of staging setup.
- The SaaS API has not been verified against a live D1 database. A passing migration smoke test is not an API or production-readiness test.
- The hardening branch now requires `CORS_ORIGINS`, a comma-separated list of exact allowed origins. Configure it for the staging portal and any intended legacy client before browser testing; an unlisted origin receives no CORS permission. Until this is configured and verified on the deployed staging Worker, use synthetic test data only.
- The plan-change endpoint is disabled unless the Worker has a server-side `SAAS_BILLING_ADMIN_TOKEN`; never put this value in browser code or send it through a customer-facing portal. Configure it only for controlled staging tests after the billing/admin flow is approved.

## 1. Create the isolated database

In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database → Create database** and create:

```text
rhythm-hotels-staging
```

Copy its **Database ID**. Confirm the database name and ID belong to the newly created staging database, not the existing production database.

## 2. Add a staging-only Wrangler configuration

Create `hotels/sync/wrangler.staging.toml` locally (do not replace `wrangler.toml`) with:

```toml
name = "rhythm-hotels-sync-staging"
main = "worker.js"
compatibility_date = "2025-01-01"

[[d1_databases]]
binding = "DB"
database_name = "rhythm-hotels-staging"
database_id = "REPLACE_WITH_THE_NEW_STAGING_DATABASE_ID"
```

Replace the placeholder with the ID copied from the staging database. Never commit a real production database ID into this file. Keep local environment-specific configuration out of source control unless the team explicitly decides otherwise.

## 3. Back up and verify the target before migrations

From `hotels/sync`, inspect the staging configuration and database identity before executing any write command.

Example commands:

```bash
npx wrangler d1 info rhythm-hotels-staging --config wrangler.staging.toml
npx wrangler d1 export rhythm-hotels-staging --remote --output=staging-before-migrations.sql --config wrangler.staging.toml
```

Stop if the reported database name or ID is not the newly created staging database. Keep the export in a secure location and do not commit it.

## 4. Apply migrations to staging only

```bash
npx wrangler d1 migrations apply rhythm-hotels-staging --remote --config wrangler.staging.toml
```

Then inspect the tables and plan seed records:

```bash
npx wrangler d1 execute rhythm-hotels-staging --remote --config wrangler.staging.toml --command "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'saas_%' ORDER BY name;"
npx wrangler d1 execute rhythm-hotels-staging --remote --config wrangler.staging.toml --command "SELECT code, hotel_limit, user_limit, asset_limit FROM saas_subscription_plans ORDER BY code;"
```

Expected plan codes: `starter`, `pro`, and `enterprise`. Do not proceed if a migration fails or unexpected pre-existing data appears.

## 5. Deploy a staging Worker

Only after verifying the staging database identity and successful migrations:

```bash
npx wrangler deploy --config wrangler.staging.toml
```

The deployed Worker name must be `rhythm-hotels-sync-staging`. Do not use `wrangler.toml` for this command.

## 6. Staging smoke tests

Use synthetic records and a dedicated test email address. Verify:

1. `GET /api/health` responds.
2. Registration creates one organization, one hotel, one hotel-admin membership, a trial subscription and a session.
3. Login works; invalid credentials are rejected; logout revokes the session.
4. A user cannot read or mutate another hotel's assets, tasks, purchase requests, maintenance, warranties or members by changing `hotelId`.
5. Invitations are single-use, expire, and can only be accepted by a matching signed-in email.
6. A user from another hotel cannot be assigned to a task or maintenance record.
7. Purchase approval transitions follow the allowed state sequence.
8. Expired subscriptions keep read endpoints available but block operational writes, membership changes, invitation creation and invitation acceptance; pending invitations can still be cancelled. Export endpoints still require implementation and verification.
9. Asset limits are enforced across the entire organization, not separately per hotel.
10. Assets, tasks, purchase requests, warranties, maintenance, members and invitations return pagination metadata (`page`, `pageSize`, `total`, `totalPages`).
11. Search each paginated list using `q`; confirm returned rows and `pagination.total` reflect the same filter and empty results are handled. Search values are parameterized; `%` and `_` currently retain SQLite `LIKE` wildcard behavior.
12. The four migrations can be applied to an empty staging database and the smoke test workflow remains green.
13. Downgrade an organization with synthetic excess hotels/users: verify all records remain readable during the 30-day grace period, writes to excess hotels and by excess users are rejected after the grace deadline, and upgrading clears the grace restriction. Verify the audit event records the plan change and grace end.

Do not treat the GitHub migration smoke test as a substitute for these live API tests.

## 7. Release blockers before real customer data

- Set and verify `CORS_ORIGINS` with exact portal/client origins; do not use wildcard origins.
- Add email verification and password recovery.
- Complete feature entitlement enforcement and validate downgrade grace behavior with live D1/API tests.
- Add comprehensive audit-event writes for every sensitive mutation.
- Run browser/mobile end-to-end tests and tenant-isolation tests.
- Confirm backup and recovery procedures.
- Review the Worker and D1 security configuration before production approval.

Production deployment, production migrations, and PR merge require a separate explicit approval.
