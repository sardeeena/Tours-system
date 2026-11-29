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


## Current release evidence — 29 November 2026

- [PR #312](https://github.com/sardeeena/Tours-system/pull/312) is the active draft remediation PR. It is not merged and has not been deployed.
- Current branch checks must be read against the latest PR head SHA. Do not reuse a prior commit's green checks as evidence for a newer commit.
- The PR's public-route smoke tests are a limited route-level gate, not a full acceptance test of bookings, guest reviews, payments, admin permissions, SEO indexing, translations or performance.
- Production database changes and migration application remain separately gated; documentation or CI success does not authorize production data changes.
- Preserve older audit and phase reports as historical evidence. Append dated findings and corrections rather than overwriting their original conclusions.
