# Prompt 1: Mohith's first Claude Code session (bootstraps the repo)

Open the repo folder in VS Code, start Claude Code in the integrated terminal (`claude`), and paste:

---

I am Mohith, project lead on InterBooks Café. Before doing anything:

1. Read `AGENTS.md`, `CLAUDE.md`, `docs/roles/MOHITH.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md` and `docs/WORKFLOW.md`.
2. Confirm `CLAUDE.local.md` exists and says I am Mohith. If it doesn't, copy `docs/setup/CLAUDE.local.mohith.md` to `CLAUDE.local.md`.
3. Summarise back to me, in at most 15 lines:
   - what InterBooks Café is and the three apps
   - the 70/30 split, and which tasks are mine vs Jaishree's
   - the hard rules you will never break
   - what you will and won't edit for me
4. List anything in these docs that looks inconsistent or unclear.

Then start **BKZ-04** (monorepo scaffold) with `/start-task BKZ-04`. Stay in plan mode and show me the full folder tree, the package list with versions, the root scripts and the CI workflow before writing any file. Use the current stable Expo SDK, and pin every major version.
