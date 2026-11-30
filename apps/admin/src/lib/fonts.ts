import { GOOGLE_FONTS_URL } from '@bookz/ui';

/**
 * Adds the Literata and Hanken Grotesk stylesheet to the page once, from the UI kit's own URL, so
 * the admin app and the UI kit can never load different fonts. Call it once at start-up.
 */
export function loadWebFonts(doc: Document = document): void {
  if (doc.head.querySelector(`link[rel="stylesheet"][href="${GOOGLE_FONTS_URL}"]`)) return;

  for (const origin of ['https://fonts.googleapis.com', 'https://fonts.gstatic.com']) {
    const preconnect = doc.createElement('link');
    preconnect.rel = 'preconnect';
    preconnect.href = origin;
    if (origin.includes('gstatic')) preconnect.crossOrigin = '';
    doc.head.append(preconnect);
  }

  const stylesheet = doc.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = GOOGLE_FONTS_URL;
  doc.head.append(stylesheet);
}
