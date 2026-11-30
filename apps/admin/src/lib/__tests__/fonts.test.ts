import { GOOGLE_FONTS_URL } from '@bookz/ui';
import { afterEach, describe, expect, it } from 'vitest';
import { loadWebFonts } from '../fonts';

function fontLinks() {
  return document.head.querySelectorAll(`link[rel="stylesheet"][href="${GOOGLE_FONTS_URL}"]`);
}

afterEach(() => {
  document.head.innerHTML = '';
});

describe('loadWebFonts', () => {
  it('adds the UI kit font stylesheet to the page', () => {
    loadWebFonts();

    expect(fontLinks()).toHaveLength(1);
  });

  it('never adds the stylesheet twice', () => {
    loadWebFonts();
    loadWebFonts();

    expect(fontLinks()).toHaveLength(1);
  });
});
