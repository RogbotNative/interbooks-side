# BKZ-11 — Role guards and audit log

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 2 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 10 |
| Branch | `feat/bkz-11-roles-audit` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §2

## Paths you may change
- `apps/api/src/modules/audit/**`
- `apps/api/src/common/guards/**`

## Scope
- Default-deny global guard; @Roles decorator; SUPER_ADMIN, STAFF, SUBSCRIBER, AGENT.
- Audit log (actor, action, entity, before/after, IP, time) for inventory and payment-related admin writes; append-only.

## Acceptance criteria
- [ ] Test: each role can reach only its route group.
- [ ] Audit rows written in the same transaction as the change.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
