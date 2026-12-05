/**
 * Parses a human-entered mathematical answer (integers, decimals, fractions like "-3/4",
 * percentages like "25%", pi multiples like "pi/2", sqrt like "sqrt(2)") into a number.
 */
export function parseMathAnswer(raw: string): number | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi');

  if (!cleaned) return null;

  // Handle percentage like "25%"
  if (cleaned.endsWith('%')) {
    const inner = parseMathAnswer(cleaned.slice(0, -1));
    return inner === null ? null : inner / 100;
  }

  // Handle simple fractions a/b including pi or sqrt in numerator/denominator
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return null;
    const num = parseSimpleTerm(parts[0]);
    const den = parseSimpleTerm(parts[1]);
    if (num === null || den === null || Math.abs(den) < 1e-12) return null;
    return num / den;
  }

  return parseSimpleTerm(cleaned);
}

function parseSimpleTerm(term: string): number | null {
  if (!term) return null;

  // Exact pi expressions: pi, -pi, 2pi, 2*pi, -0.5pi
  const piMatch = term.match(/^([+-]?\d*\.?\d*)\*?pi$/);
  if (piMatch) {
    const coeffStr = piMatch[1];
    if (coeffStr === '' || coeffStr === '+') return Math.PI;
    if (coeffStr === '-') return -Math.PI;
    const coeff = Number(coeffStr);
    return Number.isFinite(coeff) ? coeff * Math.PI : null;
  }

  // sqrt expressions: sqrt(2), -sqrt(3), 2sqrt(5), 2*sqrt(2)
  const sqrtMatch = term.match(/^([+-]?\d*\.?\d*)\*?sqrt\(([+-]?\d*\.?\d+)\)$/);
  if (sqrtMatch) {
    const coeffStr = sqrtMatch[1];
    const inside = Number(sqrtMatch[2]);
    if (!Number.isFinite(inside) || inside < 0) return null;
    const coeff =
      coeffStr === '' || coeffStr === '+'
        ? 1
        : coeffStr === '-'
          ? -1
          : Number(coeffStr);
    return Number.isFinite(coeff) ? coeff * Math.sqrt(inside) : null;
  }

  // Power expression like 2^3
  const powMatch = term.match(/^([+-]?\d+\.?\d*)\^([+-]?\d+\.?\d*)$/);
  if (powMatch) {
    const base = Number(powMatch[1]);
    const exp = Number(powMatch[2]);
    if (Number.isFinite(base) && Number.isFinite(exp)) {
      return Math.pow(base, exp);
    }
  }

  const num = Number(term);
  return Number.isFinite(num) ? num : null;
}

import type { QuestionKind } from '../types/math';

export function parsePointPair(raw: string): [number, number] | null {
  const m = raw
    .trim()
    .replace(/−/g, '-')
    .match(/^\(?\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
  if (!m) return null;
  const x = Number(m[1]);
  const y = Number(m[2]);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
}

export function checkAnswer(
  userInput: string,
  correctAnswer: string,
  kind: QuestionKind,
  tolerance = 0.015
): boolean {
  const normUser = userInput.trim().toLowerCase().replace(/\s+/g, '');
  const normCorrect = correctAnswer.trim().toLowerCase().replace(/\s+/g, '');

  if (!normUser) return false;
  if (normUser === normCorrect) return true;

  if (kind === 'choice') {
    return normUser === normCorrect;
  }

  if (kind === 'plot-point') {
    const uPt = parsePointPair(userInput);
    const cPt = parsePointPair(correctAnswer);
    if (!uPt || !cPt) return false;
    return Math.abs(uPt[0] - cPt[0]) <= 0.01 && Math.abs(uPt[1] - cPt[1]) <= 0.01;
  }

  if (kind === 'plot-letter-grid') {
    const cleanCell = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return cleanCell(userInput) === cleanCell(correctAnswer);
  }

  const parsedUser = parseMathAnswer(userInput);
  const parsedCorrect = parseMathAnswer(correctAnswer);

  if (parsedUser === null || parsedCorrect === null) {
    return false;
  }

  const scale = Math.max(1, Math.abs(parsedCorrect));
  return Math.abs(parsedUser - parsedCorrect) <= tolerance * scale;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatFraction(num: number, den: number): string {
  if (den === 0) return 'undefined';
  const sign = num * den < 0 ? -1 : 1;
  const n = Math.abs(Math.round(num));
  const d = Math.abs(Math.round(den));
  const g = gcd(n, d);
  const rn = (n / g) * sign;
  const rd = d / g;
  if (rd === 1) return `${rn}`;
  return `${rn}/${rd}`;
}
