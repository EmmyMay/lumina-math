import type { QuestionKind } from '../types/math';

/**
 * Normalizes common learner input conventions before recursive-descent parsing:
 * - leading variable assignments (`x = 5`, `y = -3`, `t = 2.5`, `θ = 45°`)
 * - Unicode operators (`−`, `–`, `—`, `×`, `·`, `⋅`, `÷`, `π`, `√`)
 * - currency prefixes (`$30`, `-$30`, `$1,200.50`)
 * - thousands commas (`1,600`, `1,234,567.89`)
 * - trailing degree markers (`45°`, `45 deg`, `45 degrees`)
 * - mixed numbers BEFORE whitespace removal (`1 1/2` -> `(1+1/2)`, `-2 3/4` -> `-(2+3/4)`)
 * - `**` exponentiation (`2**5` -> `2^5`)
 */
function preprocessMathInput(raw: string): string {
  let s = raw
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/gi, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\*\*/g, '^');

  if (!s) return '';

  // Strip a single leading variable assignment like `x = 5`, `y = -3`, `t = 2.5`, `theta = 45°`
  const assignMatch = s.match(/^(?:[a-z]|theta|θ|α|β|γ)\s*=\s*(.+)$/i);
  if (assignMatch && !assignMatch[1].includes('=')) {
    s = assignMatch[1].trim();
  }

  // Strip trailing degree unit (`45°`, `45 deg`, `45 degrees`)
  s = s.replace(/\s*(?:°|deg(?:rees?)?\.?)\s*$/i, '').replace(/°/g, '');

  // Strip currency `$` prefixes before numbers or signs (`$30`, `-$30`, `$-30`, `$1,200.50`)
  s = s.replace(/\$(?=\s*[+-]?(?:\d|\.\d))/g, '');

  // Strip thousands-separator commas (`1,600`, `1,234,567.50`) iteratively
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(/(\d),(?=\d{3}(?:[^\d]|$))/g, '$1');
  }

  // Convert mixed numbers BEFORE removing spaces:
  // `1 1/2` -> `(1+1/2)`, `-2 3/4` -> `-(2+3/4)`, `1 - 2 3/4` -> `1 - (2+3/4)`
  s = s.replace(/(?<![.\d/])(\d+)\s+(\d+)\s*\/\s*(\d+)(?![.\d])/g, '($1+$2/$3)');

  return s.toLowerCase().replace(/\s+/g, '');
}

/**
 * Safe recursive-descent mathematical answer parser.
 * Supports integers, decimals (.5), scientific notation (3e5, 2.5e-3),
 * fractions (-3/4, (-3)/4, -(1/2)), mixed numbers (1 1/2, -2 3/4),
 * percentages (25%), parentheses ((-2)), pi/π (2/3*pi, pi/2, pi2),
 * sqrt (sqrt(2), sqrt2, √2, 2√3), powers (-2^2 = -4, 2**5 = 32),
 * full implicit multiplication ((2)3, pi2, 2(3)), and guards against NaN/Infinity.
 */
