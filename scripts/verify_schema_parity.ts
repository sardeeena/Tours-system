import fs from 'node:fs';
import path from 'node:path';

/**
 * Schema authority guard.
 *
 * The historical root-level SQL snapshots are known to be stale. They must
 * never be treated as deployable schema or compared as if they were current.
 * The ordered Supabase migration chain is the only deployable source of truth.
 * Live column/RPC/policy parity is verified by the Supabase CI integration job.
 */
function runParityCheck() {
  const root = process.cwd();
  const migrationsDir = path.join(root, 'supabase/migrations');
  const migrationFiles = fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.sql')).sort();
  if (migrationFiles.length === 0) throw new Error('No Supabase migrations found.');

  const versions = migrationFiles.map((file) => file.split('_', 1)[0]);
  const invalid = migrationFiles.filter((file) => !/^\d{14}_[a-z0-9_]+\.sql$/i.test(file));
  if (invalid.length) throw new Error('Invalid migration filenames: ' + invalid.join(', '));
  const duplicates = versions.filter((version, index) => versions.indexOf(version) !== index);
  if (duplicates.length) throw new Error('Duplicate migration versions: ' + [...new Set(duplicates)].join(', '));

  const archivalFiles = [
    'complete_schema.sql',
    'supabase/schema.sql',
    'supabase_complete_schema.sql',
  ];
  for (const relativePath of archivalFiles) {
    const filePath = path.join(root, relativePath);
    if (!fs.existsSync(filePath)) throw new Error('Expected retained historical schema snapshot missing: ' + relativePath);
    const content = fs.readFileSync(filePath, 'utf8').slice(0, 1000);
    if (!content.includes('ARCHIVAL') || !content.includes('supabase/migrations/')) {
      throw new Error(relativePath + ' must be clearly marked archival and point to the migration source of truth.');
    }
  }

  const authorityDoc = fs.readFileSync(path.join(root, 'docs/database-schema-authority.md'), 'utf8');
  if (!authorityDoc.includes('migration history is authoritative') || !authorityDoc.includes('not safe substitutes')) {
    throw new Error('Database schema authority documentation is missing or incomplete.');
  }

  const adminSettings = fs.readFileSync(path.join(root, 'src/components/admin/AdminSettings.tsx'), 'utf8');
  if (adminSettings.includes('complete_schema.sql?raw')
      || adminSettings.includes('supabase/schema.sql?raw')
      || adminSettings.includes('supabase_complete_schema.sql?raw')
      || adminSettings.includes('Copy Master Schema & Seed SQL')) {
    throw new Error('Admin Settings must not bundle or offer archival SQL snapshots to browser users.');
  }
  if (!adminSettings.includes('Single-file fresh-install schema')
      || !adminSettings.includes('It is not available yet')
      || !adminSettings.includes('16 core operational tables')) {
    throw new Error('Admin Settings must clearly distinguish the core table health sample from the future verified fresh-install schema.');
  }

  const sharedSupabaseClient = fs.readFileSync(path.join(root, 'src/services/supabaseClient.ts'), 'utf8');
  if (!/const createSafeClient = \(\): SupabaseClient<Database>/.test(sharedSupabaseClient)
      || !/export let supabase: SupabaseClient<Database> = createSafeClient\(\)/.test(sharedSupabaseClient)) {
    throw new Error('The shared Supabase client must retain the generated Database generic at its exported boundary.');
  }

  const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  if (!/import type \{ Database \} from '\.\/src\/types\/database\.types'/.test(serverSource)
      || !serverSource.includes('SupabaseClient<Database>')
      || !serverSource.includes('createClient<Database>(')) {
    throw new Error('Every server-side Supabase client must use the generated Database generic.');
  }

  const couponService = fs.readFileSync(path.join(root, 'src/services/couponService.ts'), 'utf8');
  const couponAdmin = fs.readFileSync(path.join(root, 'src/components/admin/AdminCouponsList.tsx'), 'utf8');
  if (!couponService.includes('usage_limit') || !couponService.includes('times_used')
      || /max_redemptions|times_redeemed/.test(couponService + couponAdmin)) {
    throw new Error('Coupon code must use the production usage_limit/times_used columns only.');
  }

  const generatedTypes = fs.readFileSync(path.join(root, 'src/types/database.types.ts'), 'utf8');
  if (!generatedTypes.includes('export type Database =')) {
    throw new Error('Generated Supabase Database types are missing.');
  }
  const tableSection = generatedTypes.match(/Tables:\s*\{([\s\S]*?)\n\s*\}\n\s*Views:/);
  if (!tableSection) throw new Error('Generated Supabase public table types could not be parsed.');
  const typedTables = tableSection[1].match(/^\s{6}[a-z0-9_]+:\s*\{/gm) || [];
  if (typedTables.length !== 77) {
    throw new Error('Generated public table type inventory changed (' + typedTables.length + '); regenerate from the active project and review the schema change.');
  }
  for (const required of ['bookings', 'exclusive_trips', 'exclusive_departures', 'exclusive_reservations', 'media_assets', 'support_tickets']) {
    if (!new RegExp('^\\s{6}' + required + ':\\s*\\{', 'm').test(tableSection[1])) {
      throw new Error('Generated Database types are missing required production table: ' + required);
    }
  }

  console.log('Schema authority checks passed.');
  console.log('Migration history: ' + migrationFiles.length + ' ordered files, unique versions.');
  console.log('Historical SQL snapshots: retained and explicitly marked archival.');
  console.log('Local migration replay and RLS integration: verified by the Supabase CI job.');
  console.log('Production live-schema comparison: requires a fresh approved inventory after migration deployment.');
}

runParityCheck();
