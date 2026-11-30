import assert from 'node:assert/strict';
import { assembleTranslationReviewBundle } from './assemble_translation_review_bundle';

const checksum = 'a'.repeat(64);
const source = { schema_version: 1, records: [{ entity_type: 'tour', entity_key: 'tour-1', source_checksum: checksum, source: { id: 'tour-1' } }] };
const draft = { locale: 'de', status: 'translation-review-draft', source_project: 'uvtbtpxtrrmaublrztgv', records: [{ entity_type: 'tour', entity_key: 'tour-1', title: 'Tour', content: { description: 'Beschreibung' } }] };
const result = assembleTranslationReviewBundle(source, [draft], 'de');
assert.equal(result.records.length, 1);
assert.equal(result.records[0].source_checksum, checksum);
assert.equal(result.records[0].locale, 'de');
assert.throws(() => assembleTranslationReviewBundle(source, [{ ...draft, records: [{ ...draft.records[0], entity_type: 'category' }] }], 'de'), /not supported by the production importer/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft, draft], 'de'), /Duplicate translation draft/);
assert.throws(() => assembleTranslationReviewBundle(source, [draft], 'fr'), /Mixed locale/);
assert.throws(() => assembleTranslationReviewBundle({ ...source, records: [] }, [draft], 'de'), /absent from the current source export/);
console.log('Checksum-bound translation review bundle assembler tests passed.');
