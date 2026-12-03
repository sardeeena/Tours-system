-- Keep local, preview and production Storage bucket configuration in sync.
-- Upserts are safe for existing buckets and do not modify stored objects.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('tour-media', 'tour-media', TRUE, 52428800,
    ARRAY['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm','video/quicktime']),
  ('avatars', 'avatars', TRUE, 5242880,
    ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('support-ticket-attachments', 'support-ticket-attachments', FALSE, 10485760,
    ARRAY['application/pdf','image/jpeg','image/png','image/webp','text/plain']),
  ('vouchers', 'vouchers', FALSE, 10485760,
    ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public buckets expose read access only; writes remain authenticated and
-- permission/ownership gated by the existing RBAC policies.
DROP POLICY IF EXISTS "Public can view avatar files" ON storage.objects;
CREATE POLICY "Public can view avatar files"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Public can view tour media files" ON storage.objects;
CREATE POLICY "Public can view tour media files"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'tour-media');
