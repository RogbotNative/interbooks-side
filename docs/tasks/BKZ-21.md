# BKZ-21 — Admin subscribers and plans screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 3 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 20 contract |
| Branch | `feat/bkz-21-subscribers-ui` |
| Labels | `owner:jaishree`, `area:admin` |

## Read first
- BKZ-20 card

## Paths you may change
- `apps/admin/src/routes/subscribers/**`
- `apps/admin/src/routes/plans/**`

## Scope
- Pending approvals queue, subscriber detail (profile, address, plan, subscription, bucket, batches), approve/reject/suspend with reason, plan list and form.

## Acceptance criteria
- [ ] Money shown from paise correctly (₹ formatting) and entered safely.
- [ ] Super-Admin-only actions hidden for Staff and refused by API.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
