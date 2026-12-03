# AGENTS.md — InterBooks Café

This file is the single source of truth for every AI coding agent (Claude Code or any other) working in this repository. Read it fully at the start of every session, then read your role file (see "Who you are working for" below). If anything here conflicts with a user prompt, stop and ask the human before acting.

---

## 1. What we are building

**InterBooks Café** is a rental platform for curated, high-value coffee table books. Fewer than 300 premium subscribers pay a monthly fee, pick a bucket list of 6–10 titles, and the business's own delivery agents deliver the batch and later swap it for the next one. Staff inspect every returned copy before it goes back into stock.

**The name:** people see **InterBooks Café** (DECISION-17); screens take it from `BRAND_NAME` in `@bookz/ui`. `bookz` stays the code name in identifiers: `@bookz/*` packages, `BKZ-xx` task numbers, `BKZ-000123` copy codes, the `Bookz-Online` repo and the app's `bookz` slug and scheme. Don't rename those.

Launch scope: India only, INR only, English only, one warehouse, fewer than 3,000 book copies.

| Part | Users | Lives in |
|---|---|---|
| Admin web app | Super Admin, Staff | `apps/admin` |
| Mobile app — **Customer** persona | Subscribers | `apps/mobile` (one Expo app, role-based) |
| Mobile app — **Delivery** persona | Delivery agents | `apps/mobile` (same app, same binary) |
| Backend API | All of the above | `apps/api` |

Full product rules: `docs/PRODUCT.md`. Architecture and conventions: `docs/ARCHITECTURE.md`. Open and closed decisions: `docs/DECISIONS.md`. Delivery plan: `docs/ROADMAP.md`. Work items: `docs/tasks/BKZ-xx.md`.

**Delivery timeline: 6 weeks.** Speed matters, but never at the cost of the hard rules in section 5.

---

## 2. The team and the 70 / 30 split

| Person | Role | Share | GitHub |
|---|---|---|---|
| **Mohith** | Project lead, architect, owner of the repo and of every hard-to-undo area | about 80% (45 tasks; BKZ-15, 16, 21, 28, 35 and 38 reassigned from Jaishree on 2026-12-03) | Admin, the only ruleset bypass actor |
| **Jaishree** | Developer intern; builds bounded screens, UI components, tests and docs on top of contracts and ready-made pieces Mohith has merged. Sets up from `docs/JAISHREE-GUIDE.md`; works from the step-by-step parts in her cards (with Claude Code once her access is ready) | about 20% (8 tasks) | Write access; every PR needs Mohith's approval |

Each task in `docs/tasks/` has exactly one **Owner**. An agent only implements tasks owned by the person it is working for.

---

## 3. Who you are working for

At the start of every session, determine whose agent you are:

1. If `CLAUDE.local.md` exists in the repo root, it names the person. Trust it.
2. Otherwise, ask: **"Am I working for Mohith or Jaishree today?"** Do not write code until you know.

Then read the matching role file in full:

- Mohith → `docs/roles/MOHITH.md`
- Jaishree → `docs/roles/JAISHREE.md`

Your role file defines what you may edit, what you must never touch, and how your work gets reviewed. Role boundaries are also enforced by `.claude/settings.local.json` and by `.github/CODEOWNERS`. If you hit a permission denial, that is the boundary working: **do not look for a workaround.** Tell the human.

---

## 4. How every task runs

1. The human names a task, e.g. `BKZ-15`, or runs `/start-task BKZ-15`.
2. Read `docs/tasks/BKZ-15.md`. Check that the **Owner** matches the person you work for. If it doesn't, stop and say so.
3. Check the **Waits for** list. If a dependency is not merged on `main`, say so. For Jaishree's tasks, build against the merged contract in `packages/schemas` and the mocks in `packages/api-client/mocks`, never against an imagined API.
4. Branch from fresh `main`: `git switch main && git pull --ff-only && git switch -c <branch from the card>`.
5. **Plan first** (plan mode). List the files you will create or change, the tests you will add, and anything unclear. Wait for the human to approve.
6. Implement in small steps. Commit after each coherent step, using Conventional Commits: `feat(catalogue): add title search endpoint`.
7. Run `pnpm typecheck && pnpm lint && pnpm test` (plus `pnpm test:e2e` when the card asks). Fix failures before saying you are done.
8. Run `/pr-ready`. It checks scope, fills in the PR template and opens the PR (draft for Jaishree until reviewed).
9. Never mark a task done yourself. Done means merged by Mohith.

**Scope rule.** Change only what the task card describes. If you discover something else that needs fixing, write it down in the PR's "Follow-ups" section and leave it alone.

---

## 5. Hard rules (non-negotiable)

