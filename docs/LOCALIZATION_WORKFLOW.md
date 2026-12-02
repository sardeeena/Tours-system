# Multilingual content workflow (fixed eight-locale rollout)

## Safety and publication policy

- The approved release scope is English (`en`) plus exactly eight managed locales: German (`de`), French (`fr`), Italian (`it`), Arabic (`ar`), Russian (`ru`), Spanish (`es`), Polish (`pl`) and Dutch (`nl`). The application registry and locale routing now match this set, and a forward Supabase migration updates the booking customer-locale guard to the same allowlist while preserving historical booking values. Arabic is configured RTL. These changes are still in the review PR and are not deployed to production. Public content and complete private customer journeys remain unavailable for a locale until every required record, communication template and private UI message is translated, reviewed, published and current. The staff admin interface remains English-only.
- Never translate or alter source prices, currency, pickup times/locations, age limits, safety instructions, inclusions, exclusions, cancellation terms, payment rules, licensing claims, or medical/emergency guidance by assumption. Keep these values faithful to the source and flag ambiguous text for a human.
- Machine-generated translations are drafts only. A human reviewer must check language quality, operational accuracy, SEO metadata, slugs, and all structured fields before using the existing Super Admin + AAL2 publish workflow.
- Publishing remains gated by the server's current SHA-256 source checksum. A changed source invalidates the draft for publication.

## Generate the eight non-English languages from the protected admin workspace

After this PR's locale registry and booking-locale migration have passed CI and are deployed with the existing server-side `GEMINI_API_KEY` configured, a Super Admin with verified MFA (AAL2) can open **Admin → Translation workspace**. Work one locale at a time: generate or prepare the selected locale, review it, assemble it against a fresh source export, validate it, and only then begin the next locale. The protected generation workspace now derives its eight-language list from the corrected managed-locale registry. The workflow processes published tours (including itinerary, highlights, inclusions, exclusions and FAQs), destinations, published blog posts, published CMS pages, the homepage, all English communication templates, and every English UI message. It runs in bounded batches with a rate-limit delay and displays per-language progress. It can be safely retried: current-checksum drafts and reviewed/published records are preserved, while missing or stale draft records are regenerated only after the live source checksum is rechecked. Existing review bundle files are editorial candidates, not proof of current source checksums or approval.

Every generated record is saved as `draft` with reviewer and publication timestamps unset. The public site, language selector, sitemap and booking locale support do not treat a draft as live. A human reviewer must check factual and operational details, SEO, slugs, and message placeholders. Communication-template publication verifies every original `{{placeholder}}` token and only then synchronizes the reviewed template into the locale-specific customer communication table. Meta/WhatsApp template translations still require approval in Meta Business Manager; the system deliberately keeps WhatsApp sends on currently approved language codes until that external approval exists.

## Export the authoritative source bundle

Run with a server-only Supabase secret in the environment:

```sh
npm run translations:export -- ./translation-source.json
```

The export contains the exact source records used by the translation workspace: published tours and their full related itinerary/highlights/inclusions/exclusions/FAQs rows, published destinations, currently published blog posts, English communication templates (including inactive templates still present in the source catalogue), the homepage, published CMS pages, fallback static pages, and the complete public plus private UI catalogue. It includes source checksums. Treat the export as confidential operational content; do not commit it to the repository.

For pre-merge CI on this PR, the read-only export projects the exact tour-source corrections in the pending source-remediation migration (removing the identified `New Stop` placeholder, correcting the truncated safari highlight and unanswered Orange Bay FAQ, setting the confirmed horse-riding age note, and blanking only the explicitly invalid `00`/`00:00` itinerary times) before calculating checksums. This validates against the intended post-migration source state without writing to production. After the migration is applied, generate a fresh export from the live database before any draft import or publication; never reuse the pre-merge projected checksum as a substitute for a fresh post-migration export.

## Translation bundle format

German review-draft candidates are stored under `translations/de/` and cover 28 tours, 5 destinations, 8 category labels, 51 published blog posts, 10 static pages, 18 communication templates and 1,202 UI messages. French also has a full draft at the same source counts. Dutch has now been reconciled to the same current source counts: 28 tours, 5 destinations, 8 categories, 51 blog posts, 10 static pages, 18 communication templates and 1,202 UI messages. Italian currently has 5 destination drafts, 8 category labels and 18 communication templates, and its UI catalogue now matches all 1,202 current messages; the 28 tour, 51 blog-post and 10 static-page translations are still missing. Polish still has stale coverage: 28 tours, 50 blogs, 7 destinations, 10 static pages, 18 templates and 1,178 UI messages, against the current source of 5 destinations, 51 blogs and 1,202 UI messages. Arabic, Russian and Spanish currently have only partial homepage/core-UI drafts. All bundles are editorial drafts, not live database records, and must be reconciled against a fresh source export before import. Once a locale's source records have been translated, assemble an importable bundle against a fresh source export:

