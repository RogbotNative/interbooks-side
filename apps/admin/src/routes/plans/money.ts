/**
 * Rupees typed by a person ↔ integer paise (AGENTS.md hard rule 3, BR-10). Parsing works on the
 * text itself, never on a floating-point number, so "4.35" is exactly 435 paise.
 */

export type RupeeParse = { ok: true; paise: number } | { ok: false; error: string };

/**
 * More rupee digits than this is refused: a technical cap that keeps paise a safe integer, not a
 * business limit (the fee has no ceiling yet: DECISION-10).
 */
const MAX_RUPEE_DIGITS = 12;

/** Digits, optionally grouped with commas ("1,499" or "1,00,000"), then up to two decimals. */
const AMOUNT = /^(\d+(?:,\d+)*)(?:\.(\d*))?$/;

/** "₹1,499.50" → 149950. Accepts an optional ₹, commas between digits and up to 2 decimals. */
export function parseRupeesToPaise(text: string): RupeeParse {
  const cleaned = text.trim().replace(/^₹\s*/, '');
  if (cleaned === '') return { ok: false, error: 'Enter an amount in rupees.' };
  if (cleaned.startsWith('-')) return { ok: false, error: 'The amount can’t be negative.' };

  const match = AMOUNT.exec(cleaned);
  if (!match) return { ok: false, error: 'Use digits only, like 1499 or 1499.50.' };

  const whole = match[1]!.replaceAll(',', '');
  const fraction = match[2] ?? '';
  if (fraction.length > 2) {
    return { ok: false, error: 'Use at most 2 decimal places: money is counted in whole paise.' };
  }
  const digits = whole.replace(/^0+(?=\d)/, '');
  if (digits.length > MAX_RUPEE_DIGITS) return { ok: false, error: 'That amount is too large.' };

  const paise = Number(digits) * 100 + Number(fraction.padEnd(2, '0'));
  return { ok: true, paise };
}

/** 149950 → "1499.50", for prefilling an input. Integer maths only. */
export function paiseToRupeesInput(paise: number): string {
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new RangeError(`Money must be whole, non-negative paise, not ${paise}.`);
  }
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `${rupees}.${String(rest).padStart(2, '0')}`;
}
