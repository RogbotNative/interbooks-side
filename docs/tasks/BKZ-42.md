# BKZ-42 — Website download page

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 5 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 41 |
| Branch | `feat/bkz-42-download-page` |
| Labels | `owner:collaborator`, `area:docs` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/ARCHITECTURE.md §8

## Paths you may change
- `website/download/**`

## Scope
- Static page: Android download with checksum and illustrated install steps, iOS unlisted link, version history, help contact.

## Acceptance criteria
- [ ] Works on mobile browsers; no secrets; checksum matches the published APK.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith:**
> - **Part 1 can start any time.** It uses placeholders.
> - **Part 2 waits for BKZ-41:** Mohith publishes the signed APK and gives you its download link, its SHA-256 checksum, the version number and the iOS link.
> - The help contact comes from the client, passed on by Mohith.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- this card
- `docs/ARCHITECTURE.md` §8 (distribution)
- `docs/PRODUCT.md` §6 (UI principles) and BR-12

This is a plain static page: HTML and CSS, no framework and no build step. Each part is one PR. Branch: `feat/bkz-42-download-page-p<number>`.

### Part 1 — The page, with placeholders
1. Create `website/download/index.html` and `website/download/style.css`. Put images in `website/download/img/`.
2. Build these sections in order:
   1. App name and one line about InterBooks Café.
   2. **Download for Android** button. The link is `#` for now, with the comment `<!-- TODO(BKZ-41): APK URL -->`.
   3. **Checksum** box: "SHA-256: (coming soon)".
   4. **Install steps**, numbered, with a screenshot for each step:
      1. Download.
      2. Allow installs from this browser.
      3. Open the file.
      4. Install.
      5. Open InterBooks Café.
   5. **iPhone:** a link to the App Store, as a placeholder.
   6. **Version history:** a small table with version, date and what's new.
   7. **Help:** the contact, as a placeholder.
3. Use the InterBooks Café look from PRODUCT §6 (the "Designer's cut"):
   - cream background `#fffdf9`, ink text `#1c1a17`, forest `#1f3d33` for the download button (with cream text), muted text `#665f55`
   - Literata for headings and Hanken Grotesk for everything else, loaded from Google Fonts
   - never amber text on cream
   - no gradients
   - buttons at least 44 px tall
   - the app is called **InterBooks Café**
4. Preview it by double-clicking `index.html` to open it in your browser. Also try it at phone width: in Chrome press F12, then Ctrl + Shift + M.

**Done when:** every section is there with clear placeholders, the page reads well at 360 px wide, and the text contrast is at least 4.5:1.

### Part 2 — Real links and checksum (⏸ after BKZ-41)
1. Replace the placeholders with the APK link, checksum, version, iOS link and help contact Mohith gives you.
2. Add a "How to check your download" note. On Windows, run `certutil -hashfile <file>.apk SHA256` and compare the result with the checksum on the page.
3. Download the APK yourself, run that command, and make sure it matches the page **exactly**.

**Done when:** the checksum matches the published APK and the links work.

### Part 3 — Phone check
Open the page on a real Android phone (Chrome) and an iPhone (Safari). Check that it's readable, the buttons are easy to tap, and nothing is cut off. Take screenshots for the PR.

**Done when:** it works on both phones and the screenshots are in the PR. The page contains no secrets: no keys and no internal links.