export function parseMathAnswer(raw: string): number | null {
  const cleaned = preprocessMathInput(raw);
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
    return (
      ch === '(' ||
      ch === 'p' ||
      ch === 's' ||
      (ch >= '0' && ch <= '9') ||
      ch === '.'
    );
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

  const parseNumberLiteral = (): number => {
    const start = pos;
    let sawDigit = false;
    while ((peek() >= '0' && peek() <= '9') || peek() === '.') {
      if (peek() >= '0' && peek() <= '9') sawDigit = true;
      consume();
    }
    if (!sawDigit) return Number.NaN;

    // Scientific notation: e.g. 3e5, 2.5e-3, 1.2e+6
    if (peek() === 'e') {
      const rest = cleaned.slice(pos + 1);
      const expMatch = rest.match(/^[+-]?\d+/);
      if (expMatch) {
        pos += 1 + expMatch[0].length;
      }
    }

    return Number(cleaned.slice(start, pos));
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

    if (cleaned.startsWith('sqrt', pos)) {
      pos += 4;
      let inside: number;
      if (peek() === '(') {
        consume();
        inside = parseExpr();
        if (peek() !== ')') return Number.NaN;
        consume();
      } else if (cleaned.startsWith('pi', pos)) {
        pos += 2;
        inside = Math.PI;
      } else if ((peek() >= '0' && peek() <= '9') || peek() === '.') {
        inside = parseNumberLiteral();
      } else {
        return Number.NaN;
      }
      if (!Number.isFinite(inside) || inside < 0) return Number.NaN;
      return Math.sqrt(inside);
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      return parseNumberLiteral();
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

function stripOuterParensIfWrapping(s: string): string {
  if (!s.startsWith('(') || !s.endsWith(')')) return s;
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '(') depth += 1;
    else if (s[i] === ')') {
      depth -= 1;
      if (depth === 0 && i < s.length - 1) {
        return s;
      }
    }
  }
  return depth === 0 ? s.slice(1, -1).trim() : s;
}

export function parsePointPair(raw: string): [number, number] | null {
  const trimmed = stripOuterParensIfWrapping(raw.trim());
  const parts = trimmed.split(',');
  if (parts.length !== 2) return null;
  const x = parseMathAnswer(parts[0]);
  const y = parseMathAnswer(parts[1]);
  if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return [x, y];
}

function isExactIntegerOrFractionTarget(normCorrect: string): boolean {
  return /^[+-]?\d+(?:\/[+-]?\d+)?$/.test(normCorrect);
}

function isFiniteDecimalTarget(normCorrect: string): boolean {
  return /^[+-]?(?:\d+\.\d+|\.\d+)$/.test(normCorrect);
}

function isExactRationalTarget(normCorrect: string): boolean {
  // Exact integer, fraction, or finite decimal without pi/sqrt
  return isExactIntegerOrFractionTarget(normCorrect) || isFiniteDecimalTarget(normCorrect);
}

function compareParsedValues(
  parsedUser: number,
  parsedCorrect: number,
  normUser: string,
  normCorrect: string,
  tolerance?: number
): boolean {
  if (tolerance !== undefined) {
    const scale = Math.max(1, Math.abs(parsedCorrect));
    return Math.abs(parsedUser - parsedCorrect) <= tolerance * scale;
  }

  if (isExactIntegerOrFractionTarget(normCorrect)) {
    return Math.abs(parsedUser - parsedCorrect) <= 1e-9;
  }

  if (isFiniteDecimalTarget(normCorrect)) {
    // Allow exact symbolic irrational answers (e.g. `2pi/3`) against rounded 3+ decimal targets (e.g. `2.094`)
    const decPart = normCorrect.split('.')[1] ?? '';
    const userIsSymbolic = /pi|π|sqrt|√/.test(normUser);
    if (userIsSymbolic && decPart.length >= 3) {
      const halfUlp = 0.5 * Math.pow(10, -decPart.length);
      return Math.abs(parsedUser - parsedCorrect) <= Math.max(1e-4, halfUlp);
    }
    // Exact finite decimals (e.g. `93.75`, `140.25`) require tight epsilon 1e-4
    return Math.abs(parsedUser - parsedCorrect) <= 1e-4;
  }

  // Tighter relative tolerance on pi targets (0.2%: accepts 3.14 and 78.5 for 25pi, rejects 3.1 or 79)
  const isPiTarget = /pi|π/.test(normCorrect);
  const tol = isPiTarget ? 0.002 : 0.005;
  const scale = Math.max(1, Math.abs(parsedCorrect));
  return Math.abs(parsedUser - parsedCorrect) <= tol * scale;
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

  const preUser = preprocessMathInput(userInput);
  const preCorrect = preprocessMathInput(correctAnswer);

  if (compareParsedValues(parsedUser, parsedCorrect, preUser, preCorrect, tolerance)) {
    return true;
  }

  // Graceful trailing `%` handling for numeric percentage targets:
  // e.g. user enters `68%` when target is numeric percentage `68`, or `50` when target is `50%`
  if (kind === 'number') {
    const userHasTrailingPct = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%$/.test(preUser);
    const correctHasTrailingPct = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%$/.test(preCorrect);

    if (userHasTrailingPct && !correctHasTrailingPct && Math.abs(parsedCorrect) >= 1) {
      const strippedUser = preUser.slice(0, -1);
      const rawUserNum = parseMathAnswer(strippedUser);
      if (
        rawUserNum !== null &&
        compareParsedValues(rawUserNum, parsedCorrect, strippedUser, preCorrect, tolerance)
      ) {
        return true;
      }
    }

    if (correctHasTrailingPct && !userHasTrailingPct) {
      const strippedCorrect = preCorrect.slice(0, -1);
      const rawCorrectNum = parseMathAnswer(strippedCorrect);
      if (
        rawCorrectNum !== null &&
        compareParsedValues(parsedUser, rawCorrectNum, preUser, strippedCorrect, tolerance)
      ) {
        return true;
      }
    }
  }

  // Keep reference to helper for exact-target readability
  void isExactRationalTarget;
  return false;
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
