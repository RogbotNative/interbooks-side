# BKZ-36 — Ad banner: API, admin screen, home slot

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 12, 14, 19 |
| Branch | `feat/bkz-36-ad-banner` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md

## Paths you may change
- `apps/api/src/modules/ads/**`
- `apps/admin/src/routes/ads/**`
- `apps/mobile/src/features/catalogue/ad-slot/**`

## Scope
- One banner with image, link and active window; hidden outside the window.

## Acceptance criteria
- [ ] Super Admin only.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
