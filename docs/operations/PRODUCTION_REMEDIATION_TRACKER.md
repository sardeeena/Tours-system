# Production remediation tracker — Awesome Adventure Tours

**Scope:** `sardeeena/Tours-system`, `awesomeadventure.tours`, Supabase project `uvtbtpxtrrmaublrztgv` only.  
**Baseline:** read-only production audit performed 17 November 2026.  
**Rule:** This tracker is not permission to fabricate business facts, credentials, schedules, invoices, or customer data. Production records must be preserved.

## Production migration note

- The database migration ledger confirms `20261117120000_link_departures_to_booking_capacity` is already recorded as applied to the Awesome Adventure Tours Supabase project. No migration-apply operation was executed in this remediation session, so the source/time of its application is unverified.
- That migration added nullable `departure_id` links and booking triggers. A live read-only check found **zero linked bookings and zero linked availability rows**; no existing reservations or availability counts were changed by the linkage.
- The applied version exposes only a private RPC. The forward-only migration `20261117170000_departure_capacity_hardening.sql` adds the public authenticated RPC used by the application, reconciles existing booking counts, blocks past/started departures and enforces vessel maintenance checks.
- Do not rewrite or roll back the applied migration. Apply the forward migration through the normal release process before deploying the application code that calls the public RPC.

## Implemented in this pull request

- [x] Replace unsupported homepage trust claims about owning boats/transfers, universal guide credentials, universal free pickup, guaranteed 100% weather/cancellation refunds, and guaranteed multilingual WhatsApp support with qualified, tour-specific wording.
- [x] Prevent the AI concierge from presenting its legacy static catalogue as live/verified inventory.
- [x] Fail safely when the AI service is unavailable: no invented excursion cards, prices, availability, inclusions, pickup promises, or payment methods.
- [x] Add the omitted admin authorization, abuse-prevention, password-recovery, destination, phase, schema-parity, and analytics-boundary test scripts to CI. Rewrote the legacy `test:admin` script as isolated role/error tests with no Supabase reads or writes, eliminating its prior unsafe dummy-identifier mutations.
- [x] Correct current project identity and secret-handling instructions in active operator documentation.
- [x] Replace obsolete Kemet Spirit catalogue-seed and 33-table Supabase setup instructions with current Awesome Adventure Tours project-scoped guidance.
- [x] Retain historical audit/phase reports as records; do not rewrite applied migration history.

## Latest production verification — 17 November 2026

- Hostinger deployed commit `c7fb2605f6bbb6f73b283a7ce425c8a92b0f3b4f`; `/api/health` returned `ok` and `/api/health/ready` returned `ready` with database `ok`.
- Production currently has 25 published tours, 672 availability rows, zero departures, zero operational assignments, and zero pickup schedules. Six guides and four vessels are active; all guide license fields are populated, all active vessels have positive capacity and non-expired safety inspection dates.
- One future booking (20 November 2026) has no departure, guide, vessel or pickup time assignment. One past booking (16 November 2026) remains pending. These require operator review; no records were changed.
- Four bookings and their payment ledger rows were inspected. The completed bookings are paid; the pending 16 November booking is also ledger-paid; the 20 November booking is confirmed with payment pending. Draft invoices remain drafts and are not promoted or treated as tax invoices.
- The translation API currently advertises no public locales (`locales: []`), and `content_translations` has zero rows. The bulk translation generator is already implemented but Hostinger has no `GEMINI_API_KEY`; no locale is activated until complete translations are human-reviewed and published.
- Security Advisor currently reports eight RLS-enabled tables without policies; direct `anon` and `authenticated` table grants were absent on those tables, consistent with server-only access. Two `SECURITY DEFINER` RPC warnings were inspected and both functions contain explicit service-role/admin authorization checks. Leaked-password protection remains disabled and requires owner action in Supabase Auth.
- A production schema mismatch was found: legacy `vessels.next_maintenance` contains a 15 November 2026 date while the newer `next_maintenance_date` column is NULL. The current departure RPC checks only the newer column. This PR adds a forward-only backfill and updates the fleet editor to dual-write both fields so the overdue date is not silently bypassed again.

