# Pickup-zone approval matrix — 17 November 2026

**Scope:** Awesome Adventure Tours production catalogue and pickup configuration only.  
**Purpose:** Collect operator decisions required by the strict, tour-specific pickup policy in PR #172.  
**Source:** Read-only production query against Supabase project `uvtbtpxtrrmaublrztgv`, cross-checked against `docs/reports/audits/TOUR_PICKUP_MAPPING_AUDIT.md`.

> This is an approval worksheet, not authorization to change production. No zone is inferred from a destination. Do not add, remove, or price mappings until the operator confirms each row.

## Current production snapshot

- 25 published tours.
- All 25 currently have `pickup_available = true`.
- 14 tours have one or more active explicit pickup-zone mappings; 11 have none.
- 7 active pickup zones and 35 active mapping rows.
- All flat fees are €0.00.
- The strict policy now blocks pickup-enabled tours with no active mapping at checkout. An operator must either approve exact zones and fees or explicitly confirm that pickup is not offered.

## Decisions required for tours with no active mapping

For each row, the operator must record: **pickup offered?**, exact eligible hotel zones, fee per person or flat fee for each zone, and approved customer-facing pickup wording. If pickup is not offered, explicitly approve disabling pickup for that tour.

| Destination | Published tour | Current mapping | Operator decision |
|---|---|---|---|
| Cairo | Grand Egyptian Museum Guided Tour with Entry Ticket | None | Confirm whether Cairo/Giza hotel pickup is actually supplied; list eligible zones and fees, or approve no pickup |
| Cairo | Old Cairo Full-Day Tour: Islamic & Coptic Heritage with Lunch | None | Confirm whether Cairo/Giza hotel pickup is actually supplied; list eligible zones and fees, or approve no pickup |
| El Gouna | El Gouna: Desert Quad Safari, Bedouin Village & Camel Ride | None | Confirm exact El Gouna hotel coverage and fee, or approve no pickup |
| El Gouna | El Gouna: Jeep Desert Safari, BBQ Dinner & Stargazing Experience | None | Confirm exact El Gouna hotel coverage and fee, or approve no pickup |
| Hurghada | From Hurghada: Luxor Day Trip, Karnak Temple & Valley of the Kings | None | Confirm Hurghada pickup coverage, transfer supplier and fees, or approve no pickup |
| Hurghada | Hurghada Airport to Hotel – Private Arrival Transfer | None | Confirm whether the pickup selector applies to airport arrival transfers; specify airport/terminal and service scope rather than assuming hotel zones |
| Hurghada | Hurghada Desert Quad Safari: ATV Adventure, Camel Ride & Bedouin Village | None | Confirm exact eligible hotel zones and fees, or approve no pickup |
| Hurghada | Hurghada Parasailing & Banana Boat Adventure with Hotel Pickup | None | Confirm exact eligible hotel zones and fees, or approve no pickup |
| Hurghada | Hurghada: Hula Hula Island Yacht Trip with Snorkeling & Lunch | None | Confirm exact eligible hotel zones and fees, or approve no pickup |
| Sharm El Sheikh | Ras Mohamed & White Island: Diving & Snorkeling Boat Trip | None | Confirm Sharm hotel coverage and fees, or approve no pickup |
| Sharm El Sheikh | Ultimate Sinai Desert Safari: Quad, Camel & BBQ Adventure | None | Confirm exact eligible hotel zones and fees, or approve no pickup |

## Existing explicit mappings — operator confirmation still required

These mappings are present in production and have not been changed. Confirm that each is operationally valid and that its fee and public copy are accurate.

