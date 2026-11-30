import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(p:string)=>readFileSync(new URL(p,import.meta.url),'utf8');
const script=read('../scripts/translation_draft_bundle.ts');
const doc=read('../docs/LOCALIZATION_WORKFLOW.md');
const workflow=read('../.github/workflows/ci.yml');
const server=read('../server.ts');
const editor=read('../src/components/admin/AdminTranslationManager.tsx');
const frenchAssembler=read('../scripts/assemble_french_import_bundle.ts');
const dutchAssembler=read('../scripts/assemble_dutch_import_bundle.ts');
const polishAssembler=read('../scripts/assemble_polish_import_bundle.ts');
assert.match(script,/function applyPlannedSourceRemediation/, 'Read-only source export projects the pending data-remediation migration before calculating translation checksums');
assert.match(script,/const rawSource = await currentSource\(item\.entity_type,item\.entity_key\)[\s\S]*item\.entity_type === 'tour' \? applyPlannedSourceRemediation\(rawSource\)/, 'Dry-run import validates against the same post-migration source projection used for export');
assert.match(script,/New Stop[\s\S]*Brief description of activity/, 'The source projection removes the exact placeholder itinerary row that the migration deletes');
assert.match(script,/Safety briefing and quad-bike instructio[\s\S]*Safety briefing and quad-bike instructions/, 'The source projection applies the exact truncated-highlight correction from the migration');
assert.match(script,/The current listing does not confirm whether the entrance fee is included/, 'The source projection applies the exact neutral Orange Bay FAQ correction');
assert.match(script,/Supplier minimum riding age: 4 years; infants are not permitted/, 'The source projection includes the confirmed horse-riding age restriction correction');
assert.match(script,/normalized\.age_restrictions == null/, 'The source projection mirrors the migration null-only condition exactly');
assert.match(script,/row\.time === '00' \|\| row\.time === '00:00'/, 'The source projection blanks only the placeholder itinerary times corrected by the migration');
for (const [locale, assembler] of [['French', frenchAssembler], ['Dutch', dutchAssembler], ['Polish', polishAssembler]] as const) {
  assert.match(assembler, /if \(!sourceRecord\)[\s\S]*skippedUnavailableSources\+\+[\s\S]*continue;/,
    locale + ' preserves but excludes unpublished or removed source drafts from import');
  assert.match(assembler, /if \(missing\.length\) throw new Error/,
    locale + ' still fails if a currently published source record has no translation draft');
  assert.match(assembler, /if \(unexpected\.length\) console\.warn/,
    locale + ' reports stale drafts instead of silently importing them');
}

