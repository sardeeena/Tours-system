-- ONE-TIME, MANUAL MAINTENANCE SCRIPT. NOT A MIGRATION.
-- Scope is restricted to the 17 booking UUIDs confirmed as test data in the December 3, 2026 production audit.
-- Review the booking UUID list before execution. Run only after taking a managed
-- Supabase backup and confirming the migration PR has been reviewed/deployed.
BEGIN;

CREATE TABLE IF NOT EXISTS private.booking_test_cleanup_backup_20261203 (
  backup_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_table text NOT NULL,
  source_id text NOT NULL,
  booking_id uuid,
  record jsonb NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.booking_test_cleanup_backup_20261203 ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS booking_test_cleanup_backup_deny_client_access ON private.booking_test_cleanup_backup_20261203;
CREATE POLICY booking_test_cleanup_backup_deny_client_access
  ON private.booking_test_cleanup_backup_20261203 FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
REVOKE ALL ON TABLE private.booking_test_cleanup_backup_20261203 FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  target_ids uuid[] := ARRAY[
    'eb83ea76-032b-4820-94f6-a5fb3b560f35',
    '9ec7fd59-9cf9-41b2-8a1c-17625da08387',
    'ccb90976-23bc-4fd3-855a-c4fd9b70401e',
    '44218b11-4ac8-4afd-8284-149a7d55a7d7',
    '5a92c272-96fa-4857-b479-1e43de8f9369',
    'a1f2c636-cf82-44a1-a5f8-dd7a47417b50',
    'b5a710ff-45ea-4fe9-ae86-d6596e1204b9',
    'a819890c-9e98-495a-8b80-4fd54417ff19',
    'c52d08d0-0a37-4c8f-9039-c470d2c38045',
    '0a2c50a5-c2dc-4933-b54e-f12ecc3cf3f7',
    '7ad76290-bed9-44a8-8335-0197bc775c44',
    'e428524b-3189-47c2-b171-b9ac92662e40',
    '96706b65-efce-49ca-902b-bdd5876fc094',
    '3b251a62-0ca4-439e-9621-6dcfba653b72',
    'ab7676a0-2ea6-4542-8caf-b094ac1d9a5d',
    '23ecdeac-e456-4ff5-93b6-dc2d51e68e98',
    '5d368f0a-5720-4de5-8fba-fdb689557c09'
  ]::uuid[];
  found_count integer;
  total_count integer;
  expected_child_rows bigint := 0;
  actual_child_rows bigint := 0;
  child_count bigint;
  child record;
BEGIN
  -- Prevent new bookings or status changes while the explicit cleanup runs.
  LOCK TABLE public.bookings IN SHARE ROW EXCLUSIVE MODE;
  PERFORM 1 FROM public.bookings WHERE id = ANY(target_ids) FOR UPDATE;

  SELECT count(*) INTO total_count FROM public.bookings;
  IF total_count <> cardinality(target_ids) THEN
    RAISE EXCEPTION 'Cleanup aborted: expected the entire bookings table to contain exactly % approved test records, found %.', cardinality(target_ids), total_count;
  END IF;

  SELECT count(*) INTO found_count
  FROM public.bookings
  WHERE id = ANY(target_ids);

  IF found_count <> cardinality(target_ids) THEN
    RAISE EXCEPTION 'Cleanup aborted: expected exactly % explicitly listed test bookings, found %.', cardinality(target_ids), found_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE id = ANY(target_ids)
      AND (status NOT IN ('cancelled', 'pending') OR payment_method <> 'pay_at_pickup')
  ) THEN
    RAISE EXCEPTION 'Cleanup aborted: one or more approved test bookings have an unexpected status or payment method.';
  END IF;

  -- Preserve the booking rows and every direct child/reference row before
  -- applying FK actions. SET NULL and CASCADE rows are backed up as well.
  INSERT INTO private.booking_test_cleanup_backup_20261203 (source_table, source_id, booking_id, record)
  SELECT 'bookings', id::text, id, to_jsonb(b)
  FROM public.bookings b
  WHERE id = ANY(target_ids);

  FOR child IN
    SELECT DISTINCT kcu.table_name, kcu.column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.constraint_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND ccu.table_schema = 'public'
      AND ccu.table_name = 'bookings'
      AND kcu.column_name = 'booking_id'
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %I = ANY($1)', child.table_name, child.column_name)
      INTO child_count USING target_ids;
    expected_child_rows := expected_child_rows + child_count;

    EXECUTE format(
      'INSERT INTO private.booking_test_cleanup_backup_20261203 (source_table, source_id, booking_id, record)
       SELECT %L, COALESCE(to_jsonb(t)->>''id'', md5(to_jsonb(t)::text)), t.%I, to_jsonb(t)
       FROM public.%I t
       WHERE t.%I = ANY($1)',
      child.table_name, child.column_name, child.table_name, child.column_name
    ) USING target_ids;
  END LOOP;

  SELECT count(*) INTO actual_child_rows
  FROM private.booking_test_cleanup_backup_20261203
  WHERE source_table <> 'bookings' AND booking_id = ANY(target_ids)
    AND backed_up_at = transaction_timestamp();
  IF actual_child_rows <> expected_child_rows THEN
    RAISE EXCEPTION 'Cleanup aborted: backed up % child records but expected %.', actual_child_rows, expected_child_rows;
  END IF;

  IF (SELECT count(*) FROM private.booking_test_cleanup_backup_20261203
      WHERE source_table = 'bookings' AND booking_id = ANY(target_ids)
        AND backed_up_at = transaction_timestamp()) <> cardinality(target_ids) THEN
    RAISE EXCEPTION 'Cleanup aborted: the complete booking-row backup could not be verified.';
  END IF;

  -- RESTRICT references must be removed explicitly. Other direct dependents
  -- are preserved as backups and follow their declared CASCADE/SET NULL rules.
  DELETE FROM public.booking_lifecycle_events WHERE booking_id = ANY(target_ids);
  DELETE FROM public.invoices WHERE booking_id = ANY(target_ids);
  DELETE FROM public.refund_records WHERE booking_id = ANY(target_ids);
  DELETE FROM public.payment_transactions WHERE booking_id = ANY(target_ids);

  DELETE FROM public.bookings WHERE id = ANY(target_ids);

  IF EXISTS (SELECT 1 FROM public.bookings WHERE id = ANY(target_ids)) THEN
    RAISE EXCEPTION 'Cleanup aborted: one or more explicitly targeted bookings remain.';
  END IF;
