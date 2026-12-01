BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(9);

INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
VALUES
  ('f9200000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'pgtap-content-manager-aal@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('f9200000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'pgtap-guide-aal@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('f9200000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'pgtap-customer-aal@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, is_confirmed)
VALUES
  ('f9200000-0000-0000-0000-000000000001', 'pgtap-content-manager-aal@example.test', 'PgTAP Content Manager', 'customer', true),
  ('f9200000-0000-0000-0000-000000000002', 'pgtap-guide-aal@example.test', 'PgTAP Guide', 'customer', true),
  ('f9200000-0000-0000-0000-000000000003', 'pgtap-customer-aal@example.test', 'PgTAP Customer', 'customer', true)
ON CONFLICT (id) DO NOTHING;

-- Ensure the fixture roles are explicit and normalized.
DELETE FROM public.user_roles
WHERE user_id IN (
  'f9200000-0000-0000-0000-000000000001',
  'f9200000-0000-0000-0000-000000000002',
  'f9200000-0000-0000-0000-000000000003'
);

INSERT INTO public.user_roles (user_id, role_id)
SELECT 'f9200000-0000-0000-0000-000000000001', id
FROM public.access_roles WHERE slug IN ('customer', 'content_manager') AND is_active
ON CONFLICT (user_id, role_id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role_id)
SELECT 'f9200000-0000-0000-0000-000000000002', id
FROM public.access_roles WHERE slug = 'guide' AND is_active
ON CONFLICT (user_id, role_id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role_id)
SELECT 'f9200000-0000-0000-0000-000000000003', id
FROM public.access_roles WHERE slug = 'customer' AND is_active
ON CONFLICT (user_id, role_id) DO NOTHING;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"f9200000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}';
SET LOCAL request.jwt.claim.sub = 'f9200000-0000-0000-0000-000000000001';
SELECT is(private.has_role('content_manager'), false, 'content manager role is denied at AAL1');
SELECT is(private.has_permission('content.read'), false, 'content manager permissions are denied at AAL1');
SELECT is(private.has_role('customer'), false, 'staff account cannot use its customer role to bypass AAL2');

SET LOCAL request.jwt.claims = '{"sub":"f9200000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
SELECT is(private.has_role('content_manager'), true, 'content manager role is granted at AAL2');
SELECT is(private.has_permission('content.read'), true, 'content manager permissions are granted at AAL2');
SELECT is(private.has_role('customer'), true, 'staff account can use its customer role after AAL2');

SET LOCAL request.jwt.claims = '{"sub":"f9200000-0000-0000-0000-000000000002","role":"authenticated","aal":"aal1"}';
SET LOCAL request.jwt.claim.sub = 'f9200000-0000-0000-0000-000000000002';
SELECT is(private.has_role('guide'), true, 'Guide-only account remains available at AAL1');

SET LOCAL request.jwt.claims = '{"sub":"f9200000-0000-0000-0000-000000000003","role":"authenticated","aal":"aal1"}';
SET LOCAL request.jwt.claim.sub = 'f9200000-0000-0000-0000-000000000003';
SELECT is(private.has_role('customer'), true, 'Customer-only account remains available at AAL1');

SET LOCAL request.jwt.claims = '{"role":"service_role","aal":"aal1"}';
SET LOCAL request.jwt.claim.role = 'service_role';
RESET ROLE;
SET LOCAL ROLE service_role;
SELECT is(private.has_permission('content.read'), true, 'service_role remains trusted regardless of AAL');

SELECT * FROM finish();
ROLLBACK;
