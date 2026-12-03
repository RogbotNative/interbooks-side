# BKZ-39 — Customer account screens

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 4 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 17, 20 |
| Branch | `feat/bkz-39-account-ui` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §5

## Paths you may change
- `apps/mobile/app/(customer)/(tabs)/account/**`
- `apps/mobile/src/features/account/**`

## Scope
- Profile, address edit (blocked when a visit is scheduled), payment/subscription status, support contacts, terms and privacy links, logout, deletion request with confirmation.

## Acceptance criteria
- [ ] Deletion request shows its status; cannot be submitted twice.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-17** merged: the mobile shell with the account tab.
> - **BKZ-20** merged: the subscriber, address, subscription and deletion-request contract and API.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §5 (Account), §4.4 and BR-07
- the contract and hook files the steps name
- the mobile "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-39-account-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Profile view and edit | — |
| 2 | Address edit, blocked when a visit is scheduled (negative test) | — |
| 3 | Subscription and payment status, support contacts, terms and privacy links | ⏸ The support contacts and policy links from the client, passed on by Mohith |
| 4 | Logout, and a deletion request with confirmation and status. It can't be sent twice (negative test) | — |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-17 and BKZ-20 are merged. Until then, don't start coding.
