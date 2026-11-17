# BKZ-29 — Delivery API: tasks, slots, proofs, pickup checklist

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 3 |
| Estimate | 2.5–3.5 days (pre-agent sizing) |
| Waits for | 26 |
| Branch | `feat/bkz-29-delivery-api` |
| Labels | `owner:mohith`, `area:api` |

## Read first
- docs/PRODUCT.md §4.6

## Paths you may change
- `apps/api/src/modules/deliveries/**`

## Scope
- Assign/reassign tasks (delivery, pickup, swap), slot capacity, agent task list with updatedSince, proof upload (presigned, private bucket), complete/fail with reason, pickup checklist; idempotency keys.

## Acceptance criteria
- [ ] An agent sees only their own tasks.
- [ ] Completion is idempotent.
- [ ] Swap halves recorded separately.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
