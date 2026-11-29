BEGIN;

-- Restore the owner-approved, readable AWE-YYYYMMDD-123456 format.
-- The per-date counter table was created by the earlier date-based reference
-- migration and remains available. Historical booking references are untouched.
DO $guard$
BEGIN
  IF to_regclass('private.booking_reference_counters') IS NULL THEN
    RAISE EXCEPTION 'The private per-date booking reference counter table is required.';
  END IF;
END;
$guard$;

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
    -- Atomic per-departure-date sequence; concurrent requests cannot reuse a
    -- suffix. The unique booking constraint remains the final collision guard.
    INSERT INTO private.booking_reference_counters AS counters (booking_date, last_value)
    VALUES (p_booking_date, 1)
    ON CONFLICT (booking_date)
    DO UPDATE SET last_value = counters.last_value + 1
    WHERE counters.last_value < 999999
    RETURNING last_value INTO v_number;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'The six-digit booking reference capacity for this departure date has been reached.'
        USING ERRCODE = '54000';
    END IF;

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
