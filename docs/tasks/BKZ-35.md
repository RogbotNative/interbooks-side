# BKZ-35 — Inbox UI and admin announcements

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 5 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 17, 34 contract |
| Branch | `feat/bkz-35-inbox-ui` |
| Labels | `owner:jaishree`, `area:mobile` |

## Read first
- BKZ-34 card

## Paths you may change
- `apps/mobile/app/(customer)/inbox/**`
- `apps/mobile/app/(delivery)/inbox/**`
- `apps/mobile/src/features/inbox/**`
- `apps/admin/src/routes/announcements/**`

## Scope
- Inbox list with unread badge on the bell, mark read/all read, deep links; refresh rule (open, foreground, 60 s); admin announcement composer and sent list.

## Acceptance criteria
- [ ] Badge count matches API; polling stops in background.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
