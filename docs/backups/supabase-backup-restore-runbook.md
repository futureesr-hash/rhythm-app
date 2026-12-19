# RHYTHM — Supabase Backup & Restore Runbook

**Date:** 2026-12-19  
**Status:** Procedure only. No backup was run against the hosted Supabase project.  
**Scope:** Keep Staging and Production separate. Never commit database dumps, credentials, session data, or Storage objects to Git.

## 1. What is already backed up

- Application source snapshot: branch `backup/rhythm-portal-before-unified-integration-20261219`.
- D1 Staging artifact from 2026-12-18: separate legacy D1 snapshot; it is **not** the Supabase database and is not a current full-system backup.
- Supabase hosted database and Storage objects: not yet verified or exported.

## 2. First check the hosted project's automatic backups

In the Supabase Dashboard, open the correct RHYTHM project and go to **Database → Backups**.

1. Confirm the project name/ref before doing anything.
2. Record the plan, newest backup timestamp, and retention window.
3. Take a screenshot of the backup listing with project secrets and connection details hidden.
4. Do not click Restore. Restore can overwrite project state and cause downtime.

Supabase documents daily automatic database backups for Pro, Team, and Enterprise plans (retention depends on plan). Free projects should make regular CLI exports. Database backups do **not** include Storage API file objects. See https://supabase.com/docs/guides/platform/backups.

## 3. Create a logical export (operator-run, not from this PR)

Use a trusted workstation with Supabase CLI and Docker installed. Use the **Staging** database connection string only for the first test. Keep the connection string in a local environment variable or secure secret manager; never paste it into chat, source files, command history, screenshots, or GitHub commits.

Example Bash session (replace the value locally; do not commit it):

```bash
export SUPABASE_DB_URL='[STAGING_SESSION_POOLER_CONNECTION_STRING]'
mkdir -p "$HOME/rhythm-backups/$(date +%F)"
cd "$HOME/rhythm-backups/$(date +%F)"

# Verify the target project/ref from the connection string before proceeding.
# Dump custom roles, schema, and application data as separate files.
supabase db dump --remote="$SUPABASE_DB_URL" -f roles.sql --role-only
supabase db dump --remote="$SUPABASE_DB_URL" -f schema.sql
supabase db dump --remote="$SUPABASE_DB_URL" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"

unset SUPABASE_DB_URL
```

Important limitations:
- The default CLI dump excludes Supabase-managed schemas such as `auth` and `storage`; it does not automatically capture all Auth configuration, Storage objects, Edge Functions, project settings, API keys, Realtime settings, or every dashboard setting.
- The default dump contains schema but not data or custom roles; the explicit role/data commands above are separate.
- Custom RLS policies or triggers in managed `auth`/`storage` schemas require separate review/export. Do not assume they are captured by the ordinary dump.
- Inspect the CLI output and file sizes. A successful command alone does not prove a restorable full-project backup.

Official CLI reference: https://supabase.com/docs/reference/cli/supabase-config  
Official backup/restore guide: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore

## 4. Back up Storage objects separately

The database backup preserves Storage metadata, not the actual files. Export/download every required bucket's objects separately using an approved authenticated Storage/S3 workflow. Preserve:
- bucket name and whether it is public/private;
- object path and file bytes;
- content type and relevant metadata;
- a manifest with object count, total bytes, and checksums.

Do not make private buckets public to simplify backup. Store the export encrypted and access-restricted, separate from the Git repository.

## 5. Protect and verify the backup

- Keep at least one encrypted off-site copy with restricted access.
- Use a unique date/project label, e.g. `rhythm-staging-YYYY-MM-DD`.
- Generate SHA-256 checksums for each export file and the Storage manifest.
- Record project ref, source environment, timestamp, CLI version, file sizes, and checksum in a separate manifest. Do not record passwords, tokens, connection strings, access tokens, session cookies, or raw Auth credentials.
- Test restore only into a separate disposable Supabase project, never into Production or the source Staging project.
- Validate row counts, key relationships, RLS policies, Storage object counts, login, and hotel A/B tenant isolation after the test restore.

## 6. Restore safety gate

A restore is destructive and can overwrite the destination project. Before any restore:
1. Confirm source and destination project refs aloud/in writing.
2. Confirm destination is a disposable recovery project.
3. Take a fresh backup of the destination.
4. Review roles, schema, RLS, functions, triggers, extensions, Auth configuration, Storage policies and object files.
5. Restore and validate in the disposable project.
6. Do not point the live portal to the recovery project until a separate, explicit release decision.

## 7. Current completion status

| Component | Status |
|---|---|
| Git source snapshot | Complete |
| Backup manifest in Git | Complete |
| Legacy D1 Staging snapshot | Located; dated 2026-12-18; not Supabase |
| Supabase automatic backup listing | Awaiting operator confirmation |
| Supabase logical schema/data/roles export | Not yet performed |
| Storage object export | Not yet performed |
| Restore drill in isolated project | Not yet performed |

**Next required operator input:** confirm that you can open the RHYTHM project in Supabase Dashboard and share only a screenshot of **Database → Backups** with sensitive details hidden. Never send passwords, API keys, access tokens, or database connection strings.
