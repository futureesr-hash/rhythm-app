# RHYTHM Hotels SaaS — Staging deployment runbook

This runbook is for the isolated Cloudflare Staging Worker and D1 database only. Never point any command at the production Worker or production D1 database.

## Current deployment boundary

- Existing production D1 database name: `rhythm-hotels-sync`.
- Existing production database ID is already stored in `wrangler.toml`.
- Do not edit `wrangler.toml`, run migrations against it, or deploy the production Worker as part of staging setup.
- The SaaS API has not been verified against a live D1 database. A passing migration smoke test is not an API or production-readiness test.
- The current Staging D1 target is `rhythm-hotels-staging` with ID `1f7d80e1-29c9-4c75-b2cd-b25380b6f90a`.
- The Staging Wrangler config is committed at `hotels/sync/wrangler.staging.toml`; verify its fixed Worker name, D1 name and D1 ID before every write operation.
- The hardening branch now requires `CORS_ORIGINS`, a comma-separated list of exact allowed origins. Configure it for the staging portal and any intended legacy client before browser testing; an unlisted origin receives no CORS permission. Until this is configured and verified on the deployed staging Worker, use synthetic test data only.
- The plan-change endpoint is disabled unless the Worker has a server-side `SAAS_BILLING_ADMIN_TOKEN`; never put this value in browser code or send it through a customer-facing portal. Configure it only for controlled staging tests after the billing/admin flow is approved.

## 1. Verify the existing isolated database

The Staging D1 database is already provisioned. Do **not** create a duplicate database. In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database**, select `rhythm-hotels-staging`, and confirm its Database ID is exactly:

```text
1f7d80e1-29c9-4c75-b2cd-b25380b6f90a
```

Stop if the name or ID differs. Never select the production database `rhythm-hotels-sync`.

## 2. Add a staging-only Wrangler configuration

Use the existing `hotels/sync/wrangler.staging.toml` (never replace `wrangler.toml`). Verify it contains:

```toml
name = "rhythm-hotels-sync-staging"
main = "worker.js"
compatibility_date = "2025-01-01"

[[d1_databases]]
binding = "DB"
database_name = "rhythm-hotels-staging"
database_id = "1f7d80e1-29c9-4c75-b2cd-b25380b6f90a"
```

This is the known Staging database ID. Stop if Cloudflare reports a different ID. Never copy the production database ID into the Staging config.

## 3. Back up and verify the target before migrations

From `hotels/sync`, inspect the Staging config and confirm the Worker name is `rhythm-hotels-sync-staging`, the D1 name is `rhythm-hotels-staging`, and the D1 ID is `1f7d80e1-29c9-4c75-b2cd-b25380b6f90a` before any write command.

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

## 5. Deploy the Staging Worker

Only after verifying the Staging database identity and confirming all pending migrations succeeded:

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
12. All five migrations can be applied to an empty Staging database and the smoke test workflow remains green.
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


## 8. Current release status

- Stage 6 is merged into `fix/saas-staging-hardening` at commit `afeea9068ea25fcd398d44459000a9fa0c5d1c8d`.
- The post-merge push preflight completed successfully (run `50222463308`).
- Migration `0005_purchase_request_supplier.sql` is included in the five-migration set.
- This repository currently has no active Staging deploy workflow. Do not assume a successful preflight deployed the Worker or applied migrations. Use the guarded manual commands above only after confirming the Cloudflare Staging account and credentials. Keep Production untouched.