| Destination | Published tour | Existing active zones and per-person fee |
|---|---|---|
| Hurghada | Giftun Island & Orange Bay Yacht Trip with Snorkeling & Lunch | Hurghada City €0; Makadi Bay €5; Sahl Hasheesh €5; El Gouna €10; Soma Bay €10; Safaga €10 |
| Hurghada | Hurghada Desert Stargazing Safari: Jeep Adventure, Bedouin Dinner & Telescope Experience | Hurghada City €0; Makadi Bay €5; Sahl Hasheesh €5; El Gouna €10; Soma Bay €10; Safaga €10 |
| Hurghada | Hurghada Dolphin Watching & Snorkeling Boat Trip | Hurghada City €0 |
| Hurghada | Hurghada Quad Bike Safari: Desert Ride, Camel Experience & Bedouin Village | Hurghada City €0; Makadi Bay €5; Sahl Hasheesh €5; El Gouna €10; **Sharm El Sheikh €0 (geographic anomaly — verify urgently)**; Soma Bay €10; Safaga €10 |
| Hurghada | Orange Bay Island Boat Trip from Hurghada | Hurghada City €0; Makadi Bay €5; Sahl Hasheesh €5; El Gouna €10; Soma Bay €10; Safaga €10 |
| Sharm El Sheikh | Afternoon Desert Safari with Echo Mountains & Bedouin Village | Sharm El Sheikh €0 |
| Sharm El Sheikh | Cairo Pyramids, Sphinx & Egyptian Museum Day Trip from Sharm El Sheikh | Sharm El Sheikh €0 |
| Sharm El Sheikh | From Sharm: White Island and Ras Mohamed Snorkeling Trip | Sharm El Sheikh €0 |
| Sharm El Sheikh | Mount Sinai Sunrise Hike & St. Catherine’s Monastery from Sharm El Sheikh | Sharm El Sheikh €0 |
| Sharm El Sheikh | Sharm El Sheikh Private City Tour: Old Market, Mosque & Cathedral | Sharm El Sheikh €0 |
| Sharm El Sheikh | Sharm El Sheikh: Ras Mohammed, Magic Lake & Snorkeling Adventure | Sharm El Sheikh €0 |
| Sharm El Sheikh | Sharm: Super Safari ATV, Camel Ride, Stargazing & BBQ Dinner | Sharm El Sheikh €0 |
| Sharm El Sheikh | Sinai Adventure: Colored Canyon, Blue Hole & Dahab | Sharm El Sheikh €0 |
| Sharm El Sheikh | St. Catherine Monastery & Dahab Day Trip from Sharm El Sheikh | Sharm El Sheikh €0 |

## Pickup-zone master data requiring completion

All flat fees are currently €0.00. Every pickup-zone `description` is blank. The Hurghada City and Sharm El Sheikh zones also have blank `area` fields.

| Zone code | Current customer-facing name | Current fee/person | Required operator input |
|---|---|---:|---|
| `hurghada-city` | Hurghada City Hotels | €0 | Define hotel coverage, exclusions and area description |
| `makadi-bay` | Makadi Bay Hotels | €5 | Confirm coverage and €5 fee |
| `sahl-hasheesh` | Sahl Hasheesh Hotels | €5 | Confirm coverage and €5 fee |
| `el-gouna` | El Gouna Hotels | €10 | Confirm coverage and €10 fee |
| `sharm-el-sheikh` | Sharm El Sheikh Hotels | €0 | Define hotel coverage, exclusions and area description |
| `soma-bay` | Soma Bay Hotels | €10 | Confirm coverage and €10 fee |
| `safaga` | Safaga Hotels | €10 | Confirm coverage and €10 fee |

## Commercial-copy mismatch

The four multi-zone Hurghada tours with surcharged zones currently contain pickup copy describing pickup as complimentary across Hurghada. That wording conflicts with €5/€10 per-person fees for several mapped zones. Confirm which zones are included and which are surcharged, then align tour copy and checkout display.

## Approval record

For every tour and zone decision, record the operator name, decision date, exact approved zone(s), fee type and amount, and any exclusions. The implementation team should apply only those written decisions. Do not clear the suspicious Sharm mapping from the Hurghada quad tour until the operator explicitly confirms the intended correction.

## Release note

PR #172 enforces the strict policy in application code and the booking RPC. The current production data remains unchanged: 11 pickup-enabled tours have no active mapping and therefore cannot complete pickup checkout until an operator makes the decisions above. This is intentional fail-closed behavior.


## Production remediation addendum — 29 November 2026

Pickup mappings are operator-approved operational data. Do not infer or auto-create mappings from tour descriptions, hotel names, destination proximity or historic records. A published tour must have explicit approved pickup coverage as required by the current business rule. Resolve each row through an operator decision, preserve the approval evidence, and test booking eligibility and any supplement before publication. No pickup mapping or price is changed by this document update.

 
## Current production reconciliation and approval audit — 29 November 2026

The 17 November snapshot above is retained as historical evidence. A read-only production reconciliation on 29 November found 28 published tours, 27 with pickup enabled, and 27 active pickup-enabled mappings. This does **not** mean 27 mappings are approved. The current tour_pickup_locations table contains only tour_id and pickup_location_id; it has no approval status, approver, approval timestamp or approval notes. pickup_locations.is_active means the zone is active, not that an operator approved it for a particular tour.

