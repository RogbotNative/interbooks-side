# BKZ-17 — Mobile shell: Expo Router, role routing, login and OTP screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 06, 10 |
| Branch | `feat/bkz-17-mobile-shell` |
| Labels | `owner:mohith`, `area:mobile` |

## Read first
- docs/ARCHITECTURE.md §5

## Paths you may change
- `apps/mobile/**`

## Scope
- Route groups (auth), (customer), (delivery); role-based redirect after login; secure token storage; version-check hook stub; API client wiring.

## Acceptance criteria
- [ ] An AGENT token can never open a (customer) route, and the reverse.
- [ ] Logout clears tokens.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
