# Approved test-booking cleanup

The user explicitly confirmed that all bookings were test records and authorized clearing them. The December 3, 2026 production audit found 17 bookings, including one additional pending test booking created after the prior 16-booking snapshot.

## Scope

The one-time SQL file `cleanup-approved-test-bookings.sql` targets only the 17 booking UUIDs captured during the December 3 audit. It does not use a broad `DELETE FROM bookings` statement, so bookings created after the audit are not included.

## Required sequence

1. Review and deploy the related schema migrations through the normal PR/release process.
2. Take a fresh managed Supabase backup immediately before cleanup.
3. Re-check that all 17 listed UUIDs still exist and still correspond to the approved test bookings.
4. Run the SQL script manually in a privileged SQL session. It starts a transaction and aborts unless all 17 explicit UUIDs are present.
5. The script backs up each booking and every direct `booking_id` child/reference row into the private table `private.booking_test_cleanup_backup_20261203` before deleting anything.
6. It explicitly deletes RESTRICT children (`booking_lifecycle_events`, `invoices`, `refund_records`, and `payment_transactions`), then deletes only the listed bookings. CASCADE and SET NULL dependents follow their declared foreign-key behavior.
7. Verify the targeted UUIDs are gone and review backup row counts. Retain the private backup until the user confirms the cleanup is complete and the normal retention policy permits removal.

This file is an operational script, **not a migration**. Do not add it to automatic deployment. It has not been executed; no production bookings have been deleted.

## Latest pre-cleanup revalidation (December 3, 2026)

The explicit 17-ID target list still matches all 17 production bookings. All 17 have the expected test-only statuses (`14 cancelled`, `3 pending`) and `pay_at_pickup`; there are no bookings outside the approved target list at this audit point.

The script will back up the 17 booking rows and 143 direct dependent rows found at this revalidation:

| Direct dependent table | Rows |
|---|---:|
| `booking_extras` | 12 |
| `booking_lifecycle_events` | 20 |
| `booking_passengers` | 39 |
| `communication_messages` | 39 |
| `crm_activities` | 27 |
| `invoices` | 2 |
| `payment_transactions` | 3 |
| `support_tickets` | 1 |
| Other direct FK child tables | 0 |

The four RESTRICT child tables are explicitly deleted after backup. CASCADE rows are deleted by their FK action. SET NULL rows are retained with their booking reference cleared, preserving their operational/audit history. The script recomputes and verifies the child count at execution time, so this table is an audit snapshot, not a hardcoded cleanup assumption.

The cleanup has still not been executed. Re-run the exact-ID and status checks immediately before execution, take a fresh managed backup, and retain the private SQL backup table.
