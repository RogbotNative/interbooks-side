# BKZ-32 — Delivery persona: proof, failure, pickup checklist, offline queue

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 4 |
| Estimate | 2.5–4 days (pre-agent sizing) |
| Waits for | 31 |
| Branch | `feat/bkz-32-delivery-proof` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- BKZ-29 card

## Paths you may change
- `apps/mobile/app/(delivery)/**`
- `apps/mobile/src/features/delivery/**`
- `apps/mobile/src/lib/offline-queue/**`

## Scope
- Camera photo (compressed), receiver name, mark delivered/failed with reason, pickup checklist with confirm for unticked, offline queue with retry and sync badge.

## Acceptance criteria
- [ ] Airplane-mode test: completion syncs once when back online.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
