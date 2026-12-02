import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const footer = read('../src/components/common/Footer.tsx');
const paymentStep = read('../src/components/booking/StepPayment.tsx');

assert.doesNotMatch(footer, /\b(?:Visa|Mastercard|Apple Pay)\b/i, 'Footer must not advertise unconfigured online card brands');
assert.match(footer, /At hotel pickup/, 'Footer must describe the supported pickup payment timing');
assert.match(footer, /Online checkout unavailable/, 'Footer must disclose that online checkout is unavailable');

assert.match(paymentStep, /onPaymentMethodChange\('pay_at_pickup'\)/, 'The supported pickup payment method remains selectable');
assert.match(paymentStep, /Online payments are currently unavailable/, 'Booking UI must clearly disclose disabled online payments');
assert.match(paymentStep, /No online card payment will be taken/, 'Booking UI must not imply online card collection');
assert.doesNotMatch(paymentStep, /APP_CONFIG\.PAYMENT_SETTINGS|Pay Online via Credit \/ Debit Card|Coming Soon/, 'Booking UI must not advertise a future online gateway as an available checkout option');

console.log('Disabled payment-gateway customer messaging checks passed.');
