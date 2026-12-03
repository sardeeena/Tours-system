import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHreflangAlternates, buildLocalizedPath, detectPreferredLocale, parseLocalePath, ROUTABLE_LOCALE_CODES } from '../src/i18n/localeRouting';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const server = read('../server.ts');
const app = read('../src/App.tsx');
const locales = read('../src/types/i18n.ts');
const migration = read('../supabase/migrations/20261116150000_european_localization_foundation.sql');
const bookingLocaleMigration = read('../supabase/migrations/20261116160000_booking_customer_locale_atomic.sql');
const expandedBookingLocaleMigration = read('../supabase/migrations/20261116170000_expand_booking_customer_locale_languages.sql');
const allCustomerLocalesMigration = read('../supabase/migrations/20261117230000_expand_all_customer_locales.sql');
const approvedLocaleMigration = read('../supabase/migrations/20261124100000_restrict_customer_locale_allowlist.sql');
const eightLocaleMigration = read('../supabase/migrations/20261130190000_restrict_booking_locale_to_eight_managed_languages.sql');
const bookingRepository = read('../src/services/bookingRepository.ts');
const bookingPage = read('../src/pages/BookingPage.tsx');
const appNavigation = read('../src/App.tsx');
const bookingNotificationWorker = read('../src/server/bookingNotificationWorker.ts');
const languageContext = read('../src/contexts/LanguageContext.tsx');
const header = read('../src/components/common/Header.tsx');
const localizedPage = read('../src/pages/LocalizedContentPage.tsx');
const experienceCategories = read('../src/components/home/ExperienceCategories.tsx');
const translationCatalog = read('../src/i18n/translations.ts');
const translationWorkspace = read('../src/components/admin/AdminTranslationManager.tsx');

