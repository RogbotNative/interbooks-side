# BKZ-33 — Customer My books: batch, replenishment, pickup slot, tracking

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 25, 26, 29 |
| Branch | `feat/bkz-33-my-books` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.2

## Paths you may change
- `apps/mobile/app/(customer)/(tabs)/my-books/**`
- `apps/mobile/src/features/my-books/**`

## Scope
- Current batch, timeline (Confirmed → Dispatched → Delivered → Pickup scheduled → Returned), replenishment request with slot picker, past batches.

## Acceptance criteria
- [ ] Replenishment button disabled with reason when not allowed (BR-05, BR-06).
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
