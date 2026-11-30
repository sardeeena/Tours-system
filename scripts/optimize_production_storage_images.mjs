import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const EXPECTED_PROJECT_REF = 'uvtbtpxtrrmaublrztgv';
export const BUCKET = 'tour-media';
export const WIDTHS = [800, 1600];
export const REFERENCE_WIDTH = 1600;
const PUBLIC_OBJECT_PREFIX = '/storage/v1/object/public/' + BUCKET + '/';

export function parsePublicObjectPath(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = new URL(value);
    const index = parsed.pathname.indexOf(PUBLIC_OBJECT_PREFIX);
    if (index < 0) return null;
    return decodeURIComponent(parsed.pathname.slice(index + PUBLIC_OBJECT_PREFIX.length));
  } catch {
    return null;
  }
}

export function optimizedObjectPath(sourcePath, width) {
  const withoutExtension = sourcePath.replace(/\.[^.\/]+$/, '');
  return 'optimized/' + width + '/' + withoutExtension + '.webp';
}

export function rewriteJsonImageUrls(value, resolveUrl) {
  if (typeof value === 'string') return resolveUrl(value) || value;
  if (Array.isArray(value)) return value.map((entry) => rewriteJsonImageUrls(entry, resolveUrl));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, rewriteJsonImageUrls(entry, resolveUrl)]));
  }
  return value;
}

function getServiceRoleKey(rawKey) {
  if (!rawKey) throw new Error('SUPABASE_SECRET_KEY is required; no production asset changes were made.');
  if (rawKey.startsWith('sb_secret_')) return rawKey;
  const parts = rawKey.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      if (payload.role === 'service_role') return rawKey;
    } catch {}
  }
  throw new Error('The configured Supabase key is not a service-role/secret key. No production asset changes were made.');
}

async function listBucketObjects(storage, folder = '') {
  const bucket = storage.from(BUCKET);
  const files = [];
  let offset = 0;
  while (true) {
    const { data, error } = await bucket.list(folder, {
      limit: 1000,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    });
    if (error) throw new Error('Unable to list Storage folder ' + (folder || '/') + ': ' + error.message);
    const entries = data || [];
    for (const entry of entries) {
      const itemPath = folder ? folder + '/' + entry.name : entry.name;
      if (entry.id) {
        if (!itemPath.startsWith('optimized/')) files.push({ path: itemPath, metadata: entry.metadata || {} });
      } else {
        const nested = await listBucketObjects(storage, itemPath);
        files.push(...nested);
      }
    }
    if (entries.length < 1000) break;
    offset += entries.length;
  }
  return files;
}

function getPublicUrl(storage, objectPath) {
  return storage.from(BUCKET).getPublicUrl(objectPath).data.publicUrl;
}

async function readAndOptimize(storage, source) {
  const { data, error } = await storage.from(BUCKET).download(source.path);
  if (error || !data) throw new Error('Unable to download ' + source.path + ': ' + (error?.message || 'empty response'));
  const input = Buffer.from(await data.arrayBuffer());
  let metadata;
  try {
    metadata = await sharp(input, { failOn: 'error', limitInputPixels: 100000000 }).metadata();
  } catch (error) {
    if (String(error?.message || error).toLowerCase().includes('pixel limit')) {
      return { skipped: true, reason: 'image exceeds the 100-megapixel safety limit', sourceBytes: input.length };
    }
    throw new Error('Unable to inspect production image ' + source.path + ': ' + (error?.message || error));
  }
  if (!metadata.width || !metadata.height || metadata.width < 800 || (metadata.pages && metadata.pages > 1)) {
    return { skipped: true, reason: 'unsupported dimensions or animated image', sourceBytes: input.length };
  }
  if (metadata.format === 'svg' || metadata.format === 'gif') {
    return { skipped: true, reason: 'vector or animated format', sourceBytes: input.length };
  }

  const variants = {};
  for (const width of WIDTHS) {
    const output = await sharp(input, { failOn: 'error', limitInputPixels: 100000000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 5, smartSubsample: true })
      .toBuffer();
    variants[width] = {
      path: optimizedObjectPath(source.path, width),
      publicUrl: null,
      buffer: output,
      bytes: output.length,
    };
  }
  return {
    skipped: false,
    sourceBytes: input.length,
    width: metadata.width,
    height: metadata.height,
    format: metadata.format,
    variants,
  };
}

async function verifyPublicImage(url) {
  const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('Optimized Storage URL did not return HTTP 2xx: ' + response.status + ' ' + url);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('image/webp')) {
    throw new Error('Optimized Storage object has unexpected content type ' + contentType + ': ' + url);
  }
}

