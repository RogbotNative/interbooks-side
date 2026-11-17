# BKZ-38 — Admin dashboard and export screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 5 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 14, 37 contract |
| Branch | `feat/bkz-38-dashboard-ui` |
| Labels | `owner:jaishree`, `area:admin` |

## Read first
- BKZ-37 card

## Paths you may change
- `apps/admin/src/routes/dashboard/**`
- `apps/admin/src/routes/exports/**`

## Scope
- Tiles linking to filtered lists; export buttons using current filters.

## Acceptance criteria
- [ ] Revenue tile hidden for Staff.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
