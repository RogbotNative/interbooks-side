# BKZ-25 — Customer bucket list screen

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 19, 24 |
| Branch | `feat/bkz-25-bucket-ui` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- BKZ-24 card

## Paths you may change
- `apps/mobile/app/(customer)/(tabs)/bucket/**`
- `apps/mobile/src/features/bucket/**`

## Scope
- Add from catalogue, remove, drag to reorder, counter, submit, locked and returned states.

## Acceptance criteria
- [ ] Every API error code has a user-facing message.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
