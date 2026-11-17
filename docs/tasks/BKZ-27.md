# BKZ-27 — Admin allocation and batch screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 26 |
| Branch | `feat/bkz-27-allocation-ui` |
| Labels | `owner:mohith`, `area:admin` |

## Read first
- BKZ-26 card

## Paths you may change
- `apps/admin/src/routes/batches/**`

## Scope
- Submitted lists queue, allocation proposal with swap/remove, confirm, batch list and detail with history.

## Acceptance criteria
- [ ] Conflicts (copy taken meanwhile) are shown clearly and recoverable.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
