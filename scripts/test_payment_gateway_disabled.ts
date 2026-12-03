import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const footer = read('../src/components/common/Footer.tsx');
const paymentStep = read('../src/components/booking/StepPayment.tsx');
const exclusivePage = read('../src/pages/ExclusiveTripsPage.tsx');
const bookingPage = read('../src/pages/BookingPage.tsx');
const draftStorage = read('../src/services/draftStorage.ts');
const confirmationPage = read('../src/pages/BookingConfirmationPage.tsx');
const paymentMigration = read('../supabase/migrations/20261203010000_enforce_pay_at_pickup_only.sql');

assert.doesNotMatch(footer, /\b(?:Visa|Mastercard|Apple Pay)\b/i, 'Footer must not advertise unconfigured online card brands');
assert.match(footer, /At hotel pickup/, 'Footer must describe the supported pickup payment timing');
assert.match(footer, /Online checkout unavailable/, 'Footer must disclose that online checkout is unavailable');

assert.match(paymentStep, /onPaymentMethodChange\('pay_at_pickup'\)/, 'The supported pickup payment method remains selectable');
assert.match(paymentStep, /Online payments are currently unavailable/, 'Booking UI must clearly disclose disabled online payments');
assert.match(paymentStep, /No online card payment will be taken/, 'Booking UI must not imply online card collection');
assert.doesNotMatch(paymentStep, /APP_CONFIG\.PAYMENT_SETTINGS|Pay Online via Credit \/ Debit Card|Coming Soon/, 'Booking UI must not advertise a future online gateway as an available checkout option');
assert.doesNotMatch(exclusivePage, /pay_online|Pay online/i, 'Exclusive checkout must not offer online payments while gateways are disabled.');
assert.doesNotMatch(bookingPage, /pay_online/, 'Standard booking state must not restore online payment from an old draft.');
assert.doesNotMatch(draftStorage, /pay_online/, 'Persisted booking drafts must only support pay-at-pickup.');
assert.doesNotMatch(confirmationPage, /pay_online/, 'Booking confirmation must never report an online payment.');
assert.match(paymentMigration, /CHECK \(payment_method = 'pay_at_pickup'\)/, 'Database must reject online payment methods for standard and exclusive bookings.');
assert.equal((paymentMigration.match(/CHECK \(payment_method = 'pay_at_pickup'\)/g) || []).length, 2, 'Both booking ledgers must enforce pay-at-pickup only.');

console.log('Disabled payment-gateway customer messaging checks passed.');
