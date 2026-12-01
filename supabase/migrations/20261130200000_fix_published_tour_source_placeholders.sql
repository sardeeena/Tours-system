-- Remove verified source placeholders and avoid publishing fabricated itinerary times.
-- Seed-dependent corrections are conditional so clean local databases without the
-- production catalogue can still replay every migration successfully.
BEGIN;

DO $source_content_remediation$
BEGIN
  DELETE FROM public.tour_itinerary AS itinerary
  USING public.tours AS tour
  WHERE tour.id = itinerary.tour_id
    AND tour.slug = 'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh'
    AND itinerary.title = 'New Stop'
    AND itinerary.description = 'Brief description of activity';

  UPDATE public.tour_highlights AS highlight
  SET item = 'Safety briefing and quad-bike instructions'
  FROM public.tours AS tour
  WHERE tour.id = highlight.tour_id
    AND tour.slug = 'afternoon-desert-safari-with-echo-mountains-bedouin-village'
    AND highlight.item = 'Safety briefing and quad-bike instructio';

  UPDATE public.tour_faqs AS faq
  SET answer = 'The current listing does not confirm whether the entrance fee is included. Please contact our team before booking so we can confirm the latest details.'
  FROM public.tours AS tour
  WHERE tour.id = faq.tour_id
    AND tour.slug = 'orange-bay-island-boat-trip-from-hurghada'
    AND faq.question = 'Q: Is the Orange Bay Island entrance fee included?'
    AND faq.answer = 'Q: Is the Orange Bay Island entrance fee included?' || E'\n';

  UPDATE public.tours
  SET age_restrictions = 'Supplier minimum riding age: 4 years; infants are not permitted. Child pricing is listed for ages 6–11. Please confirm the applicable price for ages 4–5 before booking.'
  WHERE slug = 'horse-riding-in-hurghada-sea-desert-adventure'
    AND age_restrictions IS NULL;

  UPDATE public.tour_itinerary AS itinerary
  SET time = ''
  FROM public.tours AS tour
  WHERE tour.id = itinerary.tour_id
    AND tour.slug IN (
      'afternoon-desert-safari-with-echo-mountains-bedouin-village',
      'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh',
      'luxor-west-bank-private-tour-kings-queens-hatshepsut-temple-with-lunch',
      'orange-bay-island-boat-trip-from-hurghada',
      'valley-of-the-kings-full-day-tour-in-luxor'
    )
    AND itinerary.time IN ('00', '00:00');

  IF EXISTS (
    SELECT 1
    FROM public.tour_itinerary AS itinerary
    JOIN public.tours AS tour ON tour.id = itinerary.tour_id
    WHERE tour.slug IN (
      'afternoon-desert-safari-with-echo-mountains-bedouin-village',
      'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh',
      'luxor-west-bank-private-tour-kings-queens-hatshepsut-temple-with-lunch',
      'orange-bay-island-boat-trip-from-hurghada',
      'valley-of-the-kings-full-day-tour-in-luxor'
    )
      AND itinerary.time IN ('00', '00:00')
  ) THEN
    RAISE EXCEPTION 'Placeholder itinerary times remain after remediation.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.tour_itinerary AS itinerary
    JOIN public.tours AS tour ON tour.id = itinerary.tour_id
    WHERE tour.slug = 'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh'
      AND itinerary.title = 'New Stop'
      AND itinerary.description = 'Brief description of activity'
  ) THEN
    RAISE EXCEPTION 'Cairo placeholder itinerary stop remains after remediation.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.tour_highlights AS highlight
    JOIN public.tours AS tour ON tour.id = highlight.tour_id
    WHERE tour.slug = 'afternoon-desert-safari-with-echo-mountains-bedouin-village'
      AND highlight.item = 'Safety briefing and quad-bike instructio'
  ) THEN
    RAISE EXCEPTION 'Truncated desert-safari highlight remains after remediation.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.tour_faqs AS faq
    JOIN public.tours AS tour ON tour.id = faq.tour_id
    WHERE tour.slug = 'orange-bay-island-boat-trip-from-hurghada'
      AND faq.question = 'Q: Is the Orange Bay Island entrance fee included?'
      AND faq.answer = faq.question || E'\n'
  ) THEN
    RAISE EXCEPTION 'Unanswered Orange Bay entrance-fee FAQ remains after remediation.';
  END IF;
END;
$source_content_remediation$;

COMMIT;
