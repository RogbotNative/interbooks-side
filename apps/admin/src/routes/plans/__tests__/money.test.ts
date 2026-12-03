import { describe, expect, it } from 'vitest';
import { paiseToRupeesInput, parseRupeesToPaise } from '../money';

describe('parseRupeesToPaise: rupees typed in, integer paise out', () => {
  it.each([
    ['1499', 149900],
    ['1499.5', 149950],
    ['1499.50', 149950],
    ['1,499.50', 149950],
    ['1,00,000', 10000000],
    ['₹1,499', 149900],
    ['₹ 1499.99', 149999],
    ['  250  ', 25000],
    ['0', 0],
    ['0.01', 1],
    ['007', 700],
    ['12.', 1200],
    ['999999999999.99', 99999999999999],
  ])('reads %j as %d paise', (text, paise) => {
    const result = parseRupeesToPaise(text);
    expect(result).toEqual({ ok: true, paise });
    if (result.ok) expect(Number.isInteger(result.paise)).toBe(true);
  });

  // Each of these goes wrong as float maths: 0.29 * 100 = 28.999999999999996.
  it.each([
    ['0.29', 29],
    ['1.15', 115],
    ['4.35', 435],
    ['8.20', 820],
    ['1005.07', 100507],
  ])('reads %j exactly as %d paise, never through a float', (text, paise) => {
    expect(parseRupeesToPaise(text)).toEqual({ ok: true, paise });
  });

  it.each([
    ['', 'Enter an amount in rupees.'],
    ['   ', 'Enter an amount in rupees.'],
    ['₹', 'Enter an amount in rupees.'],
    ['-1', 'The amount can’t be negative.'],
    ['-0.50', 'The amount can’t be negative.'],
    ['₹-10', 'The amount can’t be negative.'],
    ['1.234', 'Use at most 2 decimal places: money is counted in whole paise.'],
    ['0.001', 'Use at most 2 decimal places: money is counted in whole paise.'],
    ['abc', 'Use digits only, like 1499 or 1499.50.'],
    ['1e3', 'Use digits only, like 1499 or 1499.50.'],
    ['NaN', 'Use digits only, like 1499 or 1499.50.'],
    ['Infinity', 'Use digits only, like 1499 or 1499.50.'],
    ['1.2.3', 'Use digits only, like 1499 or 1499.50.'],
    ['1 499', 'Use digits only, like 1499 or 1499.50.'],
    [',1499', 'Use digits only, like 1499 or 1499.50.'],
    ['1,,499', 'Use digits only, like 1499 or 1499.50.'],
    ['.50', 'Use digits only, like 1499 or 1499.50.'],
    ['+5', 'Use digits only, like 1499 or 1499.50.'],
    ['0x10', 'Use digits only, like 1499 or 1499.50.'],
    ['1000000000000', 'That amount is too large.'],
  ])('refuses %j', (text, error) => {
    expect(parseRupeesToPaise(text)).toEqual({ ok: false, error });
  });
});

describe('paiseToRupeesInput: integer paise back to an input value', () => {
  it.each([
    [149900, '1499.00'],
    [149950, '1499.50'],
    [1, '0.01'],
    [0, '0.00'],
    [435, '4.35'],
  ])('shows %d paise as %j', (paise, text) => {
    expect(paiseToRupeesInput(paise)).toBe(text);
  });

  it('round-trips through the parser', () => {
    for (const paise of [0, 1, 29, 99, 100, 149900, 149999, 99999999999999]) {
      expect(parseRupeesToPaise(paiseToRupeesInput(paise))).toEqual({ ok: true, paise });
    }
  });

  it.each([-1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])('refuses %d', (paise) => {
    expect(() => paiseToRupeesInput(paise)).toThrow(RangeError);
  });
});
