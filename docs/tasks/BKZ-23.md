# BKZ-23 — Customer subscription screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 17, 22 |
| Branch | `feat/bkz-23-subscription-ui` |
| Labels | `owner:mohith`, `area:mobile` |

## Read first
- BKZ-22 card

## Paths you may change
- `apps/mobile/app/(customer)/checkout/**`
- `apps/mobile/src/features/subscription/**`

## Scope
- Plan picker, Razorpay checkout sheet, wait-for-webhook status polling, billing history, cancel at end of cycle with undo, past-due banner with retry link.

## Acceptance criteria
- [ ] App shows Active only after the API says so.
- [ ] Runs in an EAS dev build.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
