# BKZ-48 — Deployment notes, credentials and handover

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 6 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | 44 |
| Branch | `docs/bkz-48-handover` |
| Labels | `owner:mohith`, `area:docs` |

## Read first
- docs/ARCHITECTURE.md

## Paths you may change
- `docs/handover/**`

## Scope
- Runbook: deploy, rollback, rotate secrets, restore backup, release a new APK, update minimum version; credentials handed over securely (not in the repo).

## Acceptance criteria
- [ ] Client confirms receipt; repository access transferred as agreed.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
