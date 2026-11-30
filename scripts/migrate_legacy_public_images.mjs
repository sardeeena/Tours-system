import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

export const LEGACY_HOST = 'cyifhjqqvtiguitrziqs.supabase.co';
export const BUCKET = 'tour-media';
export const TARGET_URL = 'https://uvtbtpxtrrmaublrztgv.supabase.co';
export const WIDTHS = [800, 1600];
const PREFIX = '/storage/v1/object/public/' + BUCKET + '/';
const MAX_PIXELS = 100000000;

export function parseLegacyUrl(value) {
  const url = new URL(value);
  if (url.hostname !== LEGACY_HOST || !url.pathname.startsWith(PREFIX)) {
    throw new Error('Refusing non-allowlisted legacy public image URL: ' + value);
  }
  const sourcePath = decodeURIComponent(url.pathname.slice(PREFIX.length));
  if (!sourcePath || sourcePath.split('/').includes('..')) throw new Error('Invalid legacy image path');
  return sourcePath;
}

export function migratedSourcePath(sourcePath) {
  return 'migrated/legacy-project/' + sourcePath;
}

export function optimizedPath(width, sourcePath) {
  const base = migratedSourcePath(sourcePath).replace(/\.[^.\/]+$/, '');
  return 'optimized/' + width + '/' + base + '.webp';
}

function publicUrl(storage, objectPath) {
  return storage.from(BUCKET).getPublicUrl(objectPath).data.publicUrl;
}

async function downloadAndPrepare(sourceUrl) {
  const sourcePath = parseLegacyUrl(sourceUrl);
  const response = await fetch(sourceUrl, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error('Legacy public image download failed (' + response.status + '): ' + sourceUrl);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) throw new Error('Legacy URL did not return an image: ' + sourceUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length || buffer.length > 50000000) throw new Error('Unexpected legacy image size: ' + sourceUrl);
  const metadata = await sharp(buffer, { failOn: 'warning', limitInputPixels: MAX_PIXELS }).metadata();
  const sourceCopyPath = migratedSourcePath(sourcePath);
  const result = {
    sourceUrl, sourcePath, sourceCopyPath, sourceBytes: buffer.length,
    contentType, buffer, width: metadata.width || null, height: metadata.height || null,
    format: metadata.format || null, variants: {}, publicUrl: null, skippedReason: null,
  };
  if (!metadata.width || !metadata.height || metadata.width < 800 || metadata.pages > 1 || ['svg', 'gif'].includes(metadata.format)) {
    result.skippedReason = 'already small, vector, animated or unsupported dimensions; source copied without resizing';
    return result;
  }
  for (const width of WIDTHS) {
    const output = await sharp(buffer, { failOn: 'warning', limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 5, smartSubsample: true })
      .toBuffer();
    result.variants[width] = { path: optimizedPath(width, sourcePath), bytes: output.length, buffer: output };
  }
  return result;
}

async function upload(storage, objectPath, buffer, contentType) {
  const { error } = await storage.upload(objectPath, buffer, {
    contentType, cacheControl: '31536000', upsert: true,
  });
  if (error) throw new Error('Upload failed for ' + objectPath + ': ' + error.message);
}

async function verify(url) {
  const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('New AwesomeAdventure image URL verification failed (' + response.status + '): ' + url);
}

async function main() {
  if (process.env.NODE_ENV !== 'production') throw new Error('Production-only guard: NODE_ENV must be production');
  if (process.env.SUPABASE_URL !== TARGET_URL) throw new Error('Refusing to run against any project except AwesomeAdventure');
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Missing Supabase server secret');
  const apply = process.argv.includes('--apply');
  const supabase = createClient(TARGET_URL, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const [categoryResult, extraResult] = await Promise.all([
    supabase.from('categories').select('id,image').like('image', '%' + LEGACY_HOST + '%'),
    supabase.from('tour_extras').select('id,image_url').like('image_url', '%' + LEGACY_HOST + '%'),
  ]);
  if (categoryResult.error) throw categoryResult.error;
  if (extraResult.error) throw extraResult.error;
  const references = [
    ...(categoryResult.data || []).map(row => ({ table: 'categories', id: row.id, column: 'image', url: row.image })),
    ...(extraResult.data || []).map(row => ({ table: 'tour_extras', id: row.id, column: 'image_url', url: row.image_url })),
  ];
  const uniqueUrls = [...new Set(references.map(row => row.url))];
  const prepared = [];
  for (const url of uniqueUrls) prepared.push(await downloadAndPrepare(url));

  const storage = supabase.storage.from(BUCKET);
  const byUrl = new Map();
  let updatedRows = { categories: 0, tour_extras: 0 };
  if (apply) {
    for (const item of prepared) {
      await upload(storage, item.sourceCopyPath, item.buffer, item.contentType);
      for (const width of WIDTHS) {
        const variant = item.variants[width];
        if (variant) await upload(storage, variant.path, variant.buffer, 'image/webp');
      }
    }
    for (const item of prepared) {
      if (item.variants[1600]) {
        item.publicUrl = publicUrl(storage, item.variants[1600].path);
        await verify(item.publicUrl);
        await verify(publicUrl(storage, item.variants[800].path));
      } else {
        item.publicUrl = publicUrl(storage, item.sourceCopyPath);
        await verify(item.publicUrl);
      }
      byUrl.set(item.sourceUrl, item.publicUrl);
    }
    for (const ref of references) {
      const { error } = await supabase.from(ref.table).update({ [ref.column]: byUrl.get(ref.url) }).eq('id', ref.id);
      if (error) throw new Error('Reference update failed for ' + ref.table + '/' + ref.id + ': ' + error.message);
      updatedRows[ref.table] += 1;
    }
  } else {
    for (const item of prepared) {
      item.publicUrl = item.variants[1600]
        ? publicUrl(storage, item.variants[1600].path)
        : publicUrl(storage, item.sourceCopyPath);
    }
  }

  const report = {
    mode: apply ? 'apply' : 'dry-run',
    target_project: 'uvtbtpxtrrmaublrztgv',
    source_project_access: 'public HTTP GET only; no source project credentials or writes',
    legacy_host: LEGACY_HOST,
    references_found: references.length,
    unique_source_images: prepared.length,
    original_bytes: prepared.reduce((sum, item) => sum + item.sourceBytes, 0),
    optimized_800_bytes: prepared.reduce((sum, item) => sum + (item.variants[800]?.bytes || 0), 0),
    optimized_1600_bytes: prepared.reduce((sum, item) => sum + (item.variants[1600]?.bytes || 0), 0),
    objects: prepared.map(item => ({
      source_url: item.sourceUrl, source_path: item.sourcePath, source_bytes: item.sourceBytes,
      width: item.width, height: item.height, format: item.format, skipped_reason: item.skippedReason,
      source_copy_path: item.sourceCopyPath, public_url: item.publicUrl,
      variants: Object.fromEntries(WIDTHS.filter(width => item.variants[width]).map(width => [width, {
        path: item.variants[width].path, bytes: item.variants[width].bytes,
      }])),
    })),
    updated_rows: updatedRows,
  };
  fs.mkdirSync('artifacts', { recursive: true });
  fs.writeFileSync('artifacts/legacy-public-image-migration.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
