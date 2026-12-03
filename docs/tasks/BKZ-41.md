# BKZ-41 — Release pipelines: signed APK + checksum to CDN; TestFlight; iOS unlisted

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 05, 40, client accounts |
| Branch | `ci/bkz-41-release` |
| Labels | `owner:collaborator`, `area:release` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/ARCHITECTURE.md §8

## Paths you may change
- `apps/mobile/eas.json`
- `apps/mobile/app.config.*`
- `.github/workflows/release*.yml`

## Scope
- EAS profiles dev/preview/production; Android signing key in vault with backup; build → upload APK + SHA-256 to CDN; TestFlight build; prepare unlisted App Store submission with demo accounts.

## Acceptance criteria
- [ ] A preview APK installs on a real Android device from the CDN link.
- [ ] TestFlight build reaches testers.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
