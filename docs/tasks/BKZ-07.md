# BKZ-07 — User flows and requirements sign-off sheet

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 01 |
| Branch | `docs/bkz-07-user-flows` |
| Labels | `owner:mohith`, `area:docs` |

## Read first
- docs/PRODUCT.md

## Paths you may change
- `docs/flows/**`

## Scope
- Flows for: sign-up → approval → subscribe; bucket → allocate → deliver; replenish → swap → inspect; cancel; failed payment; failed delivery.
- One-page sign-off sheet for the client.

## Acceptance criteria
- [ ] Client signs the sheet (gate M0).
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
