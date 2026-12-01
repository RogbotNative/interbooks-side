/**
 * InterBooks Café design tokens — the "Designer's cut" look (DECISION-16, docs/PRODUCT.md §6).
 *
 * Every value here was measured from the design canvas's Designer's cut screens. This file is the
 * single source of truth: the Tailwind theme (`packages/ui/theme.css`) mirrors it, and a test
 * fails if the two drift apart. Screens and components use these tokens only — never raw colours,
 * sizes or font names.
 */

/** Colour palette. Names describe the colour, not one use, so they stay valid as screens change. */
export const colors = {
  /** Primary brand colour: main buttons, active states, headings on light grounds. */
  forest: '#1F3D33',
  /** Main text. */
  ink: '#1C1A17',
  /** Secondary text (captions, hints). */
  muted: '#665F55',
  /** Page background ("stone"). */
  background: '#F6F1E8',
  /** Cards, sheets, inputs and secondary buttons ("cream"). */
  surface: '#FFFDF9',
  /** Borders and dividers. */
  sand: '#E5DCCD',
  /** Neutral fills (neutral badges, tracks). */
  sandSoft: '#EFE7DA',
  /** Muted text on forest backgrounds. */
  sage: '#C7D6CD',
  /** Success / Available fill. */
  greenSoft: '#E2EAE3',
  /** Accent for fills and badges only. Never text on light grounds (2.1:1 on cream). */
  amber: '#E9A23B',
  /** Pending / Reserved fill. */
  amberSoft: '#FAEBCF',
  /** Danger / Damaged text and marks. */
  terracotta: '#A9472A',
  /** Danger / Damaged fill. */
  roseSoft: '#F4E0D6',
  /** Info / Out-with-subscriber fill. */
  slateSoft: '#E3E7EC',
  /** Text and icons on forest. */
  white: '#FFFFFF',
} as const;

export type ColorToken = keyof typeof colors;

/**
 * Status tones for badges and chips, taken from the design's own badges.
 * Map a domain status to a tone in the component that shows it (see packages/ui/README.md).
 */
export const statusTones = {
  success: { fg: 'forest', bg: 'greenSoft' },
  pending: { fg: 'ink', bg: 'amberSoft' },
  info: { fg: 'ink', bg: 'slateSoft' },
  danger: { fg: 'terracotta', bg: 'roseSoft' },
  neutral: { fg: 'ink', bg: 'sandSoft' },
} as const satisfies Record<string, { fg: ColorToken; bg: ColorToken }>;

export type StatusTone = keyof typeof statusTones;

/** Every colour pair allowed for text. Each must reach 4.5:1 (tested). Add a pair here before using it. */
export const textPairs: readonly { fg: ColorToken; bg: ColorToken; use: string }[] = [
  { fg: 'ink', bg: 'background', use: 'body text on the page' },
  { fg: 'ink', bg: 'surface', use: 'body text on cards' },
  { fg: 'muted', bg: 'background', use: 'secondary text on the page' },
  { fg: 'muted', bg: 'surface', use: 'secondary text on cards' },
  { fg: 'forest', bg: 'background', use: 'headings and links on the page' },
  { fg: 'forest', bg: 'surface', use: 'headings and links on cards' },
  { fg: 'white', bg: 'forest', use: 'primary button label' },
  { fg: 'sage', bg: 'forest', use: 'secondary text on forest cards' },
  { fg: 'ink', bg: 'amber', use: 'text on amber fills' },
  ...Object.entries(statusTones).map(([tone, { fg, bg }]) => ({ fg, bg, use: `${tone} badge` })),
];

/** Font stacks for the web. Load them with GOOGLE_FONTS_URL. */
export const fontFamilies = {
  serif: "'Literata', Georgia, 'Times New Roman', serif",
  sans: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif",
} as const;

export type FontFamily = keyof typeof fontFamilies;
export type FontWeight = 400 | 500 | 600 | 700 | 800;

