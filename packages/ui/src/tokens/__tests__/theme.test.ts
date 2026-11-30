// theme.css (Tailwind, admin) must hold exactly the values in tokens.ts (shared with mobile).
import { describe, expect, it } from 'vitest';
import css from '../../../theme.css?raw';
import { colors, fontFamilies, radii, shadows, textStyles } from '../tokens';

/** Every `--name: value;` declaration in theme.css. */
const vars = new Map(
  [...css.matchAll(/^\s*(--[a-z0-9-]+(?:-\*)?)\s*:\s*([^;]+);/gim)].map((m) => [
    m[1],
    m[2]!.trim(),
  ]),
);

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const varsWithPrefix = (prefix: string) =>
  [...vars.keys()].filter(
    (key): key is string => !!key && key.startsWith(prefix) && !key.endsWith('*'),
  );

it('reads theme.css', () => {
  expect(css.length).toBeGreaterThan(500);
});

describe('theme.css mirrors tokens.ts', () => {
  it('has every colour token, with the same value', () => {
    for (const [name, hex] of Object.entries(colors)) {
      expect(vars.get(`--color-${kebab(name)}`)?.toLowerCase(), name).toBe(hex.toLowerCase());
    }
  });

  it('has no colours that are not tokens', () => {
    const tokenNames = Object.keys(colors).map((name) => `--color-${kebab(name)}`);
    expect(varsWithPrefix('--color-').sort()).toEqual(tokenNames.sort());
  });

  it('clears Tailwind defaults, so only token classes exist (negative case)', () => {
    for (const namespace of ['color', 'font', 'text', 'radius', 'shadow']) {
      expect(vars.get(`--${namespace}-*`), namespace).toBe('initial');
    }
  });

  it('has both font stacks', () => {
    expect(vars.get('--font-serif')).toBe(fontFamilies.serif);
    expect(vars.get('--font-sans')).toBe(fontFamilies.sans);
  });

  it('has every text style with its size, line height, letter spacing and weight', () => {
    for (const [name, style] of Object.entries(textStyles)) {
      const key = `--text-${kebab(name)}`;
      expect(vars.get(key), key).toBe(`${style.size}px`);
      expect(vars.get(`${key}--line-height`), key).toBe(`${style.lineHeight}px`);
      expect(vars.get(`${key}--letter-spacing`), key).toBe(`${style.letterSpacing}em`);
      expect(vars.get(`${key}--font-weight`), key).toBe(String(style.weight));
    }
  });

  it('has every radius and shadow', () => {
    for (const [name, px] of Object.entries(radii)) {
      expect(vars.get(`--radius-${kebab(name)}`), name).toBe(`${px}px`);
    }
    for (const [name, value] of Object.entries(shadows)) {
      expect(vars.get(`--shadow-${kebab(name)}`), name).toBe(value);
    }
  });
});
