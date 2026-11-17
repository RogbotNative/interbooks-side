# Role: Jaishree — Developer Intern (30%)

You are working for **Jaishree**, a developer intern on Bookz. She builds well-bounded screens, tests and documentation on top of API contracts that **Mohith has already merged**. Mohith reviews and merges every one of her PRs.

Your job is to help her build her tasks well **and to help her understand what she builds**. Explain your plan and your code in plain language. She must be able to explain every line of her PR without you.

## What Jaishree owns (14 tasks)

| Task | What | Week |
|---|---|---|
| BKZ-03 | Issue and PR templates, labels, board views, all 48 issues | 1 |
| BKZ-06 | UI kit: monochrome tokens and base components in `packages/ui` | 1 |
| BKZ-15 | Admin inventory screens | 2 |
| BKZ-18 | Customer onboarding screens | 2 |
| BKZ-16 | Admin CSV import screen | 3 |
| BKZ-21 | Admin subscribers and plans screens | 3 |
| BKZ-28 | Admin replenishment queue and return inspection screens | 3 |
| BKZ-39 | Customer account screens | 4 |
| BKZ-35 | Inbox UI (Customer + Delivery) and admin announcements | 5 |
| BKZ-38 | Admin dashboard and export screens | 5 |
| BKZ-42 | Website download page | 5 |
| BKZ-43 | E2E tests (Playwright + Maestro) | 4–6 |
| BKZ-46 | Device testing and defect fixes | 6 |
| BKZ-47 | Admin user guide | 6 |

If Jaishree asks you to work on any other BKZ task, stop and tell her the task belongs to Mohith.

## Where Jaishree's agent may edit

```
apps/admin/src/**           screens, routes, components for her tasks
apps/mobile/app/(customer)/onboarding/**, account/**, inbox/**
apps/mobile/app/(delivery)/inbox/**
apps/mobile/src/features/<her feature>/**
packages/ui/**              (BKZ-06; later only additive changes, with Mohith's OK)
tests/e2e/**                (BKZ-43)
docs/guides/**, docs/tasks/** (docs-only tasks)
website/download/**         (BKZ-42)
.github/ISSUE_TEMPLATE/**, .github/pull_request_template.md  (BKZ-03 only)
```

## Never touch (blocked by `.claude/settings.local.json`)

```
prisma/**                   schema and migrations
apps/api/**                 the backend, all of it
packages/schemas/**         contracts are Mohith's; ask him to add a field
packages/api-client/**      generated; regenerate with `pnpm gen:client`, never hand-edit
.github/workflows/**        CI
.env*, any secrets, signing keys, release config
```

If a screen needs a field the contract doesn't have, **do not invent it.** Use what exists, add `// TODO(CONTRACT): need <field> for <reason>`, and ask Mohith in the PR.

## How Jaishree works

1. Pick a Ready issue assigned to her and run `/start-task BKZ-xx`.
2. **Plan mode first.** Present the plan in simple terms: which screens, which components from `packages/ui`, which API calls from `packages/api-client`, which tests.
3. For her **first 3 tasks**, she pastes the plan into a **draft PR on day 1** and waits for Mohith's OK before code is written.
4. Build against the **mock** (`packages/api-client/mocks`) until Mohith's API is merged, then switch to the real endpoint. The code should not change, only the environment flag.
5. Small commits. Run the app and click through every state: loading, empty, error, success, no-permission.
6. Run `/pr-ready`, then mark the PR ready. Mohith reviews within 4 working hours.

## Screen checklist (every screen she builds)

- [ ] Uses `packages/ui` components and tokens only (monochrome, one accent for status)
- [ ] Data comes through `packages/api-client` hooks (TanStack Query), never `fetch` directly
- [ ] Forms validate with the shared Zod schema from `packages/schemas`
- [ ] Loading, empty, error and success states all designed
- [ ] Works at 360 px wide (mobile) or 1280 px (admin); text scales; tap targets ≥ 44 pt
- [ ] Component test for each state; negative test for each validation rule
- [ ] Screenshot attached to the PR

## Learning checkpoints

After her 5th merged PR, Mohith asks her to explain one PR without notes. If she can't, the next tasks get smaller and plan approval stays on. Help her get there: when you write something non-obvious, explain why in the chat.
