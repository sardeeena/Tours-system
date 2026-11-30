import assert from 'node:assert/strict';
import { getResponsiveImageSource } from '../src/utils/responsiveImage.ts';

const original = 'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/tours/white-island.webp';
const optimized = 'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/optimized/800/tours/white-island.webp';

const unchanged = getResponsiveImageSource(original);
assert.equal(unchanged.src, original);
assert.equal(unchanged.srcSet, undefined);

const responsive = getResponsiveImageSource(optimized);
assert.equal(responsive.src, optimized);
assert.equal(
  responsive.srcSet,
  'https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/optimized/800/tours/white-island.webp 800w, https://uvtbtpxtrrmaublrztgv.supabase.co/storage/v1/object/public/tour-media/optimized/1600/tours/white-island.webp 1600w',
);

const desktop = getResponsiveImageSource(optimized, 1600);
assert.ok(desktop.src.includes('/optimized/1600/'));
assert.equal(desktop.srcSet, responsive.srcSet);
const storedAt1600 = optimized.replace('/optimized/800/', '/optimized/1600/');
assert.equal(getResponsiveImageSource(storedAt1600).src, optimized);

const external = 'https://images.example.test/tour.webp';
assert.deepEqual(getResponsiveImageSource(external), { src: external });

console.log('Responsive image source selection checks passed.');
