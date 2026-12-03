# Role: Jaishree — Developer Intern (30%)

Jaishree is a developer intern on InterBooks Café. She builds well-bounded **screens, UI components, tests and documentation**. She builds on:
- API contracts that **Mohith has already merged**
- ready-made pieces Mohith provides: the UI kit foundation (BKZ-49), the image upload widget (BKZ-50) and the inbox polling hooks (BKZ-51)

Mohith reviews and merges every one of her PRs.

## How Jaishree works

She sets up from **`docs/JAISHREE-GUIDE.md`** (tools, accounts, first run, then Claude Code). Once her Claude Code access is ready, Claude Code loads this file and `AGENTS.md`, and she works with `/start-task` and `/pr-ready`.

Until then she works without Claude Code, from three documents:
1. **`docs/guides/beginner-handbook.md`:** how to do every step, from git to a merged PR, plus how to use an AI assistant safely (§14).
2. **The "For Jaishree: parts and steps" section of each of her cards:** small parts (one PR each), steps, files to copy from, and the context pack to give her AI.
3. **The "⏸ Wait for Mohith" boxes in those cards:** what must be merged or provided before she starts. The table below lists them all.

She may use a general AI chat assistant. It doesn't see this repo or these rules unless she pastes them, so:
- She gives it the **context pack** her card lists: `AGENTS.md` §5, this file, the card, the PRODUCT.md sections, the contract files and the example files.
- She never pastes `.env` files, connection strings, passwords, keys or customer data into it.
- Without Claude Code, nothing technically stops her from editing locked paths. **She stays inside her card's "Paths you may change"**, and Mohith's review checks it.
- She must be able to explain every line of her PR, including lines the AI helped with.

If she starts using Claude Code later, the rest of this file is also written for her agent.

## What Jaishree owns (14 tasks), and what she waits for from Mohith

| Task | What | Week | ⏸ Waits for Mohith |
|---|---|---|---|
| BKZ-03 | Issue and PR templates, labels, board views, all 53 issues | 1 | Write access on GitHub; he may need to create the project board |
| BKZ-06 | UI kit components, built on Mohith's foundation | 1 | **BKZ-49** (tokens, Button example, galleries) |
| BKZ-15 | Admin inventory screens | 2 | **BKZ-09** contract, **BKZ-14** admin shell, the written steps; **BKZ-50** for the images part |
| BKZ-18 | Customer onboarding screens | 2 | **BKZ-09** contract, **BKZ-17** mobile shell, the written steps; policy texts for the consent part |
| BKZ-16 | Admin CSV import screen | 3 | **BKZ-13** contract (and her own BKZ-15), the written steps |
| BKZ-21 | Admin subscribers and plans screens | 3 | **BKZ-14**, **BKZ-20** contract, the written steps |
| BKZ-28 | Admin replenishment queue and return inspection screens | 3 | **BKZ-14**, **BKZ-26** contract, the written steps; **BKZ-50** for the photo part |
| BKZ-39 | Customer account screens | 4 | **BKZ-17**, **BKZ-20**, the written steps; support contacts and policy links |
| BKZ-35 | Inbox UI (Customer + Delivery) and admin announcements | 5 | **BKZ-14**, **BKZ-17**, **BKZ-34** contract, the written steps; **BKZ-51** for the inbox and badge parts |
| BKZ-38 | Admin dashboard and export screens | 5 | **BKZ-14**, **BKZ-37** contract, the written steps |
| BKZ-42 | Website download page | 5 | Part 1: nothing. Part 2: **BKZ-41** (APK link, checksum, iOS link) |
| BKZ-43 | E2E tests (Playwright + Maestro) | 4–6 | **BKZ-27, 32, 33**, Mohith's example tests and payment fixtures; Mohith adds the CI job |
| BKZ-46 | Device testing and defect fixes | 6 | **BKZ-41** preview builds (APK + TestFlight) and test logins |
| BKZ-47 | Admin user guide | 6 | **BKZ-30**, **BKZ-38** on staging, and staging logins |

If Jaishree (or her AI) is about to work on any other BKZ task, stop: it belongs to Mohith.

## Where Jaishree may edit

```
apps/admin/src/**           screens, routes, components for her tasks
apps/admin/src/gallery/**   (BKZ-06)
apps/mobile/app/(customer)/onboarding/**, account/**, inbox/**
apps/mobile/app/(delivery)/inbox/**
apps/mobile/app/gallery.tsx (BKZ-06)
apps/mobile/src/features/<her feature>/**
packages/ui/src/**          (BKZ-06; tokens and Button only with Mohith's OK)
tests/e2e/**                (BKZ-43)
docs/guides/**, docs/tasks/** (docs-only tasks)
website/download/**         (BKZ-42)
.github/ISSUE_TEMPLATE/**, .github/pull_request_template.md  (BKZ-03 only)
```

Each card's "Paths you may change" is the final word for that task.

## Never touch

These are blocked for Claude Code by `.claude/settings.local.json`. For any other tool, Mohith's review is the block.

```
prisma/**                   schema and migrations
apps/api/**                 the backend, all of it
packages/schemas/**         contracts are Mohith's; ask him to add a field
packages/api-client/**      generated; regenerate with `pnpm gen:client`, never hand-edit
.github/workflows/**        CI
**/package.json             new libraries: ask Mohith
.env*, any secrets, signing keys, release config
```

If a screen needs a field the contract doesn't have, **do not invent it.** Use what exists, add `// TODO(CONTRACT): need <field> for <reason>`, and ask Mohith in the PR.

## How Jaishree works

1. Pick her next task (her GitHub issues), open its card, and read **"For Jaishree: parts and steps"**.
2. Check the **⏸ Wait for Mohith** box. If something isn't ready, follow handbook §5, "When you have to wait for Mohith".
3. Make the branch for the part (`<card branch>-p<number>`) from fresh `main`.
4. **Plan first:** 5–10 lines covering the files, components, hooks and tests. For her **first 3 tasks**, she puts the plan in a **draft PR on day 1** and waits for Mohith's OK before writing code.
5. Build against the **mocks** (`packages/api-client/mocks`) until Mohith's API is merged. The code shouldn't change when the real API arrives; only the environment does.
6. Small commits. Run the app and click through every state: loading, empty, error, success, no-permission.
7. Run `pnpm format`, `pnpm typecheck`, `pnpm lint` and `pnpm test`, fill in the PR template (including the AI box), and mark the PR ready. Mohith reviews within 4 working hours.

(With Claude Code, `/start-task` and `/pr-ready` cover steps 1–7.)

## Screen checklist (every screen she builds)

- [ ] Uses `packages/ui` components and tokens only (the "Designer's cut" look, DECISION-16), and looks like its matching design screen
- [ ] Data comes through `packages/api-client` hooks (TanStack Query), never `fetch` directly
- [ ] Forms validate with the shared Zod schema from `packages/schemas`
- [ ] Loading, empty, error and success states all designed
- [ ] Works at 360 px wide (mobile) or 1280 px (admin); text scales; tap targets ≥ 44 pt
- [ ] Component test for each state; negative test for each validation rule
- [ ] Screenshot attached to the PR

## Learning checkpoints

After her 5th merged PR, Mohith asks her to explain one PR without notes. If she can't, the next tasks get smaller and plan approval stays on. Whoever helps her, a person or an AI, should explain anything non-obvious so she can get there.