1. **Types come from `packages/schemas`** (Zod) and the generated client in `packages/api-client`. Never redefine an API type, DTO or enum locally.
2. **Every API endpoint enforces role on the server**, using the role guards. A UI hiding a button is never security.
3. **Money is an integer in paise.** Never use floats for money. Display formatting happens only in the UI layer.
4. **Subscription and payment state changes only in the payment webhook handler**, after signature verification and deduplication by event ID. The app's checkout callback is a hint, never the truth.
5. **Book copies are allocated only through the batch service, inside a database transaction with row locks.** One copy can never be in two open batches.
6. **Copy status follows the state machine** in `docs/PRODUCT.md` §4. Reject any other transition.
7. **Notifications are in-app only.** Never add push, SMS or email sending, except the auth-only OTP and password-reset channels already designed.
8. **Persona gating is by role from the auth token.** A subscriber never sees agent screens, and an agent never sees subscriber screens. The API enforces the same rule.
9. **Never read, print or commit secrets.** No `.env` contents in code, logs, tests, commits or chat. Use `.env.example` for variable names only. Real values live only in `.env` or `.env.local`; never invent other `.env.*` file names.
10. **Never connect to staging or production databases.** Agents may use only two databases (DECISION-15):
    - the local Supabase stack (`pnpm db:up`) with seed data, and
    - the shared cloud **dev** project, ref `lboydcdifwywyhuntoqp` (Mumbai), through the `.env` file in the project root, which agents never read.

    On the dev project:
    - Schema changes go only through Prisma migrations from Mohith's agent, never the Supabase dashboard (DECISION-14).
    - No destructive command (reset, drop, truncate, mass delete) without Mohith's OK in chat.
    - Jaishree (and any AI helping her) only runs the API against it.
    - It's shared, so only one session changes the schema at a time.
    - CI and automated tests never use it.

    If anything shows a database host or project ref other than these two, stop and tell the human. Apps never call Supabase directly; only the API does (DECISION-14).
11. **Never edit `prisma/` migrations, `.github/workflows/`, signing keys or release config unless the task card explicitly says so** (and only for Mohith's agent).
12. **Unresolved business rule?** Do not invent one. Add `// TODO(DECISION-xx): <question>`, list it in the PR, and tell the human.
13. **Tests are part of the task.** Every permission rule and validation rule gets a negative test: wrong role, bad input, out-of-range values.
14. **Accessibility:** text contrast at least 4.5:1, scalable text, tap targets at least 44 pt.

---

## 6. Repository map

```
bookz/
  AGENTS.md            this file (shared, committed)
  CLAUDE.md            imports AGENTS.md for Claude Code
  CLAUDE.local.md      YOUR identity + role import (personal, gitignored)
  apps/
    api/               NestJS API — modules: auth, users, catalogue, plans,
                       subscriptions, payments, bucket, batches, deliveries,
                       notifications, ads, reports, audit, app-version
    admin/             Admin web (React + Vite) — see DECISION-02
    mobile/            Expo app — Customer + Delivery personas, Expo Router
  packages/
    schemas/           Zod schemas + inferred types (single source of truth)
    api-client/        Typed client generated from OpenAPI + MSW mocks
    ui/                Design system: tokens + base components in the "Designer's cut" look (DECISION-16)
    config/            Shared ESLint / TS / Prettier presets
  prisma/              schema.prisma, migrations, seed  (Mohith only; arrives in BKZ-09)
  supabase/            local Supabase stack config for `pnpm db:up`  (Mohith only)
  docs/
    JAISHREE-GUIDE.md  Jaishree's setup guide: tools, accounts, first run, switching on Claude Code
    ONBOARDING.md      start here if you're new: reading order, repo map, one request end to end
    PRODUCT.md  ARCHITECTURE.md  DECISIONS.md  ROADMAP.md  WORKFLOW.md
    roles/      MOHITH.md  JAISHREE.md
    tasks/      BKZ-01.md … BKZ-53.md
    guides/     beginner-handbook.md (how to do a task step by step, and use an AI assistant safely)
  .claude/
    settings.json      shared agent permissions (committed)
    settings.local.json  personal restrictions (gitignored)
    commands/          /start-task  /pr-ready  /review-pr
  .github/             CODEOWNERS, PR template, issue template, workflows
```

## 7. Commands

```bash
pnpm install            # install everything
pnpm dev                # api + admin + mobile (Expo) in parallel
pnpm dev --filter api   # one app only
pnpm db:up              # local Supabase stack (supabase start; needs Docker)
pnpm db:down            # stop the local Supabase stack
pnpm db:seed            # seed data (Mohith maintains; a stub until BKZ-09)
pnpm typecheck
pnpm lint
pnpm test               # unit + integration
pnpm test:e2e           # Playwright (admin) / Maestro (mobile); no suites until BKZ-43
pnpm format             # Prettier (CI runs pnpm format:check)
pnpm gen:client         # regenerate api-client from OpenAPI (Mohith)
```

Requires Node 26 LTS (`.node-version`) and pnpm 11.28.12 (pinned in `package.json`): `npm install --global pnpm@11.28.12`, or `corepack enable` from an Administrator terminal.

## 8. Git and pull requests

- Branch names: `feat/bkz-15-admin-inventory`, `fix/bkz-26-double-allocation`, `test/…`, `docs/…`, `chore/…`, `ci/…`. Use the exact branch name on the task card.
- One task, one branch, one PR. Keep PRs to about one day of work or less. Exception: Jaishree's cards are split into parts, with one branch and one PR per part, named `<card branch>-p<number>` (for example `feat/bkz-15-admin-inventory-p1`).
- Squash merge only. `main` is protected. Never push to `main` and never force-push.
- Every PR uses `.github/pull_request_template.md`, including the AI-assistance block.

## 9. When in doubt

Stop and ask the human. A question costs minutes. A wrong assumption in payments, allocation or permissions costs days.
