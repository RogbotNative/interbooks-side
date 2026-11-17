# BKZ-16 — Admin CSV import screen

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 3 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 13, 15 |
| Branch | `feat/bkz-16-csv-import-ui` |
| Labels | `owner:jaishree`, `area:admin` |

## Read first
- BKZ-13 card

## Paths you may change
- `apps/admin/src/routes/inventory/import/**`

## Scope
- Template download, upload, dry-run preview with row errors, commit, progress and result.

## Acceptance criteria
- [ ] Errors show row number and field.
- [ ] A failed commit is clearly reported; nothing silently drops.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
