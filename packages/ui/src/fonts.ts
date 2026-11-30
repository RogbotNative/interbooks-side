/**
 * Web fonts. Put this URL in a <link rel="stylesheet"> in the page's <head>; the token font
 * stacks (fontFamilies, Tailwind's font-serif / font-sans) then pick the fonts up.
 * The mobile version of this file is fonts.native.ts.
 */
export const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&family=Literata:opsz,wght@7..72,500;7..72,600;7..72,700&display=swap';

/**
 * On the web the fonts load through GOOGLE_FONTS_URL, so there is nothing to wait for.
 * Same signature as the mobile hook: [loaded, error].
 */
export function useBookzFonts(): [boolean, Error | null] {
  return [true, null];
}
