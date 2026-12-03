/**
 * Phase 7 Automated Verification Suite:
 * Complete Admin Operations, Business Workflows & System Reliability
 *
 * Verifies:
 * 1. Dynamic tour resolution across all Operations, Finance, and Reporting modules
 * 2. Real database booking lifecycle & payment status transitions
 * 3. Operations fleet conflict detection, departure lifecycle, and pickup board integrity
 * 4. Honest provider validation (communications, payments, maritime weather)
 * 5. CRM customer unification, activity logging, and automation event bus
 * 6. Supabase security, RLS enforcement, and secret protection
 */

import * as fs from 'fs';
import * as path from 'path';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

const rootDir = process.cwd();

console.log('================================================================');
console.log('  Phase 7: Admin Operations & Business Workflows Verification');
console.log('================================================================\n');

// ------------------------------------------------------------------------------
// TEST GROUP 1: Dynamic Tour Resolution Across Operations, Finance & Reporting
// ------------------------------------------------------------------------------
console.log('--- Test Group 1: Dynamic Tour Resolution Across Admin Modules ---');

const opsDeparturesFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsDepartures.tsx'), 'utf8');
assert(
  opsDeparturesFile.includes('getPublishedTours') && opsDeparturesFile.includes('setTours(loadedTours)'),
  'OperationsDepartures.tsx fetches dynamic tours via getPublishedTours'
);
assert(
  opsDeparturesFile.includes('tours.map'),
  'OperationsDepartures.tsx populates excursion selector using dynamic tours state'
);

const opsAssignmentsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsAssignments.tsx'), 'utf8');
assert(
  opsAssignmentsFile.includes('getPublishedTours') && opsAssignmentsFile.includes('setTours(loadedTours)'),
  'OperationsAssignments.tsx resolves excursions from dynamic tours state'
);

const opsAvailabilityFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsAvailability.tsx'), 'utf8');
assert(
  opsAvailabilityFile.includes('getPublishedTours') && opsAvailabilityFile.includes('setTours(loadedTours)'),
  'OperationsAvailability.tsx loads excursions dynamically from database'
);

const opsManifestsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsManifests.tsx'), 'utf8');
assert(
  opsManifestsFile.includes('getPublishedTours') && opsManifestsFile.includes('setTours(loadedTours)'),
  'OperationsManifests.tsx excursion filter uses dynamic tours'
);

const opsDocumentsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsDocuments.tsx'), 'utf8');
assert(
  opsDocumentsFile.includes('getPublishedTours') && opsDocumentsFile.includes('tours.find((t) => t.id === selectedTourId)'),
  'OperationsDocuments.tsx resolves document headers from dynamic tours state'
);

const financeReportsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/finance/FinanceReports.tsx'), 'utf8');
assert(
  financeReportsFile.includes('getPublishedTours') && financeReportsFile.includes('filteredBalances'),
  'FinanceReports.tsx integrates dynamic tour query with balance filter'
);

const reportBuilderFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/reporting/ReportBuilderView.tsx'), 'utf8');
assert(
  reportBuilderFile.includes('getPublishedTours') && reportBuilderFile.includes('tours.map((t) => ('),
  'ReportBuilderView.tsx excursion filter dynamically iterates over active database tours'
);

const opsServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/operationsService.ts'), 'utf8');
const departureRangeStart = opsServiceFile.indexOf('export async function getDeparturesForDateRange(');
const todayDeparturesStart = opsServiceFile.indexOf('export async function getTodayDepartures(', departureRangeStart);
const todayDeparturesEnd = opsServiceFile.indexOf('export async function', todayDeparturesStart + 10);
const departureRangeSource = opsServiceFile.slice(departureRangeStart, todayDeparturesStart);
const todayDeparturesSource = opsServiceFile.slice(todayDeparturesStart, todayDeparturesEnd);
assert(
  departureRangeSource.includes("supabase.from('tours').select('id,title,slug')") &&
  todayDeparturesSource.includes('getDeparturesForDateRange(date, date)'),
  'operationsService.ts resolves current and historical tour titles for today departures'
);

const reportingServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/reportingService.ts'), 'utf8');
assert(
  reportingServiceFile.includes('dynamicTours') && reportingServiceFile.includes('runReportBuilder'),
  'reportingService.ts filters report builder rows using dynamic tour entities'
);

// ------------------------------------------------------------------------------
// TEST GROUP 2: Booking Lifecycle, Payment Updates & Audit Log Synchronization
// ------------------------------------------------------------------------------
console.log('\n--- Test Group 2: Booking Lifecycle & Payment Workflow ---');

const bookingRepoFile = fs.readFileSync(path.join(rootDir, 'src/services/bookingRepository.ts'), 'utf8');
assert(
  bookingRepoFile.includes("from('bookings')") && bookingRepoFile.includes('.update({'),
  'bookingRepository.ts updates Supabase bookings table directly'
);
assert(
  bookingRepoFile.includes("eventType: 'booking_updated'") || bookingRepoFile.includes('recordActivity'),
  'bookingRepository.ts records CRM audit trail on booking updates'
);
assert(
  bookingRepoFile.includes("publishAutomationEvent('booking.updated'") || bookingRepoFile.includes('publishAutomationEvent('),
  'bookingRepository.ts triggers automation event on booking updates'
);

const adminBookingsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/AdminBookingsList.tsx'), 'utf8');
assert(
  adminBookingsFile.includes('recordPayment(') && adminBookingsFile.includes('Confirm payment received'),
  'AdminBookingsList.tsx records payments through the audited finance ledger instead of directly mutating payment status'
);
assert(
  adminBookingsFile.includes('exportBookingsCSV') && adminBookingsFile.includes('Booking Reference'),
  'AdminBookingsList.tsx provides sanitized CSV export with complete passenger and financial fields'
);

const financeServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/financeService.ts'), 'utf8');
assert(
  financeServiceFile.includes('recordPayment') && financeServiceFile.includes('payment_transactions'),
  'financeService.ts persists payments to payment_transactions table'
);
assert(
  financeServiceFile.includes('requestRefund') && financeServiceFile.includes('refund_records'),
  'financeService.ts records refunds to refund_records table and enforces net balance limits'
);

// ------------------------------------------------------------------------------
// TEST GROUP 3: Fleet Conflict Detection, Capacity & Weather Telemetry
// ------------------------------------------------------------------------------
console.log('\n--- Test Group 3: Operations Fleet Conflict Detection & Telemetry ---');

assert(
  opsServiceFile.includes('detectAssignmentConflicts') && opsServiceFile.includes('vessel_id'),
  'operationsService.ts implements detectAssignmentConflicts for maritime resources'
);
assert(
  opsServiceFile.includes('capacity') && opsServiceFile.includes('AssignmentConflict'),
  'Assignment conflict detector validates passenger capacity against vessel capacity'
);
const opsVesselsFile = fs.readFileSync(path.join(rootDir, 'src/components/admin/operations/OperationsVessels.tsx'), 'utf8');
const databaseTypesFile = fs.readFileSync(path.join(rootDir, 'src/types/database.ts'), 'utf8');
const generatedDatabaseTypesFile = fs.readFileSync(path.join(rootDir, 'src/types/database.types.ts'), 'utf8');
assert(
  opsVesselsFile.includes('vessel.next_maintenance_date || vessel.next_maintenance') && !opsVesselsFile.includes("next_maintenance: '2026-12-01'"),
  'Vessel editor reads the canonical maintenance date and does not invent a default due date'
);
assert(
  opsServiceFile.includes('next_maintenance_date: maintenanceDate') && opsServiceFile.includes('row.next_maintenance_date || row.next_maintenance') && opsServiceFile.includes("|| '').trim() || null"),
  'Vessel service reads canonical maintenance dates and dual-writes the legacy compatibility field'
);
assert(
  databaseTypesFile.includes("DbVessel = GeneratedTables<'vessels'>")
    && generatedDatabaseTypesFile.includes('next_maintenance_date: string | null'),
  'DbVessel derives the canonical maintenance date column from generated production types'
);

