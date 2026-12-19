# RHYTHM Backup Manifest — 2026-12-19

## Code snapshot
- Repository: `futureesr-hash/rhythm-app`
- Backup branch: `backup/rhythm-portal-before-unified-integration-20261219`
- Source commit: `1e055318d489c7dcbd48019e3a88adda52a84c82`
- Purpose: preserve the repository state before the unified integration work.
- This branch is a Git snapshot, not a separate hosted application.

## Database backup status
- A previously created GitHub Actions artifact exists: `rhythm-staging-d1-backup-50225618887` (artifact ID `17195436884`).
- It contains `staging-before-release.sql` and is a D1 **Staging** snapshot from 2026-12-18.
- It is not a backup of the canonical Supabase database used by `supabase-portal/index.html`.
- It must not be restored into Production or treated as a current Supabase export.
- The SQL snapshot contains session/auth-related records; handle it as sensitive and do not publish it in the repository.

## Not yet backed up / not verified
- Supabase Staging and Production database schema/data.
- Supabase Auth users and configuration.
- Supabase Storage objects (including hotel logos).
- External provider settings and secrets.

## Safe recovery rules
1. Restore code only after reviewing the target branch/commit.
2. Never restore a Staging D1 dump into Supabase or Production.
3. Obtain a Supabase-native schema/data export through an authorized Supabase backup/export path before claiming database protection.
4. Keep secrets, access tokens, session records, and raw credentials out of Git and shared artifacts.
5. Test restoration in an isolated Staging environment before any Production recovery.

## Current conclusion
The code snapshot is preserved. A full system backup is **not complete** until the canonical Supabase database and required Storage objects are exported and a restore test is completed.
