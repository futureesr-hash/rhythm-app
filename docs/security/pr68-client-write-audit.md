# PR #68 — Client-side write-path audit

Date: 2026-12-19  
Scope: static review of `supabase-portal/index.html` on the PR branch only.

## Result

- Client-side role checks were found on the interactive write paths listed below.
- These checks improve UI behavior but are **not an authorization boundary**. A user can call the Supabase REST/RPC endpoints without using the page. Database grants, RLS policies, RPC authorization, and Storage policies must enforce the same tenant and role rules.
- The actual Supabase schema, RPC definitions, RLS policies, and Storage policies are not present in this repository snapshot. Database-side authorization therefore remains **UNVERIFIED / RELEASE BLOCKER**.
- No Production database, Worker, Cloudflare configuration, or deployed environment was changed by this audit.

## Reviewed write paths and client checks

| Write path | Client-side check |
|---|---|
| Purchase request status | `setPurchaseStatus`: authenticated session, `RH.canWrite`, platform operator or hotel manager |
| Create purchase request/items | `submitPurchaseRequest`: authenticated session in live mode, platform operator or hotel manager |
| Create maintenance request | `submitMaintenance`: authenticated session in live mode, platform operator, hotel manager, or installation technician |
| Create asset | `wizardSubmit`: `rhCanEditAssets` — platform operator, hotel manager, survey engineer |
| Upload asset photos | `handleDrawerPhoto`: `rhCanUploadAssetPhotos` — platform operator, hotel manager, survey engineer, installation technician |
| Delete asset photos | `deletePhoto`: `rhCanManageTeam` — platform operator or hotel manager |
| Create/invite team member | `submitInvite`: team-management check and explicit allowed-role list |
| Activate/deactivate/change team role | `rhCanManageTeamMember`, self-edit denied; hotel managers limited to operational roles |
| Create hotel / hotel administrator | `rhCanManageHotels` — platform operator only |
| Create project / work order / work-order item / update work-order status | `rhCanManageProjectOps` — platform operator, hotel manager, project coordinator |
| Update task status | `rhCanUpdateTasks` — platform operator, hotel manager, survey engineer, installation technician |
| Update hotel settings | `saveHotelSettings` — platform operator or hotel manager |
| Daily metric snapshot | `rhSnapshot` performs a background upsert; it relies on database policy to constrain the authenticated user's permitted hotel and columns |

## Corrected issue

Previously, `handleDrawerPhoto` swallowed an error from the asset metadata PATCH and still displayed a success message. It now:
1. Checks each Storage upload response.
2. Requires the asset `photo_paths` update to succeed before reporting success.
3. Attempts to delete uploaded objects if the metadata update fails.
4. Reports failure instead of claiming that the photos were linked.

Cleanup is best-effort; Storage policy and database policy still require independent verification.

A second upload-path correction was added for new assets: wizard photos are now uploaded and checked before the asset insert; the asset row receives the photo paths in the same insert; failed uploads or a failed asset insert trigger best-effort cleanup. The live path also explicitly refuses to fall through into local demo data when the account lacks write capability.

## Required before real hotel onboarding or Production

1. Review the real Supabase definitions for `admin_create_user` and `admin_create_hotel`; verify server-side caller role, target hotel authorization, allowed roles, and protection against self-escalation.
2. Verify RLS on every hotel-owned table, including projects, work orders, work-order items/events, assets, maintenance, purchase requests/items, tasks, profiles, activity logs, and metric snapshots.
3. Verify Storage policies for both `sign-photos` and `hotel-logos`, including tenant-scoped object paths and delete permissions.
4. Run negative tests using real Staging accounts: cross-hotel reads/writes denied; operational roles cannot manage users or hotels; hotel managers cannot create privileged roles; unauthenticated writes denied; users cannot alter their own role or hotel assignment.
5. Keep this PR in Draft until the backend evidence and tests are reviewed.

## Explicit exclusions

No schema or policy migrations were generated because the actual Supabase schema and policy definitions are unavailable in the repository. No claim is made that database authorization is secured.
