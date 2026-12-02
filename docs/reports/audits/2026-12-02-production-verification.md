# Production verification report — 2 December 2026

**Scope:** Awesome Adventure Tours only  
**Website:** https://awesomeadventure.tours  
**Repository:** https://github.com/sardeeena/Tours-system  
**Production Supabase project:** `uvtbtpxtrrmaublrztgv`

This report records verified results from the 2 December 2026 remediation and production deployment. It does not authorize production data mutations or replace Google Search Console URL Inspection.

## Release and deployment

- PR [#343](https://github.com/sardeeena/Tours-system/pull/343) merged as `07e2934bdc21d74b5757ed2fa22355c12266aa72`. It stamps both `public/robots.txt` and `dist/robots.txt` with the exact release commit and embeds the same policy in the Express server. The availability workflow uses a transparent site-audit user agent and a separate PR concurrency lane.
- PR [#344](https://github.com/sardeeena/Tours-system/pull/344) merged as `64812a3f1c48b887b34156a863cdd4ee2164764f`. It server-renders the single responsive homepage hero in the initial HTML and reserves header/search space before React mounts.
- Hostinger deployment `01a23718-a371-7104-aadb-b1639933e471` completed for commit `64812a3f1c48b887b34156a863cdd4ee2164764f`. Build, publish and Node application restart succeeded.
- Production `/robots.txt` exposed the exact deployed commit marker. Production availability, homepage, legal/SEO discovery endpoints, application liveness and database readiness all passed.
- SSL, HTTPS redirect, CDN and server-side cache remained enabled. No DNS, CDN, server-cache or database setting was changed by these PRs.

## Production browser and performance verification

The live desktop/mobile Playwright journey passed after deployment. It verified the homepage, excursion detail, Luxor booking route, selected-tour context and guest review form. It did not submit a live booking or review, so no production reservation or customer record was created.

| Metric | Desktop | Mobile (simulated 3G) |
|---|---:|---:|
| Time to first byte | 46.6 ms | 183.5 ms |
| DOMContentLoaded | 236 ms | 3.44 s |
| Largest contentful paint | 1.256 s | 1.824 s |
| Cumulative layout shift | 0.0096 | 0.0747 |
| Hero image transfer | 113,334 bytes | 32,224 bytes |
| Failed image requests | 0 | 0 |

Mobile LCP is below the 2.5-second release threshold and improved from approximately 3.86 seconds before the server-rendered hero. Mobile CLS is below the 0.1 threshold; continue monitoring it because it is closer to the limit than the desktop result.

The hero remains one responsive image. The interactive React search module remains in place; the initial HTML reserves its space while the client bundle loads.

## CI, booking and review safety

- TypeScript and production build checks passed.
- Clean Supabase migration replay and RLS tests passed.
- Guest-review HTTP submission/persistence integration test passed against the isolated CI Supabase stack.
- Booking-capacity concurrency tests passed.
- No migration was included in PR #343 or #344, and no production migration was applied by these PRs.
- The production booking journey opened the real Luxor booking flow and confirmed the selected tour. It did not submit a booking because that would create a real production reservation.

## Production database baseline

Read-only verification on 2 December 2026 found:

- Production migration ledger: **189 applied versions**, latest `20261202010000`.
- Repository migration files on `main`: **189**. The counts and latest version match.
- Supabase project checks completed for security, performance and health.
- Current findings:
  - Leaked-password protection is disabled (security warning; owner/plan-level action).
  - `public.booking_lifecycle_events` has RLS enabled and no policies; its only non-owner table grant is `SELECT` to `service_role`. This is consistent with server-only access and is not a public access gap.
  - 119 unused-index advisories are informational. The read-only index review found no exact duplicate non-unique indexes. Do not drop indexes based only on `idx_scan = 0`; retain primary, unique, constraint-backed and foreign-key-supporting indexes. The 119 non-unique, non-constraint indexes total about 1.9 MB.
- Postgres error logs excluding the MCP diagnostic queries showed zero application errors in the last 24 hours.
- A single burst of 46 invalid-API-key 401 responses occurred at 22:48 UTC on 1 December. There were zero such responses in the last hour at the time of inspection. The affected key value was not inspected or exposed; monitor for recurrence and verify Hostinger environment-variable length only if it returns.

## SEO and indexing disposition

- Production availability confirms `robots.txt` and the sitemap are reachable.
- The server's current canonical is built from the requested canonical route path. The two published Luxor destination tours are index-eligible under the current two-tour rule. The first Luxor tour has no stored canonical override; the private West Bank tour's stored canonical points to itself. Their descriptions are distinct from the Hula Hula tour.
- The historical Google Search Console report that selected Hula Hula as canonical still requires a fresh Google URL Inspection after recrawl. The connected Search Console reporting source provides search-performance data, not the URL Inspection verdict; do not change valid self-canonicals without fresh evidence.
- The production Lighthouse/SEO crawl discovered 96 sitemap URLs and crawled 98 pages (including two additional internal pages). It found no 403/429 edge block. 97 pages returned HTTP 200; one request to `/blog/prevent-seasickness-red-sea-boat-trip` timed out once. It reported 21 raw-HTML internal-link warnings: the database has 51 published posts, but the server-rendered `/blog` index was limited to 30, leaving 21 posts without a raw-HTML link from that index.
- PR [#345](https://github.com/sardeeena/Tours-system/pull/345) is open to raise the server-rendered index limit to 100, retry one transient network timeout after the published crawl delay, and verify the seasickness article plus Luxor self-canonicals after deployment. It does not retry 403/429 responses or bypass edge protection. The recrawl is pending merge/deployment.
- A 403/429 must stop the crawler. Do not bypass edge protection or weaken general rate limits to accommodate a crawler.

## Remaining owner / verification actions

1. Run Google Search Console URL Inspection for:
   - `/excursions/from-hurghada-luxor-day-trip-karnak-temple-valley-of-the-kings`
   - `/excursions/luxor-west-bank-private-tour-kings-queens-hatshepsut-temple-with-lunch`
   - `/destinations/luxor`
   - `/blog/prevent-seasickness-red-sea-boat-trip`
2. Merge and deploy PR #345 only after all checks pass, then rerun the production SEO crawl and confirm the 21 orphan-link warnings are gone and the seasickness article returns 200 with a self-canonical.
3. Do not create a live booking or guest review merely for testing. Use isolated CI data or obtain explicit owner approval for a controlled production test.
4. Review unused-index candidates individually against query workload and foreign-key use; no index was dropped.
5. Enable leaked-password protection only when the owner confirms the applicable Supabase plan and setting.
6. Update the SEO crawl section after the current production Lighthouse/SEO workflow uploads its report.

## Change safety

No production customer, booking, payment, invoice, review, availability, pickup or user records were changed during this verification. No production database migration was applied. Historical audit reports remain historical snapshots; this report is the current dated evidence.
