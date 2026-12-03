# Start here — onboarding for Jaishree

This page is your map of InterBooks Café. It explains **what to read, where things live, how the pieces connect, and what to do when you're stuck**.

**How you'll work:**
- **Set up first** with **`docs/JAISHREE-GUIDE.md`**: tools, accounts, running the project, and switching on Claude Code. Once Claude Code is on, it reads these documents for you; this page stays your map.
- Until then, your how-to is **`docs/guides/beginner-handbook.md`**: git, running the apps, recipes, tests, PRs, and how to use an AI assistant safely.
- Every one of your task cards has a **"For Jaishree: parts and steps"** section. It splits the task into small PRs and has a **⏸ Wait for Mohith** box telling you what must be ready before you start.
- If you use an AI chat assistant, the handbook (§14) lists exactly which documents to give it each time.

Section 9 is for Claude Code, if you use it later.

---

## 1. What to read, in this order (about 1 hour)

| # | File | Why it matters | Focus on |
|---|---|---|---|
| 1 | `docs/guides/beginner-handbook.md` | How to do every step of a task, and which documents to use | §1–§5 first (documents, tools, git, running, the task flow and waiting for Mohith); §14 before you use an AI |
| 2 | `docs/roles/JAISHREE.md` | Your 14 tasks, what each waits for from Mohith, where you may edit, what you must never touch | All of it, especially the task table and "Screen checklist" |
| 3 | `AGENTS.md` | The rulebook every person and AI follows | §1, §4 (how a task runs) and **§5 (hard rules)** |
| 4 | `docs/PRODUCT.md` | What the business does and what each screen is for | §1 business loop, §2 roles, §5 screens, §6 UI principles. Skim §3–4 |
| 5 | `docs/ARCHITECTURE.md` | The tech stack and the contract-first flow | §1 stack, §2 contract-first, §5 mobile folders, §6 admin folders |
| 6 | `docs/WORKFLOW.md` | Branches, commits, PRs, reviews | The whole page (it's short) |
| 7 | This file, §3–§8 | How the code is actually laid out today | §3 map and §4 "one request, end to end" |
| 8 | `docs/tasks/README.md`, then your card | The task list and your current task | **BKZ-03** now, **BKZ-06** after Mohith's BKZ-49 |

Read when needed:
- `docs/DECISIONS.md`: open when a card or a comment mentions `DECISION-xx`.
- `docs/ROADMAP.md`: the week-by-week plan.

---

## 2. InterBooks Café in one minute

InterBooks Café rents expensive coffee-table books to fewer than 300 subscribers in India.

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
- **locked** = Mohith's area. Don't edit it, even though your editor will let you; ask Mohith.

```
Bookz-Online/
├─ AGENTS.md  CLAUDE.md  README.md        read    rules and entry points
├─ docs/                                  read    product, architecture, decisions, roadmap, workflow
│  ├─ ONBOARDING.md                       read    this file
│  ├─ guides/beginner-handbook.md         read    how to do every step of a task
│  │  (guides/ is yours for docs tasks: BKZ-46 report, BKZ-47 admin guide)
│  ├─ roles/JAISHREE.md                   read    your role file
│  ├─ tasks/BKZ-xx.md                     read    one card per task (yours to edit only in docs tasks)
│  └─ setup/                              read    your personal files to copy (see README)
├─ prompts/                               read    prompts to paste into Claude Code
├─ apps/
│  ├─ admin/            Admin web app: React + Vite + Tailwind
│  │  └─ src/                             yours   admin screens for BKZ-15, 16, 21, 28, 35, 38
│  │     ├─ App.tsx                               the app: session, data fetching, routes (BKZ-14)
│  │     ├─ routes/<section>/             yours   one folder per admin section (see routes/README.md)
│  │     ├─ lib/api.ts                            points the generated client at the API
│  │     └─ components/shell/
│  │        ├─ ApiStatus.tsx                      example screen: the health check in the sidebar
│  │        └─ __tests__/ApiStatus.test.tsx       example screen test using the mocks
│  ├─ mobile/           Expo app (Customer + Delivery), Expo Router
│  │  ├─ app/                                     every file here is a screen/route
│  │  │  ├─ _layout.tsx, index.tsx                placeholders (the mobile shell, BKZ-17, adds the route groups)
│  │  │  ├─ (customer)/onboarding|account|inbox/ yours   (folders appear with BKZ-17)
│  │  │  └─ (delivery)/inbox/                 yours   (folder appears with BKZ-17)
│  │  ├─ src/features/<your feature>/         yours   hooks and components for your screens
│  │  └─ __tests__/index.test.tsx                     example screen test
│  └─ api/              NestJS backend        locked
├─ packages/
│  ├─ ui/               design system         yours   Mohith's BKZ-49 adds tokens + Button; you add the rest (BKZ-06)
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
| 6. Screen | `apps/admin/src/components/shell/ApiStatus.tsx` | Calls `useGetHealth()` and shows loading, success or error (at the foot of the sidebar) |
| 7. Test | `apps/admin/src/components/shell/__tests__/ApiStatus.test.tsx` | Runs the screen against the mocks, including the failure cases (500 and network down) |

Your screens follow the same steps. Import the hook from `@bookz/api-client` and the types from `@bookz/schemas` or `@bookz/api-client`. Show **loading, empty, error and success** states, and test each one against the mocks.

Three rules you will meet in review:
- **Never call `fetch` yourself.** Lint blocks it in app code. Use the generated hooks.
- **Never write your own API types.** If a field you need is missing, add `// TODO(CONTRACT): need <field> for <reason>` and ask Mohith in the PR.
- **Never edit generated files.** Mohith regenerates them.

The admin app can run entirely on the mocks: `pnpm --filter admin dev:mock` (or `VITE_USE_MOCKS=true`) serves every `/v1` call from them in the browser, with no API running, and shows a "Mock data" badge (BKZ-52). The mobile app adds the same switch, `EXPO_PUBLIC_USE_MOCKS`, in BKZ-17. Tests always use the mocks, like `ApiStatus.test.tsx` does.

---

## 5. Commands you will use

Run these once BKZ-04 has merged and you've run `pnpm install`.

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the API (`localhost:3000`), the admin app (`localhost:5173`) and Expo (scan the QR code with Expo Go) |
| `pnpm dev --filter admin` | Only the admin app (shows "API unreachable" if the API isn't running, which is fine) |
| `pnpm dev --filter mobile` | Only the Expo app |
| `pnpm typecheck` · `pnpm lint` · `pnpm test` | Must all pass before every PR (handbook §9) |
| `pnpm format` | Fixes formatting (CI checks it) |

You won't need `pnpm db:up`, `pnpm gen:client` or `pnpm db:seed`. They're Mohith's.

**Running the real API against the shared dev database** (from BKZ-09 on, when the API starts using it):
1. Ask Mohith for the two connection lines (`DATABASE_URL`, `DIRECT_URL`). He'll send them privately.
2. Copy `apps/api/.env.example` to a file named `.env` in the project root (next to `package.json`) and paste them in yourself.
3. Never put them in chat (including any AI chat), a commit, an issue or a screenshot.

Claude Code is blocked from reading or writing that file, and a chat AI only sees what you paste, so never paste it (AGENTS.md rules 9 and 10). If you use an AI inside VS Code (such as Copilot), keep `.env` files closed while it's on. The dev database is shared, so never change its data or schema by hand.

---

## 6. Your first two tasks

**BKZ-03: labels, milestones, issues, board (start now; no `pnpm install` needed)**
- Follow the steps in `docs/tasks/BKZ-03.md` → "For Jaishree: parts and steps".
- The script runs in **Git Bash**, not PowerShell: `bash scripts/setup-github.sh`.
- ⏸ If GitHub refuses (permissions) or won't let you create the project board, ask Mohith.

**BKZ-06: UI components in `packages/ui` (⏸ after Mohith's BKZ-49)**
- Mohith's BKZ-49 creates the tokens, a finished `Button`, `packages/ui/README.md` and the gallery pages. You build the other components by copying Button, one small PR per group.
- The card's steps cover everything, including the gallery files, which are now in your card's paths.

For your first three tasks: write your plan into a **draft PR on day 1**, and wait for Mohith's OK before writing code.

---

## 7. When you're stuck

| Situation | What to do |
|---|---|
| The contract is missing a field | `// TODO(CONTRACT): need <field> for <reason>`, then ask Mohith in the PR |
| A business rule is unclear | `// TODO(DECISION-xx): <question>`, then ask. Never guess a rule |
| Your card says "⏸ Wait for Mohith" and it isn't ready | Handbook §5, "When you have to wait for Mohith": do another part, or tell Mohith on the issue |
| You're not sure a file is yours to edit | Check the card's "Paths you may change". If it isn't listed, don't edit it; ask Mohith |
| A test fails and you don't know why | Ask your AI assistant to explain it in simple words (give it the error and the file); if it's still unclear, ask Mohith |
| You can't explain a line in your PR | Ask the AI to walk you through it, or rewrite it more simply, before you mark the PR ready |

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

## 9. For any AI helping Jaishree

If you are an AI helping Jaishree (Claude Code or a chat assistant she pasted this into):
- Read this file after `AGENTS.md` and `docs/roles/JAISHREE.md`.
- Treat §3 as the source of truth for what exists and who may edit it. Treat §4 as the pattern every screen must follow.
- Never create or change files marked **locked** or outside her task card's paths, even when it would be quicker. Say what's needed and let Jaishree ask Mohith.
- Explain your plan and your code in simple words. She must be able to explain every line of her PR without you.
