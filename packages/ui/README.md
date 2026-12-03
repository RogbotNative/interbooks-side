# @bookz/ui — the InterBooks Café design system

Tokens and base components in the **"Designer's cut"** look (DECISION-16, `docs/PRODUCT.md` §6). The same components work in the admin web app (React + Tailwind) and the mobile app (React Native).

**Rule:** screens and components use these tokens only. No raw colours, font sizes or font names anywhere else.

## What's inside

```
packages/ui/
├─ theme.css               Tailwind theme for the admin app (mirrors the tokens; a test keeps them equal)
└─ src/
   ├─ tokens/
   │  ├─ tokens.ts         colours, status tones, text styles, fonts, radii, spacing, shadows
   │  └─ contrast.ts       contrastRatio(), isReadable(): the 4.5:1 check
   ├─ fonts.ts             GOOGLE_FONTS_URL + useBookzFonts() for the web
   ├─ fonts.native.ts      useBookzFonts() for mobile (loads every font file the tokens use)
   ├─ button/              the reference component: copy this folder for every new component
   │  ├─ Button.types.ts   props shared by web and mobile
   │  ├─ Button.tsx        web version (Tailwind token classes)
   │  ├─ Button.native.tsx mobile version (React Native, token styles)
   │  ├─ index.ts          exports
   │  └─ __tests__/
   │     ├─ Button.test.tsx         web tests (Vitest + jsdom)
   │     └─ Button.native.test.tsx  mobile tests (Jest + jest-expo)
   └─ index.ts             everything the package exports
```

**Two versions, one name.** Each component has `Name.tsx` (web) and `Name.native.tsx` (mobile) sharing `Name.types.ts`. Screens always `import { Name } from '@bookz/ui'`. The mobile bundler picks the `.native` file and the web bundler picks the other, by themselves.

## Using the tokens

**In the admin app (Tailwind classes).** The admin CSS imports the theme:

```css
@import 'tailwindcss';
@import '@bookz/ui/theme.css';
```

Then use token classes. Tailwind's default colours, fonts, text sizes, radii and shadows are switched off, so a class like `bg-red-500` simply doesn't exist.

| Kind | Classes |
|---|---|
| Colours | `bg-forest` `text-ink` `text-muted` `bg-background` `bg-surface` `border-sand` `bg-sand-soft` `text-sage` `bg-green-soft` `bg-amber` `bg-amber-soft` `text-terracotta` `bg-rose-soft` `bg-slate-soft` `text-white` |
| Fonts | `font-serif` (Literata, headings) · `font-sans` (Hanken Grotesk, everything else) |
| Text styles | `text-display` `text-title` `text-heading` `text-subheading` `text-body-large` `text-body` `text-body-small` `text-caption` `text-label` (add `uppercase`) `text-button-large` `text-button` |
| Corners | `rounded-cover` (2px) `rounded-xs` `rounded-sm` `rounded-md` `rounded-lg` `rounded-xl` `rounded-xxl` `rounded-pill` |
| Shadows | `shadow-raised` (main buttons) `shadow-card` `shadow-cover` (book covers) |
| Spacing | Tailwind's normal scale (`p-4` = 16 px), the same as `space[4]` on mobile |

Headings need both classes, for example `font-serif text-heading`.

**In the mobile app (React Native styles):**

```tsx
import { colors, nativeTextStyle, radii, space } from '@bookz/ui';

const styles = StyleSheet.create({
  title: { ...nativeTextStyle('heading'), color: colors.ink },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: space[4] },
});
```

`nativeTextStyle(name, weight?)` returns the right font file, size, line height and letter spacing. On mobile, call `useBookzFonts()` once near the root of the app.

**Text colours.** Only the pairs in `textPairs` (tokens.ts) may be used for text; each reaches 4.5:1. **Never put amber text on cream or stone** (2.1:1). Need a new pair? Add it to `textPairs`: the contrast test then checks it.

**Status tones** (badges and chips):

| Copy status (PRODUCT §4.1) | Tone | Colours |
|---|---|---|
| Available | `success` | forest on greenSoft |
| Reserved | `pending` | ink on amberSoft |
| Out with subscriber | `info` | ink on slateSoft |
| Damaged | `danger` | terracotta on roseSoft |
| In inspection, Retired | `neutral` | ink on sandSoft |

## How to add a component (BKZ-06)

Do one component at a time. In these steps `Input` stands for your component's name.

1. **Copy the folder.** Copy `src/button/` to `src/input/`. Rename every file and every `Button` inside it to `Input` (`Input.types.ts`, `Input.tsx`, `Input.native.tsx`, `index.ts`, and both test files).
2. **Write the props** in `Input.types.ts`: what it shows, what it calls, and its states (`disabled`, `error`, `loading`…). Both versions use this one type.
3. **Build the web version** (`Input.tsx`) with a real HTML element (`<input>` with a `<label>`, `<button>`…), styled with token classes only.
4. **Build the mobile version** (`Input.native.tsx`) with React Native elements, styled with `colors`, `nativeTextStyle`, `radii` and `space` only.
5. **Match the design.** Compare with the same element on the design canvas's "Designer's cut" screens: colours, corners, sizes and spacing.
6. **Make it accessible:**
   - a label or `accessibilityLabel`
   - the right role (`accessibilityRole` on mobile)
   - tap targets at least 44 pt (`MIN_TAP_TARGET`)
   - text only in `textPairs` colours
7. **Write the tests,** copying Button's:
   - `__tests__/Input.test.tsx` (web) and `__tests__/Input.native.test.tsx` (mobile)
   - each must check: it renders with its label; each state; and at least one **negative** case (for example, "typing into a disabled input changes nothing")
8. **Export it.** Add `export * from './input';` to `src/index.ts`.
9. **Add it to both galleries:**
   - `apps/admin/src/gallery/Gallery.tsx`: one import plus one `<GallerySection title="Input">…</GallerySection>` block
   - `apps/mobile/app/gallery.tsx`: the same
10. **Check:**
    - run `pnpm typecheck`, `pnpm lint` and `pnpm test` from the repo root
    - look at `http://localhost:5173/gallery.html` and at the `/gallery` route in Expo Go while `pnpm dev` runs
    - take a screenshot of both for the PR

Don't change the tokens, `theme.css` or `Button` without Mohith's OK: every screen depends on them.

## Commands

```bash
pnpm --filter @bookz/ui test        # Vitest (web + tokens), then Jest (mobile)
pnpm --filter @bookz/ui typecheck
pnpm --filter @bookz/ui build       # tsc → dist/ (the apps use the built files)
```
