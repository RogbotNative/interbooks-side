# BKZ-26 — Batches API: allocation, replenishment, inspection

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 3 |
| Estimate | 3–4.5 days (pre-agent sizing) |
| Waits for | 24 |
| Branch | `feat/bkz-26-batches-api` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.1–4.2, BR-01–BR-05, BR-08

## Paths you may change
- `apps/api/src/modules/batches/**`

## Scope
- Allocation proposal by priority and condition; confirm in a transaction with row locks (FOR UPDATE SKIP LOCKED); dispatch-short or return list; replenishment requests (one per billing month); inspection good/damaged/missing.

## Acceptance criteria
- [ ] Concurrent allocation test: exactly one succeeds.
- [ ] Every illegal copy/batch transition rejected. Next-day re-read required.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