## P0 — Operational booking integrity (requires implementation and operator data)

- [x] Implement departure-centric multi-slot availability: each `departures` row is an independently bookable slot; the one-row-per-tour/date `tour_availability` record is now a daily summary of slot capacity and passenger counts. New bookings must select a confirmed `departure_id`; ambiguous legacy RPC calls fail closed when multiple slots exist.
- [x] Prepare future departure records from the published `departure_time` values. The existing daily capacity is split evenly across the configured times (remainder allocated to the earliest times), preserving the existing daily total. All generated slots remain `scheduled` and non-bookable pending operator verification. Dates with active legacy bookings are excluded; legacy bookings are never linked, rewritten or deleted.
- [ ] Operator-verify the provisional per-slot capacity allocation, actual start/end times, vessel/guide/driver assignments and maintenance eligibility before confirming any slot for public booking.
- [ ] Confirm the overdue legacy vessel maintenance entry (legacy `next_maintenance` date 2026-11-15) was completed before clearing the canonical `next_maintenance_date`. The production schema currently has this legacy date populated while the canonical field is NULL; the forward-only fix in this PR backfills it and restores the intended fail-closed departure check. Do not clear the date without maintenance evidence.
- [ ] Populate explicit pickup-zone assignments for all tours where pickup is offered. Current fallback behavior can expose every active zone for tours without explicit mappings; remove that broad fallback after data is reconciled.
- [ ] Confirm each pickup surcharge and display it before booking. Five of seven active zones currently carry a supplement.
- [ ] Add operational acceptance checks for guide, vessel, departure time, pickup route, passenger manifest and weather/closure handling.

## P1 — Customer-facing truth, finance and communications

- [ ] Reconcile public claims against the signed supplier agreements and documentary evidence for Egyptian operator licensing, PADI/guide credentials, vessel ownership, crew qualifications, departure frequency and support hours.
- [ ] Keep the public site explicit that excursions may be delivered by independent local suppliers unless the operator confirms a different legal/contractual relationship.
- [ ] Complete legal invoice identity: registered legal name, registered address, tax/registration details and required invoice fields. Finance invoice company details are currently incomplete; do not issue legal invoices until owner data is supplied. Draft previews now carry a clear 'NOT A TAX INVOICE' watermark.
- [ ] Reconcile paid bookings to invoices and create missing invoices through an auditable workflow. Current invoice UI is not a complete issuance workflow.
- [ ] Implement cancellation-to-refund orchestration with idempotency, provider reconciliation, audit events and customer/staff notification. Do not automatically refund bookings without an approved business rule and provider support.
- [ ] Decide whether online payments are required and choose an eligible provider for the business jurisdiction and settlement bank. Stripe/PayPal are not connected; do not expose online payment options until sandbox and production webhooks pass.
- [x] Replace localStorage-backed staff notification authority with a database inbox and SQL scanner over bookings, inquiries, payments, leads, CRM tasks, departures and pickup schedules. A production worker runs the idempotent scan every five minutes; localStorage is development-only.
- [x] Add durable database-generated staff alerts for payment pending/overdue, cancellation requests, departure assignment gaps, pickup confirmations and CRM follow-ups/tasks, with unique deduplication keys and a five-minute server worker.
- [x] Add transactional PGMQ email events for approved booking cancellations and settled payments; the Resend worker now uses the existing English cancellation/payment templates, per-event idempotency keys and payment balance calculation. Refund approval still remains a separate, policy-controlled workflow.
- [ ] Configure and test WhatsApp Cloud API only after Meta credentials, approved templates, consent and opt-out rules are supplied.

## P2 — Catalogue, content, localization and AI

