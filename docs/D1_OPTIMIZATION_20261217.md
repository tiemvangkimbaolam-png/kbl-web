# D1 read optimization — 17/12/2026

Status: implementation and local checks complete; production migration/deployment blocked by Cloudflare D1 Free daily read quota (error7500). No production SQL migration or Worker deployment completed. No paid plan enabled.

## Scope
- Add migration0007: partial expression index for a story's publishing-outbox state, with matching TEXT affinity in product/guide queue guards.
- Compute the historical product-ID exclusion set once per candidate query. Preserve legacy single IDs, batch IDs, NULL handling and the distinct SQLite comparison behavior of json_each.value.
- No changes to schedules, worker polling, POS, prices, frozen snapshots, leases, provider connections, receipts or atomic product reservations. No business data deleted.
- Update the existing D1 test harness for the price page's current fragment/CSS imports; no UI changes.

## Measured evidence
Local Miniflare D1, synthetic data only:1000 historical outboxes,12 unfinished publication jobs,518 products,100 editions.

| Query | Before rows read | After | Reduction |
|---|---:|---:|---:|
| Product queue head |6037|37|99.39%|
| Guide queue head |6040|40|99.34%|
| Product candidates |112398|2275|97.98%|

The matching outbox index appears in EXPLAIN QUERY PLAN. A synthetic outbox phase update increases rows_written from1 to2. This is the expected index maintenance tradeoff. These measurements do not predict an exact production daily total.

All33 related tests passed: candidate equivalence (legacy/batch/null/numeric IDs), fresh state changes, assets/holds/eligibility, atomic concurrent reservations, scheduling, preserved jobs/leases/receipts, idempotent index migration and public product links. Cloudflare production build passed. Tests do not publish externally.

## Deployment gate
Prepared from clean commit e5b8bde, excluding unrelated pending SEO/traffic edits in D:/KBL/kbl-web. Standard deploy stopped during migration discovery before changes were applied: D1 API explicitly reported exceeded daily Free row-read limit (7500). Existing live version remains eede092c-74e9-41ec-b491-b61901a8025c as last observed; no new deployment was submitted.

Cloudflare resets daily Free limits at00:00UTC (07:00 Vietnam), next18/12/2026. Live migration/index plan and post-release usage verification remain not_tested. No background retry or recurring task was created.

## Resume from this isolated release source
Use this copy rather than building the canonical dirty working tree. Check that its baseline has not been superseded before deploying.

    node scripts/cloudflare.mjs build
    node scripts/cloudflare.mjs deploy

The deploy script verifies bindings/auth and applies idempotent migrations before the Worker release. After success, check the live product/guide query plans for publishing_outbox_story_phase and measure actual rows_read on bounded queries. Do not resend old posts or relax anti-duplicate gates.

Evidence: D1_OPTIMIZATION_20261217.json and D1_OPTIMIZATION_20261217_TESTS.txt.
