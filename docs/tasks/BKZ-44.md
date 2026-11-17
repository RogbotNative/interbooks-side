# BKZ-44 — Security review, monitoring, backups, production deploy, live payments

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 6 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | Week 5 done |
| Branch | `ci/bkz-44-production` |
| Labels | `owner:mohith`, `area:release` |

## Read first
- AGENTS.md §5

## Paths you may change
- `infra/**`
- `.github/workflows/**`

## Scope
- Authorisation sweep, dependency audit, OWASP baseline scan on staging; Sentry alerts; backup restore test; production deploy; Razorpay live mode with one real low-value charge and refund.

## Acceptance criteria
- [ ] No open Critical/High findings; restore test documented.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
