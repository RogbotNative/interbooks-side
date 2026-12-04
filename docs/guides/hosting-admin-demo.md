# Hosting the admin demo

The admin demo is the InterBooks Café admin running entirely in the browser on the contract's mock data. It needs no API, database or secrets, so any static host can serve it. Cloudflare Pages is the natural fit, since the API is going to Cloudflare too.

**What visitors get:**
- The real admin screens: sidebar by role, inventory, subscribers and plans, allocation and batches, and read-only previews on the other pages.
- Realistic fake data, with a **"Mock data"** badge on every page. Nothing they do reaches a real system, and changes reset when the page reloads.
- The demo sign-in: `admin@interbooks.test` (Super Admin) or `staff@interbooks.test` (Staff), any password. The login page lists them.

It is **not** the production admin. The normal build (`pnpm --filter admin build`, output in `apps/admin/dist/`) contains none of the mocks or demo sign-in. A test and the build itself keep it that way.

## 1. Build it

From the project root:

```bash
pnpm install
pnpm --filter admin build:demo
```

The site is now in `apps/admin/dist-demo/`: `index.html`, `assets/` and `mockServiceWorker.js`, about 2 MB.

To try it before uploading, run `pnpm --filter admin exec vite preview --mode demo` and open the address it prints.

## 2. Put it on Cloudflare Pages

Pick one way.

**A. Upload in the dashboard (no tools needed)**
1. In Cloudflare, open **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Name the project, for example `interbooks-admin-demo`.
3. Drag in the **`apps/admin/dist-demo`** folder, the folder itself and not a zip of the repo.
4. Deploy. The demo is live at `https://<project-name>.pages.dev`.

To update it later, rebuild and upload the folder again as a new deployment of the same project.

**B. Deploy from a terminal with Wrangler**

```bash
npx wrangler login
npx wrangler pages deploy apps/admin/dist-demo --project-name interbooks-admin-demo
```

**C. Build on Cloudflare from the GitHub repo.** It's possible, but Cloudflare's build image must support Node 26 and pnpm 11. Prefer A or B until that's checked.

Links opened straight to a page, such as `/inventory`, work on Pages with no extra settings. The demo has no `404.html`, so Pages serves the app for every path, and the app shows its own 404 page.

## 3. Things to know

- **Anyone with the link can open it and sign in** with the demo accounts, but it holds only fake data. To keep it to the client, put **Cloudflare Access** in front of the Pages project (Zero Trust → Access → Applications).
- It needs a modern browser with service workers: Chrome, Edge, Firefox or Safari. Private or incognito windows in some browsers block them. The page then says "Mock mode could not start".
- Each visitor's changes live only in their own tab.
