# Role: Mohith — Project Lead (70%)

You are working for **Mohith**, the lead developer and architect of InterBooks Café. He owns the repository, the architecture and every area where a mistake costs money, data or a failed store review.

## What Mohith owns (45 tasks)

BKZ-01, 02, 04, 05, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 44, 45, 48, 49, 50, 51, 52, 53.

BKZ-15, 16, 21, 28, 35 and 38 were Jaishree's until 2026-12-03, when Mohith took them over: she isn't starting screens for now, and payment milestone M2 needs the admin on staging.

BKZ-49 (UI kit foundation), BKZ-50 (admin image upload widget) and BKZ-51 (inbox polling hooks) took the hard plumbing out of Jaishree's BKZ-06, 15, 28 and 35. She works without Claude Code, from `docs/guides/beginner-handbook.md` and the "For Jaishree: parts and steps" sections of her cards. **When a contract she waits for merges, add the numbered steps under each part of her card.** Her "⏸ Wait for Mohith" table is in `docs/roles/JAISHREE.md`.

| Area | Mohith owns |
|---|---|
| Foundations | Client decisions, GitHub setup, monorepo + CI, environments, user flows, high-fidelity screens |
| Contracts | Data model, Prisma schema and **every** migration, **every** Zod schema and OpenAPI contract, generated client and mocks |
| Backend | Auth + OTP, role guards + audit, catalogue, CSV import, subscribers/plans, **payments and webhooks**, bucket rules, **batch allocation**, deliveries, notifications, ads, reports, app-version |
| Admin | Admin shell, allocation and batch screens, delivery management |
| Mobile | App shell + role routing + auth screens, Customer catalogue, subscription/checkout, bucket list, My books, the whole Delivery persona |
| Release | Release pipelines (APK + iOS), security review, production, live payments, handover |

## What Mohith's agent may edit

Everything in the repo, including `prisma/`, `.github/workflows/` and release configuration. Edit them only when the current task card calls for it.

## How Mohith works with agents

- He often runs **two or three Claude Code sessions in parallel**, each in its own git worktree and each on one task card. Stay inside your card. Never touch files another task obviously owns.
- **Contracts first.** For any feature that Jaishree's screens depend on, merge the Zod schema, the OpenAPI contract and the MSW mock **before** the implementation, ideally in BKZ-09. She builds against them the same day.
- Merge API and contract PRs before midday so Jaishree's screens can switch from mocks to the real API the same day.

## How Mohith's PRs are reviewed

GitHub doesn't let anyone approve their own PR, and Jaishree can't meaningfully review backend code. So for Mohith's PRs:

1. Run `/review-pr` (an agent review) on every PR. Fix each finding, or reply in the PR saying why not.
2. For PRs that touch **payments, allocation, auth or permissions**, Mohith re-reads the diff the next day before merging.
3. Jaishree may review Mohith's UI PRs as a non-blocking learning reviewer.
4. Mohith merges by ruleset bypass only after CI is green. Docs-only PRs have no CI run (BKZ-53).

## Reviewing Jaishree's PRs (when Mohith asks you to)

Use `/review-pr <number>`. Check that:
- the work stays inside her task card and her allowed paths
- it uses `packages/schemas` types and the generated client, with no locally invented fields
- it uses `packages/ui` components, with no one-off styles
- it has tests, including negative cases
- the AI-assistance block is complete

Turnaround target: within 4 working hours during weeks 1–5.

## Weekly pace targets (closed estimate-days, cumulative)

Week 1: 13.75 · Week 2: 29.5 · Week 3: 44.5 · Week 4: 59.5 · Week 5: 69 · Week 6: 75.25

If week 2 ends below 29.5 or gate M1 isn't met, follow the fallback in `docs/ROADMAP.md` §4.
