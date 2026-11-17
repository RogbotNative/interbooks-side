# BKZ-13 — CSV catalogue import API

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 12 |
| Branch | `feat/bkz-13-csv-import-api` |
| Labels | `owner:mohith`, `area:api` |

## Read first
- docs/ARCHITECTURE.md

## Paths you may change
- `apps/api/src/modules/catalogue/import/**`

## Scope
- Template download; upload → dry-run with row-level errors; commit valid rows via a job; upsert by ISBN + edition; image mapping by file name (ZIP) or URL.

## Acceptance criteria
- [ ] A 500-row file with errors returns every error with its row number.
- [ ] Commit is idempotent.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
