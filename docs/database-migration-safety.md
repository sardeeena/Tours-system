# Database migration safety

## Current source-of-truth rules

- Incremental schema changes belong in `supabase/migrations/`.
- Every migration filename must use a unique UTC timestamp in the form `YYYYMMDDHHMMSS_snake_case.sql`.
- `supabase/config.toml` must identify the Awesome Adventure Tours project ref: `uvtbtpxtrrmaublrztgv`.
- CI starts an isolated local Supabase stack, applies the repository migrations to that local database, and runs database tests. This is not a production migration deployment.

## Read-only comparison with the hosted project

Use Supabase CLI v3 or newer and authenticate with an account that can inspect the project. From the repository root, run:

```sh
supabase migration list --remote
```

This lists local and hosted migration history for the project configured in `supabase/config.toml`. Review both columns and compare the version identifiers before proposing any correction.

If the command cannot connect, stop and resolve authentication or connection setup first. Do not try a reset or push as a diagnostic workaround.

## If histories differ

1. Stop before applying, reverting, repairing, or resetting anything.
2. Capture the complete local and remote migration lists.
3. Identify each missing or unexpected version and inspect the corresponding SQL file and the actual database schema.
4. Determine whether the schema change was applied manually, the migration file is missing, or the tracking record is inaccurate.
5. Prepare a separate reviewed change with evidence and a rollback plan.

**Never run `supabase migration repair`, `supabase db reset`, `supabase db push`, or any migration mutation command merely to make a warning disappear.** A history repair changes tracking metadata; it does not prove that the SQL change exists or is correct. Production history must not be rewritten without an explicit, evidence-based decision and approval.

## What CI verifies

The migration-history guard checks that:
- the configured project ref is the approved Awesome Adventure Tours project;
- the migrations directory contains only SQL migration files;
- every filename has a valid timestamp and snake_case name;
- timestamps are unique and strictly increasing;
- migration files are non-empty.

The local database job then applies the complete migration set to a fresh local database and runs the database tests. These checks validate repository consistency and clean-build behavior; they do not claim that the hosted schema is identical to the repository.


## Production remediation addendum — 29 November 2026

The latest read-only parity check recorded 183 local migration versions and 183 remote versions for the Awesome Adventure Tours production project, with no missing or unapplied versions at the time checked. This is a dated observation, not a permanent guarantee. Before any future schema release, repeat the comparison, inspect the full diff, confirm the target project reference and run clean-database migration plus RLS tests. Stop on any remote-only version; never reset, repair or push migrations as a diagnostic shortcut. No production migration was applied in this remediation.


## Current migration and index audit — 2 December 2026

- Read-only parity count: 189 SQL migration files in `supabase/migrations` and 189 hosted rows in `supabase_migrations.schema_migrations`. Both report latest version `20261202010000_staff_aal2_enforcement`. Repeat exact version parity and review the complete diff before each release; equal counts alone are not a permanent guarantee.
- CI migration/RLS tests passed on the current audit PRs. No production schema migration or data mutation was applied during this continuation.
- `booking_lifecycle_events` has RLS enabled, no policies and grants only to `postgres` and `service_role`, consistent with a server-only event table.
- Supabase advisor reports 119 unused-index candidates. Since statistics reset on 3 November, 306 of 513 indexes had zero scans; these represented about 8 MB of 24 MB total index storage. Some candidates are primary/unique or low-volume support/security indexes. No index was dropped. Require query plans, workload evidence and a reviewed migration before any removal.
- Production `content_translations` currently contains 20 draft rows (10 German, 10 French), all unreviewed and unpublished. This is data state, not migration drift.

## Post-merge production parity checkpoint — 3 December 2026

After PR #352 was squash-merged as `62159fe2d244da2ab24b9c35066e34a88be99b49`, the repository contains 194 uniquely versioned migration files while the hosted Awesome Adventure Tours project still has 189 applied migration versions. All 189 hosted versions are present in the repository; five new versions remain pending:

- `20261203000000_normalize_cancelled_booking_operations`
- `20261203010000_enforce_pay_at_pickup_only`
- `20261203020000_sync_storage_bucket_configuration`
- `20261203030000_restore_rls_auto_enable_event_trigger`
- `20261203040000_harden_private_booking_reference_counter`

The five migrations passed the clean local Supabase migration/RLS replay in CI. They have **not** been applied to the hosted project. Do not mark them applied, run `apply_migration`, execute them through the SQL editor, or run `supabase db push` merely to close the count gap. Production migration deployment requires a fresh authenticated `supabase migration list --remote` preflight, review of the exact five-file diff, a verified recovery plan and explicit release approval.

Current live hardening observations:
- All 77 public tables have RLS enabled.
- `private.booking_reference_counters` is the only application-owned table with RLS disabled. The `private` schema is not in the repository's PostgREST exposed-schema list, and anon/authenticated have no table privileges; the pending migration enables RLS and adds an explicit deny policy as defense in depth.
- The `ensure_rls` event trigger is already present and enabled in production.
- All 116 public/private foreign-key constraints referencing public/private/auth/storage objects are validated; a dynamic anti-join audit found no orphan rows.
- All 347 public/private indexes are valid and ready; no unvalidated constraints were found. All 127 application triggers are enabled. All 82 SECURITY DEFINER functions have a pinned search_path.
- The merged application code has been deployed by Hostinger from the exact main commit above. Post-deployment availability, browser smoke, production booking journey and Supabase migration/RLS CI checks passed. The live database migration history remains separate from that code deployment.
