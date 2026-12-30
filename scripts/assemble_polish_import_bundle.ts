import { readFile, writeFile } from 'node:fs/promises';

type AnyRecord = Record<string, any>;
const isObject = (value: unknown): value is AnyRecord => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
function normalizedSlug(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' ? value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : '';
  return raw.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160)
    || fallback.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160)
    || 'page';
}
function normalizeProtectedToken(token: string): string {
  if (/^https?:\/\//i.test(token)) {
    return token.replace(/[.,!?;:]+$/g, '').replace(/[)]+$/g, '');
  }
  return token;
}
function translationStructureMatches(source: any, translated: any): boolean {
  if (typeof source === 'string') {
    if (typeof translated !== 'string') return false;
    if (!source.trim()) return !translated.trim();
    const protectedTokens = source.match(/\{\{[^{}]+\}\}|https?:\/\/[^\s<>"']+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\+\d[\d\s()./-]{5,}\d|\d+(?:[.,]\d+)?/g) || [];
    if (!Boolean(translated.trim()) || !protectedTokens.every((token) => translated.includes(normalizeProtectedToken(token)))) return false;
    const numericTokens = source.match(/\b\d+(?:[.,]\d+)?\b/g) || [];
    const translatedNumbers = translated.match(/\b\d+(?:[.,]\d+)?\b/g) || [];
    const digitsOnly = (value: string) => value.replace(/\D/g, '');
    return numericTokens.every((token) => translatedNumbers.some((candidate) => digitsOnly(candidate) === digitsOnly(token)));
  }
  if (Array.isArray(source)) return Array.isArray(translated) && source.length === translated.length
    && source.every((value, index) => translationStructureMatches(value, translated[index]));
  if (isObject(source)) {
    if (!isObject(translated)) return false;
    const a = Object.keys(source).sort(), b = Object.keys(translated).sort();
    return a.length === b.length && a.every((key, index) => key === b[index] && translationStructureMatches(source[key], translated[key]));
  }
  return source === translated;
}
function collectStructureMismatches(source: any, translated: any, path = 'content'): string[] {
  if (typeof source === 'string') {
    if (typeof translated !== 'string') return [path + ': expected text'];
    if (!source.trim()) return translated.trim() ? [path + ': source is empty but draft has text'] : [];
    if (!translated.trim()) return [path + ': translation is empty'];
    const protectedTokens = source.match(/\{\{[^{}]+\}\}|https?:\/\/[^\s<>"']+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\+\d[\d\s()./-]{5,}\d|\d+(?:[.,]\d+)?/g) || [];
    return protectedTokens.filter((token) => !translated.includes(normalizeProtectedToken(token))).map((token) =>
      path + ': protected token missing (' + token + '); source=' + JSON.stringify(source) + '; draft=' + JSON.stringify(translated)
    );
  }
  if (Array.isArray(source)) {
    if (!Array.isArray(translated)) return [path + ': expected array'];
    if (source.length !== translated.length) return [path + ': expected ' + source.length + ' rows, got ' + translated.length];
    return source.flatMap((item, index) => collectStructureMismatches(item, translated[index], path + '[' + index + ']'));
  }
  if (isObject(source)) {
    if (!isObject(translated)) return [path + ': expected object'];
    const sourceKeys = Object.keys(source).sort(), translatedKeys = Object.keys(translated).sort();
    const missing = sourceKeys.filter((key) => !Object.prototype.hasOwnProperty.call(translated, key));
    const extra = translatedKeys.filter((key) => !Object.prototype.hasOwnProperty.call(source, key));
    const result: string[] = [];
    if (missing.length) result.push(path + ': missing keys ' + missing.join(', '));
    if (extra.length) result.push(path + ': unexpected keys ' + extra.join(', '));
    for (const key of sourceKeys) {
      if (Object.prototype.hasOwnProperty.call(translated, key)) result.push(...collectStructureMismatches(source[key], translated[key], path + '.' + key));
    }
    return result;
  }
  return source === translated ? [] : [path + ': value type or value differs'];
}

function uiCatalogStructureMatches(source: any, translated: any): boolean {
  if (typeof source === 'string') return typeof translated === 'string';
  if (Array.isArray(source)) return Array.isArray(translated) && source.length === translated.length &&
    source.every((value, index) => uiCatalogStructureMatches(value, translated[index]));
  if (isObject(source)) {
    if (!isObject(translated)) return false;
    const a = Object.keys(source).sort(), b = Object.keys(translated).sort();
    return a.length === b.length && a.every((key, index) => key === b[index] && uiCatalogStructureMatches(source[key], translated[key]));
  }
  return source === translated;
}
function mergeRows(sourceRows: any[], translatedRows: any[], fields: string[], label: string): any[] {
  if (!Array.isArray(sourceRows) || !Array.isArray(translatedRows) || sourceRows.length !== translatedRows.length) {
    throw new Error(label + ' row count does not match the live source (' + (sourceRows?.length ?? 'not-array') + ' vs ' + (translatedRows?.length ?? 'not-array') + '). Current source rows: ' + JSON.stringify(sourceRows));
  }
  // Live FAQ rows follow database ordering, while review drafts group rows
  // by section. Pair translations within each section to keep answers aligned.
  const orderedTranslations = label.includes('FAQs')
    ? (() => {
        const queues = new Map<string, any[]>();
        for (const row of translatedRows) {
          const key = String(row?.section || 'faq');
          const queue = queues.get(key) || [];
          queue.push(row);
          queues.set(key, queue);
        }
        return sourceRows.map((row) => queues.get(String(row?.section || 'faq'))?.shift());
      })()
    : translatedRows;
  return sourceRows.map((sourceRow, index) => {
    const translatedRow = orderedTranslations[index];
    const result = { ...sourceRow };
    if (typeof translatedRow === 'string') {
      const field = Object.prototype.hasOwnProperty.call(sourceRow, 'item') ? 'item' : fields[0];
      result[field] = translatedRow;
      return result;
    }
    if (!isObject(translatedRow)) throw new Error(label + ' row ' + index + ' is not an object or string.');
    for (const field of fields) if (Object.prototype.hasOwnProperty.call(sourceRow, field)) result[field] = translatedRow[field];
    return result;
  });
}
function normalizeItinerary(rows: any[]): any[] {
  return rows.map((row) => row?.time === '00:00' && /very important note/i.test(String(row?.title || ''))
    ? { ...row, time: '' }
    : row);
}

function expectedPayload(type: string, source: AnyRecord): AnyRecord {
  if (type === 'ui_catalog') return { content: source.content || {} };
  if (type === 'tour') return {
    title: source.title, summary: source.short_description || source.description || '',
    content: {
      title:source.title, description:source.description || source.short_description || '', durationLabel:source.duration || '',
      highlights:(source.highlights || []).map((x:any)=>x.item || x), itinerary:normalizeItinerary(source.itinerary || []),
      included:source.included || [], excluded:source.excluded || [], faqs:source.faqs || [],
      pickupInfo:source.pickup_info || '', cancellationPolicy:source.cancellation_policy || '',
      ageRestrictions:source.age_restrictions || '',
      labels:{highlights:'Highlights',itinerary:'Itinerary',included:'Included',excluded:'Not included',faqs:'Frequently asked questions',
        pickupInfo:'Pickup information',cancellationPolicy:'Cancellation policy',ageRestrictions:'Age restrictions',
        bookNow:'Book now',browseMore:'Browse more tours'},
    },
  };
  if (type === 'destination') return {
    title:source.name || source.title, summary:source.tagline || source.description || '',
    content:{title:source.name || source.title,description:source.description || '',tagline:source.tagline || '',
      paragraphs:[],labels:{browseMore:'Explore more destinations'}},
  };
  if (type === 'blog_post') return {
    title:source.title, summary:source.excerpt || source.meta_description || '',
    content:{title:source.title,excerpt:source.excerpt || '',content:source.content || source.body || ''},
  };
  if (type === 'communication_template') return {
    title:source.name, summary:source.subject || '',
    content:{name:source.name,subject:source.subject || '',body_text:source.body_text || '',
      variables:source.variables || {},channel:source.channel,template_key:source.template_key},
  };
  return {
    title:source.title || source.name || 'Explore the Red Sea',
    summary:source.heroSubtitle || source.description || source.excerpt || '',
    content:{heroHeadline:source.heroHeadline || source.title || '',
      heroSubtitle:source.heroSubtitle || source.description || '',sections:source.sections || [],paragraphs:source.paragraphs || [],
      labels:{browseMore:'Explore more',bookNow:'Book now'}},
  };
}
function translatedPayload(type: string, source: AnyRecord, draft: AnyRecord): AnyRecord {
  if (type === 'ui_catalog') return { content:draft.content };
  if (type === 'tour') {
    const content = draft.content || {};
    return {
      title:draft.title, summary:draft.summary,
      content:{
        title:content.title,description:content.description,durationLabel:content.durationLabel,
        highlights:content.highlights,
        itinerary:mergeRows(source.itinerary || [],content.itinerary || [],['time','title','description'],'tour itinerary ' + draft.entity_key),
        included:mergeRows(source.included || [],content.included || [],['item'],'tour inclusions ' + draft.entity_key),
        excluded:mergeRows(source.excluded || [],content.excluded || [],['item'],'tour exclusions ' + draft.entity_key),
        faqs:mergeRows(source.faqs || [],content.faqs || [],['question','answer','section'],'tour FAQs ' + draft.entity_key),
        pickupInfo:content.pickupInfo,cancellationPolicy:content.cancellationPolicy,ageRestrictions:content.ageRestrictions,labels:content.labels,
      },
    };
  }
  if (type === 'destination') return {title:draft.title,summary:draft.summary,content:draft.content};
  if (type === 'blog_post') return {title:draft.title,summary:draft.summary,content:draft.content};
  if (type === 'communication_template') return {
    title:draft.title,summary:draft.summary,
    content:{name:draft.content.name,subject:draft.content.subject,body_text:draft.content.body_text,
      variables:source.variables || {},channel:source.channel,template_key:source.template_key},
  };
  return {title:draft.title,summary:draft.summary,content:draft.content};
}
async function main() {
  const [sourcePath, outputPath = './translations/pl/polish-import-bundle.json'] = process.argv.slice(2);
  if (!sourcePath) throw new Error('Usage: npm run translations:assemble-pl -- ./translation-source.json [./output.json]');
  const sourceBundle = JSON.parse(await readFile(sourcePath, 'utf8'));
  const draftBundle = JSON.parse(await readFile('./translations/pl/all-content.review-draft.json', 'utf8'));
  if (sourceBundle?.schema_version !== 1 || !Array.isArray(sourceBundle.records)) throw new Error('Unsupported authoritative source bundle.');
  if (draftBundle?.locale !== 'pl' || !Array.isArray(draftBundle.records)) throw new Error('Polish review bundle is missing or malformed.');
  const sources = new Map(sourceBundle.records.map((record: AnyRecord) => [record.entity_type + ':' + record.entity_key, record]));
  const output: AnyRecord[] = [];
  const slugs = new Set<string>();
  let skippedUnavailableSources = 0;
  const mismatches: string[] = [];
  for (const draft of draftBundle.records as AnyRecord[]) {
    const sourceRecord: AnyRecord | undefined = sources.get(draft.entity_type + ':' + draft.entity_key);
    if (!sourceRecord) {
      skippedUnavailableSources++;
      console.warn('Preserved but skipped unpublished or removed source draft: ' + draft.entity_type + ':' + draft.entity_key);
      continue;
    }
    if (!/^[a-f0-9]{64}$/i.test(sourceRecord.source_checksum || '')) {
      throw new Error('Current source record has no valid checksum: ' + draft.entity_type + ':' + draft.entity_key);
    }
    const expected = expectedPayload(draft.entity_type, sourceRecord.source);
    let payload: AnyRecord;
    try {
      payload = translatedPayload(draft.entity_type, sourceRecord.source, draft);
    } catch (error) {
      mismatches.push(String(error));
      continue;
    }
    if (expected.title !== undefined && !translationStructureMatches(expected.title, payload.title)) {
      mismatches.push('Title structure/token mismatch: ' + draft.entity_type + ':' + draft.entity_key);
    }
    if (expected.summary !== undefined && !translationStructureMatches(expected.summary, payload.summary)) {
      mismatches.push('Summary structure/token mismatch: ' + draft.entity_type + ':' + draft.entity_key);
    }
    if (!(draft.entity_type === 'ui_catalog' ? uiCatalogStructureMatches(expected.content, payload.content) : translationStructureMatches(expected.content, payload.content))) {
      if (draft.entity_type === 'ui_catalog' && isObject(expected.content) && isObject(payload.content)) {
        const sourceKeys = Object.keys(expected.content).sort();
        const translatedKeys = Object.keys(payload.content).sort();
        const missingKeys = sourceKeys.filter((key) => !Object.prototype.hasOwnProperty.call(payload.content, key));
        const extraKeys = translatedKeys.filter((key) => !Object.prototype.hasOwnProperty.call(expected.content, key));
        throw new Error('UI catalogue structure mismatch: ' + draft.entity_key + '; missing keys (' + missingKeys.length + '): ' + missingKeys.join(', ') + '; extra keys (' + extraKeys.length + '): ' + extraKeys.join(', '));
      }
      mismatches.push(...collectStructureMismatches(expected.content, payload.content, draft.entity_type + ':' + draft.entity_key + '.content').map((detail) => 'Content structure/token mismatch: ' + detail));
    }
    const slug = normalizedSlug(draft.translated_slug, draft.entity_key);
    if (slugs.has(slug)) throw new Error('Duplicate Polish slug: ' + slug);
    slugs.add(slug);
    output.push({
      entity_type:draft.entity_type, entity_key:draft.entity_key, locale:'pl',
      translated_slug:slug, title:draft.title || null, summary:draft.summary || null,
      seo_title:draft.seo_title || null, seo_description:draft.seo_description || null,
      content:payload.content, source_checksum:sourceRecord.source_checksum,
    });
  }
  if (mismatches.length) throw new Error('Translation source/draft mismatches:\n' + mismatches.join('\n'));
  const sourceKeys = new Set(sourceBundle.records.map((record: AnyRecord) => record.entity_type + ':' + record.entity_key));
  const draftKeys = new Set(draftBundle.records.map((record: AnyRecord) => record.entity_type + ':' + record.entity_key));
  const missing = [...sourceKeys].filter((key) => !draftKeys.has(key));
  const unexpected = [...draftKeys].filter((key) => !sourceKeys.has(key));
  if (missing.length) throw new Error('Coverage mismatch. Current published source records are missing translations: ' + missing.join(', '));
  if (unexpected.length) console.warn('Drafts for unpublished or removed source records were preserved and excluded from this import: ' + unexpected.join(', '));
  await writeFile(outputPath, JSON.stringify({ schema_version:1, generated_at:new Date().toISOString(), locales:['pl'], records:output }, null, 2) + '\n');
  console.log('Assembled ' + output.length + ' Polish draft records with current source checksums; skipped ' + skippedUnavailableSources + ' unpublished or removed source drafts. Output: ' + outputPath + '. No database records were changed or published.');
}
await main();
