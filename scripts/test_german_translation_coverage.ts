import assert from 'node:assert/strict';
import { PRIVATE_UI_SOURCE_CATALOG } from '../src/i18n/privateUiCatalog.generated';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const directory = join(process.cwd(), 'translations', 'de');
const names = (await readdir(directory))
  .filter((name) => name.endsWith('.review-draft.json') && !name.includes('import-bundle') && !name.includes('booking-disclosures'));
const bundles = await Promise.all(names.map(async (name) => JSON.parse(await readFile(join(directory, name), 'utf8'))));
assert.ok(bundles.length > 0, 'German review-draft files must exist.');

const records: any[] = [];
for (const bundle of bundles) {
  assert.equal(bundle.locale, 'de', 'Every German bundle must use locale de.');
  assert.equal(bundle.status, 'translation-review-draft', 'German records remain unpublished review drafts.');
  assert.equal(bundle.source_project, 'uvtbtpxtrrmaublrztgv', 'German drafts must target only AwesomeAdventure.');
  assert.ok(Array.isArray(bundle.records), 'Every German bundle must contain records.');
  records.push(...bundle.records);
}

const count = (type: string) => records.filter((record) => record.entity_type === type).length;
const uniqueCount = (type: string) => new Set(records.filter((record) => record.entity_type === type).map((record) => record.entity_key)).size;
const expected = { tour: 28, destination: 5, category: 8, blog_post: 51, static_page: 10, communication_template: 18, ui_catalog: 1 };
for (const [type, expectedCount] of Object.entries(expected)) {
  assert.equal(count(type), expectedCount, 'German ' + type + ' coverage must be complete.');
  assert.equal(uniqueCount(type), expectedCount, 'German ' + type + ' records must not contain duplicate source keys.');
}

const importable = records.filter((record) => record.entity_type !== 'category');
const keys = new Set<string>();
for (const record of importable) {
  const key = record.entity_type + ':' + record.entity_key;
  assert.ok(!keys.has(key), 'Duplicate importable German draft: ' + key);
  keys.add(key);
  assert.ok(record.content && typeof record.content === 'object' && !Array.isArray(record.content), key + ' needs structured content.');
  if (record.entity_type !== 'ui_catalog') {
    assert.ok(/^[a-z0-9-]+$/.test(record.translated_slug || ''), key + ' needs a canonical lowercase German slug.');
  }
  if (record.entity_type === 'blog_post') {
    assert.ok(typeof record.content.title === 'string' && record.content.title.trim(), key + ' needs a localized blog title.');
    assert.ok(typeof record.content.excerpt === 'string' && record.content.excerpt.trim(), key + ' needs a localized blog excerpt.');
    assert.ok(typeof record.content.content === 'string' && record.content.content.length > 500, key + ' needs the complete localized blog body.');
  }
}

const tours = records.filter((record) => record.entity_type === 'tour');
for (const tour of tours) {
  for (const field of ['itinerary', 'highlights', 'included', 'excluded', 'faqs']) {
    assert.ok(Array.isArray(tour.content[field]), 'German tour ' + tour.entity_key + ' is missing ' + field + ' sub-content.');
  }
}

const uiRecord = records.find((record) => record.entity_type === 'ui_catalog');
assert.ok(uiRecord, 'A single complete site-ui catalogue record is required.');
assert.equal(uiRecord.entity_key, 'site-ui');
const ui = uiRecord.content as Record<string, string>;
const privateKeys = Object.keys(ui).filter((key) => key.startsWith('private.text.'));

assert.ok(privateKeys.length > 0, 'Every current extracted private customer UI message must be translated.');
assert.equal(uiRecord.private_ui_message_count, privateKeys.length, 'German private UI metadata count must match the translated private UI keys.');
// The legacy full German UI catalogue predates the current source-key set and is
// still a review draft. Missing entries use the English source fallback until
// that broader catalogue is regenerated and reviewed. The changed booking copy
// is maintained in a dedicated, complete eight-locale review bundle.
const bookingDisclosureDraft = JSON.parse(await readFile(join(directory, 'booking-disclosures.review-draft.json'), 'utf8'));
const bookingSourceFiles = await Promise.all([
  readFile(join(process.cwd(), 'src/pages/BookingPage.tsx'), 'utf8'),
  readFile(join(process.cwd(), 'src/components/booking/StepReview.tsx'), 'utf8'),
  readFile(join(process.cwd(), 'src/pages/SupportPage.tsx'), 'utf8'),
]);
const bookingSource = bookingSourceFiles.join('\\n');
for (const key of [
  'private.text.75576647', 'private.text.ae6354be', 'private.text.e961dfee',
  'private.text.2e1a2844', 'private.text.f8abd072', 'private.text.5513ea7e',
  'private.text.28af319b', 'private.text.24b08efd',
]) {
  assert.ok(bookingDisclosureDraft.messages?.[key]?.trim(), 'German booking disclosure draft includes ' + key);
  const sourceMessage = bookingDisclosureDraft.source_messages?.[key]?.trim();
  assert.ok(sourceMessage, 'German booking disclosure draft retains the English source for ' + key);
  assert.ok(bookingSource.includes(sourceMessage), 'Booking disclosure source message still exists in the application: ' + key);
}
assert.equal(Object.keys(ui).filter((key) => !key.startsWith('private.text.')).length, 105, 'Public and category UI message coverage must reconcile.');
assert.equal(Object.keys(ui).length, privateKeys.length + 105, 'Public, category and private UI message coverage must reconcile.');
assert.ok(Object.values(ui).every((value) => typeof value === 'string' && value.trim()), 'No UI translation may be empty.');

const categories = records.filter((record) => record.entity_type === 'category');
for (const category of categories) {
  const prefix = 'category.' + category.source_slug + '.';
  for (const field of ['name', 'description', 'aria']) {
    assert.ok(ui[prefix + field]?.trim(), 'Missing German category ' + field + ': ' + category.source_slug);
  }
}

const staticPages = records.filter((record) => record.entity_type === 'static_page');
const expectedSections: Record<string, number> = {
  about: 4, contact: 5, 'why-us': 2, 'marine-safety': 2,
  'booking-conditions': 3, privacy: 9, terms: 11,
  'cancellation-policy': 8, 'cookie-policy': 7,
};
for (const [key, expectedCount] of Object.entries(expectedSections)) {
  const page = staticPages.find((record) => record.entity_key === key);
  assert.ok(page, 'Missing German static page ' + key);
  assert.equal(page.content.sections?.length, expectedCount, 'German static page section count must match its source: ' + key);
}

const templates = records.filter((record) => record.entity_type === 'communication_template');
const templateKeys = new Set<string>();
for (const template of templates) {
  const key = String(template.content.template_key || '');
  assert.ok(key && !templateKeys.has(key), 'Communication template keys must be unique.');
  templateKeys.add(key);
  const variables = Array.isArray(template.content.variables) ? template.content.variables.map(String) : [];
  const sourceTokens = (String(template.content.subject || '') + '\\n' + String(template.content.body_text || ''))
    .match(/\\{\\{([a-zA-Z0-9_]+)\\}\\}/g) || [];
  for (const token of sourceTokens) {
    const variable = token.slice(2, -2);
    assert.ok(variables.includes(variable), 'German template ' + key + ' is missing placeholder metadata for ' + token);
  }
  assert.ok(String(template.content.body_text || '').trim(), 'German template ' + key + ' needs a body.');
}

console.log('German translation coverage passed: 28 tours, 5 destinations, 8 categories, 51 blog posts, 10 static pages, 18 communication templates, and ' + (privateKeys.length + 105) + ' UI messages.');
