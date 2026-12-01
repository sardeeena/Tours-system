BEGIN;

SELECT plan(2);

SELECT ok(
  (
    SELECT
      position('''en''' IN definition) > 0
      AND position('''de''' IN definition) > 0
      AND position('''fr''' IN definition) > 0
      AND position('''it''' IN definition) > 0
      AND position('''ar''' IN definition) > 0
      AND position('''ru''' IN definition) > 0
      AND position('''es''' IN definition) > 0
      AND position('''pl''' IN definition) > 0
      AND position('''nl''' IN definition) > 0
    FROM (
      SELECT pg_get_functiondef(
        'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
      ) AS definition
    ) AS booking_function
  ),
  'Atomic booking accepts English and exactly the eight requested managed locales'
);

SELECT ok(
  (
    SELECT
      position('''ro''' IN definition) = 0
      AND position('''cs''' IN definition) = 0
      AND position('''sv''' IN definition) = 0
    FROM (
      SELECT pg_get_functiondef(
        'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
      ) AS definition
    ) AS booking_function
  ),
  'Legacy Romanian, Czech and Swedish locales are rejected by the booking allowlist'
);

SELECT * FROM finish();
ROLLBACK;
