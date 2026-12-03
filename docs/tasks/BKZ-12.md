# BKZ-12 — Catalogue and inventory API

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 09, 11 |
| Branch | `feat/bkz-12-catalogue-api` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.1

## Paths you may change
- `apps/api/src/modules/catalogue/**`

## Scope
- Titles CRUD + archive, copies with codes (BKZ-000123), categories, tags, presigned image upload, search and filters, cursor pagination.
- Customer catalogue endpoints with availability.

## Acceptance criteria
- [ ] Copy status changes only via allowed transitions (tests for every illegal one).
- [ ] A title with copies out cannot be archived.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
