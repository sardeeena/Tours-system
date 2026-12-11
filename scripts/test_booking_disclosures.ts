import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const bookingPage = read('../src/pages/BookingPage.tsx');
const draftStorage = read('../src/services/draftStorage.ts');
const review = read('../src/components/booking/StepReview.tsx');
const support = read('../src/pages/SupportPage.tsx');

assert.match(bookingPage, /Secure Excursion Booking/, 'booking heading must describe all excursion types');
assert.doesNotMatch(bookingPage, /Direct Vessel Reservation/, 'generic booking page must not claim every excursion is a vessel reservation');
assert.match(draftStorage, /adults:\s*1,/, 'new booking drafts must start with one adult');
assert.match(draftStorage, /parsed\.guests\?\.adults\s*\?\?\s*1/, 'zero or missing adult counts must normalize to one without overwriting a saved positive count');
assert.match(review, /Cancellation & refund policy/, 'final review must show a cancellation policy section');
assert.match(review, /tour\.cancellationPolicy\?\.trim\(\)/, 'review must use the selected excursion cancellation terms');
assert.match(review, /Cancellation terms have not been published/, 'missing terms must be disclosed before confirmation');
assert.match(support, /Existing customers can sign in to manage private support tickets/, 'ticket privacy boundary must remain clear');
assert.match(support, /href="\/contact"/, 'anonymous pre-booking customers must have a public contact path');
assert.match(support, /href="\/login\?redirect=%2Fsupport"/, 'authenticated ticket access must remain available');

console.log('Booking disclosure, passenger default, and public support access checks passed.');
