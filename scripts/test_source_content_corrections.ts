import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const readText = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const pkg = readJson('../package.json');
const workflow = readText('../.github/workflows/ci.yml');
const server = readText('../server.ts');
const robotsRouteIndex = server.indexOf("app.get('/robots.txt'");
const staticMiddlewareIndex = server.indexOf('express.static(distPath');
assert.ok(robotsRouteIndex >= 0 && robotsRouteIndex < staticMiddlewareIndex,
  'The release-marker route must run before static middleware can serve a stale robots.txt');
assert.ok(server.includes("import { HOSTINGER_ROBOTS_CONTENT } from './src/lib/hostingerRelease'") &&
  server.includes("res.type('text/plain').send(HOSTINGER_ROBOTS_CONTENT)"),
  'The release-marker route must serve the build-embedded robots policy without depending on Hostinger runtime paths');
assert.ok(server.indexOf("app.get('/robots.txt'") < server.indexOf("if (process.env.NODE_ENV !== 'production')"),
  'The release-marker route must be registered before the runtime-mode split');
assert.ok(server.includes("res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')"),
  'The release-marker route must disable browser caching');
assert.ok(server.includes("res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')"),
  'The release-marker route must disable CDN caching');


const migration = readText('../supabase/migrations/20261117212644_correct_inconsistent_tour_itinerary_and_faq.sql');
const migrationRetry = readText('../supabase/migrations/20261117212701_correct_inconsistent_tour_itinerary_and_faq.sql');
const migrationRelease = readText('../supabase/migrations/20261117213711_correct_inconsistent_tour_itinerary_and_faq.sql');
const quadFaqCleanup = readText('../supabase/migrations/20261117213225_remove_unrelated_snorkeling_faqs_from_quad_tour.sql');
const quadFaqCleanupRetry = readText('../supabase/migrations/20261117213227_remove_unrelated_snorkeling_faqs_from_quad_tour.sql');
const nonMarineFaqCleanup = readText('../supabase/migrations/20261117213351_remove_unrelated_snorkeling_faqs_from_non_marine_tours.sql');
const sourcePlaceholderRemediation = readText('../supabase/migrations/20261130200000_fix_published_tour_source_placeholders.sql');

for (const name of ['vite', '@vitejs/plugin-react', '@tailwindcss/vite', 'esbuild', 'tsx']) {
  assert.ok(pkg.devDependencies?.[name], name + ' must remain a development/build dependency');
  assert.equal(pkg.dependencies?.[name], undefined, name + ' must not be installed in the production runtime dependency tree');
}
assert.doesNotMatch(server, /from ['"]vite['"]|from ['"]@vitejs\/plugin-react['"]|from ['"]@tailwindcss\/vite['"]/,
  'The production Express server must not import the Vite build toolchain');
assert.match(pkg.scripts.prebuild || '', /npm install --include=dev/, 'Hostinger production installs must restore build-only dependencies before running the build');
assert.match(pkg.scripts.prebuild, /NODE_ENV.*production.*npm install --include=dev --no-save/,
  'Hostinger production builds must temporarily install development build tools before compiling');
assert.match(pkg.scripts.postbuild, /NODE_ENV.*production.*npm prune --omit=dev/,
  'Hostinger production builds must prune development tools before the app starts');
assert.match(workflow, /Verify Hostinger production build lifecycle/,
  'CI must exercise the same production build lifecycle as Hostinger');
assert.match(workflow, /npm ls --omit=dev --depth=0/,
  'CI must verify the post-build production dependency tree');
assert.match(workflow, /npm audit --omit=dev --audit-level=low/,
  'CI must audit the actual production runtime dependency graph');
assert.match(workflow, /test:source-content-corrections/,
  'CI must execute the source correction and build-toolchain isolation test');

assert.equal(migrationRetry, migration, 'Both already-recorded migration versions are represented consistently');
assert.equal(migrationRelease, migration, 'A new forward-only migration reapplies the correction because the earlier versions are already recorded in production');
assert.match(migration, /el-gouna-desert-quad-safari-bedouin-village-camel-ride/);
assert.match(migration, /sharm-el-sheikh-ras-mohammed-magic-lake-snorkeling-adventure/);
assert.doesNotMatch(migration, /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
  'Data correction migration must resolve records by stable slugs, not generated UUIDs');
