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

**Where things stand and what to build next: sections 10–12 below.** The client pays against delivery milestones (§11). Speed matters, but never at the cost of the hard rules in section 5.

---

## 2. The team

| Person | Role | Owns | GitHub |
|---|---|---|---|
| **Mohith** | Project lead and architect. Decides with the client, records decisions, reviews and merges every PR | BKZ-01, 02, 07 and 08 (client decisions, GitHub setup, flows and design sign-off), plus the cards done or under way at the handover (§10), and BKZ-28, 30, 38 and 50 (taken back on 2026-12-04) | `RogbotNative`: admin, the only one who merges |
| **Collaborator** | Developer working with an AI agent. Builds the rest of the product (backend, admin, mobile, release) | **Every other open card** from 2026-12-03 (role file `docs/roles/COLLABORATOR.md`) | Write access; every PR needs Mohith's approval |
| Jaishree | Developer intern until 2026-12-03, now inactive. Her cards moved to Mohith, then to the collaborator | — | — |

Each task in `docs/tasks/` has exactly one **Owner**. An agent only implements tasks owned by the person it is working for.

---

## 3. Who you are working for

At the start of every session, determine whose agent you are:

1. If `CLAUDE.local.md` exists in the repo root, it names the person. Trust it.
2. Otherwise, ask: **"Am I working for Mohith or the collaborator today?"** Do not write code until you know. Templates for `CLAUDE.local.md` are in `docs/setup/`.

Then read the matching role file in full:

- Mohith → `docs/roles/MOHITH.md`
- the collaborator → `docs/roles/COLLABORATOR.md`
- (`docs/roles/JAISHREE.md` is kept for history only.)

Your role file defines what you may edit, what you must never touch, and how your work gets reviewed. Role boundaries are also enforced by `.claude/settings.local.json` and by `.github/CODEOWNERS`. If you hit a permission denial, that is the boundary working: **do not look for a workaround.** Tell the human.

---

## 4. How every task runs

1. The human names a task, e.g. `BKZ-15`, or runs `/start-task BKZ-15`.
2. Read `docs/tasks/BKZ-15.md`. Check that the **Owner** matches the person you work for. If it doesn't, stop and say so.
3. Check the **Waits for** list. If a dependency is not merged on `main`, say so. Screens build against the merged contract in `packages/schemas` and the mocks in `packages/api-client/mocks`, never against an imagined API.
4. Branch from fresh `main`: `git switch main && git pull --ff-only && git switch -c <branch from the card>`.
5. **Plan first** (plan mode). List the files you will create or change, the tests you will add, and anything unclear. Wait for the human to approve.
6. Implement in small steps. Commit after each coherent step, using Conventional Commits: `feat(catalogue): add title search endpoint`.
7. Run `pnpm typecheck && pnpm lint && pnpm test` (plus `pnpm test:e2e` when the card asks). Fix failures before saying you are done.
8. Run `/pr-ready`. It checks scope, fills in the PR template and opens the PR.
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
    - Schema changes go only through Prisma migrations from the agent whose card adds them, never the Supabase dashboard (DECISION-14).
    - No destructive command (reset, drop, truncate, mass delete) without Mohith's OK in chat.
    - It's shared, so only one session changes the schema at a time.
    - CI and automated tests never use it.
    - Access is by Supabase invitation (Mohith adds each developer to the project). Each developer copies the connection lines into their own root `.env`, which is never committed.

    If anything shows a database host or project ref other than these two, stop and tell the human. Apps never call Supabase directly; only the API does (DECISION-14).
11. **Never edit `prisma/` migrations, `.github/workflows/`, signing keys or release config unless the task card explicitly says so** (Mohith's or the collaborator's agent only, on a card they own).
12. **Unresolved business rule?** Do not invent one. Add `// TODO(DECISION-xx): <question>`, list it in the PR, and tell the human.
13. **Tests are part of the task.** Every permission rule and validation rule gets a negative test: wrong role, bad input, out-of-range values.
14. **Accessibility:** text contrast at least 4.5:1, scalable text, tap targets at least 44 pt.

---

## 6. Repository map

