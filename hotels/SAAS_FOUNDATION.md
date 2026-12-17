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

## Deployment safety

1. Back up the current D1 database before applying any migration.
2. Inspect the current D1 schema first; this repository already has account and operations tables in use.
3. Apply the namespaced migration to a non-production D1 database first.
4. Verify table creation and confirm no existing customer data or tables were changed.
5. Do not expose registration, login, invitations, subscription changes or hotel data APIs until server-side authentication, authorization, tenant scoping, validation and rate limiting are implemented and tested.
6. Existing survey data must be mapped to the correct hotel through an explicit, reviewed import; do not silently attach room data to a customer account.

## Implementation sequence

1. Tenant identity and secure authentication.
2. Membership authorization and hotel data isolation.
3. Subscription entitlements and plan limits.
4. Operational APIs for tasks, assets, purchase requests, warranties and maintenance.
5. Hotel manager and staff screens.
6. Platform admin, billing integration, audit review and end-to-end tests.

No production database migration or deployment is performed by this source change.

## Implemented API foundation in this branch

The Worker now contains the following first-pass routes:

- `POST /api/saas/register`: creates an organization, its first hotel, a hotel-admin membership, a 14-day trial subscription and a session.
- `POST /api/saas/login`: verifies credentials and issues an opaque bearer session.
- `GET /api/saas/me`: returns the signed-in user and only hotels reached through active memberships.
- `POST /api/saas/logout`: revokes the current session.
- `GET/POST /api/saas/assets`: lists and creates hotel-scoped asset records, enforcing the current plan asset limit.
- `GET/POST/PATCH /api/saas/tasks`: lists and creates tasks, and updates task status/assignee after checking hotel membership, role, subscription and same-hotel assignee/asset ownership.
- `GET/POST/PATCH /api/saas/purchase-requests`: lists and creates purchase requests and their line items; managers/admins can approve or reject submitted requests, then advance approved requests to ordered and received.
- `GET/POST/PATCH /api/saas/maintenance`: lists and creates maintenance records, and updates status, assignee and action taken; records must reference an asset and assignee registered to that same hotel.
- `GET/POST /api/saas/warranties`: lists and creates warranty records only for assets registered to the same hotel.
- `GET/POST /api/saas/members`: lists hotel members; hotel admins can change roles or suspend/reactivate members, with protection against removing the final hotel admin.

- `GET/POST /api/saas/invitations`: hotel managers/admins can list invitations and issue time-limited, single-use invitations; the raw token is returned only at creation.
- `POST /api/saas/invitations/accept`: a signed-in user whose email matches the invitation can join the hotel.


The maintenance form now selects an existing inventory asset and submits its internal ID, matching the Worker API contract. A first mobile-friendly Arabic customer portal is available at `hotels/saas/`. It supports registration/login, task and purchase-request entry, maintenance reporting, hotel staff invitations and member controls, asset inventory and warranty entry. It asks the operator to configure the deployed Worker URL. Invitation tokens are displayed once and must be sent to the invited employee through a secure channel.

## Security and release status

This is an implementation foundation, not a production-ready authentication or billing release. Before public customer onboarding:
- add email verification, password reset and account recovery;
- complete subscription entitlement checks for hotel/user creation and all paid features; current checks cover invitation issuance and operational asset/task/purchase/maintenance/warranty access, but plan-limit enforcement is not yet comprehensive;
- complete hotel creation/switching and expose the new task, purchasing and maintenance update endpoints in the portal UI;
- add audit coverage for all mutations, stronger abuse controls and security headers;
- review CORS origins and deploy the portal and Worker on the intended production origins;
- test tenant isolation, invalid/expired/revoked sessions, concurrent requests and D1 migrations in staging;
- verify the migration against a backup and a staging copy of the actual D1 database.

The initial plan prices are placeholders (zero) and no payment gateway is connected. The 14-day trial is a technical default only; commercial pricing and payment collection are not active.