```sh
npm run translations:assemble-fr -- ./translation-source.json ./translation-drafts-fr.json
```

The assembler requires exact coverage of the live source bundle, attaches current SHA-256 checksums, preserves the original IDs and metadata in nested tour rows, and rejects mismatched arrays, placeholders, URLs, email addresses, phone numbers, numeric facts and duplicate slugs. Category records are editorial review inputs; because the production translation table does not support a separate `category` entity, the assembler validates their names, descriptions and accessible labels against `site-ui` keys (`category.<slug>.name`, `.description`, `.aria`) and imports them through the checksum-bound UI catalogue. It does not write to the database. The resulting file can be checked with the dry-run import command below. Do not omit structured arrays or operational fields.

## Validate and import drafts

```sh
npm run translations:import -- ./translation-drafts.json
npm run translations:import -- ./translation-drafts.json --apply
```

The default is a dry run. `--apply` upserts only `draft` rows, never marks them reviewed or published, and refuses to overwrite an existing reviewed/published translation. Use a separate export after source edits; the import command intentionally does not trust old source checksums for publication—the public resolver and publishing API re-check the live source.

## Review and launch

1. Review every draft in the Super Admin Translation workspace with MFA/AAL2.
2. Verify terminology, translated slug uniqueness, canonical URLs, SEO title/description, and JSON structured content.
3. Manually verify all safety/operational details against the English source.
4. Submit for review, then publish only after approval.
5. Confirm the locale appears in the public language selector only after the complete UI catalog is published.
6. Test localized SSR, canonical/hreflang, sitemap, booking/checkout, account/login, support, booking confirmation, and email/WhatsApp fallback on mobile, tablet and desktop before marketing any locale. On first visit, browser-language routing must select only a fully published locale; explicit locale URLs take priority, saved manual choices persist, and English is the fallback. The staff admin interface remains English-only. Private customer journeys use the reviewed UI catalogue; the staff admin interface stays English-only. WhatsApp uses a per-locale mapping only after the exact Meta template language is approved and configured.

No migration or production write is run by this workflow automatically.
\n\n## Automatic first-visit language selection\n\nThe first public visit is matched against the browser's ordered language preferences after the server has returned its complete published-locale allowlist. Region variants (for example `es-ES` and `pl-PL`) map to the approved base language. A manually selected language is saved when storage is available. Explicit locale-prefixed URLs always take priority. There is no IP-based language inference. If a locale is not fully published, the visitor stays on or falls back to English rather than seeing mixed or incomplete content.\n

## Production remediation addendum — 29 November 2026

This workflow is the governing publication gate for managed translations. Before release, compare the current source catalogue against each language's review bundle and published database records; confirm every required key, plural form, interpolation and private customer journey is covered. A passing key-count test is necessary but not sufficient: a qualified human must review language quality and operator-sensitive facts. Keep draft bundles unpublished until approval and test language-prefixed routes, canonical/hreflang, metadata and booking flows.


## Live publication-state addendum — 29 November 2026

The German, French and Dutch repository bundles have complete draft coverage for the current published source counts: 28 tours, 5 destinations, 8 categories represented through the UI catalogue, 51 blog posts, 10 static pages, 18 communication templates and 1,202 UI messages. Italian is partial; Polish has stale coverage; Arabic, Russian and Spanish have only partial homepage/core-UI drafts. All remain unpublished. The current PR adds the exact eight-locale routing/registry and a forward booking-locale allowlist migration, but these changes have not been deployed. Do not expose a locale-prefixed page as translated until all public content, private customer UI, communication templates, SEO metadata and slugs have been reviewed, assembled against current source checksums, published and tested.

## German review status and source blockers

The German review drafts now include the full five related tour datasets for every published tour: itinerary, highlights, inclusions, exclusions and FAQs. Their per-tour array counts were compared with the current production source and match for all 28 tours. The 51 translated blog-post IDs also match the current published/scheduled source set exactly. The German coverage test checks record counts, category-to-UI mapping, placeholder preservation, static-page section coverage, canonical slugs and tour sub-content arrays.

Do not publish any locale until these source-content items are verified:

