-- Restore Arabic as an approved customer communication locale.
-- Translation publication remains gated on complete, reviewed UI/content/email catalogs.
-- This changes only the allowlist for new booking requests; historical rows are untouched.
BEGIN;

DO $restore_arabic_customer_locale$
DECLARE
  v_definition text;
  v_old_guard text := $old$
  IF p_customer_locale IS NULL OR p_customer_locale NOT IN (
    'en', 'de', 'it', 'ro', 'ru', 'fr', 'nl', 'pl', 'cs', 'sv', 'es'
  ) THEN
$old$;
  v_new_guard text := $new$
  IF p_customer_locale IS NULL OR p_customer_locale NOT IN (
    'en', 'de', 'it', 'ro', 'ru', 'fr', 'nl', 'pl', 'cs', 'sv', 'es', 'ar'
  ) THEN
$new$;
BEGIN
  SELECT pg_get_functiondef(
    'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
  ) INTO v_definition;

  IF position(v_old_guard IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Expected eleven-locale customer allowlist was not found; refusing to modify the booking function.';
  END IF;

  v_definition := replace(v_definition, v_old_guard, v_new_guard);

  IF position('''ar''' IN v_definition) = 0
     OR position('Unsupported customer locale.' IN v_definition) = 0
     OR position('private.create_booking_atomic_with_locale' IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Arabic customer locale allowlist postconditions failed.';
  END IF;

  EXECUTE v_definition;
END;
$restore_arabic_customer_locale$;

NOTIFY pgrst, 'reload schema';
COMMIT;
