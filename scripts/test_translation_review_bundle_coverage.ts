import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const expectedByLocale = {
  fr: { total: 113, tour: 28, blog_post: 51, destination: 5, static_page: 10, communication_template: 18, ui: 1202, privateUi: 1097, publicUi: 105 },
  nl: { total: 113, tour: 28, blog_post: 51, destination: 5, static_page: 10, communication_template: 18, ui: 1202, privateUi: 1097, publicUi: 105 },
  pl: { total: 113, tour: 28, blog_post: 51, destination: 5, static_page: 10, communication_template: 18, ui: 1202, privateUi: 1097, publicUi: 105 },
};

for (const [locale, expected] of Object.entries(expectedByLocale)) {
  const file = readFileSync(resolve(process.cwd(), `translations/${locale}/all-content.review-draft.json`), 'utf8');
  const bundle = JSON.parse(file);
  assert.equal(bundle.locale, locale, `${locale} bundle locale mismatch`);
  assert.equal(bundle.records.length, expected.total, `${locale} total record count`);
  assert.equal(bundle.coverage.source_records, expected.total, `${locale} source record count`);

  for (const [entityType, count] of Object.entries({
    tour: expected.tour,
    blog_post: expected.blog_post,
    destination: expected.destination,
    static_page: expected.static_page,
    communication_template: expected.communication_template,
    ui_catalog: 1,
  })) {
    assert.equal(bundle.coverage[entityType], count, `${locale} ${entityType} coverage`);
    assert.equal(bundle.records.filter((record) => record.entity_type === entityType).length, count, `${locale} ${entityType} records`);
  }


  const luxor = bundle.records.find((record) => record.entity_type === 'tour' && record.entity_key === 'b4ef01ac-9971-441f-a8af-fcea73e4a0cb');
  assert.ok(luxor, `${locale} Luxor translation exists`);
  if (locale === 'fr') {
    assert.equal(luxor.duration_type, 'Journée complète', 'French Luxor duration matches the current 10-hour source');
    assert.match(luxor.pickup_info, /prise en charge à l’hôtel/i, 'French Luxor pickup matches the active included pickup');
    assert.doesNotMatch(luxor.pickup_info, /aucune prise en charge/i, 'French Luxor draft does not retain the stale no-pickup claim');
    assert.ok(!bundle.source_data_warnings.some((warning) => warning.entity_key === luxor.entity_key), 'French Luxor source warnings are cleared after live-source verification');
  }
  if (locale === 'nl') {
    assert.equal(luxor.duration_type, 'Hele dag', 'Dutch Luxor duration matches the current 10-hour source');
    assert.deepEqual(bundle.source_data_warnings, [], 'Dutch source warnings are cleared after live-source verification');
    const currentTimes = {
      '18375e31-b866-4f07-b3a8-c13b2a5c243b': '01:30 PM',
      '5a15257b-d664-4957-be77-c2cb87bd174a': '01:00 PM',
      '0bf0a28b-b49e-4c3e-a076-6d5eb53e8c7d': '02:00 PM',
      'fb31d1b8-e3ed-4596-afd3-3adc5241111c': '08:00 PM',
    };
    for (const [id, time] of Object.entries(currentTimes)) {
      assert.equal(bundle.records.find((record) => record.entity_key === id)?.departure_time, time, 'Dutch departure time matches the current source for ' + id);
    }
  }
  if (locale === 'pl') {
    assert.equal(luxor.duration_type, 'Cały dzień', 'Polish Luxor duration matches the current 10-hour source');
    assert.ok(bundle.source_data_warnings.every((warning) => warning.entity_type === 'blog_post'), 'Polish tour source warnings are cleared; only editorial article review remains');
  }

  const keys = bundle.records.map((record) => record.entity_type + ':' + record.entity_key);
  assert.equal(new Set(keys).size, keys.length, `${locale} duplicate entity records`);
  const localizedSlugs = bundle.records.filter((record) => record.entity_type !== 'ui_catalog');
  for (const record of localizedSlugs) {
    assert.ok(/^[a-z0-9-]+$/.test(record.translated_slug || ''), `${locale} ${record.entity_type} ${record.entity_key} needs a canonical translated slug`);
  }
  const slugKeys = localizedSlugs.map((record) => record.entity_type + ':' + record.translated_slug);
  assert.equal(new Set(slugKeys).size, slugKeys.length, `${locale} duplicate translated slugs`);

  const uiCatalog = bundle.records.find((record) => record.entity_type === 'ui_catalog');
  assert.ok(uiCatalog, `${locale} UI catalogue missing`);
  for (const tour of bundle.records.filter((record) => record.entity_type === 'tour')) {
    assert.ok(Array.isArray(tour.content?.highlights), `${locale} tour ${tour.entity_key} highlights must be an array`);
    assert.ok(tour.content.highlights.every((item) => typeof item === 'string'), `${locale} tour ${tour.entity_key} highlights must preserve the source string-array shape`);
  }
  const orangeBay = bundle.records.find((record) => record.entity_type === 'tour' && record.entity_key === 'd55aaf3f-582c-4207-b7dc-ee67f92a3677');
  const orangeBayFaq = orangeBay?.content?.faqs?.find((row: any) => /Orange Bay/i.test(row.question));
  assert.ok(typeof orangeBayFaq?.answer === 'string' && orangeBayFaq.answer.trim().length > 60 && orangeBayFaq.answer.trim() !== orangeBayFaq.question, `${locale} Orange Bay entrance-fee FAQ must explain that inclusion is unconfirmed`);
  const installSubtitle = uiCatalog.content['pwa.installSubtitle'];
  assert.equal(typeof installSubtitle, 'string', `${locale} PWA install subtitle missing`);
  assert.doesNotMatch(installSubtitle, /offline|hors ligne|zonder internet|bez internetu|dostęp offline/i, `${locale} PWA install subtitle must not promise offline access`);
  assert.equal(uiCatalog.private_ui_message_count, expected.privateUi, `${locale} private UI count`);
  if (uiCatalog.public_ui_message_count !== undefined) {
    assert.equal(uiCatalog.public_ui_message_count, expected.publicUi, `${locale} public UI count`);
  }
  assert.equal(Object.keys(uiCatalog.content).length, expected.ui, `${locale} UI catalogue key count`);
  assert.equal(bundle.coverage.ui_catalog_messages, expected.ui, `${locale} UI coverage total`);
  assert.equal(bundle.coverage.private_ui_messages, expected.privateUi, `${locale} private UI coverage`);
  assert.equal(bundle.coverage.public_ui_messages, expected.publicUi, `${locale} public UI coverage`);
  if (locale === 'fr') {
    assert.equal(Object.keys(uiCatalog.content).filter((key) => key.startsWith('category.')).length, 24, 'French category UI translations');
  }
  if (locale === 'pl') {
    assert.equal(Object.keys(uiCatalog.content).filter((key) => key.startsWith('category.')).length, 24, 'Polish category UI translations');
    assert.equal(bundle.coverage.public_ui_messages, 105, 'Polish public UI catalogue includes all current category messages');
  }
  if (locale === 'pl') {
    const correctedTourSlugs = ['afternoon-desert-safari-with-echo-mountains-bedouin-village','cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh','luxor-west-bank-private-tour-kings-queens-hatshepsut-temple-with-lunch','orange-bay-island-boat-trip-from-hurghada','valley-of-the-kings-full-day-tour-in-luxor'];
    for (const slug of correctedTourSlugs) {
      const tour = bundle.records.find((record) => record.entity_type === 'tour' && record.source_slug === slug);
      assert.ok(tour, 'Polish source-remediated tour exists: ' + slug);
      assert.ok(tour.content.itinerary.every((row: any) => row.time !== '00' && row.time !== '00:00'), 'Polish draft does not retain placeholder itinerary times: ' + slug);
    }
    const cairo = bundle.records.find((record) => record.entity_type === 'tour' && record.source_slug === 'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh');
    assert.equal(cairo.content.itinerary.length, 9, 'Polish Cairo itinerary excludes the removed placeholder stop');
    const valley = bundle.records.find((record) => record.entity_type === 'tour' && record.entity_key === 'b4ef01ac-9971-441f-a8af-fcea73e4a0cb');
    const cancellation = valley.content.faqs.find((row: any) => row.question === 'Jakie są zasady anulowania?');
    for (const token of ['24', '12', '50', '6']) assert.ok(cancellation.answer.includes(token), 'Polish cancellation policy preserves source fact ' + token);
    const pyramidArticle = bundle.records.find((record) => record.entity_type === 'blog_post' && record.entity_key === '4f715f75-aea5-4eb9-8cc7-fc2e58e25871');
    assert.ok(pyramidArticle?.content?.content?.includes('Wielka Piramida'), 'Polish pyramid article draft exists');
    const pyramidBody = pyramidArticle.content.content as string;
    assert.equal((pyramidBody.match(/^## \\d+\\./gm) || []).length, 13, 'Polish pyramid article preserves all 13 source sections');
    assert.equal((pyramidBody.match(/^\\*\\*[^*\\n]+\\?\\*\\*/gm) || []).length, 7, 'Polish pyramid article preserves all seven source FAQs');
    for (const token of ['4,500', '27', '2550', '146.6', '138.5', '230', '2.3', '20', '23', '100,000', 'Imhotep', 'Snofru', 'Cheops', 'Tura', 'Asuanu', 'Merera', 'Herodota', 'rampy']) {
      assert.ok(pyramidBody.includes(token), 'Polish pyramid article preserves source fact or topic ' + token);
    }
    assert.ok(!bundle.source_data_warnings.some((warning) => warning.entity_key === pyramidArticle.entity_key), 'Polish article section and fact coverage has been manually checked; no stale length-only warning remains');
  }

  if (locale === 'fr') {
    for (const template of bundle.records.filter((record) => record.entity_type === 'communication_template')) {
      const variables = template.content.variables || [];
      const text = (template.content.subject || '') + '\n' + (template.content.body_text || '');
      const placeholders = [...text.matchAll(/\{\{([a-zA-Z0-9_]+)\}\}/g)].map((match) => match[1]);
      for (const placeholder of new Set(placeholders)) {
        assert.ok(variables.includes(placeholder), `French template ${template.content.template_key} is missing variable ${placeholder}`);
      }
    }
    const tours = bundle.records.filter((record) => record.entity_type === 'tour');
    for (const tour of tours) {
      for (const field of ['itinerary', 'highlights', 'included', 'excluded', 'faqs']) {
        assert.ok(Array.isArray(tour.content[field]), `French tour ${tour.entity_key} missing ${field}`);
      }
      for (const [sourceField, contentField] of [['pickup_info', 'pickupInfo'], ['cancellation_policy', 'cancellationPolicy']]) {
        assert.ok(typeof tour[sourceField] === 'string' && tour[sourceField].trim(), `French tour ${tour.entity_key} missing ${sourceField}`);
        assert.ok(typeof tour.content[contentField] === 'string' && tour.content[contentField].trim(), `French tour ${tour.entity_key} missing ${contentField}`);
      }
    }
    const blogs = bundle.records.filter((record) => record.entity_type === 'blog_post');
    for (const blog of blogs) {
      assert.ok(blog.content && typeof blog.content === 'object' && !Array.isArray(blog.content), `French blog ${blog.entity_key} needs structured content`);
      assert.ok(typeof blog.content.title === 'string' && blog.content.title.trim(), `French blog ${blog.entity_key} missing title`);
      assert.ok(typeof blog.content.excerpt === 'string' && blog.content.excerpt.trim(), `French blog ${blog.entity_key} missing excerpt`);
      assert.ok(typeof blog.content.content === 'string' && blog.content.content.length > 500, `French blog ${blog.entity_key} missing full body`);
    }
  }
}

for (const locale of ['ar', 'ru', 'es']) {
  const file = readFileSync(resolve(process.cwd(), `translations/${locale}/core-ui-and-home.review-draft.json`), 'utf8');
  const bundle = JSON.parse(file);
  assert.equal(bundle.locale, locale, `${locale} core bundle locale mismatch`);
  const ui = bundle.records.find((record: any) => record.entity_type === 'ui_catalog');
  assert.ok(ui, `${locale} public UI draft exists`);
  assert.equal(Object.keys(ui.content).length, 105, `${locale} public UI message count`);
  assert.equal(Object.keys(ui.content).filter((key: string) => key.startsWith('category.')).length, 24, `${locale} category UI message count`);
  for (const [key, value] of Object.entries(ui.content)) {
    assert.ok(typeof value === 'string' && value.trim(), `${locale} public UI message is non-empty: ${key}`);
  }
  assert.doesNotMatch(ui.content['pwa.installSubtitle'], /offline|sin conexión|دون اتصال|без интернета/i, `${locale} PWA subtitle must not promise offline access`);
}
console.log('Translation review bundle coverage tests passed.');
