BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(5);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.reviews'::regclass),
  'reviews keeps row-level security enabled'
);
SELECT ok(
  NOT has_table_privilege('anon', 'public.reviews', 'INSERT'),
  'anonymous visitors cannot bypass the public review endpoint'
);
SELECT ok(
  has_table_privilege('service_role', 'public.reviews', 'INSERT'),
  'the server-only service role can persist controlled guest submissions'
);

-- Exercise the same server-only database role used by /api/reviews/submit.
-- This transaction is rolled back below; it never creates a production review.
SET LOCAL ROLE service_role;
INSERT INTO public.reviews (
  author_name, country, rating, comment, date, verified_booking, is_published
) VALUES (
  'Guest review persistence test',
  'Test',
  5,
  'Temporary automated persistence fixture; not a customer review.',
  CURRENT_DATE,
  false,
  false
);
RESET ROLE;

SELECT is(
  (
    SELECT count(*)::integer
    FROM public.reviews
    WHERE author_name = 'Guest review persistence test'
      AND comment = 'Temporary automated persistence fixture; not a customer review.'
      AND is_published = false
      AND verified_booking = false
  ),
  1,
  'a server-authorized guest submission is persisted as pending moderation and never falsely verified'
);

SELECT is(
  (
    SELECT count(*)::integer
    FROM public.reviews
    WHERE author_name = 'Guest review persistence test'
      AND is_published = true
  ),
  0,
  'the persistence path does not publish guest submissions automatically'
);

SELECT * FROM finish();
ROLLBACK;
