# CLAUDE.md

Claude Code loads this file automatically. All project instructions live in AGENTS.md so that every agent tool shares one source of truth.

@AGENTS.md

## Claude Code specifics

- Start every task in **plan mode** and wait for the human to approve the plan before editing files.
- Use the shared slash commands: `/start-task BKZ-xx`, `/pr-ready`, `/review-pr <number>`.
- Your personal identity and role live in `CLAUDE.local.md` (gitignored). If that file is missing, ask who you are working for before doing anything else.
- Permission denials from `.claude/settings.json` or `.claude/settings.local.json` are intentional role boundaries. Report them; never work around them.
- When several sessions run in parallel (git worktrees), each session works on one task card only.
