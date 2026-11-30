import assert from 'node:assert/strict';
import { parseLegacyUrl, migratedSourcePath, optimizedPath, LEGACY_HOST, BUCKET } from './migrate_legacy_public_images.mjs';

const source = 'tours/legacy-photo.webp';
const url = 'https://' + LEGACY_HOST + '/storage/v1/object/public/' + BUCKET + '/' + source;
assert.equal(parseLegacyUrl(url), source);
assert.equal(migratedSourcePath(source), 'migrated/legacy-project/' + source);
assert.equal(optimizedPath(800, source), 'optimized/800/migrated/legacy-project/tours/legacy-photo.webp');
assert.throws(() => parseLegacyUrl('https://other.example/storage/v1/object/public/tour-media/a.webp'));
assert.throws(() => parseLegacyUrl('http://' + LEGACY_HOST + '/storage/v1/object/public/tour-media/a.webp'));
assert.throws(() => parseLegacyUrl('https://' + LEGACY_HOST + '/storage/v1/object/public/other/a.webp'));
console.log('Legacy public image allowlist and path mapping tests passed.');