function resolveMappedUrl(value, mapping) {
  const sourcePath = parsePublicObjectPath(value);
  return sourcePath ? mapping.get(sourcePath)?.urls[REFERENCE_WIDTH] || null : null;
}

function rewriteEmbeddedStorageUrls(value, mapping) {
  if (typeof value !== 'string' || !value.includes(PUBLIC_OBJECT_PREFIX)) return value;
  let next = value;
  for (const entry of mapping.values()) {
    if (entry.sourceUrl && entry.urls[REFERENCE_WIDTH]) next = next.replaceAll(entry.sourceUrl, entry.urls[REFERENCE_WIDTH]);
  }
  return next;
}

async function updateRows(supabase, table, primaryKey, columns, mapping) {
  const selectColumns = [primaryKey, ...columns].join(',');
  const { data, error } = await supabase.from(table).select(selectColumns);
  if (error) throw new Error('Unable to read image references from ' + table + ': ' + error.message);
  let changed = 0;
  for (const row of data || []) {
    const patch = {};
    if (table === 'media_assets' && row.bucket_name !== BUCKET) continue;
    for (const column of columns) {
      const value = row[column];
      if (typeof value === 'string' && value) {
        const replacement = resolveMappedUrl(value, mapping) || rewriteEmbeddedStorageUrls(value, mapping);
        if (replacement !== value) patch[column] = replacement;
      } else if (Array.isArray(value) || (value && typeof value === 'object')) {
        const nextValue = rewriteJsonImageUrls(value, (candidate) => resolveMappedUrl(candidate, mapping));
        if (JSON.stringify(nextValue) !== JSON.stringify(value)) patch[column] = nextValue;
      }
    }
    if (table === 'media_assets' && typeof row.storage_path === 'string') {
      const replacement = mapping.get(row.storage_path);
      if (replacement) {
        patch.storage_path = replacement.paths[REFERENCE_WIDTH];
        patch.file_size_bytes = replacement.bytes[REFERENCE_WIDTH];
        patch.mime_type = 'image/webp';
      }
    }
    if (table === 'tour_images' && typeof row.storage_path === 'string') {
      const replacement = mapping.get(row.storage_path);
      if (replacement) patch.storage_path = replacement.paths[REFERENCE_WIDTH];
    }
    if (Object.keys(patch).length === 0) continue;
    const result = await supabase.from(table).update(patch).eq(primaryKey, row[primaryKey]);
    if (result.error) throw new Error('Unable to update ' + table + '.' + primaryKey + ': ' + result.error.message);
    changed += 1;
  }
  return changed;
}

async function updateSiteSettings(supabase, mapping) {
  const { data, error } = await supabase.from('site_settings').select('key,value');
  if (error) throw new Error('Unable to read site_settings image references: ' + error.message);
  const resolveUrl = (value) => {
    const sourcePath = parsePublicObjectPath(value);
    return sourcePath ? mapping.get(sourcePath)?.urls[REFERENCE_WIDTH] || null : null;
  };
  let changed = 0;
  for (const row of data || []) {
    const nextValue = rewriteJsonImageUrls(row.value, resolveUrl);
    if (JSON.stringify(nextValue) === JSON.stringify(row.value)) continue;
    const result = await supabase.from('site_settings').update({ value: nextValue }).eq('key', row.key);
    if (result.error) throw new Error('Unable to update site_settings image reference: ' + result.error.message);
    changed += 1;
  }
  return changed;
}

