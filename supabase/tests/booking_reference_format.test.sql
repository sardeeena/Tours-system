BEGIN;
SELECT plan(6);
SELECT matches(
  private.generate_booking_reference('2026-11-18'),
  '^AWE-[0-9]{8}-[0-9]{6}$',
  'new booking references use the agreed date-based AWE format'
);
SELECT is(
  length(private.generate_booking_reference('2026-11-18')),
  20,
  'new booking references use the AWE prefix, eight-digit date and six-digit suffix'
);
SELECT isnt(
  private.generate_booking_reference('2026-11-18'),
  private.generate_booking_reference('2026-11-18'),
  'cryptographically random generator returns distinct references on the same date'
);
SELECT isnt(
  private.generate_booking_reference('2026-11-18'),
  private.generate_booking_reference('2026-12-01'),
  'date segment distinguishes references across departure dates'
);
SELECT ok(
  position(
    'private.generate_booking_reference(p_booking_date)'
    IN pg_get_functiondef(to_regprocedure('private.create_booking_atomic(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text)'))
  ) > 0
  AND position(
    'RST-'
    IN pg_get_functiondef(to_regprocedure('private.create_booking_atomic(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text)'))
  ) = 0,
  'language-aware guest checkout uses the current reference generator instead of the legacy RST UUID format'
);
SELECT ok(
  position(
    'CONTINUE;'
    IN pg_get_functiondef(to_regprocedure('private.create_booking_atomic(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text)'))
  ) > 0,
  'language-aware guest checkout retries a concurrent reference collision'
);
SELECT * FROM finish();
ROLLBACK;