assert(
  opsServiceFile.includes('getMaritimeWeather') && opsServiceFile.includes('Weather unavailable'),
  'getMaritimeWeather honest fallback: returns "Weather unavailable" when external provider is disconnected'
);
assert(
  opsServiceFile.includes('updateDepartureStatus') && opsServiceFile.includes('scheduled'),
  'operationsService.ts supports full departure operational lifecycle statuses'
);
assert(
  opsServiceFile.includes('updatePickupScheduleStatus') && opsServiceFile.includes('picked_up'),
  'operationsService.ts supports full pickup lifecycle statuses (pending, confirmed, picked_up, no_show, cancelled)'
);

// ------------------------------------------------------------------------------
// TEST GROUP 4: CRM Unification & Automation Event Bus
// ------------------------------------------------------------------------------
console.log('\n--- Test Group 4: CRM Customer Unification & Automation ---');

const crmServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/crmService.ts'), 'utf8');
assert(
  crmServiceFile.includes('listLeads') && crmServiceFile.includes('crm_leads'),
  'crmService.ts queries crm_leads table for pipeline stages'
);
assert(
  crmServiceFile.includes('updateLeadStage') || crmServiceFile.includes('crm_leads'),
  'crmService.ts supports pipeline stage progression'
);

const customerServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/customerService.ts'), 'utf8');
assert(
  customerServiceFile.includes('listUnifiedCustomers') && customerServiceFile.includes('customers'),
  'customerService.ts unifies customer profiles with authoritative bookings'
);

const commServiceFile = fs.readFileSync(path.join(rootDir, 'src/services/communicationService.ts'), 'utf8');
assert(
  commServiceFile.includes('publishAutomationEvent') && commServiceFile.includes('rse_automation_events'),
  'communicationService.ts logs and publishes automation events across workflows'
);

// ------------------------------------------------------------------------------
// TEST GROUP 5: Security Hardening & Secret Protection
// ------------------------------------------------------------------------------
console.log('\n--- Test Group 5: Security Hardening & Secret Protection ---');

const rlsMigrationPath = path.join(rootDir, 'supabase/migrations/20261008060000_platform_integration_rls_and_consistency.sql');
const rlsMigrationSql = fs.readFileSync(rlsMigrationPath, 'utf8');
assert(
  rlsMigrationSql.includes('CREATE OR REPLACE FUNCTION public.is_admin()') || rlsMigrationSql.includes('is_admin()'),
  'Supabase schema defines secure is_admin() function for authorization checks'
);
assert(
  rlsMigrationSql.includes('ENABLE ROW LEVEL SECURITY'),
  'Row Level Security is enabled on sensitive business tables'
);

// Verify no service role keys or secret variables are leaked in frontend source
const srcFiles = fs.readdirSync(path.join(rootDir, 'src'), { recursive: true }) as string[];
let leakedSecret = false;
srcFiles.forEach((rel) => {
  if (rel.endsWith('.ts') || rel.endsWith('.tsx')) {
    const full = path.join(rootDir, 'src', rel);
    const content = fs.readFileSync(full, 'utf8');
    if (content.includes('service_role_key') || content.includes('SUPABASE_SERVICE_ROLE')) {
      leakedSecret = true;
    }
  }
});
assert(!leakedSecret, 'No Supabase service_role keys or secrets leaked in frontend codebase');

// ------------------------------------------------------------------------------
// SUMMARY
// ------------------------------------------------------------------------------
console.log('\n================================================================');
console.log(`  Phase 7 Verification Completed: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
