-- Keep cancelled bookings out of pickup and operational work queues.
-- This is idempotent and also repairs existing cancelled rows when deployed.
CREATE OR REPLACE FUNCTION private.normalize_cancelled_booking_operational_state()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'cancelled' THEN
    NEW.operational_status := 'Cancelled';
    NEW.pickup_status := 'Cancelled';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_normalize_cancelled_booking_operational_state ON public.bookings;
CREATE TRIGGER trg_normalize_cancelled_booking_operational_state
BEFORE INSERT OR UPDATE OF status, operational_status, pickup_status ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION private.normalize_cancelled_booking_operational_state();

UPDATE public.bookings
SET operational_status = 'Cancelled',
    pickup_status = 'Cancelled',
    updated_at = NOW()
WHERE status = 'cancelled'
  AND (operational_status IS DISTINCT FROM 'Cancelled'
       OR pickup_status IS DISTINCT FROM 'Cancelled');
