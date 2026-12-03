-- Captured from the active awesomeadventure project on 2026-12-03.
-- Per-table fingerprints cover all 273 public and 21 Storage policies, including
-- command, role, permissive mode, USING and WITH CHECK expressions.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(2);

CREATE TEMP TABLE expected_policy_fingerprints (
  schemaname text NOT NULL,
  tablename text NOT NULL,
  policy_count integer NOT NULL,
  fingerprint text NOT NULL,
  PRIMARY KEY (schemaname, tablename)
) ON COMMIT DROP;

INSERT INTO expected_policy_fingerprints VALUES
  ('public', 'access_permissions', 1, 'b9f16da40d860cd8e5754c53182f76d4'),
  ('public', 'access_roles', 1, 'daf53986f5be122d4df09f482dac91eb'),
  ('public', 'audit_logs', 2, '8dbe002e5de57d9f7978aa88f7a6441f'),
  ('public', 'automation_events', 4, '40a742ff526d7948a452f78dc1683c9d'),
  ('public', 'blog_categories', 4, 'a3d39a004da533befc75b335e5fa6b9d'),
  ('public', 'blog_posts', 5, 'f73bdac93d88f491908f7ca8937feff0'),
  ('public', 'booking_extras', 4, '61471cf69418bc666f6150381933a2e1'),
  ('public', 'booking_passengers', 4, '351e9abd78787a240a44fdae99a4f760'),
  ('public', 'bookings', 4, '174510e0353078596bd3e44b1038c0be'),
  ('public', 'categories', 5, 'ad3a9ba542cea950a1a31a4f24d08970'),
  ('public', 'communication_messages', 4, '9fa006581c9aa08b3f46d0547214cac0'),
  ('public', 'communication_templates', 4, '87c155a94b45f62cfc1dee965e5eff82'),
  ('public', 'content_translations', 1, '2e59f32818d0cc652e82c5f3f0402c8f'),
  ('public', 'coupons', 4, '9fb21efd10b063bc5db36030e8eb7d73'),
  ('public', 'crm_activities', 4, '6efa4dc0b584a8f07400f8d1977fdccd'),
  ('public', 'crm_communications', 4, '307640484471ad359ea6ebafb79ee375'),
  ('public', 'crm_conversations', 4, '7476d741a7e83aff061767da51b41eb1'),
  ('public', 'crm_lead_stages', 4, 'f8a20e8e6e974d063cd40af4a7a2ee88'),
  ('public', 'crm_notes', 4, '23cd0686b7e189eff86b96e4ee8eb5f2'),
  ('public', 'crm_segments', 4, '8b62ffb46f2d701aef48d50342a220bb'),
  ('public', 'crm_tags', 4, '768642507cd031701f9a166144e24ad9'),
  ('public', 'crm_tasks', 4, 'b35037d7731024d91f608b83c0b0c748'),
  ('public', 'customer_communication_consent_events', 1, '8b68970fc7ddf8a6ad4f84b0b09994a9'),
  ('public', 'customers', 4, '442faff7b89a354f057a52df4f0ba0b9'),
  ('public', 'departures', 4, '92f03d90938789e45bb9c1810707cb5a'),
  ('public', 'destinations', 5, '75634e9b16bf0dcc9e4f9b3884342397'),
  ('public', 'email_provider_events', 1, '57525b5587b236f9229601b2b219aeb9'),
  ('public', 'exclusive_departures', 5, '647bfe4eb450e1adfe5b1ad495ab9033'),
  ('public', 'exclusive_reservations', 1, '1fc75801559352acdd0f4ae671768916'),
  ('public', 'exclusive_trips', 5, '48bee067c1f2ea31fbce62c9f6fadc19'),
  ('public', 'faqs', 5, 'fc2466aa27d972ddfbea73a956cf93c1'),
  ('public', 'guides', 4, '35b75a305197361c3152ae7af0976218'),
  ('public', 'inquiries', 4, 'eaf2a874d28df46030bca881162d6677'),
  ('public', 'invoices', 4, '0e141dcfc3328d9a375872f18602f67c'),
  ('public', 'leads', 4, 'ceb338aa38ef90b0443baae6f32984d3'),
  ('public', 'media_assets', 4, '5f3a65ef1d40ea706a768ad1de01f09a'),
  ('public', 'newsletter_subscriptions', 4, 'd0fc451fe0d7a315b55bae8e201dc455'),
  ('public', 'operational_assignments', 4, '455dea1ef1f7e0349175be4785801346'),
  ('public', 'payment_providers', 4, 'ff39707fc6d5c5ccfebd840bbf619083'),
  ('public', 'payment_transactions', 4, '88203b5c1bd37f270f79d25a7e97fae0'),
  ('public', 'pickup_locations', 5, 'd60f9572ec1688dd00004e742e6efc0a'),
  ('public', 'pickup_schedules', 4, '5e7dab2fc03d692eef59e1404deaa88b'),
  ('public', 'profiles', 4, 'ba85cd75a0f16a2bf6511b845805921f'),
  ('public', 'rate_limit_buckets', 1, '082e4114da19cd9875835a52fac5a8bd'),
  ('public', 'refund_records', 4, 'b917377f786a7491f282780afc08604f'),
  ('public', 'reviews', 5, '74a4eab7904fff32fe18f002a57efd3e'),
  ('public', 'role_permissions', 1, '060cc798c2b5d572156ab717954d01a4'),
  ('public', 'seo_metadata', 5, '4257a125be58eac189ed30466e7dace1'),
  ('public', 'site_settings', 5, 'b9ea60261b7a1d370ae0acceb9caaedb'),
  ('public', 'staff_notifications', 4, 'e07411be1b01381b18724c94722c6976'),
  ('public', 'support_ticket_events', 1, 'c9e108092a68109cc6331d07ea8090fb'),
  ('public', 'support_ticket_messages', 2, '2eb57783601431bd3a066300ccc9932e'),
  ('public', 'support_tickets', 3, '3f2e5551e7348db8f2d539164f4a2f1f'),
  ('public', 'technical_events', 1, '271e4ea18cac38cdec0d1d8e94cbf125'),
  ('public', 'tour_assigned_extras', 5, '8a6fb2f5192db5f29b362ee845743c52'),
  ('public', 'tour_availability', 4, '42dad48d2ede59bceb2b75c37dd1bc58'),
  ('public', 'tour_categories', 5, '9c9cb6fdb0d3e84eeb9ab7e592336a20'),
  ('public', 'tour_exclusions', 5, 'd13d60485ad19b97bb424498b5b09b93'),
  ('public', 'tour_extras', 5, '3f582b248c3a0617452ff3e1f3207974'),
  ('public', 'tour_faqs', 5, 'b5cf149e1819fa6829d81f76781e3f6c'),
  ('public', 'tour_highlights', 5, 'ace0c7fe84eb77c6a12859fc99f5bb89'),
  ('public', 'tour_images', 5, '00da19aff2f60442c1a7d7fb2f8f5d97'),
  ('public', 'tour_inclusions', 5, 'b258b6be0d452e347fc6fefa2cfda3cc'),
  ('public', 'tour_itinerary', 5, '5465cfef22b0834df259a49746b36b26'),
  ('public', 'tour_pickup_locations', 5, '187bc109f1f95a024902db8484cc6a75'),
  ('public', 'tour_vessels', 4, '5425e2c8c216edc7bf75e94a28986383'),
  ('public', 'tour_videos', 5, '755d6ba5ee79385b9cfc792051e4735a'),
  ('public', 'tours', 5, 'db1e84db87fadb90df33c37f09fbc776'),
  ('public', 'user_roles', 1, 'c70c49a0bb819432aca3fc5897eb630f'),
  ('public', 'vessels', 4, 'e52be94bd73047e269a44c672d8fb342'),
  ('public', 'visitor_analytics_settings', 1, '2e728f0765b2970091c7508ebf0af45b'),
  ('public', 'visitor_consent_records', 1, 'f8352bcc6e1272276ca0b7f899dbde48'),
  ('public', 'visitor_events', 1, '50bf22a289ec14a830785d6122be25cb'),
  ('public', 'visitor_sessions', 1, 'c7d2dd9a0bd3cbcd4bc6c773e9db9c43'),
  ('public', 'weather_bulletins', 4, 'ebf7d8b9534b8f774885a1c2a493582a'),
  ('public', 'whatsapp_provider_status_events', 1, '81bc2e54ec2db10ba957bf3c1de0cf8e'),
  ('storage', 'objects', 21, 'a3562075f05da6cc1555b9213d776467');