- [x] Rechecked the reported blog detail 404 against the live database using the actual anon role. The post is published and anon RLS returns it; the earlier audit used a misspelled slug (`mohamed` instead of the real `mohammed`). No database or content correction is required for that article.
- [ ] Improve thin blog posts with original, useful, fact-checked content; do not auto-expand articles with generic filler.
- [ ] Add itinerary steps to tours after the operator confirms real sequence and times. Do not invent schedules.
- [ ] Complete destination landing pages only when they have meaningful, accurate excursion inventory and unique content.
- [x] Build the AI concierge's published-catalogue context from the public RLS-scoped Supabase catalogue on every request. Static legacy catalogue is no longer used for recommendations. Date-specific live availability lookup and provider assignment data remain excluded from the chatbot until explicitly queried.
- [ ] Configure `GEMINI_API_KEY` in Hostinger server-side environment only, then test rate limits, safety, usage caps, outage behavior and grounded responses.
- [ ] Publish reviewed translations for the supported locales; static UI dictionaries alone do not mean localized public pages or customer messages are available.
- [ ] Add real review ingestion and moderation. Keep aggregate ratings hidden unless they are backed by genuine published reviews.

## P3 — Security, reliability, QA and documentation

- [ ] Enable Supabase leaked-password protection when the current plan supports it; retain strong password policy, rate limits and MFA until then.
- [ ] Complete verified TOTP MFA for every privileged staff/admin account; the audit found one of two admins without a verified factor.
- [x] Add the missing covering index for `content_translations.reviewed_by`.
- [ ] Review the remaining unused-index advisor notices against query plans and workload. The latest advisor reports 138 unused-index notices; do not drop indexes blindly because the production workload is still small and several may be used after traffic grows.
- [x] Add a database-backed `/api/health/ready` endpoint separate from liveness. It currently checks public catalogue database reachability; provider and queue readiness probes remain to be added.
- [ ] Add browser end-to-end and mobile acceptance tests for registration, booking, payment, cancellation, invoice, admin navigation, translation and support flows.
- [ ] Verify the admin interface visually on real mobile/tablet browsers; code-level responsive behavior is not a substitute for device testing.
- [ ] Continue cleaning active docs of old project references. Keep historical reports clearly marked as historical and never use old seed/bootstrap scripts against production.

## Owner inputs required (do not put secrets in GitHub or chat)

1. **Operations:** confirmed vessel maintenance status, actual departure plan, per-tour vessel/guide rules, pickup-zone eligibility and surcharge approval.
2. **Legal/finance:** exact legal entity and registered address, tax/registration details, invoice requirements, settlement currency and bank/provider eligibility.
3. **Credentials:** Gemini API key, WhatsApp Cloud API token/phone-number ID/app secret/webhook verify token, and any chosen payment provider credentials. Add them only in Hostinger server-side environment.
4. **Business evidence:** current operator licence, supplier agreements, guide/skipper certificates, support hours/languages, and exact weather/cancellation terms.
5. **Content:** approved translations, verified itinerary details, blog subject-matter review and genuine customer review consent.
6. **Ground transport:** actual driver roster, vehicle roster/registration/capacity and an owner-approved process for verifying driver identity. The current schema has no normalized driver/vehicle directory; pickup assignments therefore require explicit operator-entered details and do not treat guides as drivers.

## Release gates

- No database migration that disables current booking inventory may be applied until departure and pickup data is reconciled and tested against a production snapshot.
- No production secrets may be committed or requested in chat.
- No fabricated operational or legal details may be published.
- Merge only after CI, local migration/RLS tests, production build and scoped review pass. Deploy and verify separately; a merged PR is not proof of live production readiness.


## Addendum — 29 November 2026 (PR #312 follow-up)

**Current change scope:** PR #312 adds a root-level React error boundary and expands public-route browser smoke coverage. A recovery-message wording change avoids telling customers that a booking was definitely not submitted; customers are instead told to verify booking status before retrying. French and Dutch review-draft UI catalogues were synchronized with the new source message key, retaining the superseded copy in legacy fields rather than discarding it.