```
bookz/
  AGENTS.md            this file (shared, committed)
  CLAUDE.md            imports AGENTS.md for Claude Code
  CLAUDE.local.md      YOUR identity + role import (personal, gitignored; templates in docs/setup/)
  .env                 local secrets (gitignored, never committed, never read by agents)
  apps/
    api/               NestJS API: contracts for every module (*.contract.ts); auth is the
                       first real module; reads the root .env (src/config/dotenv.ts)
    admin/             Admin web (React + Vite + React Router 8): shell, guards, 15 sections in
                       src/routes/<section>/route.tsx, mock mode (src/mocks)
    mobile/            Expo app (Customer + Delivery personas): only the gallery screen so far
  packages/
    schemas/           Zod schemas + inferred types for every module (single source of truth)
    api-client/        Typed hooks generated from OpenAPI + MSW mocks (generated + stateful demo store)
    ui/                Design system: tokens, Button, BRAND_NAME, in the "Designer's cut" look (DECISION-16)
    config/            Shared ESLint / TS / Prettier presets
  prisma/              @bookz/db: schema.prisma (41 models), migrations, seed
  supabase/            local Supabase stack config for `pnpm db:up`
  docs/
    ONBOARDING.md      start here if you're new: reading order, repo map, one request end to end
    PRODUCT.md  ARCHITECTURE.md  DECISIONS.md  ROADMAP.md  WORKFLOW.md
    roles/      MOHITH.md  COLLABORATOR.md  (JAISHREE.md: history only)
    setup/      CLAUDE.local.md templates
    tasks/      BKZ-01.md … BKZ-56.md, and README.md (the index with owners and dependencies)
    guides/     beginner-handbook.md (how to do a task step by step, and use an AI assistant safely)
    JAISHREE-GUIDE.md  the former intern's setup guide (still a good first-run checklist)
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
pnpm db:seed            # seed: 50 titles, 200 copies, a user for every role
pnpm db:generate        # regenerate the Prisma client
pnpm typecheck
pnpm lint
pnpm test               # unit + integration
pnpm test:e2e           # Playwright (admin) / Maestro (mobile); no suites until BKZ-43
pnpm format             # Prettier (CI runs pnpm format:check)
pnpm gen:client         # regenerate api-client + mocks from the API's OpenAPI (never hand-edit generated files)
pnpm --filter admin dev:mock   # admin on the contract's mocks, no API or database needed
pnpm --filter admin build:demo # hostable static demo of that, in apps/admin/dist-demo (docs/guides/hosting-admin-demo.md)
```

Demo sign-in for the admin in dev, mock mode and the demo build: `admin@interbooks.test` (Super Admin) or `staff@interbooks.test` (Staff), any password. It's a stub that the production build (`pnpm --filter admin build`) leaves out. The real auth API exists since BKZ-10; the admin's switch to it is a follow-up.

Requires Node 26 LTS (`.node-version`) and pnpm 11.28.12 (pinned in `package.json`): `npm install --global pnpm@11.28.12`, or `corepack enable` from an Administrator terminal.

## 8. Git and pull requests

- Branch names: `feat/bkz-15-admin-inventory`, `fix/bkz-26-double-allocation`, `test/…`, `docs/…`, `chore/…`, `ci/…`. Use the exact branch name on the task card.
- One task, one branch, one PR. Keep PRs to about one day of work or less. A big card may be split into parts, with one branch and one PR per part, named `<card branch>-p<number>` (for example `feat/bkz-15-admin-inventory-p1`).
- Squash merge only, by Mohith, after green CI. Never push to `main`, never force-push, never use GitHub auto-merge (the repo is on GitHub Free, so `main` is protected by process, not rulesets).
- Every PR uses `.github/pull_request_template.md`, including the AI-assistance block.
- CI runs on every push to a PR. Push once per PR when you're ready, not after every commit, to save Actions minutes.

## 9. When in doubt

Stop and ask the human. A question costs minutes. A wrong assumption in payments, allocation or permissions costs days.

---

## 10. Where the project stands (handover, 3 December 2026)

**Built and working (on `main`):**

