import assert from 'node:assert/strict';
import { assembleTranslationReviewBundle } from './assemble_translation_review_bundle';

const checksum = 'a'.repeat(64);
const uiChecksum = 'b'.repeat(64);
const source = {
  schema_version: 1,
  records: [
    { entity_type: 'tour', entity_key: 'tour-1', source_checksum: checksum, source: { id: 'tour-1' } },
    { entity_type: 'ui_catalog', entity_key: 'site-ui', source_checksum: uiChecksum, source: { id: 'site-ui' } },
  ],
};
const draft = {
  locale: 'de',
  status: 'translation-review-draft',
  source_project: 'uvtbtpxtrrmaublrztgv',
  records: [
    { entity_type: 'tour', entity_key: 'tour-1', title: 'Tour', content: { description: 'Beschreibung' } },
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
assert.equal(result.records[1].source_checksum, uiChecksum);
assert.equal(result.records[1].locale, 'de');
assert.throws(() => assembleTranslationReviewBundle(source, [{ ...draft, records: [{ ...draft.records[2], content: {} }] }], 'de'), /missing its name translation/);
assert.throws(() => assembleTranslationReviewBundle(source, [{ ...draft, records: [{ ...draft.records[0], entity_type: 'unsupported' }] }], 'de'), /not supported by the production importer/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft, draft], 'de'), /Duplicate translation draft/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft], 'fr'), /Mixed locale/);
assert.throws(() => assembleTranslationReviewBundle({ ...source, records: [] }, [draft], 'de'), /absent from the current source export/);
console.log('Checksum-bound translation review bundle assembler tests passed.');
