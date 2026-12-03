# BKZ-34 — Notifications service

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 11 |
| Branch | `feat/bkz-34-notifications` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md BR-11

## Paths you may change
- `apps/api/src/modules/notifications/**`

## Scope
- Inbox rows written in the same transaction as domain events; announcements (all or one) with job fan-out; list with updatedSince, unread count, mark read.

## Acceptance criteria
- [ ] No push/SMS/email code paths.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
