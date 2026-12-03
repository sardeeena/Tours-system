BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(2);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.bookings'::regclass
      AND conname = 'bookings_payment_method_check'
      AND pg_get_constraintdef(oid) LIKE '%pay_at_pickup%'
      AND pg_get_constraintdef(oid) NOT LIKE '%pay_online%'
  ),
  'standard bookings accept only pay-at-pickup'
);
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.exclusive_reservations'::regclass
      AND conname = 'exclusive_reservations_payment_method_check'
      AND pg_get_constraintdef(oid) LIKE '%pay_at_pickup%'
      AND pg_get_constraintdef(oid) NOT LIKE '%pay_online%'
  ),
  'exclusive reservations accept only pay-at-pickup'
);

SELECT * FROM finish();
ROLLBACK;
