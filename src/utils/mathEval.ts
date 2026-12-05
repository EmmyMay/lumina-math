import type { QuestionKind } from '../types/math';

/**
 * Safe recursive-descent mathematical answer parser.
 * Supports integers, decimals (.5), fractions (-3/4, (-3)/4, -(1/2)),
 * percentages (25%), parentheses ((-2)), pi/π on either side of * or / (2/3*pi, pi/2, pi*9),
 * sqrt(...) (sqrt(2), 2sqrt(5)), powers (-2^2 = -4, .5^2 = 0.25), and guards against NaN/Infinity.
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

  let pos = 0;
  const peek = () => cleaned[pos] ?? '';
  const consume = () => cleaned[pos++] ?? '';

  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < cleaned.length) {
      const ch = peek();
      if (ch === '+') {
        consume();
        left += parseTerm();
      } else if (ch === '-') {
        consume();
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const isImplicitMulNext = () => {
    const ch = peek();
    return ch === '(' || ch === 'p' || ch === 's';
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    while (pos < cleaned.length) {
      const ch = peek();
      if (ch === '*') {
        consume();
        left *= parseUnary();
      } else if (ch === '/') {
        consume();
        const right = parseUnary();
        if (Math.abs(right) < 1e-12) return Number.NaN;
        left /= right;
      } else if (isImplicitMulNext()) {
        left *= parseUnary();
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePostfix();
    if (peek() === '^') {
      consume();
      const exp = parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parsePostfix = (): number => {
    let val = parsePrimary();
    while (peek() === '%') {
      consume();
      val /= 100;
    }
    return val;
  };

  const parsePrimary = (): number => {
    const ch = peek();

    if (ch === '(') {
      consume();
      const val = parseExpr();
      if (peek() !== ')') return Number.NaN;
      consume();
      return val;
    }

    if (cleaned.startsWith('pi', pos)) {
      pos += 2;
      return Math.PI;
    }

    if (cleaned.startsWith('sqrt(', pos)) {
      pos += 5;
      const inside = parseExpr();
      if (peek() !== ')') return Number.NaN;
      consume();
      if (!Number.isFinite(inside) || inside < 0) return Number.NaN;
      return Math.sqrt(inside);
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const start = pos;
      let sawDigit = false;
      while ((peek() >= '0' && peek() <= '9') || peek() === '.') {
        if (peek() >= '0' && peek() <= '9') sawDigit = true;
        consume();
      }
      if (!sawDigit) return Number.NaN;
      return Number(cleaned.slice(start, pos));
    }

    return Number.NaN;
  };

  try {
    const result = parseExpr();
    if (pos !== cleaned.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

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

function isExactRationalTarget(normCorrect: string): boolean {
  // Exact integer or fraction without pi/sqrt/decimals
  return /^[+-]?\d+(?:\/[+-]?\d+)?$/.test(normCorrect);
}

export function checkAnswer(
  userInput: string,
  correctAnswer: string,
  kind: QuestionKind,
  tolerance?: number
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

  // Exact integer/fraction targets require exact mathematical equality unless caller supplied explicit tolerance
  if (tolerance === undefined && isExactRationalTarget(normCorrect)) {
    return Math.abs(parsedUser - parsedCorrect) <= 1e-9;
  }

  const tol = tolerance ?? 0.015;
  const scale = Math.max(1, Math.abs(parsedCorrect));
  return Math.abs(parsedUser - parsedCorrect) <= tol * scale;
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