| Card | What exists |
|---|---|
| BKZ-04 | pnpm + Turborepo monorepo: NestJS API, React + Vite admin, Expo app, shared packages, CI (typecheck, lint, test, build, format) |
| BKZ-49 | UI kit foundation: Designer's cut tokens (`packages/ui/theme.css`, `tokens.ts`), fonts, `Button` (web + native), galleries |
| BKZ-09 | The whole contract:<br>• Zod schemas for every module (`packages/schemas/src`)<br>• route contracts (`apps/api/src/modules/*/*.contract.ts`)<br>• the OpenAPI document and generated hooks<br>• MSW mocks, including a stateful demo store with realistic Indian data<br>• Prisma schema (41 models), the first migration and the seed |
| BKZ-14 | Admin shell:<br>• login with a dev-only stub behind `AuthAdapter`, and the session<br>• a sidebar by role, a header, guards, and the 403 and 404 pages<br>• 15 sections registered from `apps/admin/src/routes/<section>/route.tsx` |
| BKZ-52, 54 | Admin mock mode (`pnpm --filter admin dev:mock`): every page runs on the mocks, answering as the signed-in role |
| BKZ-55 | Renamed from Bookz to InterBooks Café (DECISION-17); `BRAND_NAME` in `@bookz/ui` |
| BKZ-56 | Read-only data previews under each admin placeholder; each section's card deletes its `Preview.tsx` |
| BKZ-53 | CI skips docs-only and draft runs |
| BKZ-10 | Auth API (`apps/api/src/modules/auth`): email and password with argon2id and lockout, mobile OTP behind a dev-only SMS adapter, 15-minute access tokens with rotating hashed refresh tokens and reuse detection, logout, and the admin password reset by single-use link behind a dev-only email adapter. Integration tests run on a Testcontainers Postgres (needs Docker). **Awaits Mohith's next-day re-read** |
| BKZ-15 | Admin inventory: title list with search, filters and paging; title form; copies with status badges; categories and tags. The images part waits for BKZ-50 |
| BKZ-21 | Admin subscribers (approvals queue, detail, approve, reject and suspend with a reason, Super Admin only) and plans (list and form, money in integer paise) |
| BKZ-27 | Admin allocation and batches: the bucket-list queue, allocation with swap and remove, conflicts shown and recoverable, batch list and detail. **Awaits Mohith's next-day re-read** |
| — | Hostable admin demo: `pnpm --filter admin build:demo` builds the admin on mock data with the demo sign-in into `apps/admin/dist-demo`, for Cloudflare Pages (`docs/guides/hosting-admin-demo.md`). The production build stays free of both |
| — | The API reads the local `.env` from the project root, so git worktrees use the same file (DECISION-15) |

Screens built so far run on the mocks. Each section's card swaps its mocks for the real API once that API card lands.

