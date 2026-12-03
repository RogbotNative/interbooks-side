# Beginner handbook: how to do your InterBooks Café tasks

This handbook is for **Jaishree**, and for anyone new to the project. It walks you through every step: setting up, running the apps, building one small part, testing it, and getting it merged.

You don't need to know everything before you start. Do one part at a time, follow the steps, and ask Mohith when something doesn't match what you see.

> **Golden rules**
> 1. Only edit files your task card lists under "Paths you may change".
> 2. Never invent API fields or types. Use what `packages/schemas` and `@bookz/api-client` give you.
> 3. Never paste or commit passwords, `.env` files or connection strings, anywhere.
> 4. You must be able to explain every line in your PR, even lines an AI helped you write.

---

## 1. The documents you need (and when to open them)

### Read these once, in your first week

| Order | Document | What it gives you | Read |
|---|---|---|---|
| 1 | This handbook | How to work, step by step | §1–§9 now; the rest when you need it |
| 2 | `docs/ONBOARDING.md` | Map of the repo, and one request traced end to end | All of it |
| 3 | `docs/roles/JAISHREE.md` | Your tasks, where you may edit, the screen checklist | All of it |
| 4 | `AGENTS.md` | The project rulebook | §1 (what we build), §4 (how a task runs), **§5 (hard rules)** |
| 5 | `docs/PRODUCT.md` | What the business does, the roles, the screens, the UI style | §1, §2, §5, §6. Skim §3 and §4 |
| 6 | `docs/ARCHITECTURE.md` | The technology and how the pieces connect | §1, §2, §5, §6 |
| 7 | `docs/WORKFLOW.md` | Branches, commits, PRs and reviews | All of it (it's short) |

### Open these for every task

| Document | Why |
|---|---|
| Your task card, `docs/tasks/BKZ-xx.md` | What to build, which files you may change, and the **"For Jaishree: parts and steps"** section |
| The "copy from" files the card names | Working examples you copy and adapt |
| The contract files the card names (`packages/schemas/src/…` and `packages/api-client/src/generated/…`) | The exact data shapes and hooks you must use |
| `.github/pull_request_template.md` | What your PR description must contain |

### Open these only when needed

| Document | When |
|---|---|
| `docs/DECISIONS.md` | A card or comment mentions `DECISION-xx` |
| The design canvas, page "Designer's cut" (link in `docs/DECISIONS.md`, DECISION-16) | You build a screen or component: it shows how things should **look**. What they **do** still comes from PRODUCT.md and your card. Ask Mohith if you can't open it |
| `docs/tasks/README.md` | You want to see all tasks, owners and what waits for what |
| `docs/ROADMAP.md` | You want the week-by-week plan |

---

## 2. Before you start: tools

Install these once:
- **Git for Windows** (it includes Git Bash)
- **Node.js 26 LTS**
- **VS Code**
- **GitHub CLI**

Then open **VS Code → Terminal → New Terminal** and check each one:

```bash
git --version
node -v
gh --version
```

`node -v` must start with `v26`. If any command says "not recognized", reinstall that tool and **close and reopen VS Code**.

The full, step-by-step setup (including pnpm, Git settings, `gh auth login` and Claude Code) is in **`docs/JAISHREE-GUIDE.md`**. Do that first.

> **Windows note.** The VS Code terminal is PowerShell. Sometimes PowerShell prints red `NativeCommandError` text around `pnpm` commands. If the output ends with "Done" or tests "passed", that red text is harmless.

---

## 3. Git in ten commands

Git keeps the history of every file. You never change `main` directly: you work on your own **branch**, then ask for it to be merged through a **pull request (PR)**.

| Command | What it does | When |
|---|---|---|
| `git clone https://github.com/Solutioniize/Bookz-Online.git C:\dev\bookz` | Downloads the repo | Once |
| `cd C:\dev\bookz` | Moves the terminal into the repo | Every new terminal |
| `git status` | Shows your branch and what you changed | Often; it's always safe |
| `git switch main` | Goes back to the main branch | Before starting a new part |
| `git pull` | Brings in everyone's latest merged work | Right after `git switch main` |
| `git switch -c feat/bkz-15-admin-inventory-p1` | Creates your branch for one part (use the name your card gives) | Start of each part |
| `git add apps/admin/src/routes/inventory` | Marks files to save. Add only your task's files | Before each commit |
| `git commit -m "feat(inventory): add title list"` | Saves a checkpoint with a message | After each small step that works |
| `git push -u origin feat/bkz-15-admin-inventory-p1` | Uploads your branch to GitHub | When you want a backup or a PR |
| `git log --oneline -5` | Shows your last five commits | To check what you saved |

**Commit messages** look like `type(area): what you did`:
- `feat(inventory): add title list`
- `test(inventory): cover empty and error states`
- `fix(account): keep address form disabled during a visit`
- `docs(guide): add returns section`

**If git complains:**

| Message | What to do |
|---|---|
| "Your local changes would be overwritten" | Commit (or ask Mohith) before switching branches |
| "rejected … fetch first" when pushing | Run `git pull`, then push again. If it mentions **conflict**, stop and ask Mohith |
| "Please tell me who you are" | Run `git config --global user.name "Jaishree"` and `git config --global user.email "<your GitHub email>"` |
| Anything with "force" or "reset --hard" | Don't run it. Ask Mohith |

---

## 4. Run the project

Only the first time, and again whenever Mohith says new packages were added:

```bash
pnpm install
```

Start everything:

```bash
pnpm dev
```

| What | Where |
|---|---|
| API | http://localhost:3000/v1/health shows `{"status":"ok", …}` |
| Admin web app | http://localhost:5173 |
| Mobile app | Install **Expo Go** on your phone and scan the QR code in the terminal. Your phone and laptop must be on the same Wi-Fi |

Start only one app:

```bash
pnpm dev --filter admin
pnpm dev --filter mobile
```

To stop everything, click the terminal and press **Ctrl + C**.

---

## 5. How you do a task, start to finish

Every task card is split into **parts**. Each part is one small PR, about a day of work or less.

1. **Read the card.**
   - Read "Scope", "Paths you may change", and **"For Jaishree: parts and steps"**.
   - If a part says "detailed steps come later", ask Mohith before starting it.
2. **Check the card is ready.** The "Waits for" tasks must be merged. Ask Mohith if you're unsure.
3. **Make your branch** from fresh `main`:
   ```bash
   git switch main
   git pull
   git switch -c <card branch>-p<part number>
   ```
4. **Write your plan.** Use 5–10 lines covering which files you'll create, which hooks and components you'll use, and which tests you'll write.
   - For your **first three tasks**, push the branch and open a **draft PR** containing only the plan (see §10). Wait for Mohith's OK before writing code.
5. **Build the part.**
   - Copy the example file the card names, then change it step by step.
   - Run the app and look at your screen often.
6. **Test it.** Write tests for each state, plus a "bad input" test for each rule (see §8). Run the checks in §9.
7. **Commit and push** (§3).
8. **Open or update the PR** (§10). Mark it "Ready for review" when the checks pass.
9. **Fix review comments** (§11), then push again. The PR updates by itself.
10. **Mohith merges.** Then run `git switch main` and `git pull`, and start the next part.

### When you have to wait for Mohith

Some of your work needs something from Mohith first: an API contract, the admin or mobile shell, a ready-made widget or hook, a download link, a login, or the detailed steps for a part. Every card shows this in two places:
- a **⏸ Wait for Mohith** box at the top of its "parts and steps" section, covering the whole task
- the **"Extra wait for Mohith"** column, covering one part

**How to check whether you can start:**
- Open the GitHub issue of the task you're waiting for (for example BKZ-49). It shows **Closed** once the work is merged.
- Or run `git pull` on `main` and check that the file the box mentions now exists.
- Or ask Mohith: "Is BKZ-49 merged?"

**Never start a blocked part by guessing.** Don't invent API fields or fake a widget, and don't copy code from Mohith's open PR (it can still change). Code built on guesses usually has to be thrown away.

**While you wait:**
1. Do a part of the same card that has no ⏸ in its row.
2. Or switch to another of your tasks that isn't blocked. The "Waits for" column in `docs/tasks/README.md` shows what each task needs.
3. Or prepare: read the card's PRODUCT.md sections, study the "copy from" files, and write your plan for the blocked part.
4. Tell Mohith on the task's GitHub issue, for example: "Waiting for BKZ-49 (UI kit foundation)." Then he knows you're blocked.

If you're blocked for more than half a day and have nothing else to do, tell Mohith straight away. Waiting quietly costs the project time.

---

## 6. Recipe: an admin screen

**Worked example:** `apps/admin/src/components/shell/ApiStatus.tsx` (the health check at the foot of the sidebar) and `apps/admin/src/components/shell/__tests__/ApiStatus.test.tsx`. Open both side by side. `apps/admin/src/routes/README.md` shows how a page plugs into its section's `route.tsx`.

### The screen

Every screen you build has the same shape:

```tsx
// apps/admin/src/routes/<area>/<Name>Page.tsx   (your card gives the exact path)
import { useGetHealth } from '@bookz/api-client'; // ← use the hook your card names

export function NamePage() {
  const query = useGetHealth(); // the hook fetches the data for you

  if (query.isPending) return <p role="status">Loading…</p>;
  if (query.isError) return <p role="alert">Something went wrong. Please try again.</p>;
  // Empty state: if the data is a list with no items, show a friendly message here.

  return (
    <section>
      <h2>Section heading</h2>
      {/* show query.data here */}
    </section>
  );
}
```

What each part means:
- **The frame** comes from the admin shell: it already gives every page its `<main>` and shows the page title from your `route.tsx` as the `<h1>`. So your page starts at `<h2>`, and never adds its own `<main>` or `<h1>`.
- **The hook** (`useGetHealth`, or `useListTitles` and so on) comes from `@bookz/api-client`. It's generated from the contract, so the data's shape is already typed. Never call `fetch` yourself; the lint check blocks it.
- **The four states** must always be handled: **loading** (`isPending`), **error** (`isError`), **empty** (no items), and **success** (show the data).
- **Components:** after BKZ-06, use components from `@bookz/ui` (Button, Badge, EmptyState…) instead of plain HTML, so every screen looks the same.
- **Look:** compare your screen with its screen in the design canvas ("Designer's cut" page). BKZ-08 links each of your cards to its design screen. Copy the look, not the behaviour: if the design and your card disagree about what a button does, your card wins.

### The test

Copy `ApiStatus.test.tsx` and change three things: the component, the text you look for, and the URL in `server.use(...)`.

You never start the fake API yourself. Before every admin test, `src/test/setup.ts` starts it with the answers generated from the contract (`src/test/server.ts`), points the client at it, and resets it afterwards. In a test you only use `server.use(...)` to change one answer, such as making it fail.

```tsx
// apps/admin/src/routes/<area>/__tests__/<Name>Page.test.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../test/server'; // the fake API every admin test already runs
import { NamePage } from '../NamePage';

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NamePage />
    </QueryClientProvider>,
  );
}

describe('NamePage', () => {
  it('shows the data (success)', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Section heading' })).toBeInTheDocument();
  });

  it('shows an error message when the API fails (negative)', async () => {
    server.use(http.get('*/v1/health', () => HttpResponse.json({}, { status: 500 })));
    renderPage();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
```

Run just your test file:

```bash
pnpm --filter admin exec vitest run src/routes/<area>/__tests__/<Name>Page.test.tsx
```

---

## 7. Recipe: a mobile screen and a UI component

### Mobile screen

**Worked example:** `apps/mobile/app/index.tsx` and `apps/mobile/__tests__/index.test.tsx`.

- In Expo Router, **every file under `apps/mobile/app/` is a screen**. For example, `app/(customer)/onboarding/profile.tsx` becomes the profile screen.
- Use React Native building blocks (`View`, `Text`, `Pressable`), or `@bookz/ui` components after BKZ-06. Plain HTML tags don't work in the mobile app.
- Put the screen's helpers in `apps/mobile/src/features/<your feature>/`.

The test:

```tsx
import { render, screen } from '@testing-library/react-native';
import ProfileScreen from '../app/(customer)/onboarding/profile';

it('shows the title as a header', async () => {
  await render(<ProfileScreen />); // in the mobile tests, render must be awaited
  expect(screen.getByRole('header', { name: 'Your profile' })).toBeOnTheScreen();
});
```

Run one mobile test file:

```bash
pnpm --filter mobile exec jest __tests__/index.test.tsx
```

When your screen loads data, copy the data-test setup Mohith adds in BKZ-17. Your card's steps will point to it.

### UI component (BKZ-06)

Mohith's BKZ-49 builds the first component, **Button**, and writes `packages/ui/README.md`. Every other component copies Button's folder: the web version, the mobile (`.native`) version, and the tests. The BKZ-06 card has the exact steps.

---

## 8. Tests, for beginners

A **test** is a small program that uses your code the way a person would, and checks the result. If someone later breaks your screen, the test fails and tells them.

For every screen or component, write:
1. **One test per state:** loading, empty, error, success.
2. **One "bad input" (negative) test per rule.** If the rule is "PIN code has 6 digits", the test types 5 digits and checks the error appears.
3. **A role test where the card says so.** If something is hidden for Staff, test that Staff can't see it.

Example negative test (a form):

```tsx
import { fireEvent, render, screen } from '@testing-library/react';

it('refuses a 5-digit PIN code', async () => {
  render(<AddressForm />);
  fireEvent.change(screen.getByLabelText('PIN code'), { target: { value: '56001' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText(/6 digits/)).toBeInTheDocument();
});
```

Find elements the way a user would: `getByRole('button', { name: 'Save' })` or `getByLabelText('PIN code')`. Avoid CSS classes. This also makes your screens accessible.

---

## 9. Before you open (or update) a PR

Run these from the repo root. All must pass:

```bash
pnpm format
pnpm typecheck
pnpm lint
pnpm test
```

Then:
- [ ] Click through your screen in the browser or on your phone: loading, empty, error, success.
- [ ] Take screenshots of each state for the PR. Use fake data only.
- [ ] Run `git status`. Only files from your card's "Paths you may change" should be listed. If anything else changed, ask Mohith.
- [ ] Go through the screen checklist in `docs/roles/JAISHREE.md`.

---

## 10. Open a PR on the GitHub website

1. Push your branch: `git push -u origin <your branch>`.
2. Open https://github.com/Solutioniize/Bookz-Online. A yellow banner shows your branch. Click **Compare & pull request**.
3. **Title:** `BKZ-15 part 1 — Title list` (your card number, part number and name).
4. **Description:** the template appears automatically. Fill in every section:
   - **Task:** the card and part.
   - **Summary:** two or three sentences.
   - **Testing:** tick what you ran, and say what you clicked through and on which device.
   - **AI assistance:** if an AI helped, tick it and write the tool's name (for example "ChatGPT"). Paste the plan you followed.
   - **Screenshots:** drag your images into the box.
   - **Follow-ups:** anything you noticed but didn't do, and any `TODO(CONTRACT)` or `TODO(DECISION-xx)`.
5. Open the dropdown on the green button and choose **Create draft pull request**. Click **Ready for review** when the §9 checks pass on your computer. CI doesn't run on drafts, so it runs for the first time when you click **Ready for review**.
6. Add the labels `owner:jaishree`, the right `area:…`, and `ai-assisted` if you used an AI.

---

## 11. Review: getting your PR merged

- Mohith reviews within about four working hours.
- **Reading comments:** each comment points to a line. Fix it on your branch, commit, and push; the PR updates itself.
- Reply to each comment with "Done" or a short question. Don't resolve a conversation you disagree with; reply instead.
- **CI** (the automatic check) runs once your PR is ready for review, and on every push after that. It skips drafts and changes that touch only docs. A red ✗ means something failed. Click **Details**, read the first error, fix it, and push again.
- Only Mohith merges. After the merge, run `git switch main` and `git pull`.

---

## 12. Common errors and fixes

| You see | Fix |
|---|---|
| `pnpm` is not recognized | Do `docs/JAISHREE-GUIDE.md` §3.1–§3.2, then close and reopen VS Code |
| `Cannot find module '@bookz/…'` | Run `pnpm install`, then `pnpm build` |
| "Port 5173 (or 3000) is already in use" | Another `pnpm dev` is still running. Find that terminal and press Ctrl + C |
| Lint: `Unexpected use of 'fetch'` | Use the generated hook from `@bookz/api-client` instead of `fetch` |
| Lint: `Unexpected any` | Use the real type from the contract instead of `any` |
| `pnpm format:check` fails in CI | Run `pnpm format`, commit, and push |
| A test says "Unable to find role …" | The text or role in your test doesn't match the screen. Compare them carefully |
| A type error about a field that doesn't exist | The contract doesn't have that field. Don't add it yourself: write `// TODO(CONTRACT): need <field> for <reason>` and ask Mohith |
| A merge conflict | Stop, and ask Mohith to help |

---

## 13. How to ask for help

Asking early is good. A clear question gets a fast answer. Send Mohith:
1. **What you're doing:** "BKZ-15 part 2, the search box."
2. **What you expected, and what happened instead.**
3. **The exact error text**, copied rather than retyped, or a screenshot. Hide any password or connection string first.
4. **What you already tried.**

---

## 14. Using an AI assistant safely

You may use an AI chat assistant to help you. It's a helper, not the author: **you** are responsible for every line.

The AI can't see this repo or our rules unless you paste them. So every time you start a part, give it the **context pack**.

### The context pack (paste these, in this order)

1. `AGENTS.md` §5, the hard rules
2. `docs/roles/JAISHREE.md`
3. Your task card `docs/tasks/BKZ-xx.md`, including its "parts and steps"
4. The `docs/PRODUCT.md` section your card names
5. The contract files your card names (`packages/schemas/src/…` and the generated hook files)
6. The "copy from" example files your card names

Paste only these files, not the whole repo.

### Starter prompt (copy, fill in the blanks, and paste before the context pack)

```text
You are helping me, a beginner developer, with ONE part of a task in the InterBooks Café project.
After this message I will paste: the project's hard rules, my role file, my task card,
product notes, the API contract files, and example files to copy.

Follow these rules strictly:
- Use only the types and hooks from the contract files I paste. If something is missing,
  write // TODO(CONTRACT): need <field> for <reason>. Never invent API fields, endpoints or types.
- Only create or change files listed under "Paths you may change" in my card. Never touch
  prisma/, apps/api/, packages/schemas/, packages/api-client/, .github/workflows/ or any package.json.
- Do not add new npm packages.
- Never call fetch directly; use the generated hooks from @bookz/api-client.
- Money is an integer in paise; only format it as rupees for display.
- Copy the style of the example files. Handle loading, empty, error and success states.
- Write a test for each state and a "bad input" test for every validation rule.
- First give me a short plan (files and tests) and wait for me to say "go".
- Explain every line in simple words, so I can explain it to my reviewer.

Today I am working on: BKZ-__, part __: ____________.
```

### Never paste into an AI

- `.env` files, or anything from them
- Database connection strings or passwords (anything with `postgresql://` in it)
- API keys, tokens or passwords of any kind
- Real customer names, phone numbers, addresses or payment details
- Screenshots that show any of the above

**AI inside your editor** (such as GitHub Copilot or Cursor) can read the files you open, and sometimes the whole folder. Keep `.env` files closed while it's on, and never accept a suggestion that changes a `.env` file.

If you pasted one by mistake, tell Mohith straight away. The password may need to be changed; that's normal and fixable.

### Check what the AI gives you

- [ ] Does it only touch files your card allows?
- [ ] Does every field it uses exist in the contract? Search for it in `packages/schemas`.
- [ ] Does it avoid new packages and `fetch`?
- [ ] Do `pnpm typecheck`, `pnpm lint` and `pnpm test` pass?
- [ ] Can you explain each line? If not, ask the AI to explain it, or ask for simpler code.

If the AI's answer disagrees with our documents, **the documents win**. If you're unsure, ask Mohith.
