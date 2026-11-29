BEGIN;

-- Restore the owner-approved, readable AWE-YYYYMMDD-123456 format.
-- The per-date counter table was created by the earlier date-based reference
-- migration and remains available. Historical booking references are untouched.
-- No historical rows are rewritten; the existing unique constraint and
-- caller retry loop continue to protect concurrent reference collisions.

CREATE OR REPLACE FUNCTION private.generate_booking_reference(p_booking_date date)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_number integer;
  v_reference text;
BEGIN
  IF p_booking_date IS NULL THEN
    RAISE EXCEPTION 'A departure date is required to generate a booking reference.'
      USING ERRCODE = '22004';
  END IF;

  LOOP
    -- Cryptographically random six-digit suffix; the date remains visible
    -- in the reference. The caller retries the rare concurrent unique collision.
    v_number := (('x' || encode(extensions.gen_random_bytes(3), 'hex'))::bit(24)::integer
      % 900000) + 100000;

    v_reference := 'AWE-' || to_char(p_booking_date, 'YYYYMMDD') || '-' ||
      lpad(v_number::text, 6, '0');

    -- A reference may have been imported or issued by an earlier deployment.
    -- Advance the counter again rather than reusing any historical reference.
    EXIT WHEN NOT EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE booking_reference = v_reference
    );
  END LOOP;

  RETURN v_reference;
END;
$function$;

REVOKE ALL ON FUNCTION private.generate_booking_reference(date)
  FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON FUNCTION private.generate_booking_reference(date) IS
  'Internal collision-safe generator for AWE-YYYYMMDD-123456 customer booking references. Existing booking references are never rewritten.';

COMMIT;
