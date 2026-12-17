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

The additive migration `sync/migrations/0001_saas_foundation.sql` introduces:
- namespaced organization, plan, subscription and invitation records;
- asset warranty records and an audit-event log.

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