assert.match(script,/LOCALES = new Set<Locale>\(\['de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl'\]\)/,'Draft imports are limited to the eight agreed non-English rollout locales');
assert.match(script,/ENTITY_TYPES = new Set\(\['tour','destination','blog_post','static_page','communication_template','ui_catalog'\]\)/);
assert.match(script,/translation_state:'draft'/);
assert.match(script,/reviewed_at:null, published_at:null/);
assert.match(script,/existing\.data\.translation_state!=='draft' \|\| existing\.data\.reviewed_at \|\| existing\.data\.published_at/);
assert.match(script,/const applyFlag = flags\.includes\('--apply'\)/,'Import writes only when an explicit apply flag is present');
assert.match(script,/const dryRun = flags\.includes\('--dry-run'\)/,'Import supports an explicit dry-run flag');
assert.match(script,/if \(applyFlag && dryRun\)/,'Conflicting dry-run and apply flags are rejected');
assert.match(script,/const apply = applyFlag && !dryRun/,'Dry-run always prevents draft upserts');
assert.match(workflow,/translations:import -- \.\/translations\/(?:fr\/french|nl\/dutch|pl\/polish)-import-bundle\.review-draft\.json --strict --dry-run/g,'CI validates all locale bundles explicitly in read-only dry-run mode');
assert.match(workflow,/git diff --name-only[\s\S]*translations\/[\s\S]*src\/i18n\//,'Live translation source validation is limited to PRs that change translation or localization files');
assert.match(workflow,/steps\.translation-changes\.outputs\.changed == 'true'/,'Unrelated performance and application PRs skip unnecessary live Supabase translation reads');
assert.match(script,/flags\.includes\('--apply'\)/,'Import apply mode is parsed independently from validation flags');
assert.match(script,/flags\.includes\('--strict'\)/,'CI can request strict dry-run validation');
assert.match(script,/if \(strict && skipped > 0\)[\s\S]*Strict translation validation failed/,'Strict validation fails when any draft would be skipped');
assert.match(script,/if \(strict && apply\) throw new Error\('--strict is validation-only/,'Strict validation cannot partially write drafts before reporting skipped records');
assert.match(script,/source_checksum/);
assert.match(script,/projectRef !== 'uvtbtpxtrrmaublrztgv'/,'Tooling is pinned to the AwesomeAdventure Supabase project');
assert.match(script,/legacyRole !== 'service_role'/,'Anon and publishable keys are rejected');
assert.match(script,/checksum\(source\)!==item\.source_checksum/,'Stale source bundles cannot be imported');
assert.match(doc,/human reviewer/i);
assert.match(doc,/dry run/i);
assert.match(server,/maxOutputTokens:\s*65536/, 'Gemini output budget is large enough for structured catalogue translations');
assert.match(server,/published_at,source_checksum/,'Generation reads existing source checksums before deciding whether a draft needs regeneration');
assert.match(server,/old\.source_checksum !== x\.checksum/,'A retry preserves existing current-checksum drafts instead of overwriting them');
assert.match(server,/generateBulkTranslationResponse[\s\S]*MAX_TOKENS[\s\S]*malformed JSON[\s\S]*Repair only the JSON syntax/, 'Gemini truncation and malformed JSON have safe recovery paths');
assert.match(server,/content_translations_locale_slug_unique[\s\S]*already used in this language/, 'Duplicate localized slugs return a useful save error');
assert.match(editor,/role="dialog"[\s\S]*Generate \{ROLLOUT_LOCALES\.find/, 'Generation uses a visible in-app confirmation naming the selected language instead of a browser prompt');
assert.match(editor,/onClick=\{\(\) => setConfirmGenerate\(true\)\}/, 'The Generate button opens the in-page confirmation directly');
assert.match(editor,/disabled=\{saving \|\| !entityKey\.trim\(\) \|\| !sourceChecksum\.trim\(\)\}/, 'Save actions stay disabled until a verified source key and checksum are loaded');
assert.match(editor,/To save, select an existing translation or enter its source record key/, 'The editor explains how to enable saving');
assert.match(editor,/const generateSelectedLocale = async \(targetLocale: string = singleLanguageLocale\)/,'Single-language generation accepts an explicit selected locale');
assert.match(editor,/aria-label="Language to translate"[\s\S]*ROLLOUT_LOCALES\.map/,'The single-language action offers a dropdown containing only the eight agreed locales');
assert.match(editor,/Generate selected language/,'The workspace exposes a separate one-language action');
assert.match(editor,/generateSelectedLocale\(singleLanguageLocale\)/,'The single-language action passes only the chosen locale to the existing draft endpoint');
assert.match(editor,/Other languages are not started or changed/,'Single-language confirmation makes clear that other locales are untouched');
assert.match(editor,/const ROLLOUT_LOCALES = EUROPEAN_LOCALE_ROLLOUT\.filter\(/,'The workspace derives its supported locale list explicitly');
assert.match(editor,/Supported translation languages[\s\S]*saved records[\s\S]*in review[\s\S]*published/,'The workspace shows a per-language record and lifecycle overview');
assert.match(editor,/useState\(''\)/,'The workspace starts with a language overview instead of silently selecting French');
assert.match(editor,/summary=true/,'The workspace loads authoritative language counts');
assert.match(server,/req\.query\.summary === 'true'[\s\S]*count: 'exact', head: true[\s\S]*locale_summary/,'The protected API returns exact per-locale lifecycle counts');
assert.match(editor,/Other languages are not started or changed/,'The generation confirmation explains that only the selected language is generated');
assert.match(editor,/setGenerationProgress\(targetLocale\.toUpperCase\(\) \+ ': ' \+ offset \+ '\/' \+ result\.total \+ ' source records · ' \+ generatedCount \+ ' drafts saved · ' \+ skippedCount \+ ' skipped · selected locale'\)/,'Progress identifies the selected locale and batch progress rather than incorrectly saying French only');
assert.match(editor,/targetLocale\.toUpperCase\(\) \+ ' translation draft generation completed/,'Completion feedback identifies the selected locale');
assert.doesNotMatch(editor,/French only/,'Progress never mislabels Dutch or Polish batches as French');

assert.match(editor,/const generateAllLocales = async \(\)/,'The workspace offers a single all-language generation workflow');
assert.match(editor,/for \(const target of ROLLOUT_LOCALES\)/,'All eight approved locales are processed from the fixed registry');
assert.match(editor,/Generate all eight languages/,'The all-language action is visible in the workspace');
assert.match(editor,/const \[generatingAll, setGeneratingAll\] = useState\(false\)/,'The UI tracks all-language generation separately from one-locale generation');
assert.match(editor,/generatingAll \? 'Generating all languages/,'The progress label accurately distinguishes an all-language run');
assert.match(editor,/setTimeout\(resolve, 6500\)/,'Bulk generation respects the protected endpoint rate limit between batches');
assert.match(editor,/All eight language draft-generation runs completed/,'Completion feedback confirms the all-language run');
assert.match(editor,/human review is still required/,'The all-language workflow never implies automatic publication');
assert.match(editor,/Existing reviewed and published records are preserved/,'The confirmation explains preservation of approved records');
assert.match(editor,/Retry safely from the beginning/,'A failed run can be safely retried without claiming persisted offset state');

console.log('Bulk localization draft workflow safety checks passed.');
