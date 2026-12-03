-- Captured from the active awesomeadventure public schema on 2026-12-03.
-- Verifies the clean migration replay preserves public RPC signatures, security and grants.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(5);

CREATE TEMP TABLE expected_public_functions (
  proname text NOT NULL,
  identity_args text NOT NULL,
  result_type text NOT NULL,
  security_definer boolean NOT NULL,
  function_config text NOT NULL,
  anon_execute boolean NOT NULL,
  authenticated_execute boolean NOT NULL,
  service_role_execute boolean NOT NULL,
  PRIMARY KEY (proname, identity_args)
) ON COMMIT DROP;

INSERT INTO expected_public_functions VALUES
  ('acquire_background_worker_lease', 'p_worker_name text, p_owner_id uuid, p_lease_seconds integer', 'boolean', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('admin_assign_user_roles', 'p_user_id uuid, p_role_slugs text[]', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('admin_delete_access_role', 'p_slug text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('admin_list_access_control', '', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('admin_resolve_booking_cancellation', 'p_reference text, p_decision text, p_reason text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('admin_upsert_access_role', 'p_slug text, p_name text, p_description text, p_permission_keys text[]', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('archive_booking_notification_message', 'p_msg_id bigint', 'boolean', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('assign_booking_passenger_index', '', 'trigger', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('check_atomic_rate_limit', 'p_action text, p_identifier text, p_window_interval interval, p_max_hits integer, p_error_message text', 'void', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('check_public_submission_rate_limit', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('convert_inquiry_to_lead', 'p_inquiry_id uuid', 'SETOF leads', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('create_booking_atomic', 'p_tour_identifier text, p_booking_date date, p_adult_count integer, p_child_count integer, p_infant_count integer, p_customer_first_name text, p_customer_last_name text, p_customer_email text, p_customer_phone text, p_customer_country text, p_customer_hotel text, p_pickup_location_id text, p_pickup_room_number text, p_extras jsonb, p_coupon_code text, p_payment_method text, p_special_requests text, p_idempotency_key text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('create_booking_atomic_with_departure', 'p_tour_identifier text, p_booking_date date, p_adult_count integer, p_child_count integer, p_infant_count integer, p_customer_first_name text, p_customer_last_name text, p_customer_email text, p_customer_phone text, p_customer_country text, p_customer_hotel text, p_pickup_location_id text, p_pickup_room_number text, p_extras jsonb, p_coupon_code text, p_payment_method text, p_special_requests text, p_idempotency_key text, p_tour_language text, p_customer_locale text, p_departure_id uuid', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('create_booking_atomic_with_language', 'p_tour_identifier text, p_booking_date date, p_adult_count integer, p_child_count integer, p_infant_count integer, p_customer_first_name text, p_customer_last_name text, p_customer_email text, p_customer_phone text, p_customer_country text, p_customer_hotel text, p_pickup_location_id text, p_pickup_room_number text, p_extras jsonb, p_coupon_code text, p_payment_method text, p_special_requests text, p_idempotency_key text, p_tour_language text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('create_booking_atomic_with_locale', 'p_tour_identifier text, p_booking_date date, p_adult_count integer, p_child_count integer, p_infant_count integer, p_customer_first_name text, p_customer_last_name text, p_customer_email text, p_customer_phone text, p_customer_country text, p_customer_hotel text, p_pickup_location_id text, p_pickup_room_number text, p_extras jsonb, p_coupon_code text, p_payment_method text, p_special_requests text, p_idempotency_key text, p_tour_language text, p_customer_locale text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('delete_booking_notification_message', 'p_msg_id bigint', 'boolean', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('enforce_booking_payment_status_ledger', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('enqueue_booking_cancellation_email', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('enqueue_booking_notification_event', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('enqueue_payment_received_email', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('erase_visitor_analytics', 'p_identifier_type text, p_identifier uuid, p_actor uuid', 'jsonb', FALSE, 'search_path=pg_catalog, public', FALSE, FALSE, TRUE),
  ('get_executive_bi_metrics', 'p_start_date date, p_end_date date', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('get_my_access_context', '', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('get_tour_availability_schedule', 'p_tour_identifier text, p_start_date date, p_end_date date', 'TABLE(tour_id uuid, date date, status text, max_capacity integer, booked_count integer, remaining_capacity integer, is_available boolean, is_blackout boolean, departure_time text, notes text)', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('get_tour_departure_slots', 'p_tour_identifier text, p_date date', 'TABLE(departure_id uuid, tour_id uuid, date date, start_time text, end_time text, status text, capacity integer, booked_count integer, remaining_capacity integer, is_available boolean, minimum_notice_hours integer)', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('get_visitor_analytics_overview', 'p_since timestamp with time zone', 'jsonb', FALSE, 'search_path=pg_catalog, public', FALSE, FALSE, TRUE),
  ('handle_new_user', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('handle_updated_at', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('handle_user_confirmed', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('has_permission', 'required_permission text', 'boolean', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('has_role', 'required_role text', 'boolean', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('is_admin', '', 'boolean', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('is_exclusive_departure_available', 'p_departure_id uuid', 'boolean', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('list_crm_assignable_staff', '', 'TABLE(id uuid, full_name text, email text)', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('lookup_booking_secure', 'p_reference text, p_verification text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('lookup_booking_secure_with_language', 'p_reference text, p_verification text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('next_invoice_number', '', 'text', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('protect_booking_customer_updates', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('protect_profile_role', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('query_custom_bi_report', 'p_filters jsonb', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('read_booking_notification_queue', 'p_qty integer', 'TABLE(msg_id bigint, read_ct bigint, message jsonb)', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('recalculate_customer_stats', 'p_customer_id uuid', 'void', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('record_payment_atomic', 'p_booking_reference text, p_amount numeric, p_currency text, p_payment_method text, p_provider text, p_status text, p_transaction_reference text, p_notes text, p_recorded_by text, p_idempotency_key text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('record_visitor_event', 'p_session_id uuid, p_user_id uuid, p_event_name text, p_page_path text, p_page_title text, p_duration_ms integer, p_event_data jsonb', 'boolean', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('record_whatsapp_provider_status', 'p_event_key text, p_provider_message_id text, p_status text, p_event_at timestamp with time zone, p_error_code text, p_failure_reason text', 'jsonb', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('refresh_tour_review_summary', '', 'trigger', TRUE, 'search_path=pg_catalog, public', FALSE, FALSE, TRUE),
  ('release_background_worker_lease', 'p_worker_name text, p_owner_id uuid', 'boolean', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('replace_extra_tour_assignments_atomic', 'p_extra_id uuid, p_assignments jsonb', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('replace_tour_extra_assignments_atomic', 'p_tour_id uuid, p_assignments jsonb', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('request_booking_cancellation_secure', 'p_reference text, p_verification text, p_reason text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('request_refund_atomic', 'p_booking_reference text, p_payment_id uuid, p_requested_amount numeric, p_currency text, p_reason text, p_refund_method text, p_requested_by text, p_notes text, p_idempotency_key text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('reserve_exclusive_trip', 'p_departure_id uuid, p_guest_count integer, p_first_name text, p_last_name text, p_email text, p_phone text, p_country text, p_hotel text, p_payment_method text, p_special_requests text, p_idempotency_key text', 'jsonb', FALSE, 'search_path=""', TRUE, TRUE, TRUE),
  ('retry_booking_notification_message', 'p_msg_id bigint, p_delay_seconds integer', 'void', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('rls_auto_enable', '', 'event_trigger', TRUE, 'search_path=pg_catalog', FALSE, FALSE, TRUE),
  ('save_exclusive_trip_settings', 'p_tour_id uuid, p_fixed_trip_price numeric, p_currency text, p_minimum_guests integer, p_maximum_guests integer, p_is_active boolean', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('scan_staff_notifications', '', 'jsonb', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('set_admin_role_by_email', 'target_email text', 'text', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('set_super_admin_role_by_email', 'target_email text', 'text', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('sync_invoice_financial_totals', 'p_booking_id uuid', 'void', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('sync_invoice_financial_totals_trigger', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, TRUE),
  ('sync_legacy_profile_role_to_user_roles', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, FALSE),
  ('transition_refund_atomic', 'p_refund_id uuid, p_action text, p_amount numeric, p_actor text, p_reason text, p_transaction_reference text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('update_exclusive_reservation_status', 'p_reservation_id uuid, p_status text, p_payment_status text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('upsert_departure_with_availability', 'p_departure_id uuid, p_tour_id uuid, p_date date, p_start_time text, p_end_time text, p_capacity integer, p_status text, p_vessel_id uuid, p_guide_id uuid, p_driver_id uuid, p_notes text', 'jsonb', FALSE, 'search_path=""', FALSE, TRUE, TRUE),
  ('validate_inquiry_assigned_staff', '', 'trigger', TRUE, 'search_path=""', FALSE, FALSE, FALSE);

SELECT diag(
  'Missing production public function signatures: ' ||
  COALESCE((
    SELECT string_agg(e.proname || '(' || e.identity_args || ')', ', ' ORDER BY e.proname)
    FROM expected_public_functions e
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.prokind = 'f'
        AND p.proname = e.proname
        AND pg_get_function_identity_arguments(p.oid) = e.identity_args
    )
  ), 'none')
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM expected_public_functions e
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.prokind = 'f'
        AND p.proname = e.proname
        AND pg_get_function_identity_arguments(p.oid) = e.identity_args
    )
  ),
  'every production public function signature exists after migration replay'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    LEFT JOIN expected_public_functions e
      ON e.proname = p.proname
     AND e.identity_args = pg_get_function_identity_arguments(p.oid)
    WHERE n.nspname = 'public' AND p.prokind = 'f'
      AND e.proname IS NULL
  ),
  'no untracked public function signatures exist'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM expected_public_functions e
    JOIN pg_proc p
      ON p.proname = e.proname
     AND pg_get_function_identity_arguments(p.oid) = e.identity_args
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
      AND (
        p.prosecdef IS DISTINCT FROM e.security_definer
        OR COALESCE(array_to_string(p.proconfig, ','), '') IS DISTINCT FROM e.function_config
        OR pg_get_function_result(p.oid) IS DISTINCT FROM e.result_type
      )
  ),
  'public function return types, security mode and pinned configuration match production'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM expected_public_functions e
    JOIN pg_proc p
      ON p.proname = e.proname
     AND pg_get_function_identity_arguments(p.oid) = e.identity_args
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
      AND (
        has_function_privilege('anon', p.oid, 'EXECUTE') IS DISTINCT FROM e.anon_execute
        OR has_function_privilege('authenticated', p.oid, 'EXECUTE') IS DISTINCT FROM e.authenticated_execute
        OR has_function_privilege('service_role', p.oid, 'EXECUTE') IS DISTINCT FROM e.service_role_execute
      )
  ),
  'public function execute grants match production'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_event_trigger
    WHERE evtname = 'ensure_rls'
      AND evtevent = 'ddl_command_end'
      AND evtenabled = 'O'
      AND evtfoid = 'public.rls_auto_enable()'::regprocedure
      AND evttags @> ARRAY['CREATE TABLE','CREATE TABLE AS','SELECT INTO']::text[]
  ),
  'the production RLS auto-enable event trigger is present and enabled'
);

SELECT * FROM finish();
ROLLBACK;