/** On mobile each weight is its own font file, loaded by useBookzFonts(). */
export const nativeFonts = {
  serif: {
    500: 'Literata_500Medium',
    600: 'Literata_600SemiBold',
    700: 'Literata_700Bold',
  },
  sans: {
    400: 'HankenGrotesk_400Regular',
    500: 'HankenGrotesk_500Medium',
    600: 'HankenGrotesk_600SemiBold',
    700: 'HankenGrotesk_700Bold',
    800: 'HankenGrotesk_800ExtraBold',
  },
} as const satisfies Record<FontFamily, Partial<Record<FontWeight, string>>>;

interface TextStyleToken {
  family: FontFamily;
  /** px */
  size: number;
  /** px */
  lineHeight: number;
  weight: FontWeight;
  /** em, as in CSS. Converted to px for React Native. */
  letterSpacing: number;
  uppercase?: boolean;
}

/** Type scale. Literata for headings, Hanken Grotesk for everything else. */
export const textStyles = {
  display: { family: 'serif', size: 34, lineHeight: 38, weight: 600, letterSpacing: -0.02 },
  title: { family: 'serif', size: 26, lineHeight: 30, weight: 600, letterSpacing: -0.01 },
  heading: { family: 'serif', size: 22, lineHeight: 28, weight: 600, letterSpacing: -0.01 },
  subheading: { family: 'serif', size: 20, lineHeight: 26, weight: 600, letterSpacing: 0 },
  bodyLarge: { family: 'sans', size: 15, lineHeight: 22, weight: 400, letterSpacing: 0 },
  body: { family: 'sans', size: 14, lineHeight: 20, weight: 400, letterSpacing: 0 },
  bodySmall: { family: 'sans', size: 13, lineHeight: 18, weight: 400, letterSpacing: 0 },
  caption: { family: 'sans', size: 12.5, lineHeight: 18, weight: 400, letterSpacing: 0 },
  label: {
    family: 'sans',
    size: 11,
    lineHeight: 15,
    weight: 700,
    letterSpacing: 0.1,
    uppercase: true,
  },
  buttonLarge: { family: 'sans', size: 16.5, lineHeight: 20, weight: 800, letterSpacing: 0 },
  button: { family: 'sans', size: 14, lineHeight: 18, weight: 800, letterSpacing: 0 },
} as const satisfies Record<string, TextStyleToken>;

export type TextStyleName = keyof typeof textStyles;

/** Corner radii in px. `cover` is for book covers; `pill` for fully rounded chips. */
export const radii = {
  cover: 2,
  xs: 4,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 18,
  xxl: 22,
  pill: 9999,
} as const;

export type RadiusToken = keyof typeof radii;

/**
 * Spacing in px, keyed like Tailwind's spacing scale (key × 4 px), so `p-4` in admin and
 * `space[4]` in mobile are both 16 px.
 */
export const space = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

/** Shadows as CSS box-shadow strings; React Native 0.76+ accepts the same `boxShadow` value. */
export const shadows = {
  /** Main call-to-action buttons. */
  raised: '0 10px 22px -12px rgba(22, 48, 42, 0.8)',
  /** Cards that float above the page. */
  card: '0 8px 12px -6px rgba(40, 28, 10, 0.55)',
  /** Book covers. */
  cover: '0 16px 24px -14px rgba(0, 0, 0, 0.7)',
} as const;

export type ShadowToken = keyof typeof shadows;

/** The smallest tap target allowed (AGENTS.md §5.14). */
export const MIN_TAP_TARGET = 44;

/** React Native text style for a type-scale entry: font file per weight, letter spacing in px. */
export function nativeTextStyle(name: TextStyleName, weight?: FontWeight) {
  const style: TextStyleToken = textStyles[name];
  const fonts: Partial<Record<FontWeight, string>> = nativeFonts[style.family];
  const fontFamily = fonts[weight ?? style.weight];
  if (!fontFamily) {
    throw new Error(`No ${style.family} font file for weight ${weight ?? style.weight}`);
  }
  return {
    fontFamily,
    fontSize: style.size,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing * style.size,
    ...(style.uppercase ? { textTransform: 'uppercase' as const } : {}),
  };
}
