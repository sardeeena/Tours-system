import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../src/App.tsx');
const pages = read('../src/data/staticPages.ts');
const hero = read('../src/components/home/Hero.tsx');
const media = read('../src/config/media.ts');
const seoConfig = read('../src/services/seoConfig.ts');
const tourService = read('../src/services/tourService.ts');
const server = read('../server.ts');
const seoAudit = read('../scripts/seo_site_audit.mjs');
const localizedPage = read('../src/pages/LocalizedContentPage.tsx');
const robots = read('../public/robots.txt');
const footer = read('../src/components/common/Footer.tsx');
const blogPage = read('../src/pages/BlogPage.tsx');
const blogContent = read('../src/components/blog/BlogContent.tsx');
const cookieConsent = read('../src/components/common/CookieConsent.tsx');
const bookingPayment = read('../src/components/booking/StepPayment.tsx');
const booking = read('../src/pages/BookingPage.tsx');
const slugMigration = read('../supabase/migrations/20261125202009_fix_sharm_safari_slug_and_redundant_index.sql');
const slugMigrationTest = read('../supabase/tests/seo_slug_and_index_cleanup.test.sql');
const luxorSeoMigration = read('../supabase/migrations/20261129100000_enable_luxor_destination_indexability.sql');
const appConfig = read('../src/config/appConfig.ts');
assert.match(server, /order\\('published_at', \\{ ascending: false \\}\\)\\.limit\\(100\\)/, 'Server-rendered blog index links all published posts rather than truncating at 30');
assert.ok(seoAudit.includes('fetchWithNetworkRetry(url, baseHost, robotsRules, { crawlDelayMs })'), 'SEO crawler retries one transient page network timeout');
assert.ok(seoAudit.includes('HTTP 403/429 responses are returned untouched and never retried.'), 'SEO crawler never retries or bypasses explicit edge blocks');

assert.ok(
  server.includes("filePath.endsWith('/robots.txt')") &&
  server.includes("res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')") &&
  server.includes("res.setHeader('CDN-Cache-Control', 'no-store')") &&
  server.includes("res.setHeader('Surrogate-Control', 'no-store')"),
  'robots.txt release marker bypasses browser and CDN caches'
);