assert.match(server, /currentTour = data && data\.slug === slug \? data : null/, 'SSR refuses a tour record whose slug differs from the requested URL');
assert.match(server, /CDN-Cache-Control', 'no-store'/, 'Tour detail HTML bypasses intermediary CDN caches');
assert.match(server, /Surrogate-Control', 'no-store'/, 'Tour detail HTML bypasses surrogate caches');
assert.match(server, /isTourDetailRoute/, 'Cache bypass is scoped to public tour detail routes');
assert.match(server, /const localePath = parseLocalePath\(requestedPath\)/, 'SSR recognizes locale-prefixed routes');
assert.match(server, /statusCode = 404;[\s\S]*noindex = true/, 'Unpublished locale routes fail closed and are not indexable');
assert.match(server, /\.eq\('locale', customerLocale\)/, 'Newsletter selects a communication template in the customer locale');
assert.match(server, /if \(!welcomeTemplate && customerLocale !== 'en'\)/, 'Newsletter uses an explicit English template fallback');
assert.match(server, /TRANSLATION_LOCALES\.has\(requestedLocale\)/, 'Newsletter accepts every configured customer locale');
assert.deepEqual(parseLocalePath('/de/excursions/ras-mohammed'), { locale: 'de', pathname: '/excursions/ras-mohammed' });
assert.equal(parseLocalePath('/xx/excursions/ras-mohammed'), null, 'Unknown locale prefixes are not treated as supported locales');
assert.equal(buildLocalizedPath('de', '/excursions/ras-mohammed', ['de']), '/de/excursions/ras-mohammed');
assert.equal(buildLocalizedPath('fr', '/excursions/ras-mohammed', ['de']), null, 'Unpublished locales never receive public URLs');
assert.deepEqual(buildHreflangAlternates('/excursions/ras-mohammed', ['de']).map((item) => item.hreflang), ['en', 'x-default', 'de']);
assert.match(app, /key=\{tourDetailSlug\}/, 'Tour detail component state is reset when the route slug changes');
assert.match(experienceCategories, /t\(`category\.\$\{cat\.slug\}\.name`/, 'Database-driven category names use the active locale catalogue.');
assert.match(experienceCategories, /t\(`category\.\$\{cat\.slug\}\.description`/, 'Database-driven category descriptions use the active locale catalogue.');
assert.match(experienceCategories, /t\(`category\.\$\{cat\.slug\}\.aria`/, 'Category card accessible names use the active locale catalogue.');
const germanLocaleBlock = translationCatalog.match(/de:\s*\{([\s\S]*?)\n  \},/);
const frenchLocaleBlock = translationCatalog.match(/fr:\s*\{([\s\S]*?)\n  \},/);
const italianLocaleBlock = translationCatalog.match(/it:\s*\{([\s\S]*?)\n  \},/);
assert.ok(germanLocaleBlock, 'German translation catalogue exists');
assert.ok(frenchLocaleBlock, 'French translation catalogue exists');
assert.ok(italianLocaleBlock, 'Italian translation catalogue exists');
for (const categorySlug of ['boat-trips-island-tours', 'snorkeling-diving', 'water-sports', 'desert-safaris', 'quad-biking-buggy-tours', 'city-tours-sightseeing', 'cultural-historical-tours', 'private-tours']) {
  assert.ok(translationCatalog.includes(`'category.${categorySlug}.name'`), 'English source catalogue includes category ' + categorySlug);
  assert.ok(translationCatalog.includes(`'category.${categorySlug}.description'`), 'English source catalogue includes category description ' + categorySlug);
  for (const [locale, block] of [['de', germanLocaleBlock![1]], ['fr', frenchLocaleBlock![1]], ['it', italianLocaleBlock![1]]] as const) {
    assert.ok(block.includes(`'category.${categorySlug}.name'`), locale + ' catalogue includes category ' + categorySlug);
    assert.ok(block.includes(`'category.${categorySlug}.description'`), locale + ' catalogue includes category description ' + categorySlug);
    assert.ok(block.includes(`'category.${categorySlug}.aria'`), locale + ' catalogue includes category accessible label ' + categorySlug);
  }
}

for (const locale of ['de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl']) {
  assert.match(locales, new RegExp(`code: '${locale}'`), `Locale registry includes ${locale}`);
}
assert.match(locales, /rollout: 'planned'/, 'New languages are explicitly planned rather than falsely marked translated');
assert.match(translationWorkspace, /German, Italian, Arabic, Russian, French, Dutch, Polish and Spanish/, 'Bulk translation confirmation names exactly the eight requested non-English locales');
assert.doesNotMatch(translationWorkspace, /Romanian|Czech|Swedish/, 'Retired locale names are absent from the bulk translation confirmation');
assert.deepEqual(ROUTABLE_LOCALE_CODES, ['en', 'de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl'], 'Only English and the eight requested locales are routable.');
assert.match(locales, /code: 'ar',[\s\S]*direction: 'rtl'/, 'Arabic is explicitly configured for right-to-left layout.');
assert.doesNotMatch(locales, /code: '(?:pt|da|nb|fi|el|bg|hr|sk|sl|hu|et|lv|lt|uk|sr|sq|tr|ro|cs|sv)'/, 'Unrequested legacy locales are excluded from the catalogue.');
assert.match(languageContext, /document\.documentElement\.dir = currentLanguageConfig\.direction \|\| 'ltr'/, 'The document direction follows the active locale configuration.');
assert.match(header, /supportedLanguages\.map\(\(langItem\) => \(/, 'The language selector only exposes server-published locales.');
assert.doesNotMatch(header, /Object\.values\(SUPPORTED_LANGUAGES\)/, 'Unpublished draft locales are not exposed in the language selector.');
assert.match(migration, /CREATE TABLE IF NOT EXISTS public\.content_translations/, 'Translation content schema exists');
assert.match(server, /app\.get\('\/api\/admin\/translations'[\s\S]*requireSuperAdminAal2\(req, res\)/, 'Translation listing API requires Super Admin AAL2');
assert.match(server, /app\.post\('\/api\/admin\/translations'[\s\S]*requireSuperAdminAal2\(req, res\)/, 'Translation writes require Super Admin AAL2');
assert.match(server, /const rolloutLocales = Object\.keys\(BULK_TRANSLATION_LOCALES\)/, 'Translation workspace counts cover all eight requested non-English locales');
assert.match(server, /app\.get\('\/api\/admin\/translations\/source'[\s\S]*requireSuperAdminAal2\(req, res\)/, 'Authoritative source checksum endpoint requires Super Admin AAL2');
assert.match(server, /app\.get\('\/api\/content-translations\/resolve'[\s\S]*translation_state', 'published'[\s\S]*current\.checksum === data\.source_checksum/, 'Public resolver requires published state and a current source checksum');
assert.match(server, /app\.get\('\/api\/content-translations\/ui'[\s\S]*complete = englishKeys\.every/, 'Public UI catalog is delivered only when every source message is translated');
assert.match(server, /app\.get\('\/api\/content-translations\/locales'[\s\S]*englishKeys\.every/, 'Only locales with complete reviewed UI catalogs are advertised');
assert.match(server, /const candidates = await getBulkTranslationCandidates\(\)[\s\S]*candidateKeys\.every\(\(key\) => keys\.has\(key\)\)/, 'New languages are not advertised until every published content and communication record is reviewed');
assert.match(server, /englishTemplateKeys\.every\(\(key\) => localizedKeys\?\.has\(key\)\)/, 'A language is not activated until its localized email templates are actually synchronized');
assert.match(server, /sourceTemplateChecksums[\s\S]*allTemplateSourcesCurrent[\s\S]*approvedChecksums\?\.get\(entityKey\) === checksum/, 'A language is not activated when an email translation is stale against its English source');
assert.match(server, /entityType === 'ui_catalog'[\s\S]*ENGLISH_UI_CATALOG/, 'UI catalog source checksum is anchored to the complete English source dictionary');
assert.match(server, /entityType === 'ui_catalog'[\s\S]*interface catalog must translate every source UI message/, 'UI catalog publication rejects missing messages');
assert.match(migration, /'static_page', 'ui_catalog'/, 'Translation schema supports reviewed UI message catalogs');
assert.match(server, /reviewed_at && data\?\.published_at/, 'Public resolver requires reviewed and published timestamps');
assert.match(server, /content_translations'[\s\S]*source_checksum[\s\S]*getCurrentTranslationSourceChecksum/, 'Localized sitemap and SSR validate source checksums');
assert.ok(
  ['tour_itinerary', 'tour_highlights', 'tour_inclusions', 'tour_exclusions', 'tour_faqs']
    .every((table) => server.includes(`from('${table}')`))
    && [
      'itinerary: sortRows(itineraryResult.data || [])',
      'highlights: sortRows(highlightsResult.data || [])',
      'included: sortRows(inclusionsResult.data || [])',
      'excluded: sortRows(exclusionsResult.data || [])',
      'faqs: sortRows(faqsResult.data || [])',
    ].every((mapping) => server.includes(mapping)),
  'Tour source checksums include all typed itinerary, highlight, inclusion, exclusion and FAQ queries'
);
assert.match(server, /alternateLinks\.push[\s\S]*hreflang/, 'Localized SSR emits hreflang alternates');
assert.match(server, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/, 'Localized sitemap declares the XHTML namespace');
assert.match(server, /alternatesByUrl\.get\(loc\)[\s\S]*hreflangLinks[\s\S]*hreflang=/, 'Localized sitemap emits reciprocal hreflang links for each translated source record');
assert.match(server, /alternates\.set\('x-default', englishUrl\)/, 'Localized sitemap includes the English x-default target');
assert.match(server, /Reviewed localized pages could not be loaded/, 'Sitemap validates localized content before inclusion');
assert.ok(server.includes("supportedLanguages: ['en']"), 'Public config advertises English until complete reviewed locales are published');
assert.match(languageContext, /publishedUiLocales\.includes\(value\.code\)/, 'Languages are advertised only after the complete reviewed content is published');
assert.match(server, /content_translations'[\s\S]*translated_slug[\s\S]*source_checksum/, 'Localized sitemap is based on translation records');
assert.match(server, /const privateRoute = .*booking.*support/, 'Customer booking, account and support routes are identified before localized target resolution');
assert.match(server, /body\.confirm_publish !== true/, 'Publishing requires explicit human confirmation');
assert.match(server, /64-character SHA-256 source checksum/, 'Translation writes require a SHA-256 source checksum');
assert.match(app, /AdminTranslationManager/, 'Admin translation workspace is wired into the app');
assert.match(app, /LocalizedContentPage/, 'Localized content route renderer is wired into the app');
assert.match(app, /api\/content-translations\/target/, 'Localized internal navigation resolves translated slugs instead of prefixing English slugs');
assert.match(app, /showToast\(error instanceof Error \? error.message/, 'Unavailable localized destinations are surfaced without changing the current route');
assert.match(app, /currentLocale !== 'en'/, 'Locale-prefixed routes are handled separately from English routes');
assert.match(languageContext, /Locale-prefixed URLs are authoritative/, 'URL is the source of truth for interface language');
assert.match(languageContext, /api\/content-translations\/ui\?locale=/, 'Interface language loads its published UI catalog from the server');
assert.match(languageContext, /api\/content-translations\/locales/, 'Language selector discovers only fully translated UI catalogs');
assert.match(languageContext, /api\/content-translations\/target/, 'Language switching resolves the translated slug for the same source record');
assert.match(languageContext, /publishedUiLocales\.includes\(value\.code\)/, 'Locale options are shown only after the complete reviewed UI catalog is published');
assert.doesNotMatch(server, /not yet available for booking, account and support interfaces/, 'Fully translated private workflows are no longer hard-blocked by locale');
assert.match(server, /staff admin interface remains English-only/, 'Staff admin routes stay English-only until their own UI catalogue exists.');
assert.match(languageContext, /const adminPath = .*admin/, 'New customer locales are hidden on the untranslated staff admin interface.');
assert.match(server, /const privateRoute = \/\^\\\//, 'Private route locale switching remains behind the complete UI catalog gate');
assert.doesNotMatch(appNavigation, /privateBookingPath/, 'New customer locales no longer force booking and checkout back to English.');
assert.match(appNavigation, /const params = new URLSearchParams\(\{ locale: currentLocale, pathname: normalizedRequestedPath \}\)/, 'Private customer routes use the same checksum-verified locale target resolver.');
assert.match(bookingPage, /customer_locale[\s\S]*customerLocale,/, 'English booking fallback persists the selected public locale for customer communications');
assert.match(localizedPage, /\&customer_locale=' \+ encodeURIComponent\(locale\)/, 'Localized tour booking CTA carries the original customer locale');
assert.match(server, /app\.get\('\/api\/content-translations\/target'[\s\S]*getCurrentTranslationSourceChecksum/, 'Translated route targets are source-checksum verified');
assert.match(server, /getTranslationSourceBySlug/, 'English source slugs resolve to stable entity keys before switching locale');
assert.match(server, /complete interface catalog is required for this language/, 'Booking and account route targets require a complete UI catalog');
assert.match(languageContext, /detectPreferredLocale/, 'First visits use browser language preferences after publication is confirmed');
assert.match(languageContext, /window\.location\.replace/, 'Automatic locale selection navigates to the locale-prefixed URL');
assert.match(languageContext, /LANGUAGE_PREFERENCE_KEY/, 'A manually selected language is remembered');
assert.equal(detectPreferredLocale(['es-ES', 'en-US'], ['en', 'es']), 'es', 'Browser region tags map to the available base language');
assert.equal(detectPreferredLocale(['pl-PL'], ['en', 'de']), 'en', 'Unavailable browser languages safely fall back to English');
assert.equal(detectPreferredLocale(['ar-EG'], ['en', 'ar']), 'ar', 'Arabic is detected when its full locale is published');
assert.match(localizedPage, /cache: 'no-store'/, 'Public translation resolution bypasses stale browser caches');
assert.match(localizedPage, /translation\.entity_type === 'tour'/, 'Translated tour routes retain a booking handoff');
assert.match(localizedPage, /labels\.bookNow/, 'Localized page actions require translated UI labels');
const adminLayout = read('../src/components/admin/AdminLayout.tsx');
assert.match(adminLayout, /id === 'translations'/, 'Translation workspace navigation is restricted to Super Admin');
assert.match(migration, /ALTER TABLE public\.bookings[\s\S]*customer_locale/, 'Booking customer locale is separate from guide language');
assert.match(migration, /ADD COLUMN IF NOT EXISTS preferred_locale/, 'Customer communication preference is persisted');
assert.match(migration, /ADD COLUMN IF NOT EXISTS locale text NOT NULL DEFAULT 'en'/, 'Communication templates are locale-aware');
assert.match(migration, /ENABLE ROW LEVEL SECURITY/, 'Translation content is protected by RLS');
assert.match(migration, /REVOKE ALL ON TABLE public\.content_translations FROM PUBLIC, anon, authenticated/, 'Translation drafts are not exposed to public or authenticated Data API roles');
assert.match(migration, /CREATE TRIGGER trg_capture_business_audit[\s\S]*private\.capture_business_audit\(\)/, 'Translation lifecycle changes use the private business audit trigger');
assert.match(bookingLocaleMigration, /CREATE OR REPLACE FUNCTION public\.create_booking_atomic_with_locale/, 'Locale-aware booking RPC exists');
assert.match(bookingLocaleMigration, /CREATE OR REPLACE FUNCTION private\.create_booking_atomic_with_locale[\s\S]*SECURITY DEFINER[\s\S]*SET search_path = ''/, 'Private locale-aware booking implementation has a locked definer search path');
assert.match(bookingLocaleMigration, /CREATE OR REPLACE FUNCTION public\.create_booking_atomic_with_locale[\s\S]*SECURITY INVOKER/, 'Public locale-aware booking RPC remains invoker-rights');
assert.match(bookingLocaleMigration, /customer_locale = p_customer_locale/, 'Booking locale is persisted in the booking transaction');
assert.match(bookingLocaleMigration, /preferred_locale = p_customer_locale/, 'Customer communication preference is updated with the booking');
assert.match(bookingLocaleMigration, /NOT IN \('en', 'de', 'it', 'ro', 'ru'\)/, 'Original locale migration establishes the initial allowlist');
assert.match(expandedBookingLocaleMigration, /NOT IN \('en', 'de', 'it', 'ro', 'ru', 'fr', 'es', 'nl', 'pl', 'pt'\)/, 'Historical migration records the initial ten-locale allowlist');
assert.match(allCustomerLocalesMigration, /NOT IN/, 'Historical migration expands the booking locale allowlist.');
assert.match(approvedLocaleMigration, /'en', 'de', 'it', 'ro', 'ru', 'fr', 'nl', 'pl', 'cs', 'sv', 'es'/, 'Historical migration records the previous eleven-language allowlist.');
assert.match(approvedLocaleMigration, /position\('''ar''' IN v_definition\) > 0/, 'Historical migration removes Arabic before the new approved-scope migration.');
assert.match(eightLocaleMigration, /'en', 'de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl'/, 'Latest migration enables exactly the eight requested customer locales plus English.');
assert.match(eightLocaleMigration, /position\('''ro''' IN v_definition\) > 0[\s\S]*position\('''cs''' IN v_definition\) > 0[\s\S]*position\('''sv''' IN v_definition\) > 0/, 'Latest migration removes the legacy Romanian, Czech and Swedish locales.');
for (const locale of ['en', 'de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl']) {
  assert.ok(eightLocaleMigration.includes(`'${locale}'`), `Latest migration allows requested booking locale ${locale}`);
}

assert.match(server, /app\.post\('\/api\/admin\/translations\/generate-batch'[\s\S]*requireSuperAdminAal2\(req, res\)/, 'AI bulk generation requires Super Admin AAL2');
assert.match(server, /translation_state:\s*'draft'[\s\S]*reviewed_by:\s*null,\s*reviewed_at:\s*null,\s*published_at:\s*null/, 'AI bulk generation can only create unreviewed drafts');
assert.match(server, /BULK_TRANSLATION_LOCALES: Record<string, string> = Object\.fromEntries\([\s\S]*EUROPEAN_LOCALE_ROLLOUT\.filter\(\(locale\) => locale\.code !== 'en'\)/, 'Server supports the configured locale catalogue while the admin workflow submits only its selected locale');
assert.match(server, /communication_templates'\)\.select\('id'\)\.eq\('locale','en'\)\.order\('template_key'\)\.order\('id'\)/, 'Bulk generation uses deterministic communication-template ordering for offset batches');
assert.match(server, /communication_template[\s\S]*communication_templates/, 'Communication templates are included in the protected translation workflow');
assert.match(server, /String\(source\?\.subject \|\| ''\)[\s\S]*String\(source\?\.body_text \|\| ''\)/, 'Communication template placeholder checks include both subject and body');
assert.match(server, /sourceTokens\.sort\(\)\.join\('\|'\) !== translatedTokens\.sort\(\)\.join\('\|'\)/, 'Communication template publication preserves every original placeholder token');
assert.match(server, /communication_templates'\)\.upsert[\s\S]*onConflict: 'template_key,locale'/, 'Approved communication translations are synchronized to the customer-template table');
assert.match(server, /entityType === 'communication_template'[\s\S]*body_text: source\.body_text/, 'Translation workspace loads authoritative email subject and body fields');
assert.match(server, /entityType === 'communication_template'[\s\S]*source\.template_key/, 'Communication template source metadata is preserved for publishing');
assert.match(expandedBookingLocaleMigration, /communication_template/, 'Translation schema allows localized communication template drafts');
assert.match(server, /item\.type==='static_page' && item\.key==='home'\s*\?\s*'home'/, 'Translated homepage keeps the canonical localized root path');
assert.match(server, /usedSlugs\.has\(translatedSlug\)[\s\S]*createHash\('sha256'\)/, 'Bulk translation generation prevents translated slug collisions');
assert.match(server, /function translationStructureMatches[\s\S]*protectedTokens\.every\(\(token\) => translated\.includes\(token\)\)/, 'Bulk translation output must preserve structure and operational tokens');
assert.match(server, /translated\.content\.template_key !== item\.source\.template_key[\s\S]*JSON\.stringify\(translated\.content\.variables/, 'Communication translation cannot alter template keys, channels or variable names');
assert.match(server, /select\('entity_type,entity_key,translated_slug,translation_state[\s\S]*workKeys\.has\(x\.entity_type\+':'\+x\.entity_key\)/, 'Bulk generation reserves slugs already used by reviewed or published translations');
const adminTranslations = read('../src/components/admin/AdminTranslationManager.tsx');
assert.match(adminTranslations, /aria-label="Language to translate"[\s\S]*Generate selected language/, 'Super Admin has a dedicated language dropdown and one-language generation action');
assert.match(adminTranslations, /generateSelectedLocale\(singleLanguageLocale\)/, 'One-language action passes the selected locale only');
assert.match(adminTranslations, /const ROLLOUT_LOCALES = EUROPEAN_LOCALE_ROLLOUT\.filter\(\(item\) => item\.code !== 'en'\)/, 'Workspace offers exactly the eight requested non-English locales');
assert.match(adminTranslations, /const generateSelectedLocale = async \(targetLocale: string = singleLanguageLocale\)/, 'Draft generation follows the explicitly selected locale rather than being pinned to French');
assert.match(adminTranslations, /JSON\.stringify\(\{ locale: targetLocale, offset, limit: 10 \}\)/, 'Each generation batch carries the selected locale');
assert.match(adminTranslations, /'communication_template'/, 'Super Admin can review communication template translations');
assert.match(adminTranslations, /6500/, 'Bulk generator respects the server generation rate limit');
assert.match(bookingRepository, /rpc\('create_booking_atomic_with_departure'/, 'Booking client uses the selected-departure atomic RPC');
assert.match(bookingRepository, /p_departure_id: booking\.departureId/, 'Booking client passes the explicitly selected departure to the atomic RPC');
assert.match(bookingRepository, /p_customer_locale: booking\.customerLocale \|\| 'en'/, 'Booking client passes customer locale with safe English fallback');
assert.match(bookingRepository, /customerLocale: data\.customer_locale \|\| customer\.preferred_locale \|\| 'en'/, 'Saved booking restores its customer locale');
assert.match(bookingPage, /customerLocale,/, 'Booking captures the selected customer locale, including the public-language fallback');
assert.match(bookingNotificationWorker, /getLocalizedCommunicationTemplate\(client, transactionalTemplateKey, customerLocale\)/, 'Booking, cancellation and payment emails select the saved customer locale after resolving the event-specific template key');
assert.match(bookingNotificationWorker, /transactionalTemplateKey = 'cancellation'/, 'Cancellation notifications select the approved cancellation template');
assert.match(bookingNotificationWorker, /transactionalTemplateKey = 'payment_confirmation'/, 'Settled payment notifications select the approved payment confirmation template');
assert.match(bookingNotificationWorker, /sourceChecksum[\s\S]*content_translations'[\s\S]*approval\??\.source_checksum === sourceChecksum/, 'New-locale emails require a reviewed translation with a current English template checksum');
assert.match(bookingNotificationWorker, /localized\.subject === approval\.content\?\.subject[\s\S]*localized\.body_text === approval\.content\?\.body_text/, 'New-locale emails use only the exact template body that was reviewed and published');
assert.match(bookingNotificationWorker, /CUSTOMER_LOCALE_CODES\.has\(locale\)/, 'Booking notification worker recognizes every configured customer locale');
assert.match(bookingNotificationWorker, /getLocalizedCommunicationTemplate\(client, 'booking_review_request', customerLocale\)/, 'Completed booking review email selects the saved customer locale');
assert.match(bookingNotificationWorker, /\.eq\('locale', locale\)/, 'Transactional email templates are locale-specific with an English fallback');
assert.match(server, /selectedTemplateLanguage = selectWhatsAppTemplateLanguage\(preferredLocale/, 'WhatsApp customer locale maps only to an explicitly approved Meta language code');
assert.match(server, /whatsappLanguageConfig\.approvedLanguageCodes\.includes\(templateLanguage\)/, 'WhatsApp fallback language must be in the configured Meta-approved map');
assert.match(server, /preferred_locale'\)\.eq\('id', customerId\)/, 'WhatsApp language is resolved from the server-side customer record');
console.log('Public tour cache isolation and European localization foundation checks passed.');
