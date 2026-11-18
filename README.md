# Bookz

Rental platform for premium coffee table books: an admin web app, plus one Expo mobile app with Customer and Delivery personas, served by one NestJS API. Built in 6 weeks by Mohith (lead, 70%) and Jaishree (intern, 30%), both working with Claude Code.

## Start here

| If you are… | Read | Then |
|---|---|---|
| An AI agent | `AGENTS.md`, then your role file in `docs/roles/` | Follow AGENTS.md §4 for every task |
| Mohith | `AGENTS.md`, `docs/roles/MOHITH.md` | `prompts/01-mohith-first-session.md` |
| Jaishree | **`docs/guides/beginner-handbook.md`** (how to do a task, the documents to read, using an AI assistant safely), then `docs/ONBOARDING.md`, `docs/roles/JAISHREE.md`, `AGENTS.md` | Your card's "For Jaishree: parts and steps" (`prompts/02-jaishree-first-session.md` only if you use Claude Code) |

## Repository layout

| Path | What it is |
|---|---|
| `apps/api` | NestJS API: the only process that talks to the database and storage |
| `apps/admin` | Admin web app (React + Vite + Tailwind) for Super Admin and Staff |
| `apps/mobile` | Expo app with the Customer and Delivery personas |
| `packages/schemas` | Zod contracts: the single source of truth for API shapes |
| `packages/api-client` | Hooks and MSW mocks generated from the API's OpenAPI document (`pnpm gen:client`) |
| `packages/ui` | Design system in the "Designer's cut" look, DECISION-16 (foundation BKZ-49, components BKZ-06) |
| `packages/config` | Shared ESLint, TypeScript and Prettier presets |
| `supabase/` | Local database stack config (`pnpm db:up`) |

Commands are listed in `AGENTS.md` §7. Needs Node 26 LTS and `corepack enable` (pnpm is pinned by the repo).

## One-time setup (each person)

```bash
# Mohith
cp docs/setup/CLAUDE.local.mohith.md CLAUDE.local.md

# Jaishree
cp docs/setup/CLAUDE.local.jaishree.md CLAUDE.local.md
cp docs/setup/jaishree.settings.local.json .claude/settings.local.json
```

Both files are gitignored, so they stay on your own machine.

## What's in this kit

| Path | Purpose |
|---|---|
| `AGENTS.md` | The shared rulebook every agent reads first |
| `docs/ONBOARDING.md` | Start here if you're new: reading order, repo map, one request traced end to end |
| `docs/guides/beginner-handbook.md` | Step-by-step how-to for Jaishree: git, running, recipes, tests, PRs, waiting for Mohith, AI safety |
| `CLAUDE.md` | Makes Claude Code load AGENTS.md automatically |
| `docs/roles/` | Mohith's and Jaishree's role briefs: what each owns, may edit and must never touch |
| `docs/PRODUCT.md` | Business rules and state machines |
| `docs/ARCHITECTURE.md` | Stack, contract-first flow, API conventions, structure |
| `docs/DECISIONS.md` | Open and closed decisions; agents build to the current value |
| `docs/ROADMAP.md` | 6-week plan, gates, pace targets, fallback |
| `docs/WORKFLOW.md` | Git, PR and review steps |
| `docs/tasks/` | 51 task cards (BKZ-01 … BKZ-51) with owner, paths, scope and acceptance; Jaishree's also have step-by-step parts |
| `.claude/settings.json` | Shared agent permissions (no secrets, no force-push, no prod migrations) |
| `docs/setup/jaishree.settings.local.json` | Jaishree's extra path restrictions |
| `.claude/commands/` | `/start-task`, `/pr-ready`, `/review-pr` |
| `.github/` | CODEOWNERS, PR template, issue template |
| `scripts/setup-github.sh` | Creates labels, milestones and one issue per card (51) |
| `prompts/` | First-session prompts and the per-task prompt |

## Before the first commit (Mohith)

1. Replace `MOHITH_GITHUB_USERNAME` in `.github/CODEOWNERS` with your GitHub username.
2. Create the ruleset on `main` (see `docs/tasks/BKZ-02.md`).
3. Commit this kit as the first commit on `main`, then run `bash scripts/setup-github.sh`.
