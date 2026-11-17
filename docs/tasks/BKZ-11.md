# BKZ-11 — Role guards and audit log

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 10 |
| Branch | `feat/bkz-11-roles-audit` |
| Labels | `owner:mohith`, `area:api` |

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
