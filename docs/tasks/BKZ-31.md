# BKZ-31 — Delivery persona: task list and detail

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 17, 29 |
| Branch | `feat/bkz-31-delivery-tasks` |
| Labels | `owner:mohith`, `area:mobile` |

## Read first
- BKZ-29 card

## Paths you may change
- `apps/mobile/app/(delivery)/**`
- `apps/mobile/src/features/delivery/**`

## Scope
- Today grouped by slot, Upcoming, Completed; task detail with address, copy list, map hand-off, call.

## Acceptance criteria
- [ ] Refreshes on focus and every 60 s while open.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