END;
$$;

COMMIT;

-- Verify after execution:
-- SELECT source_table, count(*) FROM private.booking_test_cleanup_backup_20261203 GROUP BY source_table ORDER BY source_table;
-- SELECT count(*) FROM public.bookings WHERE id IN ('eb83ea76-032b-4820-94f6-a5fb3b560f35','9ec7fd59-9cf9-41b2-8a1c-17625da08387','ccb90976-23bc-4fd3-855a-c4fd9b70401e','44218b11-4ac8-4afd-8284-149a7d55a7d7','5a92c272-96fa-4857-b479-1e43de8f9369','a1f2c636-cf82-44a1-a5f8-dd7a47417b50','b5a710ff-45ea-4fe9-ae86-d6596e1204b9','a819890c-9e98-495a-8b80-4fd54417ff19','c52d08d0-0a37-4c8f-9039-c470d2c38045','0a2c50a5-c2dc-4933-b54e-f12ecc3cf3f7','7ad76290-bed9-44a8-8335-0197bc775c44','e428524b-3189-47c2-b171-b9ac92662e40','96706b65-efce-49ca-902b-bdd5876fc094','3b251a62-0ca4-439e-9621-6dcfba653b72','ab7676a0-2ea6-4542-8caf-b094ac1d9a5d','23ecdeac-e456-4ff5-93b6-dc2d51e68e98','5d368f0a-5720-4de5-8fba-fdb689557c09');
