import { colors, GOOGLE_FONTS_URL } from '@bookz/ui';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import galleryHtml from '../../../gallery.html?raw';
import { Gallery } from '../Gallery';

describe('UI gallery (admin)', () => {
  it('shows a swatch for every colour token', () => {
    render(<Gallery />);

    const colours = screen.getByRole('region', { name: 'Colours' });
    for (const name of Object.keys(colors)) {
      expect(within(colours).getByText(name)).toBeInTheDocument();
    }
  });

  it('shows the Button in every variant and state', () => {
    render(<Gallery />);

    const buttons = within(screen.getByRole('region', { name: 'Button' })).getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(8);
    expect(screen.getAllByRole('button', { name: 'Disabled' })).toHaveLength(2);
    for (const saving of screen.getAllByRole('button', { name: 'Saving' })) {
      expect(saving).toHaveAttribute('aria-busy', 'true');
    }
  });

  it('loads the same web fonts as the UI kit', () => {
    expect(galleryHtml.replace(/&amp;/g, '&')).toContain(GOOGLE_FONTS_URL);
  });
});
