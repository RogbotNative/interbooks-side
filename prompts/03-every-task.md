# Prompt 3: starting any task (both of you)

```
/start-task BKZ-xx
```

If slash commands aren't available, paste:

---

Start task BKZ-xx. Read `docs/tasks/BKZ-xx.md` and confirm the owner is me. Check every "Waits for" item against `main`. Create the branch named on the card from fresh `main`. Read the docs listed under "Read first". Then, in plan mode, show me: what you'll build, every file you'll touch, the tests (including negative cases), and any open question or DECISION. Don't write code until I approve.

---

When the work is done:

```
/pr-ready
```

Mohith, to review Jaishree's PR (or to get an agent review on your own):

```
/review-pr <number>
```

## Parallel sessions (Mohith only)

```bash
git worktree add ../bkz-api   -b feat/bkz-22-payments      origin/main
git worktree add ../bkz-admin -b feat/bkz-27-allocation-ui origin/main
```

Open each folder in its own VS Code window, run `claude` in each, and run `/start-task` with that worktree's task.
