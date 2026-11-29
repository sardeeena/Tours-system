import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;
const baseUrl = process.env.REVIEW_TEST_BASE_URL || 'http://127.0.0.1:4173';

assert.ok(supabaseUrl, 'SUPABASE_URL must point to the isolated local Supabase stack');
assert.ok(serviceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY must be set for the test server and fixture cleanup');
assert.ok(anonKey, 'SUPABASE_ANON_KEY must be set to verify direct anonymous writes remain blocked');

const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const slug = `guest-review-persistence-fixture-${Date.now()}`;
let tourId: string | null = null;
let reviewId: string | null = null;

try {
  const { data: tour, error: tourError } = await admin.from('tours').insert({
    title: 'Guest Review Persistence Test Fixture',
    slug,
    status: 'published',
    duration: '1 hour',
    max_guests: 10,
    price: 1,
    currency: 'EUR',
  }).select('id,slug').single();
  if (tourError || !tour) throw new Error(`Could not create isolated tour fixture: ${tourError?.message || 'no row returned'}`);
  tourId = tour.id;

  // Deliberately send no Authorization header: this is the real guest path.
  const response = await fetch(`${baseUrl}/api/reviews/submit`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      tourId,
      tourSlug: slug,
      authorName: 'Guest Persistence Test',
      country: 'Test',
      rating: 5,
      comment: 'This isolated guest review verifies the real HTTP submission and database persistence path.',
      travelerType: 'Friends',
      website_url_hp: '',
    }),
  });
  const payload = await response.json().catch(() => ({}));
  assert.equal(response.status, 201, `Guest review endpoint should return 201; received ${response.status}: ${JSON.stringify(payload)}`);
  assert.equal(payload.success, true, 'Guest review endpoint confirms success');
  assert.equal(payload.status, 'pending', 'Guest review remains pending moderation');
  assert.ok(typeof payload.reviewId === 'string' && payload.reviewId.length > 0, 'Endpoint returns the persisted review id');
  reviewId = payload.reviewId;

  const { data: saved, error: readError } = await admin.from('reviews')
    .select('id,tour_id,author_name,rating,comment,verified_booking,is_published')
    .eq('id', reviewId).single();
  if (readError || !saved) throw new Error(`Persisted review could not be read back: ${readError?.message || 'no row returned'}`);
  assert.equal(saved.tour_id, tourId, 'Persisted review is linked to the requested published tour');
  assert.equal(saved.author_name, 'Guest Persistence Test');
  assert.equal(saved.rating, 5);
  assert.equal(saved.verified_booking, false, 'Guest submission is not falsely verified');
  assert.equal(saved.is_published, false, 'Guest submission is not automatically published');

  const { error: anonymousInsertError } = await anon.from('reviews').insert({
    tour_id: tourId,
    author_name: 'Direct Anonymous Insert Must Fail',
    country: 'Test',
    rating: 5,
    comment: 'Anonymous clients must not write directly to the reviews table.',
    date: new Date().toISOString().slice(0, 10),
    verified_booking: false,
    is_published: false,
  });
  assert.ok(anonymousInsertError, 'Direct anonymous table insert remains denied by RLS');

  console.log('Guest review HTTP integration passed: no login, 201 pending response, row persisted/read back, and direct anon insert denied.');
} finally {
  if (reviewId) {
    const { error } = await admin.from('reviews').delete().eq('id', reviewId);
    if (error) throw new Error(`Could not clean up temporary review fixture: ${error.message}`);
  }
  if (tourId) {
    const { error } = await admin.from('tours').delete().eq('id', tourId);
    if (error) throw new Error(`Could not clean up temporary tour fixture: ${error.message}`);
  }
}
