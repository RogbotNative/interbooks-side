# BKZ-40 — App-version endpoint, update prompt, minimum-version block

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 4 |
| Estimate | 1–1.5 days (pre-agent sizing) |
| Waits for | 04 |
| Branch | `feat/bkz-40-app-version` |
| Labels | `owner:mohith`, `area:api` |

## Read first
- docs/ARCHITECTURE.md §8

## Paths you may change
- `apps/api/src/modules/app-version/**`
- `apps/mobile/src/lib/version-check/**`
- `apps/mobile/app/update-required.tsx`

## Scope
- GET /v1/app-version → latest, minimumSupported, downloadUrl; app checks on start and resume.

## Acceptance criteria
- [ ] Below minimum → only the update screen; below latest → dismissible prompt.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