### System-generated mappings that are not operator approvals

Audit-log records show that migration 20261119140000_reconcile_published_tour_pickup_mappings.sql inserted these 11 mappings with no authenticated user context on 19 November. The migration selected zones from destination and existing pickup copy. Under the strict Option A rule, these are inferred defaults and must remain **unapproved** until an operator explicitly confirms them:

| Published tour | System-generated zone | Approval state |
|---|---|---|
| Grand Egyptian Museum Guided Tour with Entry Ticket | cairo-giza | Not recorded — operator decision required |
| Old Cairo Full-Day Tour: Islamic & Coptic Heritage with Lunch | cairo-giza | Not recorded — operator decision required |
| El Gouna: Desert Quad Safari, Bedouin Village & Camel Ride | el-gouna-local-excursions | Not recorded — operator decision required |
| El Gouna: Jeep Desert Safari, BBQ Dinner & Stargazing Experience | el-gouna-local-excursions | Not recorded — operator decision required |
| From Hurghada: Luxor Day Trip, Karnak Temple & Valley of the Kings | hurghada-city | Not recorded — operator decision required |
| Hurghada Airport to Hotel – Private Arrival Transfer | hurghada-airport | Not recorded — operator decision required |
| Hurghada Desert Quad Safari: ATV Adventure, Camel Ride & Bedouin Village | hurghada-city | Not recorded — operator decision required |
| Hurghada: Hula Hula Island Yacht Trip with Snorkeling & Lunch | hurghada-city | Not recorded — operator decision required |
| Ras Mohamed & White Island: Diving & Snorkeling Boat Trip | sharm-el-sheikh | Not recorded — operator decision required |
| Ultimate Sinai Desert Safari: Quad, Camel & BBQ Adventure | sharm-el-sheikh | Not recorded — operator decision required |
| Hurghada Parasailing & Banana Boat Adventure with Hotel Pickup | hurghada-city | Not recorded — operator decision required |

### Other current mapping changes without explicit approval metadata

The audit log also records authenticated-account mapping inserts/replacements for existing tours on 14–15 November and further mapping edits on 22, 24 and 28 November. Those events identify that a signed-in account changed the mapping, but the schema does not record an explicit operator approval decision. The newer active mappings include six Hurghada zones on Horse Riding in Hurghada – Sea & Desert Adventure, luxor-city on Luxor West Bank Private Tour, and luxor-city on Valley of the Kings Full-Day Tour. The latter currently has pickup_available = false despite retaining a mapping row; reconcile this inconsistency only after the operator confirms whether pickup is offered.

### Current master zones requiring operator confirmation

The live zone master now contains 11 active zones: hurghada-city, makadi-bay, sahl-hasheesh, el-gouna, sharm-el-sheikh, soma-bay, safaga, cairo-giza, el-gouna-local-excursions, hurghada-airport and luxor-city. Hurghada City and Sharm El Sheikh still have blank area and description fields; Makadi Bay, Sahl Hasheesh, El Gouna, Soma Bay and Safaga have blank descriptions. The new Cairo/Giza, El Gouna local, airport and Luxor zone descriptions/areas were inserted without a separate approval record. Fees currently range from €0 to €10 per person, all flat fees are €0.00. Confirm all coverage boundaries, transfer scope and fees before treating these zones as customer promises.

### Release rule

No current mapping can be certified as explicitly approved from database evidence alone. Do not treat is_active = true, a historical admin insert, or the 19 November migration as operator approval. Do not delete or rewrite live mappings automatically. Record an explicit decision for every published tour and zone, then implement an approval record in the database so future checkout, admin changes and CI can enforce Option A. Until then, this remains a release blocker and no new pickup mappings should be inferred from destination, title or marketing copy.

 
## Complete current mapping register for owner review — 29 November 2026

The table below is the complete read-only list of active mappings currently attached to the 27 published pickup-enabled tours. Amounts are the current master-data per-person fees, not confirmed commercial approvals. Every row is currently **approval not recorded** until the operator explicitly confirms the exact zones, coverage and fee.