assert.match(migration, /known_old_rows = 7/);
assert.match(migration, /refusing to overwrite unreviewed content/);
assert.match(migration, /Guided desert quad ride/);
assert.match(migration, /Bedouin village and camel ride/);
assert.match(migration, /Return transfer to El Gouna/);
assert.match(migration, /corrected_faq_answer text := 'A: The itinerary includes a snorkeling stop at Coral Gardens\./);
assert.match(migration, /refusing to overwrite it/);
const itineraryInsert = migration.split('INSERT INTO public.tour_itinerary')[1]?.split('END IF;')[0] || '';
assert.ok(itineraryInsert, 'The corrected quad itinerary insert is present');
assert.doesNotMatch(itineraryInsert, /sailing|snorkeling|onboard lunch|island beach|marina/i,
  'The corrected quad itinerary must not retain the unrelated boat excursion');


assert.equal(quadFaqCleanupRetry, quadFaqCleanup, 'Both already-recorded FAQ cleanup migration versions are represented consistently');
assert.match(quadFaqCleanup, /el-gouna-desert-quad-safari-bedouin-village-camel-ride/);
assert.match(quadFaqCleanup, /Is snorkeling equipment provided or should I bring my own\?/);
assert.match(quadFaqCleanup, /Can non-swimmers participate safely\?/);
assert.match(quadFaqCleanup, /refusing to delete changed FAQ content/);
assert.match(quadFaqCleanup, /DELETE FROM public\.tour_faqs/);
assert.match(nonMarineFaqCleanup, /hurghada-desert-quad-safari-atv-adventure-camel-ride-bedouin-village/);
assert.match(nonMarineFaqCleanup, /st-catherine-monastery-dahab-day-trip-from-sharm-el-sheikh/);
assert.match(nonMarineFaqCleanup, /refusing to delete changed FAQ content/);
assert.match(nonMarineFaqCleanup, /DELETE FROM public\.tour_faqs/);


assert.match(sourcePlaceholderRemediation, /cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh/);
assert.match(sourcePlaceholderRemediation, /itinerary\.title = 'New Stop'[\s\S]*itinerary\.description = 'Brief description of activity'/,
  'Only the exact known Cairo placeholder stop is removed');
assert.match(sourcePlaceholderRemediation, /Safety briefing and quad-bike instructions/);
assert.match(sourcePlaceholderRemediation, /The current listing does not confirm whether the entrance fee is included/);
assert.match(sourcePlaceholderRemediation, /Supplier minimum riding age: 4 years[\s\S]*ages 6–11[\s\S]*ages 4–5/);
assert.match(sourcePlaceholderRemediation, /itinerary\.time IN \('00', '00:00'\)/);
assert.match(sourcePlaceholderRemediation, /UPDATE public\.tour_itinerary[\s\S]*itinerary\.time IN \('00', '00:00'\)/,
  'Only verified placeholder itinerary times are cleared, without inventing replacements');
assert.match(sourcePlaceholderRemediation, /IF EXISTS \([\s\S]*tour\.slug = 'cairo-pyramids-sphinx-egyptian-museum-day-trip-from-sharm-el-sheikh'/,
  'Source corrections are conditional so clean databases without the production catalogue can replay migrations');
assert.doesNotMatch(sourcePlaceholderRemediation, /v_rows <> \d+/,
  'Migration replay must not depend on production-only seed row counts');
assert.match(sourcePlaceholderRemediation, /Placeholder itinerary times remain after remediation/);


const tourChunkFiles = ['tours-01-02','tours-03-04','tours-05-06','tours-07-08','tours-09-10','tours-11-12','tours-13-14','tours-15-16','tours-17-18','tours-19-20','tours-21-22','tours-23-25'];
const allTourChunkRecords = tourChunkFiles.flatMap((file: string) => readJson('../translations/fr/' + file + '.review-draft.json').records || []);
for (const record of allTourChunkRecords) {
  assert.deepEqual(record.source_content_warnings || [], [], 'Split French tour draft has no unresolved source warning: ' + record.source_slug);
}
const allTourDrafts = readJson('../translations/fr/all-content.review-draft.json').records.filter((record: any) => record.entity_type === 'tour');
for (const chunkRecord of allTourChunkRecords) {
  const canonical = allTourDrafts.find((record: any) => record.entity_key === chunkRecord.entity_key);
  assert.ok(canonical, 'Split tour draft has a canonical full-bundle record: ' + chunkRecord.entity_key);
  assert.equal(chunkRecord.translated_slug, canonical.translated_slug, 'Split tour draft uses the canonical French slug: ' + chunkRecord.entity_key);
  const comparable = (value: any) => Array.isArray(value)
    ? value.map((item: any) => {
      const unwrapped = item && typeof item === 'object' && !Array.isArray(item) && 'item' in item ? item.item : item;
      if (unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) {
        const { sort_order: _sortOrder, ...translationFields } = unwrapped;
        return translationFields;
      }
      return unwrapped;
    })
    : value;
  for (const field of ['description','highlights','included','excluded','faqs']) {
    assert.deepEqual(comparable(chunkRecord.content?.[field]), comparable(canonical.content?.[field]), 'Split tour draft matches canonical ' + field + ': ' + chunkRecord.entity_key);
  }
}
const correctedQuadChunk = allTourChunkRecords.find((record: any) => record.entity_key === '18375e31-b866-4f07-b3a8-c13b2a5c243b');
assert.ok(correctedQuadChunk, 'Corrected El Gouna quad safari exists in its split review draft');
assert.equal(correctedQuadChunk.content.itinerary.length, 5, 'Split El Gouna quad itinerary has five desert-specific steps');
assert.doesNotMatch(JSON.stringify(correctedQuadChunk.content.itinerary), /marina|snorkeling|bateau|navigation|île|island|à bord/i,
  'Split El Gouna quad itinerary cannot retain the unrelated boat excursion');
console.log('Source corrections and production dependency isolation checks passed.');