**Latest known verification at this addendum:** the previous PR head failed the TypeScript/build job because the Dutch review-draft UI catalogue retained the old private-message key. The Dutch draft was updated to match the current source key. The next commit's workflows were still running when this note was prepared; do not mark PR #312 green until all required checks for the current head complete successfully.

**Not yet proven by this PR:** full-site functional correctness, real guest review submission on production, end-to-end guest booking and duplicate-submit behavior, mobile performance/Core Web Vitals, Google indexing/canonical resolution, publication-quality translations, and every admin workflow. Continue these as separate evidence-backed remediation items. Do not weaken security or invent business inventory to make a test pass.


## Live catalogue and departure coverage — 29 November 2026

Read-only production verification for Awesome Adventure Tours found 28 published tours, 27 with pickup enabled, and all 27 pickup-enabled tours have at least one active pickup-location mapping. There are 8,925 future daily availability rows across 25 tours, covering 29 November 2026 through 20 November 2027. The 11,067 future confirmed departures all have capacity 100 and use supplier resource-management mode; unassigned internal guides, vessels and drivers are therefore not treated as a defect for these supplier-managed slots.

Three recently published tours have no future availability rows and no confirmed departures: Horse Riding in Hurghada – Sea & Desert Adventure (created 22 November), Luxor West Bank Private Tour: Kings, Queens & Hatshepsut Temple with Lunch (created 28 November), and Valley of the Kings Full-Day Tour in Luxor (created 28 November). The first two have pickup enabled and active mappings; the Valley of the Kings tour has pickup disabled. Do not invent departure times, supplier confirmation or capacity rows. Keep these three products visible only with an honest contact/request path until the operator confirms their schedule and supplier arrangement. This is an open operational blocker, not a reason to fabricate availability.


## Expanded Search Console, crawler and hosting evidence — 29 November 2026

Search Console URL inspection was run for all 50 published blog posts and all 28 published excursion pages, plus the main static public pages. The snapshot reported 9/50 blog posts indexed and 41 marked as duplicate with a different Google-selected canonical; for excursions it reported 13/28 indexed, 6 duplicate-canonical, 7 discovered-not-indexed and 2 unknown to Google. All 50 blog posts were updated between 19 and 28 November, and all 28 published tours between 19 and 28 November. Most Google last-crawl timestamps are 12–15 November, before those updates. Treat these statuses as stale until Google recrawls the current content; do not bulk-delete or rewrite articles based solely on these old canonical selections. The current sitemap already uses database updated_at for blog and tour entries. PR #313 adds truthful lastmod values for core static pages and respects explicit noindex flags.

OpenSEO's latest excursion crawl and blog crawl each reached the 50-page budget, leaving 73 and 66 discovered URLs respectively unvisited. It intermittently received HTTP 429 for the El Gouna quad-safari page and Privacy page; those same pages succeeded in other crawls. Do not weaken rate limiting or security for the audit bot. Observed crawler response times ranged roughly 22–433 ms; these are HTTP fetch timings, not LCP/INP/CLS or field Core Web Vitals. Lighthouse attempts returned INSUFFICIENT_CREDITS, so mobile/desktop performance scores remain unverified. Hostinger runtime logs over the last day show graceful Node.js idle shutdown after approximately 300 seconds and subsequent startup, with no application stack trace or crash evidence. This platform lifecycle may contribute to cold starts, but it does not prove the reported client-side slowness is resolved.

GA4 Admin inspection shows one web stream, three configured key events, zero custom dimensions, and the stream's default URL still set to https://www.awesomeadventure.tours while the canonical website is non-www. GA4 organic reporting for 30 October–26 November has only 6 sessions, 1 active user, and zero key events/transactions; the property was created on 21 November, so this is an immature baseline, not a stable conversion trend. Align the stream default URL with the canonical host and register the documented event-scoped dimensions in GA4 Admin as a separate owner-authorized configuration task.


## Live managed-translation publication audit — 29 November 2026

