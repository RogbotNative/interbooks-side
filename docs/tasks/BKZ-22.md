# BKZ-22 — Payments: Razorpay subscriptions, checkout, webhooks, reconciliation (sandbox)

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 3 |
| Estimate | 4–6 days (pre-agent sizing) |
| Waits for | 20, client KYC |
| Branch | `feat/bkz-22-payments` |
| Labels | `owner:collaborator`, `area:api` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.3
- AGENTS.md §5 rule 4

## Paths you may change
- `apps/api/src/modules/subscriptions/**`
- `apps/api/src/modules/payments/**`

## Scope
- Gateway plan per InterBooks Café plan; create subscription with deposit add-on; signed webhook endpoint with event-ID dedupe; state machine updates in one transaction; cancel at cycle end; nightly reconciliation job; refund recording.

## Acceptance criteria
- [ ] Duplicate and out-of-order webhooks change state exactly once (tests).
- [ ] Checkout callback never changes state.
- [ ] No card data stored anywhere. Next-day re-read required.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
