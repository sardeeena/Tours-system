-- Online payment gateways are intentionally disabled. Enforce pay-at-pickup
-- at the database boundary for standard and exclusive bookings.
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS bookings_payment_method_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_payment_method_check
  CHECK (payment_method = 'pay_at_pickup');

ALTER TABLE public.exclusive_reservations
  DROP CONSTRAINT IF EXISTS exclusive_reservations_payment_method_check;
ALTER TABLE public.exclusive_reservations
  ADD CONSTRAINT exclusive_reservations_payment_method_check
  CHECK (payment_method = 'pay_at_pickup');
