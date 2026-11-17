# BKZ-28 — Admin replenishment queue and return inspection screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 3 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 26 contract |
| Branch | `feat/bkz-28-replenish-inspect-ui` |
| Labels | `owner:jaishree`, `area:admin` |

## Read first
- docs/PRODUCT.md §4.1

## Paths you may change
- `apps/admin/src/routes/replenishment/**`
- `apps/admin/src/routes/inspection/**`

## Scope
- Replenishment queue (slot, current batch, next list ready?) with 'create swap task' action; inspection screen marking each copy good/damaged/missing with note and optional photo.

## Acceptance criteria
- [ ] Only allowed outcomes offered; API refusal shown clearly.
- [ ] Negative tests for missing note on damaged.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
