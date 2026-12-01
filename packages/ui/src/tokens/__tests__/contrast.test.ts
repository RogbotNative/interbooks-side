import { describe, expect, it } from 'vitest';
import { contrastRatio, isReadable, MIN_TEXT_CONTRAST, relativeLuminance } from '../contrast';
import { colors, statusTones, textPairs } from '../tokens';

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio(colors.forest, colors.forest)).toBe(1);
  });

  it('is the same whichever colour is in front', () => {
    expect(contrastRatio(colors.ink, colors.surface)).toBe(
      contrastRatio(colors.surface, colors.ink),
    );
  });

  it.each(['#FFF', 'red', '#GGGGGG', '1F3D33', ''])('rejects the malformed colour "%s"', (bad) => {
    expect(() => relativeLuminance(bad)).toThrow(/Expected a colour like/);
  });
});

describe('InterBooks Café text colours (AGENTS.md §5.14: at least 4.5:1)', () => {
  it.each(textPairs.map((pair) => [`${pair.fg} on ${pair.bg} (${pair.use})`, pair] as const))(
    '%s is readable',
    (_name, { fg, bg }) => {
      expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(Object.entries(statusTones))('the %s badge is readable', (_tone, { fg, bg }) => {
    expect(isReadable(colors[fg], colors[bg])).toBe(true);
  });

  it('amber fails as text on the light grounds (negative case)', () => {
    expect(isReadable(colors.amber, colors.surface)).toBe(false);
    expect(isReadable(colors.amber, colors.background)).toBe(false);
    expect(isReadable(colors.amber, colors.white)).toBe(false);
  });

  it('never lists amber as a text colour', () => {
    expect(textPairs.filter((pair) => pair.fg === 'amber')).toEqual([]);
  });
});