CREATE TEMP TABLE actual_policy_fingerprints ON COMMIT DROP AS
WITH policy_rows AS (
  SELECT schemaname, tablename, policyname, permissive,
    ARRAY(SELECT role_name FROM unnest(roles) AS role_name ORDER BY role_name) AS sorted_roles,
    cmd, qual, with_check
  FROM pg_policies
  WHERE schemaname IN ('public','storage')
)
SELECT schemaname, tablename, count(*)::integer AS policy_count,
  md5(string_agg(
    jsonb_build_array(policyname,permissive,sorted_roles,cmd,qual,with_check)::text,
    E'\\n' ORDER BY policyname
  )) AS fingerprint
FROM policy_rows
GROUP BY schemaname, tablename;

SELECT is(
  (SELECT COALESCE(sum(policy_count),0)::integer FROM actual_policy_fingerprints),
  294,
  'the migration replay creates all 294 production public and Storage policies'
);

SELECT diag(
  'RLS policy parity mismatches: ' ||
  COALESCE((
    SELECT string_agg(e.schemaname || '.' || e.tablename, ', ' ORDER BY e.schemaname,e.tablename)
    FROM expected_policy_fingerprints e
    LEFT JOIN actual_policy_fingerprints a USING (schemaname,tablename)
    WHERE a.tablename IS NULL
       OR a.policy_count IS DISTINCT FROM e.policy_count
       OR a.fingerprint IS DISTINCT FROM e.fingerprint
  ), 'none')
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM expected_policy_fingerprints e
    LEFT JOIN actual_policy_fingerprints a USING (schemaname,tablename)
    WHERE a.tablename IS NULL
       OR a.policy_count IS DISTINCT FROM e.policy_count
       OR a.fingerprint IS DISTINCT FROM e.fingerprint
  )
  AND NOT EXISTS (
    SELECT 1
    FROM actual_policy_fingerprints a
    LEFT JOIN expected_policy_fingerprints e USING (schemaname,tablename)
    WHERE e.tablename IS NULL
  ),
  'all production RLS policy definitions match migration replay exactly'
);

SELECT * FROM finish();
ROLLBACK;