| Published tour | Current active zones and current fee/person | Approval |
|---|---|---|
| Afternoon Desert Safari with Echo Mountains & Bedouin Village | sharm-el-sheikh €0 | Pending |
| Cairo Pyramids, Sphinx & Egyptian Museum Day Trip from Sharm El Sheikh | sharm-el-sheikh €0 | Pending |
| El Gouna: Desert Quad Safari, Bedouin Village & Camel Ride | el-gouna-local-excursions €0 | Pending — system-generated |
| El Gouna: Jeep Desert Safari, BBQ Dinner & Stargazing Experience | el-gouna-local-excursions €0 | Pending — system-generated |
| From Hurghada: Luxor Day Trip, Karnak Temple & Valley of the Kings | hurghada-city €0 | Pending — system-generated |
| From Sharm: White Island and Ras Mohamed Snorkeling Trip | sharm-el-sheikh €0 | Pending |
| Giftun Island & Orange Bay Yacht Trip with Snorkeling & Lunch | hurghada-city €0; makadi-bay €5; sahl-hasheesh €5; el-gouna €10; soma-bay €10; safaga €10 | Pending |
| Grand Egyptian Museum Guided Tour with Entry Ticket | cairo-giza €0 | Pending — system-generated |
| Horse Riding in Hurghada – Sea & Desert Adventure | hurghada-city €0; makadi-bay €5; sahl-hasheesh €5; el-gouna €10; soma-bay €10; safaga €10 | Pending — operator-created mapping, approval not recorded |
| Hurghada Airport to Hotel – Private Arrival Transfer | hurghada-airport €0 | Pending — system-generated |
| Hurghada Desert Quad Safari: ATV Adventure, Camel Ride & Bedouin Village | hurghada-city €0 | Pending — system-generated |
| Hurghada Desert Stargazing Safari: Jeep Adventure, Bedouin Dinner & Telescope Experience | hurghada-city €0; makadi-bay €5; sahl-hasheesh €5; el-gouna €10; soma-bay €10; safaga €10 | Pending |
| Hurghada Dolphin Watching & Snorkeling Boat Trip | hurghada-city €0 | Pending |
| Hurghada: Hula Hula Island Yacht Trip with Snorkeling & Lunch | hurghada-city €0 | Pending — system-generated |
| Hurghada Parasailing & Banana Boat Adventure with Hotel Pickup | hurghada-city €0 | Pending — system-generated |
| Hurghada Quad Bike Safari: Desert Ride, Camel Experience & Bedouin Village | hurghada-city €0; makadi-bay €5; sahl-hasheesh €5; el-gouna €10; soma-bay €10; safaga €10 | Pending |
| Luxor West Bank Private Tour: Kings, Queens & Hatshepsut Temple with Lunch | luxor-city €0 | Pending — operator-created mapping, approval not recorded |
| Mount Sinai Sunrise Hike & St. Catherine’s Monastery from Sharm El Sheikh | sharm-el-sheikh €0 | Pending |
| Old Cairo Full-Day Tour: Islamic & Coptic Heritage with Lunch | cairo-giza €0 | Pending — system-generated |
| Orange Bay Island Boat Trip from Hurghada | hurghada-city €0; makadi-bay €5; sahl-hasheesh €5; el-gouna €10; soma-bay €10; safaga €10 | Pending — operator-created mapping, approval not recorded |
| Ras Mohamed & White Island: Diving & Snorkeling Boat Trip | sharm-el-sheikh €0 | Pending — system-generated |
| Sharm El Sheikh Private City Tour: Old Market, Mosque & Cathedral | sharm-el-sheikh €0 | Pending |
| Sharm El Sheikh: Ras Mohammed, Magic Lake & Snorkeling Adventure | sharm-el-sheikh €0 | Pending |
| Sharm: Super Safari ATV, Camel Ride, Stargazing & BBQ Dinner | sharm-el-sheikh €0 | Pending |
| Sinai Adventure: Colored Canyon, Blue Hole & Dahab | sharm-el-sheikh €0 | Pending |
| St. Catherine Monastery & Dahab Day Trip from Sharm El Sheikh | sharm-el-sheikh €0 | Pending |
| Ultimate Sinai Desert Safari: Quad, Camel & BBQ Adventure | sharm-el-sheikh €0 | Pending — system-generated |

**Separate inconsistency:** Valley of the Kings Full-Day Tour in Luxor currently has a luxor-city mapping row even though pickup_available is false. Confirm whether pickup should be offered; do not activate it merely because the mapping exists.

To approve a row, the operator must confirm the pickup service is actually supplied for that tour, exact hotels/area boundaries, whether the fee is per person or flat, the amount and currency, and the customer-facing wording. A simple confirmation that a zone is active globally is not enough. Until approval is recorded, all rows remain pending in this worksheet.
