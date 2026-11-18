# Start here — onboarding for Jaishree (and her agent)

This page is your map of Bookz. Read it after `AGENTS.md` and your role file, then keep it open while you work. It explains **what to read, where things live, how the pieces connect, and what to do when you're stuck**.

Your Claude Code agent reads this file too (prompt 02 tells it to). Section 9 has a note just for the agent.

---

## 1. What to read, in this order (about 1 hour)

| # | File | Why it matters | Focus on |
|---|---|---|---|
| 1 | `AGENTS.md` | The rulebook every agent and person follows | All of it, especially §4 (how a task runs) and §5 (hard rules) |
| 2 | `docs/roles/JAISHREE.md` | Your 14 tasks, where you may edit, what you must never touch | "Where Jaishree's agent may edit", "Never touch", "Screen checklist" |
| 3 | `docs/PRODUCT.md` | What the business does and what each screen is for | §1 business loop, §2 roles, §5 screens, §6 UI principles. Skim §3–4 |
| 4 | `docs/ARCHITECTURE.md` | The tech stack and the contract-first flow | §1 stack, §2 contract-first, §5 mobile folders, §6 admin folders |
| 5 | `docs/WORKFLOW.md` | Branches, commits, PRs, reviews | The whole page (it's short) |
| 6 | This file, §3–§8 | How the code is actually laid out today | §3 map and §4 "one request, end to end" |
| 7 | `docs/tasks/README.md`, then your card | The task list and your current task | **BKZ-03** now, **BKZ-06** next |

Read when needed:
- `docs/DECISIONS.md`: open when a card or a comment mentions `DECISION-xx`.
- `docs/ROADMAP.md`: the week-by-week plan.

---

## 2. Bookz in one minute

Bookz rents expensive coffee-table books to fewer than 300 subscribers in India.

1. A subscriber pays monthly and builds a **bucket list** of 6–10 titles.
2. Staff pick physical **copies** and pack them into a **batch**.
3. The business's own **delivery agents** deliver the batch, and later **swap** it for the next one.
4. Staff **inspect** every returned copy.

| App | Who uses it | Folder |
|---|---|---|
| Admin web app | Super Admin and Staff, on a laptop | `apps/admin` |
| Mobile app, **Customer** persona | Subscribers | `apps/mobile` |
| Mobile app, **Delivery** persona | Delivery agents (same app; the login role decides which screens appear) | `apps/mobile` |
| API | Everything above talks only to this | `apps/api` |

**Contract-first** in one sentence: Mohith defines every request and response shape first, in `packages/schemas`. The typed client and fake data (mocks) are generated from that contract. You build screens against the mocks, so you never wait for the real API.

---

## 3. Map of the repository (as it is today)

Legend:
- **yours** = you may edit, but only for your own task cards.
- **read** = read and learn from it, but don't edit.
- **locked** = Mohith's area. Your agent is blocked from editing it, so ask Mohith.

```
Bookz-Online/
├─ AGENTS.md  CLAUDE.md  README.md        read    rules and entry points
├─ docs/                                  read    product, architecture, decisions, roadmap, workflow
│  ├─ ONBOARDING.md                       read    this file
│  ├─ roles/JAISHREE.md                   read    your role file
│  ├─ tasks/BKZ-xx.md                     read    one card per task (yours to edit only in docs tasks)
│  └─ setup/                              read    your personal files to copy (see README)
├─ prompts/                               read    prompts to paste into Claude Code
├─ apps/
│  ├─ admin/            Admin web app: React + Vite + Tailwind
│  │  └─ src/                             yours   admin screens for BKZ-15, 16, 21, 28, 35, 38
│  │     ├─ App.tsx                               placeholder home (replaced by the admin shell, BKZ-14)
│  │     ├─ lib/api.ts                            points the generated client at the API
│  │     └─ __tests__/App.test.tsx                example screen test using the mocks
│  ├─ mobile/           Expo app (Customer + Delivery), Expo Router
│  │  ├─ app/                                     every file here is a screen/route
│  │  │  ├─ _layout.tsx, index.tsx                placeholders (the mobile shell, BKZ-17, adds the route groups)
│  │  │  ├─ (customer)/onboarding|account|inbox/ yours   (folders appear with BKZ-17)
│  │  │  └─ (delivery)/inbox/                 yours   (folder appears with BKZ-17)
│  │  ├─ src/features/<your feature>/         yours   hooks and components for your screens
│  │  └─ __tests__/index.test.tsx                     example screen test
│  └─ api/              NestJS backend        locked
├─ packages/
│  ├─ ui/               design system         yours   BKZ-06 fills it (empty today)
│  ├─ schemas/          Zod contracts         locked  read it to learn the shapes; ask Mohith for changes
│  ├─ api-client/       generated hooks+mocks locked  import from it; never edit (it is regenerated)
│  └─ config/           lint/TS/Prettier      read    shared settings every package uses
├─ supabase/            local database config locked
├─ .github/workflows/   CI                    locked
├─ .github/ISSUE_TEMPLATE/, pull_request_template.md   yours (BKZ-03 only)
├─ .claude/             shared agent settings + /start-task, /pr-ready, /review-pr   read
└─ package.json, pnpm-workspace.yaml, turbo.json        read    workspace setup
```

Need a new library (an npm package)? Every `package.json` is outside your paths, so ask Mohith to add it.

---

## 4. One request, end to end (the pattern every screen follows)

The health check is a tiny, real example of the contract-first flow. Open each file as you read.

| Step | File | What happens |
|---|---|---|
| 1. Contract | `packages/schemas/src/health.ts` | `HealthResponseSchema` (Zod) says a health response is `{ status: 'ok', version, time }` |
| 2. API | `apps/api/src/modules/health/health.controller.ts` | `GET /v1/health` returns that shape, and the API checks it against the schema |
| 3. OpenAPI | `packages/api-client/openapi/openapi.json` | `pnpm gen:client` (Mohith) writes the API description from the code |
| 4. Client | `packages/api-client/src/generated/…` | Generated from step 3: the `useGetHealth()` hook and the `HealthResponse` type |
| 5. Mocks | `packages/api-client/mocks/…` | Generated MSW handlers that answer `GET /v1/health` with fake but valid data |
| 6. Screen | `apps/admin/src/App.tsx` | Calls `useGetHealth()` and shows loading, success or error |
| 7. Test | `apps/admin/src/__tests__/App.test.tsx` | Runs the screen against the mocks, including the failure cases (500 and network down) |

Your screens follow the same steps. Import the hook from `@bookz/api-client` and the types from `@bookz/schemas` or `@bookz/api-client`. Show **loading, empty, error and success** states, and test each one against the mocks.

Three rules you will meet in review:
- **Never call `fetch` yourself.** Lint blocks it in app code. Use the generated hooks.
- **Never write your own API types.** If a field you need is missing, add `// TODO(CONTRACT): need <field> for <reason>` and ask Mohith in the PR.
- **Never edit generated files.** Mohith regenerates them.

The apps don't switch between mocks and the real API yet (`VITE_USE_MOCKS` / `EXPO_PUBLIC_USE_MOCKS`); the admin and mobile shells add that in BKZ-14 and BKZ-17. Until then, use the mocks in tests, like `App.test.tsx` does.

---

## 5. Commands you will use

Run these once BKZ-04 has merged and you've run `pnpm install`.

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the API (`localhost:3000`), the admin app (`localhost:5173`) and Expo (scan the QR code with Expo Go) |
| `pnpm dev --filter admin` | Only the admin app (shows "API unreachable" if the API isn't running, which is fine) |
| `pnpm dev --filter mobile` | Only the Expo app |
| `pnpm typecheck` · `pnpm lint` · `pnpm test` | Must all pass before a PR (`/pr-ready` runs them for you) |
| `pnpm format` | Fixes formatting (CI checks it) |

You won't need `pnpm db:up`, `pnpm gen:client` or `pnpm db:seed`. They're Mohith's.

**Running the real API against the shared dev database** (from BKZ-09 on, when the API starts using it):
1. Ask Mohith for the two connection lines (`DATABASE_URL`, `DIRECT_URL`). He'll send them privately.
2. Copy `apps/api/.env.example` to `apps/api/.env` and paste them in yourself.
3. Never put them in chat (including any AI chat), a commit, an issue or a screenshot.

Claude Code is blocked from reading or writing that file, and a chat AI only sees what you paste, so never paste it (AGENTS.md rules 9 and 10). If you use an AI inside VS Code (such as Copilot), keep `.env` files closed while it's on. The dev database is shared, so never change its data or schema by hand.

---

## 6. Your first two tasks

**BKZ-03: templates, labels, milestones, issues, board (start now; no `pnpm install` needed)**
- Read `docs/tasks/BKZ-03.md` and `scripts/setup-github.sh`.
- The script needs the GitHub CLI logged in (`gh auth login`) and must run in **Git Bash** on Windows: `bash scripts/setup-github.sh`.
- Board views live in GitHub Projects. If you can't create a project, ask Mohith for access.

**BKZ-06: UI kit in `packages/ui` (after BKZ-04 merges)**
- Tokens follow `docs/PRODUCT.md` §6: black, white, two greys, one muted accent for status only, one type family, at most three text sizes.
- The admin app is already wired for it: Tailwind is set up, and `apps/admin/src/index.css` scans `packages/ui/src` for class names.
- The card asks for a gallery page in admin and a preview screen in mobile, but only lists `packages/ui/**` as editable. **Agree the gallery file locations with Mohith in your draft PR before writing them.**

For your first three tasks: plan mode first, put the plan in a **draft PR on day 1**, and wait for Mohith's OK before writing code.

---

## 7. When you're stuck

| Situation | What to do |
|---|---|
| The contract is missing a field | `// TODO(CONTRACT): need <field> for <reason>`, then ask Mohith in the PR |
| A business rule is unclear | `// TODO(DECISION-xx): <question>`, then ask. Never guess a rule |
| Your agent says permission denied | That's your role boundary working. Tell Mohith; don't look for another way |
| A test fails and you don't know why | Ask your agent to explain it in simple words; if it's still unclear, ask Mohith |
| You can't explain a line in your PR | Ask your agent to walk you through it before you mark the PR ready |

---

## 8. Words you'll see

| Word | Meaning |
|---|---|
| Title / copy | A title is a book (e.g. one edition). A copy is one physical book with a code like `BKZ-000123` |
| Bucket list | The subscriber's ranked wish list of 6–10 titles |
| Batch | The set of copies delivered to a subscriber at one time |
| Swap / replenishment | The agent collects the old batch and delivers the next one in the same visit |
| Persona | Customer or Delivery: two "faces" of the same mobile app, chosen by the login role |
| Contract | The agreed request/response shape (Zod schema + OpenAPI) |
| Mock | Fake but valid API responses (MSW) used for building and testing screens |
| Paise | Money is stored as whole paise (₹1 = 100 paise), never decimals; only the UI formats it |
| State machine | The allowed status changes (e.g. a copy goes Available → Reserved → Out with subscriber) |

---

## 9. For Jaishree's agent

If you are Jaishree's agent:
- Read this file after `AGENTS.md` and `docs/roles/JAISHREE.md`.
- Treat §3 as the source of truth for what exists and who may edit it. Treat §4 as the pattern every screen must follow.
- Never create or change files marked **locked** or outside her task card's paths, even when it would be quicker. Say what's needed and let Jaishree ask Mohith.
- Explain your plan and your code in simple words. She must be able to explain every line of her PR without you.
