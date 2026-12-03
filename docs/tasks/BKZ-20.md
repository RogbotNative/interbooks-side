# BKZ-20 — Subscribers, plans and account-deletion APIs

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 3 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 11 |
| Branch | `feat/bkz-20-subscribers-plans-api` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.4

## Paths you may change
- `apps/api/src/modules/users/**`
- `apps/api/src/modules/plans/**`

## Scope
- Approve/reject/suspend/reinstate with reason; assign plan; plan CRUD (fee in paise, books per batch 6–10, deposit); deletion request + admin completion (anonymise, keep payments).

## Acceptance criteria
- [ ] Staff cannot call these write endpoints.
- [ ] Deletion is refused while books are out.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
