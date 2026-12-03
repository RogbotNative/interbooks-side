# BKZ-51 — Inbox polling and unread badge hooks (mobile)

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | 17, 34 contract |
| Branch | `feat/bkz-51-inbox-polling` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md BR-11 (in-app only; refresh on open, on returning to the foreground, and every 60 s while open)
- docs/ARCHITECTURE.md §3 (Polling: `?updatedSince=`)
- docs/tasks/BKZ-35.md (the inbox screens that use these hooks)

## Paths you may change
- `apps/mobile/src/lib/inbox-polling/**`

## Scope
- `useInboxPolling()` refreshes the inbox on app open, when the app returns to the foreground, and every 60 s while it's in the foreground. It stops while the app is in the background, and uses `?updatedSince=` to fetch only new items.
- `useUnreadCount()` provides the number for the bell badge.
- Both hooks work for the Customer and the Delivery persona.
- A short usage note so BKZ-35 screens only call the hooks: no timers or app-state code in the screens.

## Acceptance criteria
- [ ] A test with a mocked app state proves there are no requests while the app is in the background (negative case).
- [ ] The interval is 60 s and is reset when the app returns to the foreground.
- [ ] The unread count matches the API response.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Inbox screens, the bell UI and the admin announcement composer (BKZ-35, Jaishree).
- Push notifications (never: AGENTS.md §5 rule 7).
- Anything not listed above. Note it under Follow-ups in the PR.
