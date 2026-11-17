# BKZ-14 — Admin shell: login, navigation, role-aware layout

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 06, 10 |
| Branch | `feat/bkz-14-admin-shell` |
| Labels | `owner:mohith`, `area:admin` |

## Read first
- docs/roles/MOHITH.md

## Paths you may change
- `apps/admin/src/**`

## Scope
- Login, session handling, sidebar by role, header, route guards, 403 page, API client wiring with auth.

## Acceptance criteria
- [ ] Staff never sees Super-Admin-only menu items or routes.
- [ ] Jaishree can add a route folder and it appears in navigation for the right roles.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
