# Awesome Adventure Tours documentation

This directory contains operator guides, project reports and release/operations checklists for Awesome Adventure Tours. Older audit and phase reports are historical snapshots; current code, migrations and production evidence take precedence.

## Start here

- [Owner action checklist](./operations/OWNER_ACTION_CHECKLIST.md) — tasks that require the owner's accounts, devices, operational data or decisions.
- [Hostinger deployment guide](./guides/HOSTINGER_DEPLOYMENT_GUIDE.md) — Node.js production deployment.
- [Setup guide](./guides/SETUP_GUIDE.md) — local and environment setup notes.
- [Supabase guide](./guides/SUPABASE.md) — database and Auth notes.
- [Legacy manual](./guides/LEGACY_MANUAL.md) — retained historical material; do not use it to configure or modify production without validating against current migrations and owner-approved procedures.

## Guides

- `guides/` — setup, hosting, Supabase and historical operator manuals.
- [Hostinger production communications](./hostinger-production-communications.md) — email and messaging integration notes.
- [Catalogue seed notes](./catalogue-seed.md) — catalogue import information.

## Reports

- [Audit reports](./reports/audits/) — production readiness, security, database and catalogue reports.
- [Phase reports](./reports/phases/) — implementation and verification reports by project phase.

Reports are point-in-time records. The current code, migrations, production environment and latest test results take precedence over older report text.

## Operational checklists

- [Owner action checklist](./operations/OWNER_ACTION_CHECKLIST.md)


## Historical release evidence — 29 November 2026

- [PR #312](https://github.com/sardeeena/Tours-system/pull/312) is the active draft remediation PR. It is not merged and has not been deployed.
- Current branch checks must be read against the latest PR head SHA. Do not reuse a prior commit's green checks as evidence for a newer commit.
- The PR's public-route smoke tests are a limited route-level gate, not a full acceptance test of bookings, guest reviews, payments, admin permissions, SEO indexing, translations or performance.
- Production database changes and migration application remain separately gated; documentation or CI success does not authorize production data changes.
- Preserve older audit and phase reports as historical evidence. Append dated findings and corrections rather than overwriting their original conclusions.


## Current release evidence — 2 December 2026

- PR #343 and PR #344 are merged to `main`; there are no open PRs as of this update.
- Hostinger is deployed at commit `64812a3f1c48b887b34156a863cdd4ee2164764f`. The exact `robots.txt` marker and production availability check passed.
- The homepage hero is server-rendered in the initial HTML. Live mobile LCP is 1.824 s; desktop LCP is 1.256 s; mobile CLS is 0.0747.
- Live Luxor booking navigation passed in desktop and mobile browsers. Guest-review persistence passed in isolated CI; no production booking or review was submitted.
- The production migration ledger and repository each contain 189 migrations through `20261202010000`.
- See [the dated production verification report](./reports/audits/2026-12-02-production-verification.md). Historical phase reports remain unchanged.