A read-only production query of public.content_translations found only 10 German draft records and 10 French draft records. Every row is translation_state=draft; none has reviewed_at or published_at. No Dutch, Polish, Italian, Russian, Romanian, Czech, Swedish or Spanish records are currently stored in this table. The repository contains French, Dutch and Polish review bundles, but those files are not equivalent to reviewed/published database translations. The locale publication gate must continue to keep incomplete languages unavailable rather than serving partial journeys or English content under a translated URL.

The code's current approved 11-language scope is English, German, Italian, Romanian, Russian, French, Dutch, Polish, Czech, Swedish and Spanish. Arabic was requested in an earlier localization discussion but is absent from the current approved scope and route allowlist. Resolve that scope conflict explicitly before calling localization complete. Generating the missing language drafts also requires an approved translation provider/budget and human review of operational facts; no machine-generated translation has been published by this audit.


## Asset weight and remaining performance evidence — 29 November 2026

A read-only Storage inventory found 78 objects in the public tour-media bucket totaling 35.55 MiB (average 466.8 KiB, largest 1.85 MiB). The current single homepage hero image is a 478 KiB WebP. Several secondary tour images are 0.9–1.8 MiB WebP files and may contribute to perceived page weight when their cards are rendered. The app already lazy-loads major routes and uses lazy image loading in many cards, and Vite has vendor chunk separation; however, this is not a substitute for a measured browser waterfall. Lighthouse could not run because the connected audit account returned INSUFFICIENT_CREDITS, and no authenticated browser waterfall is available in this session. Do not claim the speed issue is fixed from crawler response times alone. Image re-encoding/resize remains a separate asset task; the previously supplied 69-image archive was deferred and no Storage object was overwritten.

Authenticated admin workflows also remain only partially verified: source-level module/permission tests and unauthenticated route guards run in CI, but a real authenticated admin browser session for all 63 tabs and destructive/financial workflows has not been exercised in this audit. Keep this gap open until a dedicated isolated test-admin fixture or approved staging test account is available; do not use production customer/admin credentials in CI.


## Supabase advisor review — 29 November 2026

The current Supabase advisor snapshot reports no health lints. Security reports one INFO item for public.booking_lifecycle_events (RLS enabled with no policies) and one WARN for leaked-password protection being disabled. The lifecycle table is intentionally service-role-only with no anon/authenticated table policies; keep that restriction. Leaked-password protection remains intentionally disabled under the owner's prior Free-plan decision; do not enable it or upgrade the project without approval. Performance reports 126 unused indexes. Do not bulk-drop them: many are foreign-key, booking, CRM, finance or future operational indexes and low current traffic can leave legitimate indexes unused. Review each index with query plans and table workload before any proposed removal. No database schema, policy, index or auth setting was changed by this advisor review.


## Static-page and destination indexing detail — 29 November 2026

Further URL inspections confirm that /contact, /cancellation-policy, /cookie-policy and four of the five currently published destination pages (Cairo, El Gouna, Hurghada and Sharm el-Sheikh) are indexed. /luxor is currently unknown to Google. /terms is discovered but not indexed. Google still reports old noindex states for /about and /privacy, but its last crawl was 12 November, before the About page's 15 November update and the Privacy Policy's 28 November update; current source marks Privacy indexable and the other fallback legal pages indexable by default. /why-us, /marine-safety and /booking-conditions are explicitly configured seoIndexable=false and should remain out of the sitemap/index. PR #313 supplies real static-page lastmod dates and redirects the former /privacy-policy URL to /privacy. Recheck after Google recrawls; do not change intended noindex pages or fabricate freshness.

 
## Pickup mapping approval blocker — 29 November 2026

The 17 November pickup approval worksheet is stale. Current production has 28 published tours, 27 pickup-enabled tours and active mappings for all 27, but tour_pickup_locations has no approval metadata. Audit logs prove that migration 20261119140000_reconcile_published_tour_pickup_mappings.sql inserted 11 destination-derived mappings on 19 November with no authenticated user context. These are not explicit operator approvals. Other mappings were inserted/replaced by authenticated accounts, but there is still no separate approval record. pickup_locations.is_active only activates a zone globally; it does not approve the zone for a specific tour. One current mapping row exists for Valley of the Kings even though pickup_available=false.

