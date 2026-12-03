# Database schema source of truth

**Status:** migration history is authoritative. The three root-level SQL schema snapshots are historical reference material only and must not be used to initialize, repair, or deploy a database.

## Authoritative workflow

1. Use the ordered, timestamped files in `supabase/migrations/` as the only deployable schema history.
2. Review every new migration against the active Supabase project before merge.
3. Run migration-history integrity, schema parity, RLS, RPC, and application integration tests in CI.
4. Regenerate `src/types/database.types.ts` from the active project after approved schema changes.
5. Keep generated types and the application’s database interfaces aligned; avoid introducing new hand-maintained schema copies.

## Snapshot limitations found during the December 2, 2026 audit

- Production contained 77 public tables and 189 applied migrations; the repository migration set matched the applied migration versions at the time of the audit.
- `complete_schema.sql` listed the 77 tables but had column-level differences on 22 tables and its header described consolidation from only 14 migrations.
- `supabase/schema.sql` listed the table inventory but is an older consolidated schema and is not a verified column/policy/trigger/RPC match for production.
- `supabase_complete_schema.sql` represented only 38 of the 77 production public tables.

These files are retained for historical context. They are not safe substitutes for the migration chain. Do not delete them or infer that a fresh database can be built from them.

## Verification requirements

- Compare every public table and column, including types, nullability, defaults, generated/identity properties, and constraints.
- Compare functions by schema, signature, return type, security mode, search path, and grants.
- Compare triggers, RLS enablement, policy expressions, grants, and storage bucket/policy configuration.
- Verify runtime paths for every table, RPC, and bucket used by application code.
- Keep private-schema objects private; do not expose them through the Supabase Data API to make type generation easier.

Last audited against the active `awesomeadventure` Supabase project on December 2, 2026. Re-run the inventory after each schema migration; these counts are an audit baseline, not a permanent assertion.


## Approved December 3, 2026 schema deltas

The structural parity test uses the production inventory as its baseline, then accounts for the two reviewed changes introduced by the December 3 migration set:

- `bookings_payment_method_check` and `exclusive_reservations_payment_method_check` are narrowed from allowing `pay_at_pickup` or `pay_online` to allowing only `pay_at_pickup`. This is intentional because online gateways must remain disabled.
- `trg_normalize_cancelled_booking_operational_state` is added for INSERT and UPDATE of booking status/operational/pickup fields. PostgreSQL reports two rows in `information_schema.triggers` for its INSERT and UPDATE events.

The post-migration constraint and trigger fingerprints are pinned in `supabase/tests/production_schema_structural_parity.test.sql`. Any future schema change must update the fingerprints only after reviewing the exact structural diff; do not simply replace expected hashes to silence a failure.

## Required fresh-install deliverable

A single, versioned, production-grade fresh-install schema is a release deliverable. The historical snapshots above do not satisfy this requirement.

Create `supabase/fresh_install.sql` only after the approved migration chain has been replayed against a genuinely empty Supabase project and the final schema has been compared with that replay. It must represent the complete application-owned database contract, including:

- all application-owned tables, columns, enums/domains, sequences, defaults, generated columns, constraints, indexes, views and materialized views;
- all public/private functions and RPCs, including function ownership, security mode, pinned search paths and execution grants;
- all triggers and event triggers;
- RLS enablement/forced-RLS state, every application policy expression, schema/table/sequence/function grants and default privileges;
- application-owned Storage bucket definitions, bucket limits/MIME rules, and all application policies on `storage.objects`;
- required extensions and any application-owned reference/configuration rows needed for the application to start safely.

The file must target a **new Supabase-managed project**. Supabase-managed `auth` and `storage` infrastructure is provisioned by Supabase and must not be recreated as if this were plain PostgreSQL. The installer must explicitly document those prerequisites and install the AAT-owned Storage buckets/policies. It must not include production customer data, auth users, bookings, payment records, uploaded objects, secrets, API keys, or environment-specific identifiers.

Generation and release checks:

1. Replay every tracked migration from an empty database using the same Supabase CLI path used in CI.
2. Generate the consolidated SQL from that clean replay, not from one of the archival snapshots.
3. Include the application-owned Storage configuration/policies that Supabase's schema dump intentionally omits.
4. Verify the consolidated installer succeeds on a second empty Supabase database and produces the same structural fingerprints as the clean migration replay.
5. Compare tables/columns, functions/signatures/grants, constraints/indexes, triggers, RLS policies, and bucket configuration; fail CI on any drift.
6. Record the source commit, migration count, generation date, and verification results in the file header and this document.

Until those checks pass, `supabase/fresh_install.sql` must not be advertised as complete or used for a fresh production installation. The ordered migrations remain the deployable source of truth.

## RLS policy inventory clarification

The December 3 live inventory distinguishes application-exposed policies from private-schema defense-in-depth policies:

- `public`: 273 policies
- `storage`: 21 policies
- `private`: 1 policy (`background_worker_leases_deny_client_access`)
- Live total at audit: 295 policies

The PR's 294-policy parity fingerprint covers the `public` and `storage` schemas (273 + 21), not the private-schema policy. The pending private booking-reference-counter hardening migration adds a second private-schema deny policy, so the expected total after that migration is 296 (273 + 21 + 2). Keep the schema scopes explicit in all future policy counts and parity tests.
