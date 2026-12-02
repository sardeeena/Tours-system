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