- The Cairo day-trip placeholder stop ("New Stop" / "Brief description of activity") is removed by the new forward migration. The translated placeholder row is also removed from the German and French review drafts.
- The truncated desert-safari highlight is corrected to "Safety briefing and quad-bike instructions"; German and French drafts contain the complete meaning.
- Seventeen itinerary rows across five tours had placeholder times (`00` or `00:00`). The new migration clears these values rather than inventing schedules. Exact timings remain unpublished until the operator confirms them; the Luxor West Bank tour's six itinerary times and the Valley of the Kings tour's nine times are intentionally blank.
- The horse-riding tour now states the supplier's minimum age of 4, that infants are not permitted, and that child pricing is listed for ages 6–11. The price for ages 4–5 remains unconfirmed and must be checked with the supplier before accepting a booking in that age range.
- The Orange Bay entrance-fee FAQ now clearly says the current listing does not confirm whether the fee is included and directs customers to contact the team before booking. Obtain the supplier's current fee/inclusion answer before replacing this neutral wording with a definite promise.
- The current production record for the Valley of the Kings full-day tour has pickup enabled and a consistent per-tour cancellation policy; the earlier report of a pickup/cancellation conflict was stale and is withdrawn.
- The online-only PWA requirement is reflected in the English, German, Italian, Dutch and Polish install-subtitle copy; it no longer promises offline access to vouchers or bookings.

The repository German and French bundles remain review-only. A read-only production audit found 20 pre-existing translation rows: 10 German tour drafts and 10 French tour drafts, all with source checksums; none are published. No translation rows were written or imported during this work. The latest PR head has active CI, security, Playwright and production-browser workflows; do not treat the PR as green until the current head completes every required check.

## French review status

French has now been reconciled to the current production source: 28 tours with all five related sub-content arrays, 5 current destinations, 51 blog posts, 10 static pages, 18 communication templates and a 1,202-key UI catalogue (1,097 private messages, 81 core UI messages and 24 category keys). The missing pyramids article was translated in full, the two no-longer-published destinations were removed, and the French blog content uses the structured title/excerpt/body shape.

The French tour sub-content array counts match the current production records. Pickup and cancellation fields are present in both the draft record and localized content object; generic pickup claims were made conditional on confirmation during booking. French review notes carry the same source-data blockers listed above. French remains a review draft and has not been written to production.


## Dutch review status — 30 November 2026

The Dutch review bundle has been reconciled to the current source catalogue: 28 tours, 5 destinations, 8 categories represented through the UI catalogue, 51 blog posts, 10 static pages, 18 communication templates and 1,202 UI messages (1,097 private messages, 81 core UI messages and 24 category keys). The missing Egyptian pyramids article has been translated in full, the two destinations no longer present in the published source were removed, and the Dutch category labels, descriptions and accessible names were added. The bundle remains an unpublished review draft and still requires fresh source-checksum assembly and the normal publication review.

## Current localization inventory — 2 December 2026

This is a fresh repository/database reconciliation. Older rollout notes are retained as dated history.

- Approved non-English rollout remains German (`de`), French (`fr`), Italian (`it`), Arabic (`ar`), Russian (`ru`), Spanish (`es`), Polish (`pl`) and Dutch (`nl`).
- Repository contains full-coverage review-draft bundles for German (28 tours, 5 destinations, 8 categories, 51 blog posts, 10 static pages, 18 communication templates and 1,202 UI messages) and French, Dutch and Polish (113 source records each: 28 tours, 51 blogs, 5 destinations, 10 static pages, 18 communication templates and 1,202 UI messages).
- Italian currently has five partial bundles (tours, destinations, templates, static pages and core UI/home); blog/private-UI coverage is not complete. Arabic, Russian and Spanish currently have only core UI/home drafts.
- The production `content_translations` table currently contains 20 rows only: 10 German and 10 French tour drafts. All 20 are unreviewed and unpublished; there are zero published translation rows. Repository bundles and production records are therefore not synchronized.
- Full draft coverage is not the same as completed translation. Human language review, operational fact checking, SEO slug/metadata review, current source-checksum assembly and Super Admin/AAL2 publication are still required. Do not activate a locale merely because its JSON bundle exists.
- Continue one locale at a time, starting with German as previously agreed. Manually review and correct source-faithful copy; do not use automatic translation generation or publish machine-generated drafts without explicit human review. Preserve all prices, pickup facts, safety rules, age limits, cancellation terms and legal claims exactly.
- Latest unrelated PR CI runs skipped the translation-bundle checks because no translation files changed. Run the translation validation suite on a translation-focused PR before any import/publication.
