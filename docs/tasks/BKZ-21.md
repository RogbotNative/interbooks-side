# BKZ-21 — Admin subscribers and plans screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 3 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 20 contract |
| Branch | `feat/bkz-21-subscribers-ui` |
| Labels | `owner:mohith`, `area:admin` |

> **Reassigned to Mohith on 2026-12-03.** Jaishree isn't starting screens for now, and payment milestone M2 needs the admin on staging. The "For Jaishree: parts and steps" section below is kept for reference.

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

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-14** merged: the admin shell, including how a page knows the user's role.
> - **BKZ-20 contract** merged: the subscriber and plan schemas, hooks and mocks exist.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §2 (who can do what), §4.3, §4.4 and BR-10 (money in paise)
- the contract and hook files the steps name
- the admin "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-21-subscribers-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Pending approvals queue (list) | — |
| 2 | Subscriber detail page, read-only (profile, address, plan, subscription, bucket, batches) | — |
| 3 | Approve, reject and suspend actions with a reason (negative test: no reason given) | — |
| 4 | Plan list with prices shown in ₹, formatted from paise | — |
| 5 | Plan form: rupees typed in, paise saved. Super-Admin-only actions hidden for Staff (role test) | — |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-20's contract is merged. Until then, don't start coding.
