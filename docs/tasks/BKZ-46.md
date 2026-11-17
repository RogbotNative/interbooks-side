# BKZ-46 — Device testing and defect fixes (Jaishree's share)

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 6 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 41 |
| Branch | `fix/bkz-46-uat-jaishree` |
| Labels | `owner:jaishree`, `area:mobile` |

## Read first
- Device matrix in the roadmap

## Paths you may change
- `apps/admin/src/routes/** (her screens)`
- `apps/mobile/** (her features)`

## Scope
- Test on minimum iOS, current iOS, small-screen iPhone, Android 8 low-end, current mid-range Android; fix defects in her own screens; log others for Mohith.

## Acceptance criteria
- [ ] Device test results recorded in the test report.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
