# BKZ-35 — Inbox UI and admin announcements

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 5 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 17, 34 contract, 51 |
| Branch | `feat/bkz-35-inbox-ui` |
| Labels | `owner:mohith`, `area:mobile` |

> **Reassigned to Mohith on 2026-12-03.** Jaishree isn't starting screens for now, and payment milestone M2 needs the admin on staging. The "For Jaishree: parts and steps" section below is kept for reference.

## Read first
- BKZ-34 card
- BKZ-51 card (the polling and unread-count hooks you use)

## Paths you may change
- `apps/mobile/app/(customer)/inbox/**`
- `apps/mobile/app/(delivery)/inbox/**`
- `apps/mobile/src/features/inbox/**`
- `apps/admin/src/routes/announcements/**`

## Scope
- Inbox list, unread badge on the bell, mark read/all read, deep links; admin announcement composer and sent list.
- Refreshing (open, foreground, every 60 s, stop in background) and the unread count come from the ready-made hooks in BKZ-51 (Mohith). No timers or app-state code of your own.

## Acceptance criteria
- [ ] The badge shows the count from `useUnreadCount()` (BKZ-51), and the inbox list refreshes through `useInboxPolling()`.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-14** and **BKZ-17** merged: the admin and mobile shells.
> - **BKZ-34 contract** merged: the notification and announcement schemas, hooks and mocks exist.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- the BKZ-51 card
- `docs/PRODUCT.md` BR-11 and §5
- the contract and hook files the steps name
- the "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-35-inbox-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Customer inbox list with mark read and mark all read | ⏸ **BKZ-51** merged (the inbox refreshes through its hook) |
| 2 | Delivery inbox, reusing part 1's components | ⏸ **BKZ-51** merged |
| 3 | Bell badge showing `useUnreadCount()`, and deep links from an item to its screen | ⏸ **BKZ-51** merged |
| 4 | Admin announcement composer and sent list | — (part 4 can go first) |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-34's contract is merged. Until then, don't start coding.
