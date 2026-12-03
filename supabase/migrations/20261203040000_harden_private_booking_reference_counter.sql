-- Defense in depth for the legacy private booking-reference counter table.
-- The private schema is not exposed by the Data API and client roles currently
-- have no table privileges; preserve that boundary explicitly and enable RLS.
-- The table owner (postgres) retains normal owner access for maintenance.
ALTER TABLE private.booking_reference_counters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS booking_reference_counters_deny_client_access
  ON private.booking_reference_counters;

CREATE POLICY booking_reference_counters_deny_client_access
  ON private.booking_reference_counters
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

REVOKE ALL ON TABLE private.booking_reference_counters
  FROM PUBLIC, anon, authenticated;
