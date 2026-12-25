import { describe, expect, it } from 'vitest';
import {
  checkAnswer,
  formatFraction,
  gcd,
  parseMathAnswer,
  parsePointPair,
} from './mathEval';

describe('parseMathAnswer', () => {
  it('parses mixed numbers before stripping spaces', () => {
    expect(parseMathAnswer('1 1/2')).toBeCloseTo(1.5, 10);
    expect(parseMathAnswer('-2 3/4')).toBeCloseTo(-2.75, 10);
    expect(parseMathAnswer('+3 2/5')).toBeCloseTo(3.4, 10);
    expect(parseMathAnswer('1  1/4')).toBeCloseTo(1.25, 10);
    expect(parseMathAnswer('2 1/2 + 1 1/4')).toBeCloseTo(3.75, 10);
    expect(parseMathAnswer('1 - 2 3/4')).toBeCloseTo(-1.75, 10);
    // Must not collapse "1 1/2" into "11/2" = 5.5
    expect(parseMathAnswer('1 1/2')).not.toBeCloseTo(5.5, 5);
  });

  it('accepts leading variable assignments, currency, degrees, and thousands commas', () => {
    expect(parseMathAnswer('x = 5')).toBe(5);
    expect(parseMathAnswer('y = -3')).toBe(-3);
    expect(parseMathAnswer('t = 2.5')).toBe(2.5);
    expect(parseMathAnswer('theta = 45°')).toBe(45);
    expect(parseMathAnswer('$30')).toBe(30);
    expect(parseMathAnswer('-$45.50')).toBe(-45.5);
    expect(parseMathAnswer('$1,200.50')).toBe(1200.5);
    expect(parseMathAnswer('1,600')).toBe(1600);
    expect(parseMathAnswer('1,234,567')).toBe(1234567);
    expect(parseMathAnswer('45°')).toBe(45);
    expect(parseMathAnswer('45 deg')).toBe(45);
    expect(parseMathAnswer('90 degrees')).toBe(90);
  });

  it('supports Unicode symbols, ** powers, bare sqrt, scientific notation, and full implicit multiplication', () => {
    expect(parseMathAnswer('√2')).toBeCloseTo(Math.SQRT2, 10);
    expect(parseMathAnswer('√(2)')).toBeCloseTo(Math.SQRT2, 10);
    expect(parseMathAnswer('2√3')).toBeCloseTo(2 * Math.sqrt(3), 10);
    expect(parseMathAnswer('sqrt2')).toBeCloseTo(Math.SQRT2, 10);
    expect(parseMathAnswer('sqrt2^2')).toBeCloseTo(2, 10);
    expect(parseMathAnswer('3 · 4')).toBe(12);
    expect(parseMathAnswer('3 × 4')).toBe(12);
    expect(parseMathAnswer('12 ÷ 4')).toBe(3);
    expect(parseMathAnswer('10 – 4')).toBe(6);
    expect(parseMathAnswer('10 − 4')).toBe(6);
    expect(parseMathAnswer('2π')).toBeCloseTo(2 * Math.PI, 10);
    expect(parseMathAnswer('2**5')).toBe(32);
    expect(parseMathAnswer('3e5')).toBe(300000);
    expect(parseMathAnswer('2.5e-3')).toBeCloseTo(0.0025, 10);
    expect(parseMathAnswer('(2)3')).toBe(6);
    expect(parseMathAnswer('pi2')).toBeCloseTo(2 * Math.PI, 10);
    expect(parseMathAnswer('2(3)')).toBe(6);
    expect(parseMathAnswer('(2)(3)')).toBe(6);
    expect(parseMathAnswer('sqrt(4)3')).toBe(6);
  });

  it('rejects malformed or non-finite expressions', () => {
    expect(parseMathAnswer('')).toBeNull();
    expect(parseMathAnswer('1/0')).toBeNull();
    expect(parseMathAnswer('sqrt(-4)')).toBeNull();
    expect(parseMathAnswer('10^400')).toBeNull();
    expect(parseMathAnswer('abc')).toBeNull();
    expect(parseMathAnswer('(2 + 3')).toBeNull();
  });
});

