# Supabase Authorization Release Gate

Status: **BLOCKED — database-side authorization has not been verified.**

This document records the minimum backend checks required before RHYTHM hotel accounts can be treated as production-ready. It is a review specification, not a claim that these controls are already installed.

## Repository evidence

- The active portal calls the Supabase RPC `admin_create_user` from both central hotel-user creation and hotel-team invitation flows.
- The current repository does not contain a Supabase migration defining `admin_create_user`, the Supabase `profiles` table, or RLS policies for portal tables.
- `hotels/sync/schema.sql` belongs to the legacy room/device sync service (SQLite/D1-style schema); it is not the Supabase portal schema and must not be used as a substitute.
- Therefore the browser-side role checks in `supabase-portal/index.html` are defense-in-depth only. They do not prove that direct RPC or REST calls are rejected by Supabase.

## Required authorization contract

### 1. `admin_create_user` RPC

The database function must:

1. Derive the caller identity from the verified Supabase JWT/session context (for example, `auth.uid()`), never from a caller-supplied user ID or role.
2. Load the caller's active profile and reject missing, inactive, or unsupported roles.
3. Permit `platform_operator` to create hotel managers and operational hotel roles, subject to an explicit platform policy.
4. Permit `hotel_manager` to create only `survey_engineer`, `installation_technician`, and `project_coordinator` users, and only for the manager's own hotel.
5. Reject attempts by a hotel manager to create `platform_operator` or another `hotel_manager`, or to target a different hotel.
6. Validate the target hotel and role server-side; do not trust `p_role` or `p_hotel_id` supplied by the browser.
7. Use a narrowly scoped SECURITY DEFINER implementation only if required, with a fixed safe `search_path`, explicit schema-qualified objects, and execute permission revoked from `PUBLIC`/untrusted roles before granting only to the intended authenticated role.
8. Avoid returning a reusable plaintext password. Prefer a secure invitation / password-reset flow with a short-lived, single-use token. If legacy temporary passwords remain, force rotation and do not log or persist them in plaintext.

### 2. Profiles and team administration

RLS and any privileged RPCs must enforce:

- A user cannot update their own `role`, `hotel_id`, or privileged account status.
- A hotel manager can read/manage only eligible members assigned to that same hotel.
- A hotel manager cannot modify their own profile through team administration, another hotel manager, or a platform operator.
- Only a platform operator can create hotel tenants and assign the initial hotel manager.
- Role changes must validate both the actor and the target member's current role, not only the requested new role.
- Deactivation/reactivation must be constrained to the actor's tenant and permitted target roles.

### 3. Tenant isolation for every hotel-owned table

For each hotel-scoped table (including assets, survey records, work orders, tasks, maintenance, purchases, project records, photos/metadata, and activity logs):

- Enable RLS.
- Require an authenticated active profile.
- Scope SELECT/INSERT/UPDATE/DELETE to the caller's authorized hotel(s).
- On INSERT, validate the submitted `hotel_id` against the caller's tenant; do not rely on the UI's selected hotel.
- On UPDATE, prevent changing a row's `hotel_id` to another tenant.
- Apply least privilege per role; do not grant table-wide writes just because the user can see a screen.
- Review Storage bucket policies separately; table RLS does not automatically secure object storage.

### 4. Required negative tests

Run against a disposable Supabase staging project with real authenticated sessions for each role:

| Actor | Attempt | Expected |
|---|---|---|
| hotel_manager | RPC creates survey_engineer in own hotel | Allow |
| hotel_manager | RPC creates hotel_manager | Deny |
| hotel_manager | RPC creates platform_operator | Deny |
| hotel_manager | RPC targets another hotel | Deny |
| survey_engineer | RPC creates any user | Deny |
| installation_technician | RPC creates any user | Deny |
| project_coordinator | RPC creates any user | Deny |
| any hotel role | Change own role or hotel_id via REST | Deny |
| hotel A user | Read or mutate hotel B records by guessed ID | Deny |
| unauthenticated caller | Call admin RPC or protected REST endpoint | Deny |

Capture the SQL migration version, policy definitions, test actor role, request, and actual response for each test. Do not use Production data for these tests.

## Release decision

Do not mark authorization as verified, invite real hotel users, or promote this build to Production until:

1. The actual Supabase schema and deployed function definition are reviewed.
2. Database migrations and RLS policies are applied to Staging by an authorized Supabase operator.
3. All negative tests above pass, including cross-tenant REST and Storage checks.
4. The resulting evidence is attached to the release review.

**No database, Worker, Cloudflare, or Production changes were made by this repository-only review.**
