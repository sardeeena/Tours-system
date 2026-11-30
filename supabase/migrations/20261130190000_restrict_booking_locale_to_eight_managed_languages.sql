-- Restrict booking customer-locale writes to the eight approved managed locales.
-- Historical booking/customer records are intentionally not rewritten.
BEGIN;

DO $restrict_eight_managed_customer_locales$
DECLARE
  v_definition text;
  v_old_guard text := $old$
  IF p_customer_locale IS NULL OR p_customer_locale NOT IN (
    'en', 'de', 'it', 'ro', 'ru', 'fr', 'nl', 'pl', 'cs', 'sv', 'es'
  ) THEN
$old$;
  v_new_guard text := $new$
  IF p_customer_locale IS NULL OR p_customer_locale NOT IN (
    'en', 'de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl'
  ) THEN
$new$;
BEGIN
  SELECT pg_get_functiondef(
    'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
  ) INTO v_definition;

  IF position(v_old_guard IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Expected eleven-locale booking guard was not found; refusing to change customer locale policy.';
  END IF;

  v_definition := replace(v_definition, v_old_guard, v_new_guard);

  IF position('''ar''' IN v_definition) = 0
     OR position('''de''' IN v_definition) = 0
     OR position('''fr''' IN v_definition) = 0
     OR position('''it''' IN v_definition) = 0
     OR position('''ru''' IN v_definition) = 0
     OR position('''es''' IN v_definition) = 0
     OR position('''pl''' IN v_definition) = 0
     OR position('''nl''' IN v_definition) = 0
     OR position('''ro''' IN v_definition) > 0
     OR position('''cs''' IN v_definition) > 0
     OR position('''sv''' IN v_definition) > 0
     OR position('Unsupported customer locale.' IN v_definition) = 0 THEN
    RAISE EXCEPTION 'Eight-locale customer locale allowlist postconditions failed.';
  END IF;

  EXECUTE v_definition;
END;
$restrict_eight_managed_customer_locales$;

NOTIFY pgrst, 'reload schema';
COMMIT;
