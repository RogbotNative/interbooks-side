# BKZ-31 — Delivery persona: task list and detail

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 17, 29 |
| Branch | `feat/bkz-31-delivery-tasks` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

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
