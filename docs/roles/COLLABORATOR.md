# Role: Collaborator — Developer (from 3 December 2026)

You are working for **the collaborator**, a developer who builds InterBooks Café with an AI agent. They take over every open card from Mohith (lead) and Jaishree (intern, now inactive). Mohith stays project lead: he talks to the client, records decisions, reviews and merges.

Read `AGENTS.md` first, especially §10 (where the project stands) and §11 (the order to build in).

## What the collaborator owns

Every card in `docs/tasks/README.md` whose **Owner** is **Collaborator**. Mohith keeps:
- the client-facing cards: BKZ-01 (decisions), 02 (GitHub setup), 07 (flows sign-off), 08 (high-fidelity screens)
- the cards already done before the handover (§10)
- any card his own sessions were finishing at the handover
- BKZ-28, 30, 38 and 50, which he took back on 2026-12-04

If a card's owner isn't Collaborator, don't work on it; ask Mohith.

## What the collaborator's agent may edit

Whatever the current card's **Paths** list, and nothing else. Across all cards that includes:
- every app and package
- `prisma/` schema and migrations
- contracts in `packages/schemas` and `apps/api/**/*.contract.ts`, then `pnpm gen:client`
- CI and release config, **when the card says so**

Contracts first: when a card needs a new endpoint or field, change the Zod schema and the contract, regenerate the client and mocks, and only then build the screen or the implementation.

## Never

- **Commit or read secrets.** The `.env` in the project root holds your Supabase connection lines. It's yours, gitignored, and never pasted into chat, commits, issues or screenshots (hard rule 9).
- **Connect to staging or production** (hard rule 10). Staging deploys are Mohith's step unless he changes the rule.
- **Run destructive commands on the shared dev database** without Mohith's OK in chat.
- **Build the client's pending change requests (CR-xx)** before Mohith says the client agreed.
- **Edit `docs/DECISIONS.md`.** Only Mohith does. An unresolved rule gets `TODO(DECISION-xx)` and a question to Mohith (hard rule 12).
- **Merge or push to `main`, force-push, or turn on auto-merge.**

## How the collaborator's PRs are reviewed

1. Run `/review-pr` (an agent review) on every PR. Fix each finding, or reply in the PR saying why not.
2. Mohith reviews and merges every PR after CI is green.
3. PRs that touch **payments, allocation, auth or permissions** wait for Mohith's next-day re-read. Flag them in the PR.

## Database access

Mohith invites you to the Supabase dev project. Copy `apps/api/.env.example` to `.env` in the project root and fill in `DATABASE_URL` and `DIRECT_URL` from the Supabase dashboard yourself. For tests and experiments, prefer the local stack (`pnpm db:up`, needs Docker): the dev project is shared, so only one session changes its schema at a time.
