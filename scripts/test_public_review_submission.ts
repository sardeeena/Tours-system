import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const tourReviews = read('../src/components/tours/TourReviews.tsx');
const tourService = read('../src/services/tourService.ts');
const server = read('../server.ts');
const rls = read('../supabase/tests/public_review_submission_security.test.sql');

const submitStart = tourService.indexOf('export async function submitTourReview');
const submitEnd = tourService.indexOf('\nexport ', submitStart + 10);
const submitClient = tourService.slice(submitStart, submitEnd > submitStart ? submitEnd : undefined);
const routeStart = server.indexOf("app.post('/api/reviews/submit'");
const routeEnd = server.indexOf("\napp.", routeStart + 10);
const submitRoute = server.slice(routeStart, routeEnd > routeStart ? routeEnd : routeStart + 12000);

assert.ok(submitStart >= 0, 'Customer review service exposes a dedicated submission method');
assert.match(tourReviews, /submitTourReview\(/, 'Tour review form uses the dedicated server-backed submission method');
assert.match(submitClient, /fetch\('\/api\/reviews\/submit'/, 'Guest reviews are submitted through the public server endpoint');
assert.match(submitClient, /Guest submissions intentionally omit Authorization/, 'Guest submissions do not require a signed-in session');
assert.doesNotMatch(submitClient, /supabase\.from\(['"]reviews['"]\)\.insert/, 'Browser clients never insert reviews directly into the RLS-protected table');
assert.ok(routeStart >= 0, 'Server exposes the public review submission endpoint');
assert.match(submitRoute, /serverSupabase\.from\(['"]reviews['"]\)\.insert/, 'Server uses its privileged server-only Supabase client for the controlled insert');
assert.match(submitRoute, /is_published:\s*false/, 'Guest submissions always enter the moderation queue');
assert.match(submitRoute, /verified_booking:\s*false/, 'Guest submissions are never falsely marked as verified bookings');
assert.doesNotMatch(submitRoute, /requireAdmin|Administrator privileges required/, 'Guest review submission does not require administrator privileges');
assert.match(rls, /NOT has_table_privilege\('anon','public\.reviews','INSERT'\)/, 'Database security tests keep direct anonymous table writes disabled');
assert.match(rls, /new reviews default to pending moderation/, 'Database security tests enforce pending review moderation');

console.log('Public guest-review submission contract checks passed.');
