-- Exact structural contracts for a clean migration replay.
-- Baseline fingerprints are production-derived. The approved Dec 3 migrations intentionally
-- tighten two payment-method CHECK constraints and add one cancellation trigger (two event rows).
-- The hashes below therefore represent the reviewed post-migration schema, not an unmodified baseline.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(10);

SELECT is(
  (SELECT count(*)::bigint FROM information_schema.columns WHERE table_schema = 'public'),
  987::bigint,
  'all 987 production public columns exist'
);
SELECT is(
  (SELECT md5(string_agg(concat_ws('|',table_name,column_name,data_type,udt_schema,udt_name,is_nullable,coalesce(column_default,''),coalesce(character_maximum_length::text,''),coalesce(numeric_precision::text,''),coalesce(numeric_scale::text,''),coalesce(datetime_precision::text,''),coalesce(is_identity,''),coalesce(identity_generation,''),coalesce(is_generated,''),coalesce(generation_expression,'')), E'\n' order by table_name,ordinal_position))
   FROM information_schema.columns WHERE table_schema = 'public'),
  '4eb40011bfddad34eec27279aa19df4a',
  'public column types, nullability, defaults, identity and generated expressions match production'
);

SELECT is(
  (SELECT count(*)::bigint FROM pg_constraint c
   JOIN pg_class t ON t.oid = c.conrelid
   JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'public'),
  356::bigint,
  'all 356 production public constraints exist'
);
SELECT is(
  (SELECT md5(string_agg(concat_ws('|',n.nspname,t.relname,c.conname,c.contype,pg_get_constraintdef(c.oid),c.convalidated,c.condeferrable,c.condeferred), E'\n' order by n.nspname,t.relname,c.conname))
   FROM pg_constraint c
   JOIN pg_class t ON t.oid = c.conrelid
   JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'public'),
  '8ce5e5f5cad022ce77f1a29bca4acf0f',
  'public constraints match the reviewed post-migration contract (pay-at-pickup only)'
);

SELECT is(
  (SELECT count(*)::bigint FROM pg_indexes WHERE schemaname = 'public'),
  345::bigint,
  'all 345 production public indexes exist'
);
SELECT is(
  (SELECT md5(string_agg(concat_ws('|',schemaname,tablename,indexname,indexdef), E'\n' order by schemaname,tablename,indexname))
   FROM pg_indexes WHERE schemaname = 'public'),
  '4930c625dba9ccbda9a0b33da7a37f0d',
  'public index definitions match production'
);

SELECT is(
  (SELECT count(*)::bigint FROM information_schema.triggers WHERE trigger_schema = 'public'),
  285::bigint,
  'all 283 baseline trigger event rows plus two cancellation-trigger event rows exist'
);
SELECT is(
  (SELECT md5(string_agg(concat_ws('|',event_object_schema,event_object_table,trigger_name,action_timing,event_manipulation,action_orientation,coalesce(action_condition,''),action_statement), E'\n' order by event_object_schema,event_object_table,trigger_name,event_manipulation))
   FROM information_schema.triggers WHERE trigger_schema = 'public'),
  '528bb1573f515c8c6e7574b45f73fe8b',
  'public trigger definitions and event timing match the reviewed post-migration contract'
);

SELECT is(
  (SELECT count(*)::bigint FROM pg_class c
   JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind IN ('r','p')),
  77::bigint,
  'all 77 production public tables and partitioned tables exist'
);
SELECT is(
  (SELECT md5(string_agg(concat_ws('|',n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity), E'\n' order by n.nspname,c.relname))
   FROM pg_class c
   JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind IN ('r','p')),
  'b5e37638a7617a23d8cc10509de91908',
  'RLS enabled/forced flags match production for every public table'
);

SELECT * FROM finish();
ROLLBACK;
