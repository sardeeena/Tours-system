import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

type SourceRecord = { entity_type: string; entity_key: string; source_checksum: string; source: Record<string, unknown> };
type ReviewRecord = {
  entity_type: string; entity_key: string; locale?: string; source_slug?: string; translated_slug?: string;
  title?: string; summary?: string; seo_title?: string; seo_description?: string;
  content: Record<string, unknown>;
};
const IMPORTABLE_TYPES = new Set(['tour', 'destination', 'blog_post', 'static_page', 'communication_template', 'ui_catalog']);
const LOCALES = new Set(['de', 'fr', 'it', 'ar', 'ru', 'es', 'pl', 'nl']);


export function selectTranslationReviewInputFiles(names: string[]): string[] {
  const aggregate = 'all-content.review-draft.json';
  if (names.includes(aggregate)) return [aggregate];
  return names
    .filter(name => name.endsWith('.review-draft.json') && !name.includes('import-bundle'))
    .sort();
}

export function assembleTranslationReviewBundle(sourceBundle: any, draftBundles: any[], locale: string) {
  if (!LOCALES.has(locale)) throw new Error('Unsupported rollout locale: ' + locale);
  if (sourceBundle?.schema_version !== 1 || !Array.isArray(sourceBundle.records)) throw new Error('Invalid source export bundle.');
  const sourceByKey = new Map<string, SourceRecord>();
  for (const source of sourceBundle.records as SourceRecord[]) {
    sourceByKey.set(source.entity_type + ':' + source.entity_key, source);
  }
  const seen = new Set<string>();
  const seenSlugs = new Set<string>();
  const records: any[] = [];
  const blockers: string[] = [];
  const categoryDrafts: ReviewRecord[] = [];
  for (const bundle of draftBundles) {
    if (bundle?.status !== 'translation-review-draft' || bundle?.source_project !== 'uvtbtpxtrrmaublrztgv' || !Array.isArray(bundle.records)) {
      throw new Error('A review draft has an unexpected schema or source project.');
    }
    if (bundle.locale !== locale) throw new Error('Mixed locale draft file: expected ' + locale + ', received ' + bundle.locale);
    for (const draft of bundle.records as ReviewRecord[]) {
      const key = draft.entity_type + ':' + draft.entity_key;
      if (draft.entity_type === 'category') {
        if (!draft.source_slug || !draft.content || typeof draft.content !== 'object' || Array.isArray(draft.content)) {
          blockers.push(key + ' has no source slug or structured category content');
        } else {
          categoryDrafts.push(draft);
        }
        continue;
      }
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
      if (draft.entity_type !== 'ui_catalog') {
        if (!draft.translated_slug || !/^[a-z0-9-]+$/.test(draft.translated_slug)) {
          blockers.push(key + ' has a missing or non-canonical translated slug');
        } else {
          const slugKey = draft.entity_type + ':' + draft.translated_slug;
          if (seenSlugs.has(slugKey)) blockers.push('duplicate translated slug: ' + slugKey);
          seenSlugs.add(slugKey);
        }
  
      }
      const translatedContent: Record<string, any> = { ...draft.content };
      if (draft.entity_type === 'tour') {
        const sourceContent = source.source as Record<string, unknown>;
        for (const [sourceField, contentField] of [
          ['pickup_info', 'pickupInfo'],
          ['cancellation_policy', 'cancellationPolicy'],
          ['age_restrictions', 'ageRestrictions'],
        ]) {
          const sourceValue = sourceContent[sourceField];
          const translatedValue = translatedContent[contentField] ?? draft[sourceField];
          if (sourceValue !== null && sourceValue !== undefined && String(sourceValue).trim()) {
            if (typeof translatedValue !== 'string' || !translatedValue.trim()) {
              blockers.push(key + ' is missing its translated ' + contentField + ' field');
            } else {
              translatedContent[contentField] = translatedValue;
            }
          } else if (typeof translatedValue === 'string' && translatedValue.trim()) {
            translatedContent[contentField] = translatedValue;
          }
        }
        for (const field of ['itinerary', 'highlights', 'included', 'excluded', 'faqs']) {
          const sourceItems = Array.isArray(sourceContent[field]) ? sourceContent[field] as any[] : [];
          const translatedItems = Array.isArray(translatedContent[field]) ? translatedContent[field] as any[] : null;
          if (!translatedItems) {
            blockers.push(key + ' is missing its translated ' + field + ' array');
            continue;
          }
          if (translatedItems.length !== sourceItems.length) {
            blockers.push(key + ' ' + field + ' count mismatch: source ' + sourceItems.length + ', translation ' + translatedItems.length);
            continue;
          }
          const requiredFields = field === 'itinerary' ? ['time', 'title', 'description']
            : field === 'faqs' ? ['question', 'answer', 'section']
            : ['item'];
          translatedItems.forEach((item, index) => {
            for (const required of requiredFields) {
              if (typeof item?.[required] !== 'string' || !item[required].trim()) {
                blockers.push(key + ' ' + field + '[' + index + '] is missing translated ' + required);
              }
            }
            if (typeof item?.sort_order !== 'number') blockers.push(key + ' ' + field + '[' + index + '] is missing sort_order');
          });
        }
      }
      if (draft.entity_type === 'blog_post') {
        for (const field of ['title', 'excerpt', 'content']) {
          if (typeof translatedContent[field] !== 'string' || !translatedContent[field].trim()) {
            blockers.push(key + ' is missing its translated blog ' + field);
          }
        }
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
        content: translatedContent,
        source_checksum: source.source_checksum,
      });
    }
  }
  const uiCatalog = records.find((record) => record.entity_type === 'ui_catalog' && record.entity_key === 'site-ui');
  for (const category of categoryDrafts) {
    const prefix = 'category.' + String(category.source_slug) + '.';
    for (const field of ['name', 'description', 'aria']) {
      if (typeof uiCatalog?.content?.[prefix + field] !== 'string' || !String(uiCatalog.content[prefix + field]).trim()) {
        blockers.push('category:' + category.entity_key + ' is missing its ' + field + ' translation in the site-ui catalog');
      }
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
  const names = selectTranslationReviewInputFiles(await readdir(directory));
  const drafts = await Promise.all(names.map(async name => JSON.parse(await readFile(join(directory, name), 'utf8'))));
  const bundle = assembleTranslationReviewBundle(source, drafts, locale);
  await writeFile(outputPath, JSON.stringify(bundle, null, 2) + '\n');
  console.log('Assembled ' + bundle.records.length + ' checksum-bound drafts for ' + locale + '.');
}
if (process.argv[1]?.endsWith('assemble_translation_review_bundle.ts')) await main();
