BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(5);

SELECT ok(
  (SELECT c.relrowsecurity
   FROM pg_class c
   JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'private' AND c.relname = 'booking_reference_counters'),
  'private booking-reference counter table has RLS enabled'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'private'
      AND tablename = 'booking_reference_counters'
      AND policyname = 'booking_reference_counters_deny_client_access'
      AND cmd = 'ALL'
      AND roles @> ARRAY['anon', 'authenticated']::name[]
      AND qual = 'false'
      AND with_check = 'false'
  ),
  'anonymous and authenticated roles are explicitly denied by RLS'
);

SELECT ok(
  NOT has_table_privilege('anon', 'private.booking_reference_counters', 'SELECT')
  AND NOT has_table_privilege('anon', 'private.booking_reference_counters', 'INSERT')
  AND NOT has_table_privilege('anon', 'private.booking_reference_counters', 'UPDATE')
  AND NOT has_table_privilege('anon', 'private.booking_reference_counters', 'DELETE'),
  'anon has no direct table privileges'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'private.booking_reference_counters', 'SELECT')
  AND NOT has_table_privilege('authenticated', 'private.booking_reference_counters', 'INSERT')
  AND NOT has_table_privilege('authenticated', 'private.booking_reference_counters', 'UPDATE')
  AND NOT has_table_privilege('authenticated', 'private.booking_reference_counters', 'DELETE'),
  'authenticated has no direct table privileges'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'private'
      AND p.proname = 'generate_booking_reference'
      AND p.prosecdef
      AND pg_get_userbyid(p.proowner) = 'postgres'
      AND p.proconfig @> ARRAY['search_path=""']
  ),
  'booking-reference generation remains a pinned SECURITY DEFINER function owned by postgres'
);

SELECT * FROM finish();
ROLLBACK;
