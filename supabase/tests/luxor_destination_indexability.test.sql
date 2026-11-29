BEGIN;

SELECT plan(4);

-- The local CI database has no production seed data. Create a disposable
-- destination fixture so the threshold/update behavior is tested explicitly.
INSERT INTO public.destinations (id, name, slug, status, sort_order)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Luxor',
  'luxor',
  'published',
  1
);

INSERT INTO public.tours (id, title, slug, destination_id, status, max_guests)
VALUES
  ('22222222-2222-4222-8222-222222222221', 'Luxor Test Tour One', 'luxor-test-tour-one', '11111111-1111-4111-8111-111111111111', 'published', 20),
  ('22222222-2222-4222-8222-222222222222', 'Luxor Test Tour Two', 'luxor-test-tour-two', '11111111-1111-4111-8111-111111111111', 'published', 20);

INSERT INTO public.seo_metadata (
  entity_type,
  entity_id,
  seo_title,
  meta_description,
  canonical_url,
  robots_index,
  robots_follow
)
VALUES (
  'destination',
  '11111111-1111-4111-8111-111111111111',
  'Luxor Tours | Awesome Adventure Tours',
  'Temporary noindex fixture',
  'https://awesomeadventure.tours/destinations/luxor',
  false,
  true
);

-- Exercise the same guarded update used by the production migration.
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
  SELECT id INTO v_destination_id
  FROM public.destinations
  WHERE slug = 'luxor' AND status = 'published';

  IF v_destination_id IS NOT NULL THEN
    SELECT count(*) INTO v_published_tours
    FROM public.tours
    WHERE destination_id = v_destination_id AND status = 'published';

    IF v_published_tours >= 2 THEN
      UPDATE public.destinations
      SET seo_description = v_meta_description,
          seo_keywords = v_seo_keywords,
          updated_at = now()
      WHERE id = v_destination_id;

      UPDATE public.seo_metadata
      SET robots_index = true,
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

SELECT ok(
  (SELECT count(*)
   FROM public.tours t
   JOIN public.destinations d ON d.id = t.destination_id
   WHERE d.slug = 'luxor' AND t.status = 'published') >= 2,
  'Luxor meets the documented minimum of two published excursions'
);

SELECT is(
  (SELECT sm.robots_index
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination' AND d.slug = 'luxor'),
  true,
  'Inventory-qualified Luxor destination is indexable'
);

SELECT is(
  (SELECT sm.robots_follow
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination' AND d.slug = 'luxor'),
  true,
  'Luxor destination allows link following'
);

SELECT is(
  (SELECT sm.canonical_url
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination' AND d.slug = 'luxor'),
  'https://awesomeadventure.tours/destinations/luxor',
  'Luxor retains its self-referencing canonical'
);

SELECT * FROM finish();

ROLLBACK;
