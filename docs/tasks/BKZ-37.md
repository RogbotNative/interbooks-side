# BKZ-37 — Dashboard counts and CSV export APIs

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 1–1.5 days (pre-agent sizing) |
| Waits for | 22, 26 |
| Branch | `feat/bkz-37-reports-api` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §5

## Paths you may change
- `apps/api/src/modules/reports/**`

## Scope
- Counts: active subscribers, books out, books available, pending replenishments, deliveries today, revenue this month (Super Admin only); CSV exports for subscribers, inventory, payments.

## Acceptance criteria
- [ ] Staff gets counts without revenue.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
