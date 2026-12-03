# BKZ-17 — Mobile shell: Expo Router, role routing, login and OTP screens

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 06, 10 |
| Branch | `feat/bkz-17-mobile-shell` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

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