This violates the agreed Option A control unless the operator explicitly confirms each mapping. No production changes were made during this audit. Do not assume or bulk-approve the 27 mappings, and do not delete them without owner direction. A durable fix needs per-tour mapping approval metadata, an admin approval workflow, checkout/API filtering to approved mappings only, and regression tests. Operator decisions for all current tour/zone pairs are required before the release can be certified.

 
## Guest review permission-error verification — 29 November 2026

The current review form submits through POST /api/reviews/submit; guest submissions intentionally omit Authorization. The server validates the payload and inserts with its server-only Supabase client, always setting is_published=false and verified_booking=false. The reviews table has RLS enabled; anonymous users have SELECT only for published reviews and no direct INSERT/UPDATE/DELETE grants. This is the correct security boundary and avoids requiring administrator privileges for guest submissions. A new source-contract test is added to the full CI suite to prevent regression. No live test review was inserted into production, so the final browser-to-server-to-database journey still requires an isolated staging fixture before release acceptance.

 
## Locale-route indexing verification — 29 November 2026

Google Search Console URL inspection was run for /de/excursions, /it/excursions, /ro/excursions, /ru/excursions, /fr/excursions, /nl/excursions, /pl/excursions, /cs/excursions, /sv/excursions, /es/excursions and /ar/excursions. All 11 are currently unknown to Google. This is consistent with the production translation table containing no reviewed or published records and no locale-ready content journeys; it is not evidence that Google has rejected translated content. Keep locale URLs out of the sitemap until each locale has a complete, reviewed and published customer journey. The requested Arabic locale is not in the current 11-language code allowlist, so that scope conflict remains an owner decision.

 
## Blog catalogue uniqueness and depth check — 29 November 2026

A read-only audit of all 50 currently published blog posts found no duplicate title, SEO title or SEO description values. Body length ranges from 357 to 1,087 words (480-word average); none is under 300 words, 42 are 300–499 words and 8 are 500+ words. The current content still uses a consistent editorial structure, but the articles contain topic-specific sections and the current Google duplicate-canonical snapshot predates the 19–28 November content updates. Do not treat the old canonical decisions as proof of current exact duplicate content. Reassess after Google recrawls; if duplicate-canonical states persist, compare actual rendered body similarity and improve the affected pages individually with verified operator facts rather than bulk rewriting.

 
## Retired public wording scan — 29 November 2026

A read-only scan of public catalogue and SEO metadata found two remaining generic uses of the retired phrase: one anchor sentence in the published article When Is the Best Time to Visit Hurghada? and the About page SEO description. No Kemet Spirit or Red Sea Voyages strings were found in those public content tables. The tracked public source files (static pages, footer, SEO config/service and SSR renderer) also contain none of the retired phrases. Draft PR #313 adds a forward-only, narrowly scoped migration to replace the two database strings and update their real updated_at timestamps. It has not been applied to production.

 
## Header Book Now behavior — 29 November 2026

The public header's Book Now button intentionally navigates to /excursions so visitors choose a published tour before entering the booking flow; it does not open a booking form without a selected tour. The App supplied an unused onNavigateBooking callback to Header, so that dead prop was removed. A Playwright regression now clicks Book Now and verifies navigation to the excursions catalogue. This is the intended behavior, not a broken direct-booking link.

 
The same retired-wording scan found zero published customer reviews containing those phrases. The two database matches identified above are the only current public catalogue/SEO records found in the reviewed content tables; user-generated review content is not modified.


## Current production remediation snapshot — 2 December 2026

This addendum is the current operational snapshot. Earlier dated entries are preserved as historical findings and must not be read as the latest state.

