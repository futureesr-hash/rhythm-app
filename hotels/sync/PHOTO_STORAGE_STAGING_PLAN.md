# RHYTHM SaaS — Field Survey Photo Storage Plan (Staging Only)

## Current verified state

- Field-survey records and zones are implemented in PR #49.
- Migration `0006_field_survey_foundation.sql` creates `saas_survey_photos` as metadata only.
- The metadata table requires a server-owned `storage_key`; it does not store image bytes.
- `hotels/sync/wrangler.staging.toml` points to the isolated `rhythm-hotels-staging` D1 database.
- No R2 bucket binding or photo upload/download route is currently configured in the inspected Worker/configuration.
- The default `wrangler.toml` points at the production database. Never use it for staging work.

## Scope and safety boundary

This document is a design gate, not an implementation or deployment instruction. Do not add a public bucket, public object URL, guessed bucket name, guessed binding, or client-controlled storage key. Do not modify the production Wrangler configuration. Do not apply migration 0006 or deploy a Worker as part of this plan.

## Required staging setup before implementation

1. Create or identify a dedicated private R2 bucket for staging in Cloudflare.
2. Confirm the exact bucket name and account/environment ownership with the project owner.
3. Add the binding only to `hotels/sync/wrangler.staging.toml` after the bucket is confirmed. Do not add it to `wrangler.toml`.
4. Keep bucket public access disabled. No public development domain and no direct public object URLs.
5. Verify the staging Worker deploy process uses the staging config explicitly and never the production config.
6. Decide operational limits: maximum file size, accepted image formats, per-record photo count, and retention/deletion policy.

## Proposed authenticated API contract

### Upload

`POST /api/saas/survey-records/:recordId/photos`

- Require an authenticated session via the existing SaaS auth middleware.
- Resolve the record by both `recordId` and the caller's authorized `hotelId`; never trust an organization, hotel, or object key supplied by the browser.
- Apply the same hotel membership, role, subscription, and organization write-entitlement checks used by field-survey writes.
- Accept only explicitly allowed image formats (initial recommendation: JPEG, PNG, and WebP); reject SVG, HTML, and arbitrary binary files.
- Enforce a server-side byte limit before buffering the full request.
- Validate MIME type against file signatures; do not trust the browser's Content-Type or filename.
- Generate an opaque object key on the server, e.g. `<org-id>/<hotel-id>/<record-id>/<random-id>`; never accept `storage_key` from the client.
- Write the object to the private staging bucket, then insert metadata into `saas_survey_photos`. If metadata insertion fails, remove the newly written object.
- Record `photo_type` from the allowlist: `before`, `after`, `issue`, or `reference`.
- Audit successful uploads without logging image bytes, session tokens, or sensitive object credentials.

### List and view

- List photos only for a survey record the caller can access within the selected hotel.
- Return metadata only; do not expose internal object keys.
- Serve image bytes through an authenticated Worker route that re-checks hotel access, or use short-lived, narrowly scoped signed URLs if that approach is explicitly approved.
- Never make the R2 bucket public.

### Delete

- Restrict deletion to authorized roles and the same hotel boundary.
- Delete the R2 object and metadata with retry-safe handling; record an audit event.
- Define whether approved/closed survey records can have photos removed.

## Required tests before enabling the UI

- Cross-hotel upload, list, view, and delete attempts are rejected.
- A user cannot choose another record's storage key or overwrite an existing object.
- Invalid signatures, spoofed MIME types, unsupported formats, oversized files, and excessive photo counts are rejected.
- Failed D1 metadata writes do not leave orphaned R2 objects.
- Failed object writes do not create photo metadata.
- Expired/revoked sessions and inactive subscriptions follow the existing SaaS policy.
- CORS allows only the configured staging portal origin.
- No endpoint returns a public bucket URL or internal storage key.
- Upload/download works on mobile networks and handles interrupted requests safely.

## Implementation gate

Implementation may begin only after the owner confirms the staging bucket name and the exact Wrangler binding. Until then, keep the existing survey photo metadata table unused by the UI and do not present a fake upload-success state.
