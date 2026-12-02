import assert from 'node:assert/strict';
import { assembleTranslationReviewBundle, selectTranslationReviewInputFiles } from './assemble_translation_review_bundle';

assert.deepEqual(
  selectTranslationReviewInputFiles(['tours-01-02.review-draft.json', 'all-content.review-draft.json', 'import-bundle.json']),
  ['all-content.review-draft.json'],
  'A complete aggregate bundle takes precedence over overlapping chunk files',
);
assert.deepEqual(
  selectTranslationReviewInputFiles(['tours-03-04.review-draft.json', 'tours-01-02.review-draft.json', 'import-bundle.json']),
  ['tours-01-02.review-draft.json', 'tours-03-04.review-draft.json'],
  'Chunk-only locales retain a deterministic sorted source-file list',
);

const checksum = 'a'.repeat(64);
const uiChecksum = 'b'.repeat(64);
const source = {
  schema_version: 1,
  records: [
    { entity_type: 'tour', entity_key: 'tour-1', source_checksum: checksum, source: { id: 'tour-1', pickup_info: 'Source pickup', cancellation_policy: 'Source cancellation', age_restrictions: null, itinerary: [{ time: '10:00', title: 'Start', description: 'Source' }], highlights: [{ item: 'Source highlight' }], included: [], excluded: [], faqs: [] } },
    { entity_type: 'ui_catalog', entity_key: 'site-ui', source_checksum: uiChecksum, source: { id: 'site-ui' } },
  ],
};
const draft = {
  locale: 'de',
  status: 'translation-review-draft',
  source_project: 'uvtbtpxtrrmaublrztgv',
  records: [
    { entity_type: 'tour', entity_key: 'tour-1', translated_slug: 'tour-eins', title: 'Tour', pickup_info: 'Prise en charge', cancellation_policy: 'Annulation', content: { description: 'Beschreibung', itinerary: [{ time: '10:00', title: 'Start', description: 'Beschreibung', sort_order: 1 }], highlights: [{ item: 'Höhepunkt', sort_order: 1 }], included: [], excluded: [], faqs: [] } },
    { entity_type: 'ui_catalog', entity_key: 'site-ui', title: 'Interface messages', content: {
      'category.boat-trips-island-tours.name': 'Bootsausflüge und Insel-Touren',
      'category.boat-trips-island-tours.description': 'Entdecken Sie das Rote Meer.',
      'category.boat-trips-island-tours.aria': 'Bootsausflüge und Insel-Touren ansehen',
    } },
    { entity_type: 'category', entity_key: 'category-1', source_slug: 'boat-trips-island-tours', title: 'Bootsausflüge und Insel-Touren', content: { description: 'Entdecken Sie das Rote Meer.' } },
  ],
};
const result = assembleTranslationReviewBundle(source, [draft], 'de');
assert.equal(result.records.length, 2, 'Category drafts are represented through the checksum-bound UI catalog, not imported as unsupported rows');
assert.equal(result.records[0].source_checksum, checksum);
assert.equal(result.records[0].content.pickupInfo, 'Prise en charge');
assert.equal(result.records[0].content.cancellationPolicy, 'Annulation');
assert.equal(result.records[1].source_checksum, uiChecksum);
assert.equal(result.records[1].locale, 'de');
assert.throws(() => assembleTranslationReviewBundle(source, [{ ...draft, records: [{ ...draft.records[1], content: {} }, draft.records[2]] }], 'de'), /missing its name translation/);
const incompleteTour = { ...draft, records: [{ ...draft.records[0], content: { ...draft.records[0].content, faqs: undefined } }] };
assert.throws(() => assembleTranslationReviewBundle(source, [incompleteTour], 'de'), /missing its translated faqs array/);
const blogSource = { ...source, records: [...source.records, { entity_type: 'blog_post', entity_key: 'blog-1', source_checksum: checksum, source: { id: 'blog-1', title: 'Source title', excerpt: 'Source excerpt', content: 'Source body' } }] };
const blogDraft = { ...draft, records: [...draft.records, { entity_type: 'blog_post', entity_key: 'blog-1', translated_slug: 'article-un', title: 'Article', summary: 'Résumé', seo_title: 'SEO', seo_description: 'Description SEO', content: { title: 'Article', excerpt: 'Résumé', content: '# Article' } }] };
assert.equal(assembleTranslationReviewBundle(blogSource, [blogDraft], 'de').records.length, 3);
const incompleteBlog = { ...blogDraft, records: [...draft.records, { ...blogDraft.records[3], content: { title: 'Article', excerpt: '', content: '' } }] };
assert.throws(() => assembleTranslationReviewBundle(blogSource, [incompleteBlog], 'de'), /missing its translated blog excerpt/);
assert.throws(() => assembleTranslationReviewBundle(source, [{ ...draft, records: [{ ...draft.records[0], entity_type: 'unsupported' }] }], 'de'), /not supported by the production importer/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft, draft], 'de'), /Duplicate translation draft/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft], 'fr'), /Mixed locale/);
assert.throws(() => assembleTranslationReviewBundle({ ...source, records: [] }, [draft], 'de'), /absent from the current source export/);
console.log('Checksum-bound translation review bundle assembler tests passed.');
