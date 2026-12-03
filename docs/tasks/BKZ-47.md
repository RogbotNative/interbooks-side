# BKZ-47 — Admin user guide

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 6 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 30, 38 |
| Branch | `docs/bkz-47-admin-guide` |
| Labels | `owner:collaborator`, `area:docs` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- All admin screens on staging

## Paths you may change
- `docs/guides/admin-user-guide.md`
- `docs/guides/img/admin/**` (screenshots)

## Scope
- Task-based guide with screenshots: approvals, inventory, CSV import, allocation, deliveries, returns, payments view, announcements, ad banner, exports.

## Acceptance criteria
- [ ] Mohith reviews for accuracy; client receives it with handover.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-30 and BKZ-38** merged, and the admin screens are on **staging**.
> - A staging login for a **Super Admin** and for a **Staff** user, with test data only, sent privately.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- this card
- `docs/PRODUCT.md` §1, §2 and §5
- the cards of the screens a section describes

Ask it to help with wording only. Every step must come from what you actually see on staging. Never paste login details.

The reader is the client's office staff, not developers, so use simple English. Each part is one PR. Branch: `docs/bkz-47-admin-guide-p<number>`.

### How to write each section (the same every time)
1. **Goal:** one line, for example "Approve a new subscriber".
2. **Who can do it:** Super Admin, Staff, or both (PRODUCT §2).
3. **Steps:** numbered clicks, exactly as on screen, using the real button names.
4. **Screenshot:** save it in `docs/guides/img/admin/<section>-<n>.png` and link it. Only test data may be visible.
5. **If something goes wrong:** the common error messages and what to do.

| Part | Sections |
|---|---|
| 1 | Logging in; approvals; inventory |
| 2 | CSV import; allocation; deliveries |
| 3 | Returns; payments view; announcements; ad banner; exports |

**Done when:** every section in the card's scope is written, with screenshots, and Mohith has checked it for accuracy.
