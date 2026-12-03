# BKZ-24 — Bucket list API

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 3 |
| Estimate | 1–1.5 days (pre-agent sizing) |
| Waits for | 12, 20 |
| Branch | `feat/bkz-24-bucket-api` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md BR-02, BR-04, BR-06

## Paths you may change
- `apps/api/src/modules/bucket/**`

## Scope
- Add/remove/reorder, 6–10 rule, submit and lock, return-to-subscriber with note, carry-over after dispatch.

## Acceptance criteria
- [ ] Edits while locked are refused with BUCKET_LIST_LOCKED.
- [ ] Submit refused unless subscription Active.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
