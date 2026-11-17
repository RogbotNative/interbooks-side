# BKZ-15 — Admin inventory screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 2 |
| Estimate | 3–5 days (pre-agent sizing) |
| Waits for | 09 contract, 14 |
| Branch | `feat/bkz-15-admin-inventory` |
| Labels | `owner:jaishree`, `area:admin` |

## Read first
- docs/PRODUCT.md §5
- approved screens from BKZ-08

## Paths you may change
- `apps/admin/src/routes/inventory/**`

## Scope
- Title list (search, filters by category/status/condition, pagination), title create/edit form with images, copies table with status badges, categories and tags management.
- Uses api-client hooks; mock until BKZ-12 merges.

## Acceptance criteria
- [ ] All states designed: loading, empty, error, no permission.
- [ ] Form validation uses the shared Zod schema; negative tests for each rule.
- [ ] Works at 1280 px; screenshots in the PR.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