export async function runOptimization({ apply = false, env = process.env } = {}) {
  const supabaseUrl = env.SUPABASE_URL || '';
  let hostname = '';
  try { hostname = new URL(supabaseUrl).hostname; } catch {}
  if (hostname !== EXPECTED_PROJECT_REF + '.supabase.co') {
    throw new Error('Refusing to run: SUPABASE_URL must point only to AwesomeAdventure (' + EXPECTED_PROJECT_REF + ').');
  }
  if (env.NODE_ENV !== 'production') {
    throw new Error('Refusing to run outside NODE_ENV=production. This is a production-only asset task.');
  }
  const serviceKey = getServiceRoleKey(env.SUPABASE_SECRET_KEY);
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const storage = supabase.storage;
  const objects = await listBucketObjects(storage);
  const mapping = new Map();
  const report = {
    project_ref: EXPECTED_PROJECT_REF,
    bucket: BUCKET,
    reference_width: REFERENCE_WIDTH,
    mode: apply ? 'apply' : 'dry-run',
    created_at: new Date().toISOString(),
    source_objects: objects.length,
    optimized_objects: 0,
    skipped_objects: 0,
    original_bytes: 0,
    optimized_800_bytes: 0,
    optimized_1600_bytes: 0,
    objects: [],
  };

  for (const object of objects) {
    const mimeType = String(object.metadata.mimetype || object.metadata.contentType || '');
    if (!mimeType.startsWith('image/')) continue;
    const optimized = await readAndOptimize(storage, object);
    if (optimized.skipped) {
      report.skipped_objects += 1;
      report.objects.push({ path: object.path, skipped: optimized.reason, source_bytes: optimized.sourceBytes });
      continue;
    }

    report.original_bytes += optimized.sourceBytes;
    const entry = { paths: {}, urls: {}, bytes: {} };
    for (const width of WIDTHS) {
      const variant = optimized.variants[width];
      entry.paths[width] = variant.path;
      entry.urls[width] = getPublicUrl(storage, variant.path);
      entry.bytes[width] = variant.bytes;
      if (apply) {
        const { error } = await storage.from(BUCKET).upload(variant.path, variant.buffer, {
          contentType: 'image/webp',
          cacheControl: '31536000',
          upsert: true,
        });
        if (error) throw new Error('Unable to upload optimized image ' + variant.path + ': ' + error.message);
      }
    }
    entry.sourceUrl = getPublicUrl(storage, object.path);
    mapping.set(object.path, entry);
    report.optimized_objects += 1;
    report.optimized_800_bytes += optimized.variants[800].bytes;
    report.optimized_1600_bytes += optimized.variants[1600].bytes;
    report.objects.push({
      path: object.path,
      width: optimized.width,
      height: optimized.height,
      source_format: optimized.format,
      source_bytes: optimized.sourceBytes,
      variants: {
        '800': { path: entry.paths[800], bytes: entry.bytes[800] },
        '1600': { path: entry.paths[1600], bytes: entry.bytes[1600] },
      },
    });
  }

  if (apply) {
    for (const entry of mapping.values()) {
      await verifyPublicImage(entry.urls[800]);
      await verifyPublicImage(entry.urls[1600]);
    }
    const updates = {};
    updates.media_assets = await updateRows(supabase, 'media_assets', 'id', ['public_url', 'storage_path', 'file_size_bytes', 'mime_type', 'bucket_name'], mapping);
    updates.tour_images = await updateRows(supabase, 'tour_images', 'id', ['image_url', 'storage_path'], mapping);
    updates.categories = await updateRows(supabase, 'categories', 'id', ['image'], mapping);
    updates.destinations = await updateRows(supabase, 'destinations', 'id', ['main_image', 'gallery'], mapping);
    updates.blog_posts = await updateRows(supabase, 'blog_posts', 'id', ['cover_image_url', 'content'], mapping);
    updates.seo_metadata = await updateRows(supabase, 'seo_metadata', 'id', ['og_image', 'social_image', 'structured_data'], mapping);
    updates.tour_extras = await updateRows(supabase, 'tour_extras', 'id', ['image_url'], mapping);
    updates.site_settings = await updateSiteSettings(supabase, mapping);
    report.updated_rows = updates;
  }

  const optimizedSavings = report.original_bytes - report.optimized_800_bytes;
  report.estimated_800_savings_bytes = optimizedSavings;
  report.estimated_800_savings_percent = report.original_bytes > 0
    ? Number(((report.original_bytes - report.optimized_800_bytes) / report.original_bytes * 100).toFixed(1))
    : 0;
  report.estimated_1600_savings_percent = report.original_bytes > 0
    ? Number(((report.original_bytes - report.optimized_1600_bytes) / report.original_bytes * 100).toFixed(1))
    : 0;
  await mkdir('artifacts', { recursive: true });
  await writeFile(path.resolve('artifacts/production-image-optimization.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({
    mode: report.mode,
    project_ref: report.project_ref,
    bucket: report.bucket,
    source_objects: report.source_objects,
    optimized_objects: report.optimized_objects,
    skipped_objects: report.skipped_objects,
    original_mb: Number((report.original_bytes / 1024 / 1024).toFixed(2)),
    optimized_800_mb: Number((report.optimized_800_bytes / 1024 / 1024).toFixed(2)),
    reference_width: report.reference_width,
    optimized_reference_mb: Number((report.optimized_1600_bytes / 1024 / 1024).toFixed(2)),
    estimated_800_savings_percent: report.estimated_800_savings_percent,
    estimated_1600_savings_percent: report.estimated_1600_savings_percent,
    updated_rows: report.updated_rows || 'not changed (dry-run)',
    report: 'artifacts/production-image-optimization.json',
  }, null, 2));
  return report;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath && import.meta.url === pathToFileURL(invokedPath).href) {
  const apply = process.argv.includes('--apply');
  runOptimization({ apply }).catch((error) => {
    console.error('[Production image optimization] ' + (error?.stack || error));
    process.exitCode = 1;
  });
}
