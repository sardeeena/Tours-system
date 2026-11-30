import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePublicObjectPath,
  optimizedObjectPath,
  rewriteJsonImageUrls,
  EXPECTED_PROJECT_REF,
  BUCKET,
  REFERENCE_WIDTH,
} from './optimize_production_storage_images.mjs';

test('production image task is pinned to the Awesome Adventure Tours project and bucket', () => {
  assert.equal(EXPECTED_PROJECT_REF, 'uvtbtpxtrrmaublrztgv');
  assert.equal(BUCKET, 'tour-media');
  assert.equal(REFERENCE_WIDTH, 1600);
});

test('extracts only public URLs from the approved tour-media bucket', () => {
  assert.equal(
    parsePublicObjectPath('https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/white-island.webp'),
    'tours/white-island.webp',
  );
  assert.equal(
    parsePublicObjectPath('https://other.supabase.co/storage/v1/object/public/avatars/person.webp'),
    null,
  );
  assert.equal(parsePublicObjectPath('not a URL'), null);
});

test('optimized object paths preserve folder structure and use WebP', () => {
  assert.equal(optimizedObjectPath('tours/White island.jpg', 800), 'optimized/800/tours/White island.webp');
  assert.equal(optimizedObjectPath('blog/egypt.webp', 1600), 'optimized/1600/blog/egypt.webp');
});

test('rewrites nested JSON values without changing unrelated strings or keys', () => {
  const source = {
    hero: 'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/hero.webp',
    nested: [{ image: 'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/blog/cover.jpg' }],
    label: 'Keep this text',
  };
  const result = rewriteJsonImageUrls(source, (value) => {
    const objectPath = parsePublicObjectPath(value);
    return objectPath === 'tours/hero.webp' ? 'https://cdn.example.test/hero.webp' : null;
  });
  assert.equal(result.hero, 'https://cdn.example.test/hero.webp');
  assert.equal(result.nested[0].image, source.nested[0].image);
  assert.equal(result.label, 'Keep this text');
});
