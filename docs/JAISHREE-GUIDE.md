# Jaishree's setup guide: everything before you start coding

This is the **one document to follow first**. It covers only the groundwork: the accounts, tools and settings you need, how to get the project running, and how to switch on Claude Code.

Once Claude Code is set up (§5), it reads the project's rulebook (`AGENTS.md`), your role file and your task cards by itself, and walks you through each task. You don't need to learn those documents by heart before you start.

**Do the steps in order.** Each one has a check, so you know it worked before moving on. If a check fails, see §7, or ask Mohith.

**Contents:** §1 What you need · §2 Install the tools · §3 One-time settings · §4 Get the project and run it · §5 Switch on Claude Code · §6 Rules from day one · §7 Setup problems and fixes · §8 What to do next

---

## 1. What you need

- [ ] **GitHub access.** You were invited to `Solutioniize/Bookz-Online`. Accept the invitation (check your email or https://github.com/notifications). Then make sure https://github.com/Solutioniize/Bookz-Online opens for you.
- [ ] **A Claude account with Claude Code access.** Mohith sets this up for you. The free Claude plan doesn't include Claude Code.
- [ ] **A Windows 10 or 11 laptop** with about **5 GB free** disk space and a stable internet connection.
- [ ] **A phone** on the same Wi-Fi as your laptop: an iPhone with iOS 16.4 or later, or Android 8 or later.

You **don't** need Docker, a database or any passwords from the project.

## 2. Install the tools

Install them in this order. After each one, open a **new** terminal and run its check. To open a terminal: press the Windows key, type `PowerShell`, and press Enter.

| # | Tool | Where to get it | During install | Check | You should see |
|---|---|---|---|---|---|
| 1 | **Git for Windows** (includes Git Bash) | https://git-scm.com/download/win | Keep the defaults, except: at "Choosing the default editor", pick **Visual Studio Code** | `git --version` | `git version 2.…` |
| 2 | **Node.js 26 LTS** | https://nodejs.org (Windows Installer, the **LTS** button) | Keep the defaults; leave "Tools for Native Modules" unticked | `node -v` | `v26.…` |
| 3 | **VS Code** | https://code.visualstudio.com | Keep "Add to PATH" ticked | `code --version` | a version number |
| 4 | **GitHub CLI** | https://cli.github.com | Keep the defaults | `gh --version` | `gh version 2.…` |
| 5 | **Google Chrome** | https://www.google.com/chrome | — | — | — |
| 6 | **Expo Go** on your phone | Play Store (Android) or App Store (iPhone): search "Expo Go" | — | — | — |

**pnpm** (installs the project's libraries) and **Claude Code** are installed in §3 and §5.

If a check says "not recognized", close **all** terminals and VS Code, open a new terminal and try again.

## 3. One-time settings

Run these in a PowerShell terminal, one at a time.

**3.1 Let npm and pnpm run in PowerShell.** Windows blocks them by default ("running scripts is disabled on this system"). This changes the setting for your user only:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Answer `Y` if it asks.

**3.2 Install pnpm** at the exact version the project uses:

```powershell
npm install --global pnpm@11.28.12
pnpm -v
```

You should see `11.28.12`.

**3.3 Tell Git who you are.** Use your GitHub account's email:

```powershell
git config --global user.name "Jaishree"
git config --global user.email "your-github-email@example.com"
git config --global core.longpaths true
```

The last line lets Git handle the very long file paths some libraries have on Windows.

**3.4 Log in to GitHub from the terminal:**

```powershell
gh auth login
```

Choose **GitHub.com**, then **HTTPS**, then **Yes** to "Authenticate Git with your GitHub credentials", then **Login with a web browser**, and enter the code it shows. Afterwards, `gh auth status` should say you're logged in.

## 4. Get the project and run it

**4.1 Download the project** into a short folder path with **no spaces**:

```powershell
git clone https://github.com/Solutioniize/Bookz-Online.git C:\dev\bookz
cd C:\dev\bookz
code .
```

VS Code opens the project.

**4.2 Set up VS Code:**
- **Extensions:** when VS Code offers to **install the recommended extensions**, click Install. (Missed it? Press Ctrl + Shift + X and type `@recommended`.) This includes the **Claude Code** extension.
- **Format on save:** File → Preferences → Settings, search **Format On Save** and tick it. Then search **Default Formatter** and choose **Prettier**.
- **Terminal:** from now on, use the terminal inside VS Code (**Terminal → New Terminal**). It opens in `C:\dev\bookz`.

**4.3 Install the project's libraries.** The first run takes a few minutes:

```powershell
pnpm install
```

It should end with "Done in …".

**4.4 Check your setup:**

```powershell
pnpm test
```

Every line should say **passed**, and none **failed**. If so, your setup is correct.

**4.5 Run the apps:**

```powershell
pnpm dev
```

- If **Windows Firewall** asks about Node.js, tick **Private networks** and click **Allow**.
- http://localhost:3000/v1/health shows `{"status":"ok", …}` (the API).
- http://localhost:5173 shows "InterBooks Café Admin" and "API: ok" (the admin app).
- **Mobile app:** find the **QR code** in the terminal output from `mobile`. If the terminal shows a list of tasks, use the arrow keys to select the `mobile` one. On Android, scan it inside Expo Go; on iPhone, scan it with the Camera app. If you can't find it, stop with **Ctrl + C** and run `pnpm dev --filter mobile` on its own.
- To stop everything: click in the terminal and press **Ctrl + C**.

## 5. Switch on Claude Code

Do this once Mohith has confirmed your Claude account has Claude Code access.

**5.1 Install Claude Code** in a PowerShell terminal (no Administrator needed). It shows no progress while downloading; just wait:

```powershell
irm https://claude.ai/install.ps1 | iex
```

Open a **new** terminal and check:

```powershell
claude --version
```

You should see a version number followed by `(Claude Code)`.

**5.2 Add your personal project files.** These tell Claude Code that you are Jaishree, and block it from touching the files that are Mohith's. They stay on your laptop and are never committed. In the VS Code terminal, in `C:\dev\bookz`:

```powershell
copy docs\setup\CLAUDE.local.jaishree.md CLAUDE.local.md
copy docs\setup\jaishree.settings.local.json .claude\settings.local.json
```

**5.3 Start it and log in.** In the VS Code terminal, in `C:\dev\bookz`:

```powershell
claude
```

The first time, it opens your browser to log in. Use the Claude account Mohith set up for you.

**5.4 Introduce yourself.** Open `prompts/02-jaishree-first-session.md`, copy everything below the line (`---`), and paste it into Claude Code. Claude Code then:
- reads `AGENTS.md`, your role file and the product docs
- checks your personal files are in place
- explains the project and your tasks in simple words
- shows you your first task card

**5.5 How you'll work from now on.** For every task:
1. Type `/start-task BKZ-xx` in Claude Code. It reads the card, checks what the task waits for, makes the branch and shows you a plan. **Read the plan, and ask about anything you don't understand, before you approve it.**
2. Build and test together with Claude Code.
3. Type `/pr-ready` when you're done. It runs the checks and opens the pull request for Mohith to review.

## 6. Rules from day one

Claude Code follows the project rules, but these are **yours** too:

- **Never paste or share secrets** (passwords, `.env` files, anything starting with `postgresql://`, keys) in Claude Code, any chat, a commit or a screenshot. If Mohith sends you database connection lines, paste them only into the `.env` file in the project root yourself.
- **Stay inside your task card.** Each card lists "Paths you may change". If Claude Code says permission was **denied**, that's the project's safety lock working. Don't look for a way around it; tell Mohith.
- **Understand every line** before your PR goes for review. Ask Claude Code to explain anything you can't explain yourself.
- **Wait when the card says ⏸ Wait for Mohith.** Never build on guesses about something Mohith hasn't merged yet.
- **Never push to `main`** or use commands with "force" or "reset --hard".
- **When in doubt, ask Mohith.** A question costs minutes; a wrong guess costs days.

## 7. Setup problems and fixes

| You see | Fix |
|---|---|
| "running scripts is disabled on this system" | Do §3.1, then open a new terminal |
| `git`, `node`, `pnpm`, `gh`, `code` or `claude` "is not recognized" | Close all terminals and VS Code, then open them again. Still failing: redo that tool's step |
| `irm` is not recognized | You're in CMD, not PowerShell. Open PowerShell and run §5.1 again |
| "Please tell me who you are" when committing | Do §3.3 |
| `git clone` says "Repository not found" | You haven't accepted the GitHub invitation yet (§1), or `gh auth login` (§3.4) used a different account |
| `pnpm install` fails partway | Check your internet connection and run it again. If it still fails, send Mohith the last 20 lines of the output |
| `pnpm test` shows **failed** | Send Mohith the name of the failing test and its error message |
| Windows Firewall asks about Node.js | Tick **Private networks**, click **Allow** |
| Expo Go can't connect to the laptop | Phone and laptop must be on the same Wi-Fi, and the firewall prompt must have been allowed |
| "Port 5173 (or 3000) is already in use" | Another `pnpm dev` is still running: find that terminal and press Ctrl + C |
| Claude Code says your account can't use it | Your plan doesn't include Claude Code yet; tell Mohith |

When you ask Mohith for help, send: what you were doing, the exact error text (copied, or a screenshot without any passwords), and what you already tried.

## 8. What to do next

- **Before Claude Code access is ready:** finish §1–§4, then start **BKZ-03**. It needs no code: the card `docs/tasks/BKZ-03.md` has every step in its "For Jaishree: parts and steps" section.
- **Once Claude Code works:** do §5.4, then let it guide you through your tasks with `/start-task`.
- **Reference, whenever you need it:** `docs/guides/beginner-handbook.md` explains git, tests, PRs and common errors in plain words. Your role file `docs/roles/JAISHREE.md` lists your tasks and what each waits for from Mohith.