assert.match(footer, /About Awesome Adventure Tours<\/a>\s*<\/li>\s*<li>\s*<a href="https:\/\/www\.tripadvisor/, 'Footer support links use valid sibling list items');
assert.match(footer, /href="\/destinations"/, 'Footer links directly to the public destinations directory');
assert.match(footer, /href="\/experiences"/, 'Footer links directly to the public experiences directory');
assert.match(footer, /href="\/excursions"/, 'Footer links directly to all excursions');
assert.match(footer, /href="\/exclusive"/, 'Footer links directly to the Exclusive private trips catalogue');
const about = pages.slice(pages.indexOf("id: 'about'"), pages.indexOf("id: 'contact'"));
assert.match(about, /seoIndexable: true/, 'About fallback remains indexable');
assert.match(about, /A local team in Hurghada/, 'About page contains useful company context');
assert.match(about, /Know what’s included/, 'About page explains how customers compare and book trips');
assert.ok(appConfig.includes('2nd floor, Bostan Cafe, Madres, Hurghada') && !appConfig.includes('Berth B-14'), 'Booking support uses the current Hurghada office location');
const privacy = pages.slice(pages.indexOf("id: 'privacy'"), pages.indexOf("id: 'terms'"));
assert.match(privacy, /Google Analytics 4 \(GA4\)[\s\S]*?only after analytics consent/, 'Privacy notice describes consent-gated GA4');
assert.match(privacy, /Google Tag Manager \(GTM\)[\s\S]*?only after marketing consent/, 'Privacy notice describes consent-gated marketing tags');
assert.match(privacy, /visitor-event records, 180 days for visitor-session records and 730 days for cookie\/consent records/, 'Privacy notice matches configured first-party analytics retention');
assert.match(privacy, /booking references, passenger details or free-text booking requests/, 'Privacy notice explains that direct booking identifiers and contact details are excluded from analytics events');
assert.match(privacy, /internal account identifier; this identifier is not sent to Google Analytics 4/, 'Privacy notice discloses the signed-in account identifier used by first-party analytics');
const contact = pages.slice(pages.indexOf("id: 'contact'"), pages.indexOf("id: 'why-us'"));
assert.ok(contact.length >= 1000, 'Contact page provides substantive visitor support information');
assert.match(contact, /preferred language/, 'Contact page explains language support without promising every tour is available in every language');
assert.match(contact, /booking reference/, 'Contact page explains what existing customers should provide when asking for help');
const aboutIndexabilityMigration = read('../supabase/migrations/20261116130000_about_page_indexability.sql');
assert.ok(aboutIndexabilityMigration.includes('UPDATE public.seo_metadata') && aboutIndexabilityMigration.includes("page_slug = 'about'") && aboutIndexabilityMigration.includes('robots_index = TRUE'), 'Migration corrects the stale About-page noindex database override');
assert.ok(aboutIndexabilityMigration.includes('meta_description ='), 'Migration replaces the stale generic About-page description');
const tourDetailStart = app.indexOf('// Dynamic Tour for TourDetailPage');
const tourDetailEnd = app.indexOf('// Synchronize document title', tourDetailStart);
const tourDetailEffect = app.slice(tourDetailStart, tourDetailEnd);
assert.ok(tourDetailEffect.includes('let isCurrent = true;'), 'Tour detail lookup tracks the active route');
assert.ok(tourDetailEffect.includes('setCurrentTourDetail(null)') && tourDetailEffect.includes('setResolvedTourDetailSlug(null)'), 'Changing tour routes clears previous detail content and waits for the new slug to resolve');
assert.ok(tourDetailEffect.includes('if (!isCurrent) return;'), 'Late responses from an inactive tour route are ignored');
assert.ok(tourDetailEffect.includes('fullTour?.slug === tourDetailSlug'), 'Fetched tour data must match the requested route slug');
assert.ok(app.includes('if (currentTourDetail && currentTourDetail.slug === tourDetailSlug)'), 'The page never renders a previous tour under a new URL');
const tourDataMigration = read('../supabase/migrations/20261116140000_tour_catalogue_data_integrity.sql');
assert.ok(tourDataMigration.includes("array_replace(languages, 'Italy', 'Italian')"), 'Migration corrects the Italian tour-language label');
assert.ok(tourDataMigration.includes("pickup_info = 'Complimentary lobby pickup and return across Sharm El Sheikh included.'"), 'Migration corrects the Sharm city-tour pickup region');
assert.ok(tourDataMigration.includes("duration = 'Half Day (approx. 3 hours)'"), 'Migration normalizes three-hour half-day labels');
assert.ok(tourDataMigration.includes("duration = 'Half Day (approx. 5 hours)'"), 'Migration normalizes the five-hour half-day label');


assert.match(app, /currentPath === '\/destinations'/, 'Client router explicitly handles the public destinations directory');
assert.match(server, /path === '\/destinations'/, 'Server-side SEO renderer explicitly handles the public destinations directory');
assert.match(server, /path === '\/exclusive'[\s\S]*?Fixed price for the entire trip/, 'Server-rendered Exclusive catalogue explains its fixed trip pricing');
assert.match(server, /seo-exclusive-empty-state[\s\S]*?Private charters by request[\s\S]*?href="\/contact"/, 'Server-rendered Exclusive empty state offers a direct contact path');
assert.doesNotMatch(server, /Exclusive experiences are being prepared\. Please check back soon\./, 'Server-rendered Exclusive page does not retain its stale empty-state message');
assert.match(server, /  '\/destinations',/, 'Public XML sitemap includes the destinations directory');
assert.match(server, /  '\/exclusive',/, 'Public XML sitemap includes the dedicated Exclusive catalogue');
assert.match(server, /aria-label="Site information and policies"[\s\S]*?href="\/excursions"[\s\S]*?href="\/destinations"[\s\S]*?href="\/experiences"[\s\S]*?href="\/blog"[\s\S]*?href="\/privacy"[\s\S]*?href="\/terms"[\s\S]*?href="\/cancellation-policy"[\s\S]*?href="\/cookie-policy"/, 'Server-rendered public pages expose crawlable links to key catalogues and every legal policy');

const corePathsStart = server.indexOf('const AWESOME_ADVENTURE_TOURS_CORE_PUBLIC_PATHS');
const corePathsEnd = server.indexOf('];', corePathsStart);
assert.ok(corePathsStart >= 0 && corePathsEnd > corePathsStart, 'Core public sitemap path list exists');
assert.doesNotMatch(server.slice(corePathsStart, corePathsEnd), /['"]\/booking['"]/, 'Private booking flow is not a core public sitemap route');
assert.match(server, /## Exclusive private trips[\s\S]*?fixed price applies to the entire trip, not per person/, 'AI discovery explains that Exclusive prices apply to the entire trip');
assert.match(app, /currentPath === '\/exclusive'[\s\S]*?CollectionPage/, 'Exclusive catalogue has dedicated indexable metadata and structured data');
assert.match(server, /\[Destinations\]\(https:\/\/awesomeadventure\.tours\/destinations\)/, 'llms.txt advertises the destinations directory');
assert.match(server, /visibleDestinations = path === '\/destinations'[\s\S]*?\? allDestinations/, 'Destination directory includes all published destinations, including locations with no tours');
assert.match(app, /if \(selectedDestination\) \{[\s\S]*?navigate\(\`\/destinations\/\$\{selectedDestination\.slug\}\`\)/, 'Selecting a published destination opens its detail page even when it has zero tours');
assert.match(app, /\['about', 'privacy', 'terms', 'cancellation-policy', 'cookie-policy'\]/, 'About ignores stale CMS noindex overrides in client metadata');
assert.match(server, /override\?\.robots_index === false && !\(pageKind === 'static' && seoIdentifier === 'about'\)/, 'About ignores stale CMS noindex overrides in server-rendered HTML');
assert.match(server, /override\?\.robots_follow === false && !\(pageKind === 'static' && seoIdentifier === 'about'\)/, 'About remains followable in server-rendered HTML');

assert.doesNotMatch(hero, /Water 26°C|Water 25°C|Visibility 28m|Visibility 35m|Dolphin Pods Active|Sea Turtles Active/, 'hero does not publish unsupported live sea or wildlife conditions');
assert.match(hero, /Orange Bay &amp;/, 'hero uses the evergreen Orange Bay headline');
assert.match(hero, /Giftun Island/, 'hero retains the approved Giftun Island headline');
assert.match(hero, /Visit Orange Bay and Paradise Island/, 'hero describes stable excursion experiences instead of unsupported live-condition claims');
assert.ok(media.includes('HERO_IMAGE_URL') && hero.includes('getResponsiveImageSource(HERO_IMAGE_URL'), 'hero uses the single shared image constant through responsive image selection');
assert.equal((hero.match(/<img\b/g) || []).length, 1, 'homepage hero renders exactly one image element');
assert.ok(seoConfig.includes('DEFAULT_OG_IMAGE: HERO_IMAGE_URL'), 'homepage SEO and structured data reuse the first-party hero image');
assert.ok(!seoConfig.includes('images.unsplash.com'), 'SEO defaults do not reference the retired third-party hero image');
assert.ok(hero.includes('loading="eager"') && hero.includes('fetchPriority="high"'), 'the single hero image is loaded with high priority');
assert.doesNotMatch(hero, /CINEMATIC_SLIDES|currentSlideIndex|previousSlideIndex|setInterval|new Image\(/, 'hero has no rotating slides or speculative image downloads');
assert.doesNotMatch(hero, /hero-background-enter|hero-background-exit|hero-content-enter/, 'hero does not retain removed slideshow animation classes');
const heroImageUrl = media.match(/HERO_IMAGE_URL\s*=\s*['"]([^'"]+)['"]/)?.[1];
const html = read('../index.html');
assert.ok(
  heroImageUrl &&
  html.includes('href="' + heroImageUrl + '"') &&
  html.includes('imagesrcset="' + heroImageUrl.replace('/optimized/1600/', '/optimized/800/') + ' 800w, ' + heroImageUrl + ' 1600w"') &&
  html.includes('imagesizes="100vw"') &&
  html.includes('fetchpriority="high"'),
  'HTML preloads the same responsive hero image candidates used by the component'
);
assert.ok(heroImageUrl && html.includes('property="og:image" content="' + heroImageUrl + '"'), 'static Open Graph metadata reuses the first-party hero image');
assert.ok(server.includes('let pageImage = HERO_IMAGE_URL'), 'server-rendered metadata defaults to the first-party hero image');

assert.match(tourService, /if \(toursError\)[\s\S]*?throw new Error\(`Unable to calculate published excursion counts:/, 'destination count failures are surfaced instead of silently showing zero');

const categorySeoStart = tourService.indexOf('export async function getPublishedCategories');
const categorySeoService = tourService.slice(categorySeoStart, tourService.indexOf('export async function getDestinations', categorySeoStart));
const categoryPageSource = read('../src/pages/ExcursionsPage.tsx');
const categorySeoResolver = read('../src/services/seoService.ts');
assert.match(categorySeoService, /seo_title, seo_description, seo_keywords/, 'Published category retrieval includes legacy category SEO fields');
assert.match(categorySeoService, /from\('seo_metadata'\)[\s\S]*?eq\('entity_type', 'category'\)[\s\S]*?in\('entity_id', cats\.map/, 'Published category retrieval reads overrides saved by the SEO control center');
assert.match(categorySeoService, /meta_description[\s\S]*?categorySeoById\.set/, 'Saved category meta descriptions are mapped into the public model');
assert.match(categorySeoService, /seoTitle: categorySeoById\.get\(c\.id\)\?\.seoTitle \|\| c\.seo_title/, 'Legacy category-table SEO fields remain a fallback when no control-center override exists');
assert.match(categorySeoService, /seoTitle: categorySeoById\.get\(c\.id\)\?\.seoTitle \|\| c\.seo_title \|\| undefined/, 'Category SEO title prefers the control-center override and falls back to the category table');
assert.match(categorySeoService, /seoDescription: categorySeoById\.get\(c\.id\)\?\.seoDescription \|\| c\.seo_description \|\| undefined/, 'Category SEO description prefers the control-center override and falls back to the category table');
assert.match(categorySeoService, /seoKeywords: categorySeoById\.get\(c\.id\)\?\.seoKeywords\?\.length[\s\S]*?Array\.isArray\(c\.seo_keywords\)/, 'Category SEO keywords prefer non-empty control-center values and fall back to category-table keywords');
assert.match(categoryPageSource, /const activeCategory = useMemo\([\s\S]*?categories\?\.find\([\s\S]*?generateCategorySeo\(activeLabel, filteredTours\.length, filteredTours, activeCategory\)/, 'Excursion filter SEO receives the selected published category');
assert.match(app, /const needsCategories = path === '\/experiences' \|\| path === '\/excursions'/, 'Direct visits to the excursions route load category metadata before applying SEO');
assert.match(categorySeoResolver, /category\?\.seoTitle\?\.trim\(\)/, 'Category SEO title prefers the reviewed CMS title');
assert.match(categorySeoResolver, /category\?\.seoDescription\?\.trim\(\)/, 'Category SEO description prefers the reviewed CMS description');
assert.match(categorySeoResolver, /category\?\.seoKeywords/, 'Category SEO keywords are used when supplied');

assert.match(robots, /^User-agent: OpenSEO-Audit\nCrawl-delay: 10\n/m, 'OpenSEO audit crawler uses a conservative ten-second request delay');
assert.match(robots, /^# Hostinger-Release-Marker: (?:BUILD_COMMIT|[a-f0-9]{40})$/m, 'robots.txt contains either the source placeholder or an exact generated release commit');
assert.ok(server.includes("getResponsiveImageSource(HERO_IMAGE_URL, 1600)"), 'Homepage SSR selects the same responsive hero image as the React component');
assert.ok(server.includes('fetchpriority="high" decoding="async"'), 'Homepage SSR emits the hero image as a high-priority LCP candidate before React loads');
assert.ok(server.includes("body = initialHero + `<main id=\"seo-initial-content\">"), 'Homepage initial HTML paints the hero before the SEO catalogue content');
assert.ok(server.includes('id="search-section" class="aat-initial-search-space w-full"'), 'Homepage initial HTML reserves the interactive search module space to avoid a layout jump');
const packageJson = JSON.parse(read('../package.json'));
const releaseMarkerScript = read('../scripts/write_release_marker.mjs');
const lighthouseWorkflow = read('../.github/workflows/lighthouse-production.yml');
const availabilityWorkflow = read('../.github/workflows/production-availability.yml');
assert.match(packageJson.scripts.build, /node scripts\/write_release_marker\.mjs/, 'production build stamps robots.txt with the deployed commit');
assert.match(releaseMarkerScript, /GITHUB_SHA/, 'release marker prefers the exact GitHub commit SHA');
assert.match(releaseMarkerScript, /git.*rev-parse.*HEAD/, 'release marker can resolve the checked-out commit on Hostinger');
assert.match(lighthouseWorkflow, /schedule:[\s\S]*?cron: '17 4 \* \* 1'/, 'Production Lighthouse audits run weekly');
assert.match(lighthouseWorkflow, /Hostinger-Release-Marker: \$GITHUB_SHA/, 'Production Lighthouse waits for the exact deployed commit');
assert.match(availabilityWorkflow, /github.event_name != 'pull_request'/, 'production availability waits for the deployed commit only on main and scheduled runs');
assert.match(availabilityWorkflow, /production-availability-check-\$\{\{ github\.event_name == 'pull_request' && github\.event\.pull_request\.number \|\| 'main' \}\}/, 'PR availability checks use an independent concurrency lane from main deployment waits');
assert.match(availabilityWorkflow, /AwesomeAdventureSiteAudit\/1\.0/, 'Production availability probes identify themselves with the transparent site-audit user agent');
assert.match(availabilityWorkflow, /Private booking flow must not be included in the public sitemap/, 'production availability rejects private booking URLs in the public sitemap');
assert.match(lighthouseWorkflow, /node scripts\/seo_site_audit\.mjs/, 'Weekly production audit runs the sitemap crawler before Lighthouse');
assert.match(lighthouseWorkflow, /steps\.seo_crawl\.outputs\.blocked/, 'Lighthouse is skipped if the sitemap crawler is blocked by the production edge');
assert.match(lighthouseWorkflow, /AwesomeAdventureSiteAudit\/1\.0/, 'Production preflight uses a transparent audit user-agent');
const seoCrawler = read('../scripts/seo_site_audit.mjs');
assert.match(seoCrawler, /status === 403 \|\| status === 429/, 'SEO crawler stops on edge protection rather than retrying or bypassing it');
assert.match(seoCrawler, /10_000/, 'SEO crawler applies a conservative ten-second minimum request delay');
assert.doesNotMatch(seoCrawler, /Mozilla\/5\.0/, 'SEO crawler does not impersonate a browser');
assert.match(robots, /^User-agent: \*$/m, 'robots.txt contains a valid wildcard user-agent');
assert.match(robots, /^Sitemap: https:\/\/awesomeadventure\.tours\/sitemap\.xml$/m, 'robots.txt advertises the canonical sitemap');

const destinationStart = server.indexOf("if (path.startsWith('/destinations/'))");
const destinationRenderer = server.slice(destinationStart, server.indexOf("\n  } else {", destinationStart));
assert.match(destinationRenderer, /if \(activeDestination\)/, 'Published destination pages render even when they have no published excursions');
assert.doesNotMatch(destinationRenderer, /if \(activeDestination && destinationTours\.length > 0\)/, 'Destination rendering does not incorrectly turn empty published destinations into 404s');
assert.match(destinationRenderer, /There are no published excursions for this destination yet/, 'Empty destination pages provide useful crawlable fallback content');
assert.match(luxorSeoMigration, /WHERE slug = 'luxor'[\s\S]*?status = 'published'/, 'Luxor SEO migration targets only the published Luxor destination');
assert.match(luxorSeoMigration, /IF v_destination_id IS NOT NULL[\s\S]*?IF v_published_tours >= 2 THEN/, 'Luxor indexing correction is a no-op without a destination row and requires the documented two-published-tour threshold');
assert.match(luxorSeoMigration, /robots_index = true[\s\S]*?robots_follow = true/, 'Qualified Luxor metadata becomes indexable and followable');
assert.match(destinationRenderer, /noindex = destinationTours\.length < 2 && \(destinationDescription\.length \+ destinationTagline\.length\) < 650/, 'Thin destination pages remain noindex');
const sitemapDestinationStart = server.indexOf("const [destinationResult, tourDestinationResult]");
const sitemapDestinationEnd = server.indexOf("if (publicSupabase)", sitemapDestinationStart + 20);
const sitemapDestinationBlock = server.slice(sitemapDestinationStart, sitemapDestinationEnd);
const llmsDestinationStart = server.indexOf("## Published destinations");
const llmsDestinationBlock = server.slice(llmsDestinationStart, server.indexOf("## Published travel journal articles", llmsDestinationStart));
assert.match(sitemapDestinationBlock, /if \(!name \|\| seoExclusions\.entityIds\.has\('destination:' \+ String\(destination\.id\)\) \|\| \(tourCount < 2 && descriptionLength < 650\)\) continue/, 'Sitemap excludes unnamed, thin and explicitly noindex destinations consistently');
assert.match(llmsDestinationBlock, /if \(!name \|\| seoExclusions\.entityIds\.has\('destination:' \+ String\(destination\.id\)\) \|\| \(tourCount < 2 && descriptionLength < 650\)\) continue/, 'llms.txt excludes the same destinations as the sitemap');
assert.match(server, /app\.get\('\/sitemap\.xml'/, 'Public XML sitemap endpoint remains registered');
assert.match(server, /normalizedPath\.toLowerCase\(\) !== '\/privacy-policy'[\s\S]*?res\.redirect\(301, `\/privacy\$\{query\}`\)/, 'Legacy privacy-policy URLs permanently redirect to the current canonical privacy route');
const seoService = read('../src/services/seoService.ts');
assert.match(seoService, /APP_CONFIG\.SUPPORT_PHONE/, 'Tour JSON-LD uses the central support phone configuration');
assert.doesNotMatch(seoService, /\+201515212741/, 'Tour JSON-LD does not retain a hard-coded support phone number');
assert.match(server, /APP_CONFIG\.SUPPORT_PHONE/, 'Server-rendered Organization and ContactPoint schema use the central support phone');
assert.doesNotMatch(server, /\+201515212741/, 'Server-rendered schema does not retain a hard-coded support phone number');
const brandCleanupMigration = read('../supabase/migrations/20261129100200_remove_legacy_red_sea_excursions_brand_copy.sql');
const retiredCategoryPhrase = 'Red Sea ' + 'excursions';
const oldArticleAnchor = 'current Hurghada and ' + retiredCategoryPhrase;
assert.ok(brandCleanupMigration.includes(oldArticleAnchor), 'Brand cleanup migration targets the legacy article anchor');
assert.ok(brandCleanupMigration.includes('current Hurghada boat trips, island days and desert safaris'), 'Brand cleanup migration supplies the updated article anchor');
assert.ok(brandCleanupMigration.includes(retiredCategoryPhrase), 'Brand cleanup migration targets the legacy About SEO wording');
assert.ok(brandCleanupMigration.includes('boat trips, island experiences and desert tours'), 'Brand cleanup migration supplies the updated About SEO description');
const retiredBrandPhrases = ['Kemet ' + 'Spirit', 'Red Sea ' + 'Voyages', 'Red Sea ' + 'Excursions'];
for (const [label, source] of [['static pages', pages], ['SEO config', seoConfig], ['SEO service', seoService], ['server-rendered pages', server], ['footer', footer]]) {
  assert.ok(!retiredBrandPhrases.some((phrase) => source.toLowerCase().includes(phrase.toLowerCase())), `Public ${label} source does not expose retired brand wording`);
}




const sitemapCoreStart = server.indexOf("app.get('/sitemap.xml'");
const sitemapCoreEnd = server.indexOf('if (publicSupabase)', sitemapCoreStart);
const sitemapCoreBlock = server.slice(sitemapCoreStart, sitemapCoreEnd);
assert.match(sitemapCoreBlock, /const staticPages = await loadAwesomeAdventureToursPages\(\)/, 'Sitemap uses the current static-page records when generating core public URLs');
assert.match(sitemapCoreBlock, /staticPage\?\.seoIndexable === false/, 'Core sitemap URLs respect explicit static-page noindex settings');
assert.match(sitemapCoreBlock, /toSitemapDate\(staticPage\?\.updated_at \|\| staticPage\?\.lastUpdated\)/, 'Core static-page sitemap entries expose their real last-modified date');

assert.match(server, /app\.get\('\/llms\.txt'/, 'AI discovery llms.txt endpoint remains registered');
const tourRendererStart = server.indexOf("} else if (path.startsWith('/excursions/'))");
const tourRendererEnd = server.indexOf("} else if (path === '/blog')", tourRendererStart);
const tourRenderer = server.slice(tourRendererStart, tourRendererEnd);
assert.ok(tourRenderer.includes('tour_images(image_url,alt_text,is_primary,sort_order)') && tourRenderer.includes('tour_itinerary(time,title,description,sort_order)'), 'Tour HTML loads SEO-visible related content in one joined query');
assert.ok(!tourRenderer.includes('Promise.all([') && !tourRenderer.includes('relationQueries'), 'Tour HTML avoids repeated relation round trips');


assert.match(cookieConsent, /const GTM_ID = 'GTM-P3JMB57W'/, 'Cookie consent loads the newly confirmed Google Tag Manager container');
assert.doesNotMatch(cookieConsent, /GTM-MZVP38WC/, 'Retired Google Tag Manager container is no longer referenced');
assert.match(cookieConsent, /choices\.marketing && !document\.getElementById\('aat-gtm-script'\)/, 'Google Tag Manager loads only after marketing consent');
assert.match(cookieConsent, /gtag\?\.\('consent', 'update'/, 'Google Consent Mode is updated when visitors save their preferences');
assert.match(blogPage, /getPublishedBlogPosts\(60\)/, 'Blog catalogue can display all 50 planned published articles');
const blogSeoStart = app.indexOf("if (currentPath.startsWith('/blog/'))");
const blogSeoEnd = app.indexOf("if (['/login'", blogSeoStart);
const blogSeoRoute = app.slice(blogSeoStart, blogSeoEnd);
assert.ok(!blogSeoRoute.includes('seoService.apply'), 'App does not overwrite article-specific server SEO with a generic blog title');
assert.ok(blogPage.includes('article.seo_title') && blogPage.includes('article.seo_description'), 'Blog articles apply their own stored SEO title and description');
assert.match(blogPage, /fetchPriority="high" decoding="async"/, 'Above-the-fold article cover image receives high fetch priority and asynchronous decoding');
assert.ok(server.includes('function seoRenderInline('), 'Server-rendered blog content has a dedicated safe Markdown inline renderer');
assert.ok(blogContent.includes("const Tag = heading[1].length <= 2 ? 'h2' : 'h3'"), 'Hydrated blog Markdown maps level-one and level-two headings to h2 beneath the article h1, and level-three headings to h3');
assert.ok(server.includes("const headingTag = headingLevel <= 2 ? 'h2' : 'h3'"), 'Server-rendered blog headings use the same accessible hierarchy as the hydrated article');
const reefArticleMigration = read('../supabase/migrations/20261128093000_optimize_responsible_snorkeling_article.sql');
assert.match(reefArticleMigration, /Coral Reef Etiquette: 7 Red Sea Snorkeling Rules/);
assert.match(reefArticleMigration, /CDWS: Snorkel Supervision and Risk Management/);
assert.match(reefArticleMigration, /Egyptian Environmental Affairs Agency/);
assert.match(reefArticleMigration, /entity_key IN \('35def44b-0538-493d-ade9-60b2a8466067', 'responsible-snorkeling-protect-coral-reefs'\)/, 'Article content migration refuses to invalidate a published translation');
assert.ok(server.includes("url.protocol === 'https:' && !url.username && !url.password"), 'Server-rendered Markdown links reject unsafe protocols and credential-bearing URLs');
assert.ok(server.includes('seoRenderInline(line, 2000)') && server.includes('seoRenderInline(item, 500)') && server.includes('seoRenderInline(heading[1], 180)'), 'Server-rendered blog paragraphs, lists and headings preserve safe inline links and formatting');


assert.match(server, /sharm-super-safari-atv-camel-stargazing-bbq-dinner/);
assert.ok(server.includes('res.redirect(308'), 'The old Sharm safari URL has a permanent redirect');
assert.match(bookingPayment, /href=\{termsPath\}/, 'The booking step links to the full Terms page in the active customer language');
assert.match(bookingPayment, /locale !== 'en' \? `\/\$\{locale\}\/terms` : '\/terms'/, 'The Terms link preserves the localized URL prefix');
assert.match(booking, /locale=\{customerLocale\}/, 'The final booking step receives the customer locale');

assert.match(slugMigration, /Sharm: Super Safari ATV, Camel Ride, Stargazing & BBQ Dinner/);
assert.match(slugMigration, /DROP INDEX IF EXISTS public\.idx_tour_images_primary/);
assert.match(slugMigration, /seo_metadata/);
assert.match(slugMigrationTest, /uq_tour_images_one_primary_per_tour/);
assert.ok(slugMigrationTest.includes('SELECT plan(4)'), 'The SQL regression uses a four-assertion pgTAP plan');

assert.match(server, /localizedLegalFallback/);
assert.ok(server.includes('translation of this legal page has not yet been reviewed and published'), 'The SSR legal fallback clearly identifies the unpublished translation');
assert.match(server, /localizedLegalFallback \? path/);
assert.match(localizedPage, /isLegalFallback/);
assert.match(localizedPage, /StaticContentPage page=\{fallbackPage\}/);
assert.match(app, /fallbackPage=\{staticPage\}/);
console.log('Public SEO, blog catalogue and consent-aware analytics integrity checks passed.');
