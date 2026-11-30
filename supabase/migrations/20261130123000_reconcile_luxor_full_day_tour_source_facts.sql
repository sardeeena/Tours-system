-- Reconcile the published Luxor full-day tour with its own structured facts.
-- The active, zero-fee Luxor City Hotels mapping already exists; this migration
-- does not invent or add any pickup locations.
BEGIN;

DO $reconcile_luxor_tour$
DECLARE
  v_tour_id uuid;
  v_cancellation_answer text := 'Free cancellation is available up to 24 hours before the trip start time. Cancellations made 12 hours before the trip receive a 50% refund. Cancellations made 6 hours before the trip are non-refundable; you may change the date for a fee.';
  v_duplicate_inclusion text := 'Entrance fees to the sightseeing sites included in the programme.';
BEGIN
  SELECT id INTO v_tour_id
  FROM public.tours
  WHERE slug = 'valley-of-the-kings-full-day-tour-in-luxor'
    AND status = 'published';

  IF v_tour_id IS NULL THEN
    RAISE NOTICE 'Skipping Luxor catalogue correction because this clean migration replay has no published catalogue seed.';
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.tour_pickup_locations tpl
    JOIN public.pickup_locations pl ON pl.id = tpl.pickup_location_id
    WHERE tpl.tour_id = v_tour_id
      AND pl.is_active = true
      AND pl.code = 'luxor-city'
      AND pl.fee_eur_per_person = 0
      AND pl.fee_eur_flat = 0
  ) THEN
    RAISE EXCEPTION 'The existing active zero-fee Luxor City Hotels mapping is missing; refusing to enable pickup.';
  END IF;

  UPDATE public.tours
  SET duration_type = 'Full Day',
      pickup_available = true,
      updated_at = now()
  WHERE id = v_tour_id
    AND duration = 'Full Day'
    AND duration_hours = 10
    AND (duration_type IS DISTINCT FROM 'Full Day' OR pickup_available IS DISTINCT FROM true);

  IF NOT EXISTS (
    SELECT 1 FROM public.tours
    WHERE id = v_tour_id
      AND duration_type = 'Full Day'
      AND duration = 'Full Day'
      AND duration_hours = 10
      AND pickup_available = true
  ) THEN
    RAISE EXCEPTION 'Luxor tour duration or pickup facts do not match the verified source evidence.';
  END IF;

  UPDATE public.tour_faqs
  SET question = 'What is the cancellation policy?',
      answer = v_cancellation_answer
  WHERE tour_id = v_tour_id
    AND btrim(question) = 'What is the cancellation policy?'
    AND answer = 'You can cancel your reservation free of charge up to 12 hours before the scheduled tour departure.';

  IF NOT EXISTS (
    SELECT 1 FROM public.tour_faqs
    WHERE tour_id = v_tour_id
      AND btrim(question) = 'What is the cancellation policy?'
      AND answer = v_cancellation_answer
  ) THEN
    RAISE EXCEPTION 'Luxor cancellation FAQ does not match the authoritative cancellation policy.';
  END IF;

  DELETE FROM public.tour_inclusions duplicate
  USING public.tour_inclusions canonical
  WHERE duplicate.tour_id = v_tour_id
    AND canonical.tour_id = v_tour_id
    AND duplicate.item = v_duplicate_inclusion
    AND canonical.item = v_duplicate_inclusion
    AND canonical.sort_order < duplicate.sort_order;

  IF EXISTS (
    SELECT 1
    FROM public.tour_inclusions
    WHERE tour_id = v_tour_id
      AND item = v_duplicate_inclusion
    GROUP BY item
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate Luxor sightseeing entrance-fee inclusions remain after correction.';
  END IF;
END;
$reconcile_luxor_tour$;

NOTIFY pgrst, 'reload schema';
COMMIT;
