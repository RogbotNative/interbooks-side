# BKZ-47 — Admin user guide

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 6 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 30, 38 |
| Branch | `docs/bkz-47-admin-guide` |
| Labels | `owner:jaishree`, `area:docs` |

## Read first
- All admin screens on staging

## Paths you may change
- `docs/guides/admin-user-guide.md`

## Scope
- Task-based guide with screenshots: approvals, inventory, CSV import, allocation, deliveries, returns, payments view, announcements, ad banner, exports.

## Acceptance criteria
- [ ] Mohith reviews for accuracy; client receives it with handover.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
