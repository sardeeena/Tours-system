import assert from 'node:assert/strict';
import {
  getEarliestSelectableDate,
  isDateInPast,
  isValidBookingDate,
  meetsNoticeRequirement,
} from '../src/services/availabilityService';

assert.equal(isValidBookingDate('2026-12-11'), true, 'accepts a valid ISO calendar date');
assert.equal(isValidBookingDate('2024-02-29'), true, 'accepts leap day in a leap year');
assert.equal(isValidBookingDate('2025-02-29'), false, 'rejects leap day in a non-leap year');
assert.equal(isValidBookingDate('2026-02-30'), false, 'rejects impossible calendar dates');
assert.equal(isValidBookingDate('2026-2-03'), false, 'requires zero-padded ISO dates');
assert.equal(isValidBookingDate(''), false, 'rejects empty saved dates');
assert.equal(isValidBookingDate('not-a-date'), false, 'rejects malformed saved dates');

assert.equal(isDateInPast('2000-01-01'), true, 'identifies expired dates');
assert.equal(isDateInPast('not-a-date'), true, 'treats malformed dates as unavailable');

const earliestWithNotice = getEarliestSelectableDate(24);
assert.equal(meetsNoticeRequirement(earliestWithNotice, 24), true, 'accepts the first date meeting minimum notice');
assert.equal(meetsNoticeRequirement('2000-01-01', 24), false, 'rejects dates before minimum notice');
assert.equal(meetsNoticeRequirement('2026-02-30', 0), false, 'rejects impossible dates even with zero notice');

console.log('Booking date eligibility tests passed.');
