-- Keep destination indexability aligned with the published-inventory threshold
-- documented in 20261119130000_seed_destination_seo_metadata.sql.
-- Luxor now has at least two published excursions, so its earlier noindex seed
-- is stale. This updates SEO metadata only; it does not change tour/booking data.
-- The migration is intentionally a no-op on empty preview databases without
-- destination seed rows; the production Luxor row is updated only when it
-- meets the same published-inventory threshold.
DO $$
DECLARE
  v_destination_id uuid;
  v_published_tours integer;
  v_meta_description text := 'Explore Luxor with guided visits to the Valley of the Kings, Karnak Temple and Hatshepsut Temple. Compare published day trips, itineraries and booking details.';
  v_seo_keywords text[] := ARRAY[
    'Luxor tours',
    'Luxor day trips',
    'Valley of the Kings',
    'Karnak Temple',
    'Hatshepsut Temple'
  ]::text[];
BEGIN
  SELECT id
  INTO v_destination_id
  FROM public.destinations
  WHERE slug = 'luxor'
    AND status = 'published';

  IF v_destination_id IS NOT NULL THEN
    SELECT count(*)
    INTO v_published_tours
    FROM public.tours
    WHERE destination_id = v_destination_id
      AND status = 'published';

    IF v_published_tours >= 2 THEN
      UPDATE public.destinations
      SET
        seo_description = v_meta_description,
        seo_keywords = v_seo_keywords,
        updated_at = now()
      WHERE id = v_destination_id;

      UPDATE public.seo_metadata
      SET
        robots_index = true,
        robots_follow = true,
        meta_description = v_meta_description,
        seo_keywords = v_seo_keywords,
        og_description = v_meta_description,
        updated_at = now()
      WHERE entity_type = 'destination'
        AND entity_id = v_destination_id;
    END IF;
  END IF;
END;
$$;
