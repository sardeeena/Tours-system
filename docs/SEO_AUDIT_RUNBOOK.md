# Production SEO audit runbook

The production audit runs from GitHub Actions after the release marker in `public/robots.txt` is visible, and every Monday at 04:17 UTC.

## What it checks

The Node-based crawler starts from every sitemap declared in `robots.txt`, follows sitemap indexes, and discovers additional same-site HTML links from crawled pages. It is capped at 110 pages to cover the current sitemap and the additional public URLs observed in the earlier OpenSEO crawl.

For each crawlable page it records:
- HTTP status and same-site redirect hops
- HTML title and meta description
- canonical URL and robots/noindex directives, including `X-Robots-Tag`
- language and hreflang values/targets
- H1 count
- JSON-LD presence and JSON parse errors
- internal links and sitemap pages that appear orphaned
- images missing an `alt` attribute
- duplicate titles, descriptions and canonical targets

The report is saved as `lighthouse-reports/seo-audit-report.json` and `lighthouse-reports/seo-audit-report.md`. Lighthouse mobile/desktop reports for the homepage, terms page and a representative excursion are uploaded in the same artifact.

## Crawl safety

- The crawler identifies itself as `AwesomeAdventureSiteAudit/1.0`.
- It honors robots.txt allow/disallow rules and applies at least a ten-second delay between page requests.
- It follows same-site redirects only, with a maximum of five hops.
- A 403 or 429 stops the crawl immediately. It does not retry around edge protection, impersonate a browser, use cookies, or bypass access controls.
- A blocked crawl produces a partial report and skips Lighthouse; it is not reported as a performance score.
- Critical HTTP, canonical, title and indexability issues fail the audit so they are visible in CI.

## Release marker

When a server/SEO release needs an immediate post-deployment audit, update the comment marker in `public/robots.txt` and the matching expected marker in `.github/workflows/lighthouse-production.yml`. The workflow waits for the production copy of that marker before crawling. The weekly scheduled audit checks the currently deployed production site.

## Interpretation

This crawler audits the URLs exposed through the site's sitemap and internal links; it does not prove that Google has indexed them. Use Google Search Console for indexing and real-user Core Web Vitals. Lighthouse results are lab measurements and should be compared across equivalent runs and devices. A blocked crawl is an access result, not an SEO failure score.


## Production remediation addendum — 29 November 2026

Crawler output is a diagnostic signal, not a substitute for Google Search Console indexing evidence or field Core Web Vitals. Track crawl status, canonical selection, robots directives, hreflang reciprocity, structured-data validity, internal-link discovery and performance separately. Do not weaken rate limits or access controls to accommodate a crawler returning 429. Investigate wrong canonicals and noindex directives at the page/template level, and preserve accurate last-modified dates rather than manufacturing freshness.


## Indexing and performance evidence addendum — 29 November 2026

The 29 November Search Console inspection batch covered all 50 published blog posts and all 28 published excursion pages. The majority of duplicate-canonical decisions and discovered-not-indexed states are based on Google crawls dated 12–15 November, while every inspected blog post and published tour has a database updated_at later than those crawls (19–28 November). Preserve this as a stale-index snapshot and recheck after Google recrawls; do not force sitemap lastmod values to today's date. Blog and tour sitemap entries already use their real updated_at values. The static-page lastmod gap is addressed separately in draft PR #313.

The latest OpenSEO crawl budget was 50 pages per run and left additional URLs unvisited (73 from the excursions start and 66 from the blog start). Intermittent 429 responses occurred for /privacy and one El Gouna excursion URL; successful fetches in other runs show these are not proven persistent page failures. Keep rate limiting intact. Crawler response time is not a Core Web Vitals measurement. Lighthouse returned INSUFFICIENT_CREDITS for all sampled pages, so obtain a valid mobile/desktop Lighthouse or field CrUX measurement before making performance claims.


## Static-page indexing disposition — 29 November 2026

The latest URL inspection batch found /contact, /cancellation-policy, /cookie-policy and four of five published destination pages indexed; /luxor is unknown, and /terms is discovered-not-indexed. Google still reports /about and /privacy as noindex from 12 November crawls, before their current source updates (About 15 November, Privacy 28 November). Current static-page source treats Privacy as indexable and marks /why-us, /marine-safety and /booking-conditions explicitly noindex; keep those three excluded. Draft PR #313 adds source-backed lastmod for static pages and a permanent redirect from /privacy-policy to /privacy. Reinspect after the next Google crawl rather than changing correct current metadata to match stale GSC observations.


## Release-marker and audit update — 2 December 2026

The production build now stamps both `public/robots.txt` and Vite's `dist/robots.txt` with the exact commit SHA and embeds the same policy in the Express server. Do not manually edit the marker in either file or maintain a separate expected SHA in the workflow; the build is the source of truth. The production availability and browser workflows wait for the exact deployed marker on main. PR availability checks use a separate concurrency lane so a slow main deployment wait cannot block pull-request validation.

The production availability probe identifies itself as `AwesomeAdventureSiteAudit/1.0`. The SEO crawler continues to honor robots rules and at least a ten-second delay, and it stops on 403/429 without bypassing protections. The 2 December full crawl is still running; append its inventory and findings after the workflow artifact is available.

The homepage now emits its single responsive hero image in the initial HTML. Live production browser verification measured mobile LCP 1.824 s and desktop LCP 1.256 s after deployment. This is a lab result, not Google field CrUX data.

See [the 2 December production verification report](./reports/audits/2026-12-02-production-verification.md) for the release marker, performance, migration and database evidence.


## Full production crawl findings — 2 December 2026

The production crawl discovered 96 sitemap URLs and crawled 98 pages. It did not detect a 403/429 edge block. One request to `/blog/prevent-seasickness-red-sea-boat-trip` timed out; the other crawled pages returned HTTP 200. It also reported 21 pages without a raw-HTML inbound link. The cause was confirmed: 51 published blog posts exist, but the server-rendered `/blog` index fetched only 30. PR #345 raises the server-side limit to 100 and adds a single retry for transport timeouts after the published crawl delay. It explicitly does not retry 403/429 responses. After merge and deployment, rerun the crawl and confirm all published posts are linked and the seasickness article returns 200 with a self-canonical.
