---
description: Check scope and quality, then open or update the PR for the current task
---

Prepare the current branch for review.

1. Identify the task from the branch name and read its card in `docs/tasks/`.
2. Run `pnpm typecheck`, `pnpm lint` and `pnpm test`, plus `pnpm test:e2e` if the card asks. Fix failures, then rerun.
3. Run `git diff --stat origin/main...HEAD`. List any file outside the card's **Paths** and either justify it or revert it. For Jaishree: any change under `prisma/`, `apps/api/`, `packages/schemas/`, `packages/api-client/` or `.github/workflows/` is a blocker. Stop and report it.
4. Check the hard rules in AGENTS.md §5 against the diff: role guards, integer paise, no local type redefinitions, no secrets, no new notification channels.
5. Write the PR description from `.github/pull_request_template.md`. Fill in every section, including **AI assistance** and **Follow-ups**.
6. Push and open the PR with `gh pr create`, using labels `owner:<person>`, `area:<api|admin|mobile|release|docs>` and `ai-assisted`. Jaishree's PRs start as drafts until she marks them ready.
7. Print the PR link and a 3-line summary for the human.