describe('parsePointPair', () => {
  it('supports integers, fractions, mixed numbers, and leading-dot decimals', () => {
    expect(parsePointPair('(2, -3)')).toEqual([2, -3]);
    expect(parsePointPair('2, -3')).toEqual([2, -3]);
    expect(parsePointPair('(1/2, -3/4)')).toEqual([0.5, -0.75]);
    expect(parsePointPair('(.5, 1)')).toEqual([0.5, 1]);
    expect(parsePointPair('(1 1/2, −.25)')).toEqual([1.5, -0.25]);
    expect(parsePointPair('((1+1)/2, 3)')).toEqual([1, 3]);
    expect(parsePointPair('(-1), (2)')).toEqual([-1, 2]);
  });

  it('returns null for invalid point pairs', () => {
    expect(parsePointPair('(1)')).toBeNull();
    expect(parsePointPair('(1, 2, 3)')).toBeNull();
    expect(parsePointPair('(1, )')).toBeNull();
    expect(parsePointPair('not a point')).toBeNull();
  });
});

describe('checkAnswer precision and learner-friendly grading', () => {
  it('enforces tight epsilon (1e-4) on exact finite decimals instead of ±1.5%', () => {
    expect(checkAnswer('93.75', '93.75', 'number')).toBe(true);
    expect(checkAnswer('$93.75', '93.75', 'number')).toBe(true);
    expect(checkAnswer('375/4', '93.75', 'number')).toBe(true);
    expect(checkAnswer('93.76', '93.75', 'number')).toBe(false);
    expect(checkAnswer('94', '93.75', 'number')).toBe(false);
    expect(checkAnswer('140.25', '140.25', 'number')).toBe(true);
    expect(checkAnswer('141', '140.25', 'number')).toBe(false);
    expect(checkAnswer('142', '140.25', 'number')).toBe(false);
  });

  it('uses tighter tolerance on pi targets unless explicit numericTolerance is passed', () => {
    expect(checkAnswer('3.14', 'pi', 'number')).toBe(true);
    expect(checkAnswer('3.1416', 'pi', 'number')).toBe(true);
    expect(checkAnswer('3.1', 'pi', 'number')).toBe(false);
    expect(checkAnswer('3.18', 'pi', 'number')).toBe(false);
    expect(checkAnswer('78.5', '25pi', 'number')).toBe(true);
    expect(checkAnswer('78.54', '25pi', 'number')).toBe(true);
    expect(checkAnswer('79', '25pi', 'number')).toBe(false);
    // Explicit loose tolerance still respected
    expect(checkAnswer('79', '25pi', 'number', 0.02)).toBe(true);
  });

  it('handles trailing % gracefully for numeric percentage targets and fraction comparisons', () => {
    expect(checkAnswer('68%', '68', 'number')).toBe(true);
    expect(checkAnswer('95%', '95', 'number')).toBe(true);
    expect(checkAnswer('50%', '1/2', 'fraction')).toBe(true);
    expect(checkAnswer('25%', '0.25', 'number')).toBe(true);
    expect(checkAnswer('0.25', '25%', 'number')).toBe(true);
    expect(checkAnswer('25', '25%', 'number')).toBe(true);
    // Must not falsely accept 0.5% as 0.5
    expect(checkAnswer('0.5%', '0.5', 'number')).toBe(false);
    expect(checkAnswer('68%', '69', 'number')).toBe(false);
  });

  it('grades mixed numbers, variable assignments, degrees, and fraction points cleanly', () => {
    expect(checkAnswer('1 1/2', '3/2', 'fraction')).toBe(true);
    expect(checkAnswer('-2 3/4', '-11/4', 'fraction')).toBe(true);
    expect(checkAnswer('x = 5', '5', 'number')).toBe(true);
    expect(checkAnswer('45°', '45', 'number')).toBe(true);
    expect(checkAnswer('$1,200.50', '1200.5', 'number')).toBe(true);
    expect(checkAnswer('(1/2, -3/4)', '(0.5, -0.75)', 'plot-point')).toBe(true);
    expect(checkAnswer('(.5, 1)', '(1/2, 1)', 'plot-point')).toBe(true);
  });

  it('computes gcd and reduces fractions', () => {
    expect(gcd(18, 24)).toBe(6);
    expect(formatFraction(-12, 16)).toBe('-3/4');
    expect(formatFraction(5, 0)).toBe('undefined');
  });
});
