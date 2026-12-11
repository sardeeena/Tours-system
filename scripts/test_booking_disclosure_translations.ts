import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const locales = ['de', 'fr', 'it', 'nl', 'pl', 'ar', 'es', 'ru'] as const;
const expectedKeys = [
  'private.text.75576647',
  'private.text.ae6354be',
  'private.text.e961dfee',
  'private.text.2e1a2844',
  'private.text.f8abd072',
  'private.text.5513ea7e',
  'private.text.28af319b',
  'private.text.24b08efd',
];
for (const locale of locales) {
  const path = resolve(process.cwd(), 'translations', locale, 'booking-disclosures.review-draft.json');
  const bundle = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(bundle.locale, locale, locale + ' locale matches its folder');
  assert.equal(bundle.status, 'translation-review-draft', locale + ' remains an unpublished review draft');
  assert.equal(bundle.source_project, 'uvtbtpxtrrmaublrztgv', locale + ' targets only AwesomeAdventure');
  assert.equal(bundle.scope, 'booking-disclosures-and-public-support');
  assert.deepEqual(Object.keys(bundle.messages).sort(), [...expectedKeys].sort(), locale + ' contains exactly the eight changed customer-facing messages');
  assert.equal(Object.keys(bundle.source_messages).length, expectedKeys.length);
  for (const key of expectedKeys) {
    assert.equal(typeof bundle.messages[key], 'string', locale + ' translation exists for ' + key);
    assert.ok(bundle.messages[key].trim(), locale + ' translation is not empty for ' + key);
    assert.equal(typeof bundle.source_messages[key], 'string', 'English source copy is recorded for ' + key);
    assert.ok(bundle.messages[key] !== bundle.source_messages[key], locale + ' message is translated rather than copied in English: ' + key);
  }
}
console.log('Booking disclosure translations passed for all eight rollout languages (8 messages each).');
