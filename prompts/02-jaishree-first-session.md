# Prompt 2: Jaishree's first Claude Code session (onboarding)

> **Only if you use Claude Code.** Working without it (with a general AI chat assistant, or none)? Skip this file. Start with `docs/guides/beginner-handbook.md`: §1 lists the documents to read, and §14 has the starter prompt and the files to give your AI. The one-time laptop setup below still applies.

**Before the first session:** read `docs/ONBOARDING.md` yourself first. It tells you what to read, in what order, and maps every folder in the repo.

**One-time setup on Jaishree's laptop:**

1. Install Git, Node.js 26 LTS, VS Code, Claude Code and the GitHub CLI. Log in with `gh auth login`.
2. Turn on Corepack, so the repo's pinned pnpm version is used automatically:

   ```bash
   corepack enable
   ```

3. Clone the repo into a short folder path **with no spaces** (spaces break some Android and Windows tooling):

   ```bash
   git clone https://github.com/Solutioniize/Bookz-Online.git C:\dev\bookz
   cd C:\dev\bookz
   ```

4. Add your personal agent files (both are gitignored, so they stay on your laptop):

   ```bash
   copy docs\setup\CLAUDE.local.jaishree.md CLAUDE.local.md
   copy docs\setup\jaishree.settings.local.json .claude\settings.local.json
   ```

   On macOS or Linux, use `cp` with forward slashes instead of `copy`.

5. **Only after BKZ-04 (monorepo scaffold) has merged:** pull and install.

   ```bash
   git pull --ff-only origin main
   pnpm install
   ```

   Until then there is no `package.json`, so `pnpm install` has nothing to do. BKZ-03 doesn't need it.

Open the folder in VS Code, start Claude Code in the terminal (`claude`), and paste:

---

I am Jaishree, the developer intern on Bookz. Before doing anything:

1. Read `AGENTS.md`, `docs/roles/JAISHREE.md`, `docs/ONBOARDING.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` and `docs/WORKFLOW.md`.
2. Confirm `CLAUDE.local.md` says I am Jaishree and that `.claude/settings.local.json` blocks edits to `prisma/`, `apps/api/`, `packages/schemas/`, `packages/api-client/` and `.github/workflows/`. If either is missing, stop and tell me.
3. Explain to me in simple words, in at most 15 lines:
   - what Bookz does and who uses each app
   - my 14 tasks and the order I'll do them
   - where I'm allowed to edit and what I must never touch
   - how a task goes from issue to merged PR
4. Ask me one question to check I understood the contract-first rule.

Then show me what's in `docs/tasks/BKZ-03.md`, and wait. Don't start it until I say go.
