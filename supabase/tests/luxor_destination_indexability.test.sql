BEGIN;

SELECT plan(4);

SELECT ok(
  (SELECT count(*)
   FROM public.tours t
   JOIN public.destinations d ON d.id = t.destination_id
   WHERE d.slug = 'luxor'
     AND t.status = 'published') >= 2,
  'Luxor meets the documented minimum of two published excursions'
);

SELECT is(
  (SELECT sm.robots_index
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination'
     AND d.slug = 'luxor'),
  true,
  'Inventory-qualified Luxor destination is indexable'
);

SELECT is(
  (SELECT sm.robots_follow
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination'
     AND d.slug = 'luxor'),
  true,
  'Luxor destination allows link following'
);

SELECT is(
  (SELECT sm.canonical_url
   FROM public.seo_metadata sm
   JOIN public.destinations d ON d.id = sm.entity_id
   WHERE sm.entity_type = 'destination'
     AND d.slug = 'luxor'),
  'https://awesomeadventure.tours/destinations/luxor',
  'Luxor retains its self-referencing canonical'
);

SELECT * FROM finish();

ROLLBACK;
