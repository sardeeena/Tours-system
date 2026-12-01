-- Keep the departure-aware guest booking RPC as the only anonymous booking entry point.
-- Its SECURITY DEFINER boundary allows it to call the invoker-rights legacy wrappers
-- internally after anonymous direct execution is revoked from those wrappers.

BEGIN;

DO $booking_rpc_guard$
BEGIN
  IF to_regprocedure('public.create_booking_atomic(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text)') IS NULL
     OR to_regprocedure('public.create_booking_atomic_with_language(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text)') IS NULL
     OR to_regprocedure('public.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)') IS NULL
     OR to_regprocedure('public.create_booking_atomic_with_departure(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text,uuid)') IS NULL THEN
    RAISE EXCEPTION 'Expected public booking RPC signatures are missing; refusing to change booking permissions.';
  END IF;
END;
$booking_rpc_guard$;

-- The current frontend calls only create_booking_atomic_with_departure.
-- Keep that guest path available, but execute its nested calls with the function
-- owner's privileges. The function already has an empty search_path and uses
-- schema-qualified application objects.
ALTER FUNCTION public.create_booking_atomic_with_departure(
  text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text,uuid
) SECURITY DEFINER;

ALTER FUNCTION public.create_booking_atomic_with_departure(
  text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text,uuid
) SET search_path = '';

-- These older RPCs are no longer called by the application. Keep authenticated
-- and service-role grants intact; remove only the anonymous entry points.
REVOKE EXECUTE ON FUNCTION public.create_booking_atomic(
  text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text
) FROM anon;

REVOKE EXECUTE ON FUNCTION public.create_booking_atomic_with_language(
  text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text
) FROM anon;

REVOKE EXECUTE ON FUNCTION public.create_booking_atomic_with_locale(
  text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text
) FROM anon;

DO $booking_rpc_validation$
BEGIN
  IF has_function_privilege('anon', 'public.create_booking_atomic(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.create_booking_atomic_with_language(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous execution remains enabled on a legacy booking RPC.';
  END IF;

  IF NOT has_function_privilege('anon', 'public.create_booking_atomic_with_departure(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Guest checkout lost execute permission on the departure-aware booking RPC.';
  END IF;

  IF NOT (
    SELECT p.prosecdef AND p.proconfig @> ARRAY['search_path=""']::text[]
    FROM pg_proc AS p
    WHERE p.oid = 'public.create_booking_atomic_with_departure(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text,uuid)'::regprocedure
  ) THEN
    RAISE EXCEPTION 'Departure-aware booking RPC must be SECURITY DEFINER with an empty search_path.';
  END IF;
END;
$booking_rpc_validation$;

NOTIFY pgrst, 'reload schema';
COMMIT;
