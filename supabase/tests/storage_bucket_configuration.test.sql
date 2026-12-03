BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(13);

SELECT ok(
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'tour-media' AND public = TRUE),
  'tour-media exists and is publicly readable'
);
SELECT is(
  (SELECT file_size_limit::bigint FROM storage.buckets WHERE id = 'tour-media'),
  52428800::bigint,
  'tour-media retains the 50 MiB upload limit'
);
SELECT ok(
  (SELECT allowed_mime_types @> ARRAY['image/jpeg','video/mp4']::text[] FROM storage.buckets WHERE id = 'tour-media'),
  'tour-media allows the configured image and video formats'
);
SELECT ok(
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars' AND public = TRUE),
  'avatars bucket is public for profile image delivery'
);
SELECT ok(
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'support-ticket-attachments' AND public = FALSE),
  'support-ticket-attachments remains private'
);
SELECT ok(
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'vouchers' AND public = FALSE),
  'vouchers bucket remains private'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Public can view avatar files' AND cmd = 'SELECT' AND roles @> ARRAY['public']::name[]),
  'avatar public reads use the explicit bucket-scoped policy'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Public can view tour media files' AND cmd = 'SELECT' AND roles @> ARRAY['public']::name[]),
  'tour media public reads use the explicit bucket-scoped policy'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'RBAC can upload tour media' AND cmd = 'INSERT'),
  'tour media uploads are permission-gated'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'RBAC can delete tour media' AND cmd = 'DELETE'),
  'tour media deletes are permission-gated'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'support_ticket_attachments_upload' AND cmd = 'INSERT'),
  'support attachments use ticket-scoped upload authorization'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'support_ticket_attachments_read' AND cmd = 'SELECT'),
  'support attachments use ticket-scoped read authorization'
);
SELECT ok(
  NOT EXISTS (SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND roles @> ARRAY['public']::name[]
      AND cmd IN ('INSERT','UPDATE','DELETE')),
  'no Storage bucket grants public write or delete access'
);

SELECT * FROM finish();
ROLLBACK;
