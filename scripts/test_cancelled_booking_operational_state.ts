import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261203000000_normalize_cancelled_booking_operations.sql', import.meta.url), 'utf8');
assert.match(migration, /CREATE OR REPLACE FUNCTION private\.normalize_cancelled_booking_operational_state\(\)/);
assert.match(migration, /SET search_path = ''/);
assert.match(migration, /NEW\.status = 'cancelled'[\s\S]*?NEW\.operational_status := 'Cancelled'[\s\S]*?NEW\.pickup_status := 'Cancelled'/,
  'A transition to cancelled must remove the booking from active operations and pickup queues.');
assert.match(migration, /BEFORE UPDATE OF status ON public\.bookings/,
  'Normalization must happen before the cancellation update is persisted.');
assert.match(migration, /WHERE status = 'cancelled'[\s\S]*?operational_status IS DISTINCT FROM 'Cancelled'[\s\S]*?pickup_status IS DISTINCT FROM 'Cancelled'/,
  'Deployment must repair existing cancelled rows without touching active bookings.');

console.log('Cancelled booking operational-state migration contract passed.');
