-- Remove two remaining generic uses of the retired "Red Sea Excursions" wording
-- from public copy. Keep the Awesome Adventure Tours brand and preserve meaning.
BEGIN;

UPDATE public.blog_posts
SET content = replace(
      content,
      'Browse the [current Hurghada and Red Sea excursions](https://awesomeadventure.tours/excursions) to compare boat, island and desert options.',
      'Browse [current Hurghada boat trips, island days and desert safaris](https://awesomeadventure.tours/excursions) to compare itineraries, inclusions and booking details.'
    ),
    updated_at = now()
WHERE slug = 'best-time-to-visit-hurghada-red-sea'
  AND content LIKE '%[current Hurghada and Red Sea excursions]%';

UPDATE public.seo_metadata
SET meta_description = replace(
      meta_description,
      'Red Sea excursions',
      'boat trips, island experiences and desert tours'
    ),
    updated_at = now()
WHERE entity_type = 'page'
  AND page_slug = 'about'
  AND meta_description LIKE '%Red Sea excursions%';

COMMIT;
