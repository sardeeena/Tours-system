import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

type SourceRecord = { entity_type: string; entity_key: string; source_checksum: string; source: Record<string, unknown> };
type ReviewRecord = {
  entity_type: string; entity_key: string; locale?: string; translated_slug?: string;
  title?: string; summary?: string; seo_title?: string; seo_description?: string;
  content: Record<string, unknown>;
};
const IMPORTABLE_TYPES = new Set(['tour', 'destination', 'blog_post', 'static_page', 'communication_template', 'ui_catalog']);
const LOCALES = new Set(['de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl']);

export function assembleTranslationReviewBundle(sourceBundle: any, draftBundles: any[], locale: string) {
  if (!LOCALES.has(locale)) throw new Error('Unsupported rollout locale: ' + locale);
  if (sourceBundle?.schema_version !== 1 || !Array.isArray(sourceBundle.records)) throw new Error('Invalid source export bundle.');
  const sourceByKey = new Map<string, SourceRecord>();
  for (const source of sourceBundle.records as SourceRecord[]) {
    sourceByKey.set(source.entity_type + ':' + source.entity_key, source);
  }
  const seen = new Set<string>();
  const records: any[] = [];
  const blockers: string[] = [];
  for (const bundle of draftBundles) {
    if (bundle?.status !== 'translation-review-draft' || bundle?.source_project !== 'uvtbtpxtrrmaublrztgv' || !Array.isArray(bundle.records)) {
      throw new Error('A review draft has an unexpected schema or source project.');
    }
    if (bundle.locale !== locale) throw new Error('Mixed locale draft file: expected ' + locale + ', received ' + bundle.locale);
    for (const draft of bundle.records as ReviewRecord[]) {
      const key = draft.entity_type + ':' + draft.entity_key;
      if (!IMPORTABLE_TYPES.has(draft.entity_type)) {
        blockers.push(key + ' uses an entity type not supported by the production importer');
        continue;
      }
      if (!draft.entity_key || !draft.content || typeof draft.content !== 'object' || Array.isArray(draft.content)) {
        blockers.push(key + ' has missing key or structured content');
        continue;
      }
      if (seen.has(key)) throw new Error('Duplicate translation draft: ' + key);
      seen.add(key);
      const source = sourceByKey.get(key);
      if (!source || !/^[a-f0-9]{64}$/i.test(source.source_checksum || '')) {
        blockers.push(key + ' is absent from the current source export or has no valid SHA-256 checksum');
        continue;
      }
      records.push({
        entity_type: draft.entity_type,
        entity_key: draft.entity_key,
        locale,
        translated_slug: draft.translated_slug,
        title: draft.title,
        summary: draft.summary,
        seo_title: draft.seo_title,
        seo_description: draft.seo_description,
        content: draft.content,
        source_checksum: source.source_checksum,
      });
    }
  }
  if (blockers.length) throw new Error('Translation bundle assembly blocked:\\n- ' + blockers.join('\\n- '));
  if (!records.length) throw new Error('No importable translation drafts were found for ' + locale + '.');
  return { schema_version: 1, locale, status: 'translation-review-draft', source_project: 'uvtbtpxtrrmaublrztgv', coverage: { records: records.length }, records };
}

async function main() {
  const [locale, sourcePath, outputPath] = process.argv.slice(2);
  if (!locale || !sourcePath || !outputPath) throw new Error('Usage: npm run translations:assemble-review -- <locale> <source-export.json> <output.json>');
  const source = JSON.parse(await readFile(sourcePath, 'utf8'));
  const directory = join(process.cwd(), 'translations', locale);
  const names = (await readdir(directory)).filter(name => name.endsWith('.review-draft.json') && !name.includes('import-bundle'));
  const drafts = await Promise.all(names.map(async name => JSON.parse(await readFile(join(directory, name), 'utf8'))));
  const bundle = assembleTranslationReviewBundle(source, drafts, locale);
  await writeFile(outputPath, JSON.stringify(bundle, null, 2) + '\\n');
  console.log('Assembled ' + bundle.records.length + ' checksum-bound drafts for ' + locale + '.');
}
if (process.argv[1]?.endsWith('assemble_translation_review_bundle.ts')) await main();
