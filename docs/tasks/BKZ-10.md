# BKZ-10 — Auth: email/password, mobile OTP, tokens, password reset

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 2.5–4 days (pre-agent sizing) |
| Waits for | 09 |
| Branch | `feat/bkz-10-auth` |
| Labels | `owner:mohith`, `area:api` |

## Read first
- docs/ARCHITECTURE.md §3

## Paths you may change
- `apps/api/src/modules/auth/**`

## Scope
- Email + password (argon2id), lockout after 5 failures for 15 min.
- Mobile OTP: 6 digits, 5-min validity, 3 resends, 30-s cooldown, rate-limited; SMS provider adapter (DECISION-13).
- Access token 15 min + rotating refresh token (hashed, revocable); logout.
- Admin password reset by single-use email link (30 min).

## Acceptance criteria
- [ ] Integration tests for login, OTP, refresh rotation, reuse detection, lockout, expired/invalid tokens.
- [ ] No secret or OTP value is logged.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
