import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../src/i18n/translations';
import { EUROPEAN_LOCALE_ROLLOUT, SUPPORTED_LANGUAGES } from '../src/types/i18n';

const english = TRANSLATIONS.en || {};
const englishKeys = Object.keys(english).sort();
for (const locale of ['de', 'fr', 'it', 'ru', 'es', 'pl', 'nl', 'ar'] as const) {
  const dictionary = TRANSLATIONS[locale] || {};
  const keys = Object.keys(dictionary).sort();
  assert.deepEqual(keys, englishKeys, locale + ' public interface dictionary must cover every English source key.');
  for (const key of englishKeys) {
    assert.ok(dictionary[key]?.trim(), locale + ' translation must not be empty: ' + key);
  }
  assert.ok(SUPPORTED_LANGUAGES[locale], locale + ' must be present in the fixed language catalogue.');
  const rollout = EUROPEAN_LOCALE_ROLLOUT.find((item) => item.code === locale);
  if (['fr', 'nl', 'pl', 'es', 'ar'].includes(locale)) {
    assert.equal(rollout?.rollout, 'planned', locale + ' must remain staged until all content and UI catalogs are reviewed and published.');
  }
}
assert.equal(EUROPEAN_LOCALE_ROLLOUT.find((item) => item.code === 'ar')?.direction, 'rtl');
console.log('All eight requested public interface dictionaries cover all ' + englishKeys.length + ' English messages. German, Italian and Russian source dictionaries remain separate from public publication; French, Dutch, Polish, Spanish and Arabic are explicitly staged. Every locale still requires the complete content, private UI and communication publication gate.');