### Verified complete
- PR #346 merged as `441aee6838f1d43a498cf42ce6bd3faeb0cffe33`; main-branch production browser journey confirmed Hostinger served that exact commit.
- Main-branch CI, dependency security, production availability, Playwright smoke and the production browser journey for the merged commit passed.
- Latest expanded production browser journey on PR #347 passed 14 tests, including blog index hydration, three Luxor self-canonicals/robots, sitemap membership, Luxor destination-card navigation and core public route rendering. Four mobile/release-only tests were intentionally skipped.
- Latest synthetic performance sample: desktop LCP 316 ms / TTFB 136 ms / CLS 0.0096; mobile LCP 1.84 s / TTFB 188 ms / CLS 0.0747. No failed image responses. Monitor repeated runs and field data; do not extrapolate from one run.
- Hosted migration history contains 189 versions; repository has 189 SQL migration files; latest version is `20261202010000_staff_aal2_enforcement`. CI migration/RLS checks pass.

### Active PRs — not merged
- [PR #347](https://github.com/sardeeena/Tours-system/pull/347): test-only production route/sitemap audit. The production journey passes, but the remaining local Playwright browser-smoke workflow must finish green before merge.
- [PR #348](https://github.com/sardeeena/Tours-system/pull/348): fixes the RST-only guest booking lookup validator. Current AWE references were rejected before reaching the secure lookup RPC. TypeScript/build, migration/RLS and production journey checks pass; Playwright smoke remains pending. No booking records or references were rewritten.

### Confirmed blockers / follow-up
1. Online payments: `pay_online` is accepted by booking creation, but the database initializes payment as pending and there is no payment gateway checkout/session or webhook route. Select a supported merchant gateway and provide its credentials/webhook configuration before claiming Visa/Mastercard/Apple Pay work.
2. Guest booking lookup: merge PR #348 only after every required check passes, then verify the exact deployed main SHA and test a controlled non-customer lookup with a synthetic AWE reference (no real customer data).
3. Google canonical: all three Luxor URLs return 200, self-canonical and `index, follow`; their source content is distinct. Search Console sitemap has 95 submitted URLs, last fetched 30 November with zero errors/warnings. Obtain fresh Google URL Inspection evidence for the selected canonical before altering metadata.
4. Crawler 429: Express limits apply to `/api`, not public HTML. The crawler respects a 10-second delay. Hostinger runtime logs do not expose CDN/WAF decision IDs; get exact response headers/request IDs before changing edge protection.
5. Booking and review acceptance: full guest checkout, payment, confirmation, email and lookup is not yet end-to-end verified. Guest review form opens and the isolated persistence contract test passes; no artificial production review has been submitted.
6. Email: Resend domain/sender are verified. Recent events include deliveries, delays, bounces and suppressions; bounced recipient domains must remain suppressed and should not be blindly retried.
7. Translation: German/French/Dutch/Polish have full-coverage review-draft bundles; none is certified manually reviewed or published. Italian is partial; Arabic/Russian/Spanish only have core UI/home drafts. The production translation table has 20 unreviewed draft rows (10 de, 10 fr), zero published.
8. Supabase indexes: advisor lists 119 unused-index candidates; 306/513 indexes had zero scans since 3 November, representing about 8 MB of 24 MB total index storage. No index was dropped; use query plans and workload evidence first.

No production schema, booking, review, translation or hosting setting was changed in this continuation. Track remaining work in issues #315, #316 and #317.


### Superseding owner decision — 2 December 2026: online gateway intentionally disabled

The owner has explicitly instructed that the payment gateway stays disabled. This supersedes blocker item 1 above that requested a merchant provider and credentials. No online payment gateway is to be implemented or configured; no checkout session, merchant credential, card/wallet claim or payment webhook should be added. Preserve pay-at-hotel-pickup. PR #351 removes misleading card-brand acceptance claims and the ambiguous “Coming Soon” panel, and adds a CI regression test. Treat gateway absence as the intended product state, not a release blocker. The earlier snapshot remains historical and is not deleted.
