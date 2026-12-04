# BKZ-30 — Admin delivery management

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 14, 29 |
| Branch | `feat/bkz-30-delivery-admin` |
| Labels | `owner:mohith`, `area:admin` |

> **Taken back by Mohith on 2026-12-04**, after the handover, so his agents could build it on mock data straight away (see `AGENTS.md` §10). The collaborator doesn't take this card. Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- BKZ-29 card

## Paths you may change
- `apps/admin/src/routes/deliveries/**`

## Scope
- Agents (add, deactivate, reset password), assignment board by date/agent, proof view, failed-task rescheduling, slot settings.

## Acceptance criteria
- [ ] Proof photos load through signed URLs only.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
