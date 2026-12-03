BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(3);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'trg_normalize_cancelled_booking_operational_state'
      AND NOT tgisinternal
  ),
  'booking cancellation has an operational-state normalization trigger'
);
SELECT ok(
  position('NEW.operational_status := ''Cancelled''' in pg_get_functiondef('private.normalize_cancelled_booking_operational_state()'::regprocedure)) > 0
  AND position('NEW.pickup_status := ''Cancelled''' in pg_get_functiondef('private.normalize_cancelled_booking_operational_state()'::regprocedure)) > 0,
  'cancellation trigger marks operational and pickup state as cancelled'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'trg_normalize_cancelled_booking_operational_state'
      AND (tgtype & 4) = 4
      AND (tgtype & 16) = 16
  ),
  'cancellation invariant runs on both inserts and updates'
);

SELECT * FROM finish();
ROLLBACK;
