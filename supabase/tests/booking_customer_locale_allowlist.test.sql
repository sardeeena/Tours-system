BEGIN;

SELECT plan(2);

SELECT ok(
  position(
    '''ar''' IN pg_get_functiondef(
      'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
    )
  ) > 0,
  'Arabic is accepted by the private atomic booking locale allowlist'
);

SELECT ok(
  position(
    '''de''' IN pg_get_functiondef(
      'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
    )
  ) > 0
  AND position(
    '''fr''' IN pg_get_functiondef(
      'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
    )
  ) > 0
  AND position(
    '''es''' IN pg_get_functiondef(
      'private.create_booking_atomic_with_locale(text,date,integer,integer,integer,text,text,text,text,text,text,text,text,jsonb,text,text,text,text,text,text)'::regprocedure
    )
  ) > 0,
  'Adding Arabic preserves the existing approved customer locales'
);

SELECT * FROM finish();
ROLLBACK;
