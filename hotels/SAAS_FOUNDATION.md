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
- organizations, hotel accounts, users and hotel memberships;
- plan catalog, subscriptions and invitations;
- hotel tasks, purchase requests and request items;
- asset maintenance, warranties and audit events.

The existing `rooms`, `devices`, `items` and `seqs` tables are retained for compatibility with the current device-sync workflow.

## Deployment safety

1. Back up the current D1 database before applying any migration.
2. Apply the migration to a non-production D1 database first.
3. Verify table creation and foreign-key relationships.
4. Do not expose registration, login, invitations, subscription changes or hotel data APIs until server-side authentication, authorization, tenant scoping, validation and rate limiting are implemented and tested.
5. Existing survey data must be migrated into a hotel tenant through an explicit, reviewed import; do not silently attach room data to a customer account.

## Implementation sequence

1. Tenant identity and secure authentication.
2. Membership authorization and hotel data isolation.
3. Subscription entitlements and plan limits.
4. Operational APIs for tasks, assets, purchase requests, warranties and maintenance.
5. Hotel manager and staff screens.
6. Platform admin, billing integration, audit review and end-to-end tests.

No production database migration or deployment is performed by this source change.
