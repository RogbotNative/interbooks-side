# BKZ-25 — Customer bucket list screen

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 19, 24 |
| Branch | `feat/bkz-25-bucket-ui` |
| Labels | `owner:mohith`, `area:mobile` |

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