**Not built yet:**
- every API module except auth (the contracts exist, the implementations don't)
- the other admin screens (the remaining sections show placeholders with read-only previews)
- the whole mobile app beyond its gallery
- payments, staging and release

**Getting started (the collaborator):**
1. Clone the repo, run `pnpm install`, and create `CLAUDE.local.md` from `docs/setup/CLAUDE.local.collaborator.md`.
2. Accept Mohith's Supabase invitation.
   - Copy `apps/api/.env.example` to `.env` in the project root and fill in the dev project's connection lines yourself.
   - Never commit them, and never paste them into chat.
3. For a local database, run `pnpm db:up` (Docker), then the migration and `pnpm db:seed`.
4. Run `pnpm typecheck && pnpm lint && pnpm test`, then `pnpm --filter admin dev:mock`, to see the admin.
5. Take the next card in §11's order. Use `/start-task BKZ-xx` and plan mode first.

**Open decisions and inputs that block work.** Don't guess; ask Mohith.
- **Hosting:** the API goes on **Cloudflare**; the product (Containers, which run NestJS unchanged, or a Workers rewrite) is Mohith's call. The admin fits Cloudflare Pages. The database stays Supabase. Don't write deploy config until it's recorded as a DECISION.
- **Pending decisions** in `docs/DECISIONS.md`: 05, 06, 07, 10, 11, 12, 13. Build to the default and keep it configurable.
- **Client inputs:**
  - Razorpay KYC and test keys (BKZ-22)
  - the catalogue CSV with images (BKZ-13)
  - the SMS provider and DLT registration, plus the email provider (DECISION-13)
  - Apple and Google developer accounts (BKZ-41)
  - privacy policy, terms and damage policy text
  - a Cloudflare account
- **Client change requests:** the client's sketches of 20 Nov 2026 raised change requests CR-01…CR-24. They're documented outside this repo and **pending the client's agreement: don't build them.**
- **No task card yet** for four admin pages that already have placeholders: Payments view, Staff accounts, Settings, Audit log. Propose cards to Mohith first.
- **The admin's real sign-in:** BKZ-10 has landed, so swapping the stub in `apps/admin/src/lib/auth` for a real adapter needs its own card. Note the httpOnly refresh cookie and what happens if logout fails.

---

## 11. Roadmap to the payment milestones

The client pays against these milestones. On the original plan week 3 ended about 4 Dec 2026 and week 5 about 18 Dec 2026. The M2 date has passed, and `docs/ROADMAP.md` §5–8 proposes a re-baseline. **New dates are Mohith's to agree with the client.** Build in this order regardless.

| Milestone | Trigger | Status |
|---|---|---|
| M0 | SoW signature | Client side |
| M1 | Design sign-off | The Designer's cut is adopted (DECISION-16). BKZ-07 (flows sign-off) and BKZ-08 (admin and Delivery screens) are with Mohith |
| **M2** | **Admin and backend on staging** | **Next.** Contracts, the admin shell and mock mode are done. The API modules, the admin screens and staging remain |
| M3 | Mobile apps in test builds | Not started beyond the UI kit |
| M4 | Production go-live, then 30 days of hypercare | Not started |

**M2: admin and backend on staging.** Critical path first. Each API card replaces its mocks with real endpoints that obey the contract.
1. BKZ-10 auth: done.
2. BKZ-11 role guards and audit log.
3. BKZ-12 catalogue and inventory API, and BKZ-20 subscribers, plans and account deletion (these two in parallel).
4. BKZ-24 bucket list API, then BKZ-26 batches API (allocation with row locks, replenishment, inspection).
5. BKZ-29 delivery API, BKZ-34 notifications, BKZ-13 CSV import API, BKZ-40 app-version.
6. BKZ-22 payments, sandbox only (needs Razorpay test keys). Then BKZ-37 dashboard counts and exports.
7. **Admin screens**, built on mocks, so they can run alongside the API cards:
   - BKZ-15, 21 and 27: done, on mock data
   - BKZ-28 replenishment and inspection, BKZ-30 deliveries, BKZ-38 dashboard and exports, BKZ-50 image upload: Mohith's agents, started 4 Dec 2026
   - BKZ-16 CSV import (after BKZ-50)
   - BKZ-36 ad banner, and the admin part of BKZ-35 (announcements)
   - the four uncarded pages (§10)
   - the real admin sign-in
8. BKZ-06 shared components: screens currently build missing inputs and badges locally with `TODO(BKZ-06)`; fold them into `packages/ui`.
9. BKZ-05 staging: a Supabase staging project, the API on Cloudflare and the admin on Cloudflare Pages, once the hosting DECISION is made. **Agents never connect to staging (rule 10)**, so Mohith runs the deploy or changes the rule.

**M3: mobile test builds.**
- BKZ-17 mobile shell, with role routing and login and OTP screens.
- Customer persona: BKZ-18 onboarding, BKZ-19 catalogue, BKZ-23 subscription and checkout, BKZ-25 bucket list, BKZ-33 My books, BKZ-39 account.
- Delivery persona: BKZ-31 tasks, BKZ-32 proof, failure, pickup checklist and offline queue.
- Inbox: BKZ-35 inbox UI and BKZ-51 polling hooks.
- Release: BKZ-40 version check, then BKZ-41 release pipelines (EAS, signed APK, TestFlight; needs the client's accounts).

**M4: production go-live and hypercare.**
- BKZ-43 E2E tests and BKZ-44 security review, monitoring, backups, production and live payments.
- BKZ-42 website download page.
- BKZ-45 and 46 device testing and UAT fixes, and BKZ-47 admin user guide.
- BKZ-48 deployment notes and handover.
- Then 30 days of support.

Owners and dependencies for every card are in `docs/tasks/README.md`.

---

## 12. Work history

The PR numbers below are from the original private repository, `Bookz-Online`; this repo starts with its full history.

| Date | What happened |
|---|---|
| 17 Nov 2026 | Agent kit, project docs and the 51 task cards; BKZ-04 monorepo scaffold and CI (#1) |
| 18 Nov | Rule 10, so agents may use the cloud dev database (#2). Beginner handbook (#3). The Designer's cut adopted as DECISION-16 (#4). Intern setup guide (#5) |
| 20 Nov | Client sketches turned into change requests CR-01…CR-24, pending the client (not in this repo) |
| 30 Nov | BKZ-49 UI kit (#6), BKZ-14 admin shell (#8), BKZ-52 admin mock mode (#9), docs drift fix (#10), BKZ-53 CI minutes (#11) |
| 30 Nov–1 Dec | BKZ-09 in two parts: contracts, client and mocks (#12); data model, migration, seed and mobile contracts (#14). Also BKZ-54 mock role (#13), BKZ-55 rename to InterBooks Café (#15) and BKZ-56 admin previews (#16) |
| 3 Dec | Work integrated on a local `develop` branch (the start of this repo's `main`). The local `.env` moved to the project root. The admin and inbox screen cards moved from Jaishree to Mohith, then all open work to the collaborator. BKZ-10, 15, 21 and 27 under way |
| 4 Dec | BKZ-10 auth API, BKZ-15 inventory, BKZ-21 subscribers and plans, and BKZ-27 allocation and batches merged into `develop`. The init migration's DO-block quoting fixed (it would have failed on every database). Hostable admin demo build added. Pushed to this repo as `main` |
