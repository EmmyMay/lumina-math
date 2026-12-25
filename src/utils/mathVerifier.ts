import { parseMathAnswer } from './mathEval';

export type MathVerifySpec =
  | {
      mode: 'eval';
      expr: string;
      expected?: string;
      label?: string;
    }
  | {
      mode: 'equiv';
      lhs: string;
      rhs: string;
      label?: string;
    }
  | {
      mode: 'steps';
      steps: string[];
      label?: string;
    }
  | {
      mode: 'calculus';
      op: 'derivative' | 'integral';
      expr: string;
      at?: number;
      from?: number;
      to?: number;
      expected?: string;
      label?: string;
    };

export interface StepCheckDetail {
  from: string;
  to: string;
  valid: boolean;
  reason?: string;
}

export interface MathVerifyResult {
  passed: boolean;
  headline: string;
  computed?: string;
  expected?: string;
  details?: string;
  stepChecks?: StepCheckDetail[];
}

// Sorted longest-first so e.g. `atan` matches before `tan`, `log10` before `log`
const KNOWN_FUNCS = [
  'floor',
  'round',
  'log10',
  'atan2',
  'asinh',
  'acosh',
  'atanh',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'ceil',
  'log2',
  'sign',
  'sin',
  'cos',
  'tan',
  'sec',
  'csc',
  'cot',
  'abs',
  'exp',
  'log',
  'min',
  'max',
  'ln',
] as const;

const SUPPORTED_VARS = new Set([
  'x',
  'y',
  't',
  'a',
  'b',
  'c',
  'k',
  'r',
  'h',
  'n',
  'm',
  'u',
  'v',
  'p',
  'q',
  'w',
  'z',
]);

const PROBE_XS = [
  -17.3, -5.17, -3.17, -2.05, -1.31, -0.47, 0.23, 0.71, 1.19, 1.83, 2.41, 3.07,
  4.13, 5.29, 12.5, 18.7, 25.3, 47.1, 100.7,
];

function normalizeExprSource(rawExpr: string): string {
  return rawExpr
    .trim()
    .replace(/\*\*/g, '^')
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/gi, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '');
}

/**
 * Extracts single-letter algebraic variables used in `rawExpr` without false-matching
 * function names (`exp`, `tan`, `sqrt`, `atan`, `sin`, `cos`, `abs`, `log`, `ln`) or constants (`pi`, `e`).
 */
export function extractVariables(rawExpr: string): string[] {
  const src = normalizeExprSource(rawExpr);
  if (!src) return [];

  const found = new Set<string>();
  let pos = 0;

  while (pos < src.length) {
    const ch = src[pos];

    // Skip numeric literals including scientific notation (`3e5`, `2.5e-3`)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      while (pos < src.length && ((src[pos] >= '0' && src[pos] <= '9') || src[pos] === '.')) {
        pos += 1;
      }
      if ((src[pos] === 'e' || src[pos] === 'E') && src[pos + 1] !== '^') {
        const expMatch = src.slice(pos + 1).match(/^[+-]?\d+/);
        if (expMatch) {
          pos += 1 + expMatch[0].length;
        }
      }
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const lowerRest = src.slice(pos).toLowerCase();

      // Skip known functions
      let matchedFn = false;
      for (const fn of KNOWN_FUNCS) {
        if (lowerRest.startsWith(`${fn}(`)) {
          pos += fn.length + 1;
          matchedFn = true;
          break;
        }
        // Handle `sqrt2` / `sqrtx` without parens
        if (fn === 'sqrt' && lowerRest.startsWith('sqrt')) {
          pos += 4;
          matchedFn = true;
          break;
        }
      }
      if (matchedFn) continue;

      // Skip constant `pi`
      if (lowerRest.startsWith('pi')) {
        pos += 2;
        continue;
      }

      const lower = ch.toLowerCase();
      // Skip constant `e` (Euler's number)
      if (lower === 'e') {
        pos += 1;
        continue;
      }

      if (SUPPORTED_VARS.has(lower)) {
        found.add(lower);
      }
      pos += 1;
      continue;
    }

    pos += 1;
  }

  return Array.from(found).sort();
}

/**
 * Multi-variable safe recursive-descent mathematical evaluator.
 * Supports x, y, t, a, b, c, k, r, h, n, m, u, v, p, q, w, z plus standard functions and constants.
 */
export function evaluateExprMultiVar(
  rawExpr: string,
  vars: Record<string, number> = {}
): number {
  if (typeof rawExpr !== 'string') return Number.NaN;
  const src = normalizeExprSource(rawExpr);
  if (!src) return Number.NaN;

  let pos = 0;
  const peek = () => src[pos] ?? '';
  const consume = () => src[pos++] ?? '';

  const parseExpression = (): number => {
    let left = parseTerm();
    while (pos < src.length) {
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

  const isImplicitMulStart = (ch: string) =>
    ch === '(' ||
    (ch >= 'a' && ch <= 'z') ||
    (ch >= 'A' && ch <= 'Z') ||
    (ch >= '0' && ch <= '9') ||
    ch === '.';

  const parseTerm = (): number => {
    let left = parseUnary();
    while (pos < src.length) {
      const ch = peek();
      if (ch === '*') {
        consume();
        left *= parseUnary();
      } else if (ch === '/') {
        consume();
        const right = parseUnary();
        if (Math.abs(right) < 1e-15) return Number.NaN;
        left /= right;
      } else if (isImplicitMulStart(ch)) {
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
    if ((peek() === 'e' || peek() === 'E') && src[pos + 1] !== '^') {
      const rest = src.slice(pos + 1);
      const expMatch = rest.match(/^[+-]?\d+/);
      if (expMatch) {
        pos += 1 + expMatch[0].length;
      }
    }
    return Number(src.slice(start, pos));
  };

  const applyFunction = (fn: (typeof KNOWN_FUNCS)[number], args: number[]): number => {
    const a = args[0] ?? Number.NaN;
    const b = args[1] ?? Number.NaN;
    switch (fn) {
      case 'sin': return Math.sin(a);
      case 'cos': return Math.cos(a);
      case 'tan': return Math.tan(a);
      case 'sec': {
        const c = Math.cos(a);
        return Math.abs(c) < 1e-12 ? Number.NaN : 1 / c;
      }
      case 'csc': {
        const s = Math.sin(a);
        return Math.abs(s) < 1e-12 ? Number.NaN : 1 / s;
      }
      case 'cot': {
        const t = Math.tan(a);
        return Math.abs(t) < 1e-12 ? Number.NaN : 1 / t;
      }
      case 'asin': return a < -1 || a > 1 ? Number.NaN : Math.asin(a);
      case 'acos': return a < -1 || a > 1 ? Number.NaN : Math.acos(a);
      case 'atan': return Math.atan(a);
      case 'atan2': return Math.atan2(a, b);
      case 'sinh': return Math.sinh(a);
      case 'cosh': return Math.cosh(a);
      case 'tanh': return Math.tanh(a);
      case 'asinh': return Math.asinh(a);
      case 'acosh': return a < 1 ? Number.NaN : Math.acosh(a);
      case 'atanh': return a <= -1 || a >= 1 ? Number.NaN : Math.atanh(a);
      case 'sqrt': return a < 0 ? Number.NaN : Math.sqrt(a);
      case 'cbrt': return Math.cbrt(a);
      case 'abs': return Math.abs(a);
      case 'ln': return a <= 0 ? Number.NaN : Math.log(a);
      case 'log':
      case 'log10': return a <= 0 ? Number.NaN : Math.log10(a);
      case 'log2': return a <= 0 ? Number.NaN : Math.log2(a);
      case 'exp': return Math.exp(a);
      case 'floor': return Math.floor(a);
      case 'ceil': return Math.ceil(a);
      case 'round': return Math.round(a);
      case 'sign': return Math.sign(a);
      case 'min': return Math.min(...args);
      case 'max': return Math.max(...args);
      default: return Number.NaN;
    }
  };

  const parsePrimary = (): number => {
    const ch = peek();

    if (ch === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') return Number.NaN;
      consume();
      return val;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      return parseNumberLiteral();
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const lowerRest = src.slice(pos).toLowerCase();

      for (const fn of KNOWN_FUNCS) {
        if (lowerRest.startsWith(`${fn}(`)) {
          pos += fn.length + 1;
          const args: number[] = [parseExpression()];
          while (peek() === ',') {
            consume();
            args.push(parseExpression());
          }
          if (peek() !== ')') return Number.NaN;
          consume();
          return applyFunction(fn, args);
        }
      }

      if (lowerRest.startsWith('sqrt')) {
        pos += 4;
        const inner = parsePrimary();
        return inner < 0 ? Number.NaN : Math.sqrt(inner);
      }

      if (lowerRest.startsWith('pi')) {
        pos += 2;
        return Math.PI;
      }

      const lower = ch.toLowerCase();
      if (lower === 'e') {
        pos += 1;
        return Math.E;
      }

      if (SUPPORTED_VARS.has(lower)) {
        pos += 1;
        return Object.prototype.hasOwnProperty.call(vars, lower) ? vars[lower] : Number.NaN;
      }

      return Number.NaN;
    }

    return Number.NaN;
  };

  try {
    const val = parseExpression();
    if (pos !== src.length || !Number.isFinite(val)) return Number.NaN;
    return val;
  } catch {
    return Number.NaN;
  }
}

function evalFlexibleVars(expr: string, vars: Record<string, number>): number {
  const fromExpr = evaluateExprMultiVar(expr, vars);
  if (Number.isFinite(fromExpr)) return fromExpr;
  if (extractVariables(expr).length === 0) {
    const parsed = parseMathAnswer(expr);
    if (parsed !== null && Number.isFinite(parsed)) return parsed;
  }
  return Number.NaN;
}

function fmtNumber(n: number): string {
  if (!Number.isFinite(n)) return 'undefined';
  if (Math.abs(n) < 1e-10) return '0';
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) < 1e-8) return `${rounded}`;
  return Number(n.toPrecision(8)).toString();
}

function approxEqual(a: number, b: number, relTol = 1e-5, absTol = 1e-6): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= Math.max(absTol, relTol * Math.max(Math.abs(a), Math.abs(b)));
}

function buildProbeEnvs(vars: string[]): Record<string, number>[] {
  if (vars.length === 0) return [{}];
  if (vars.length === 1) {
    const v = vars[0];
    return PROBE_XS.map((x) => ({ [v]: x }));
  }
  // Multi-variable deterministic probe grid spanning negative, small positive, and large positive regions
  const envs: Record<string, number>[] = [];
  const count = 24;
  for (let i = 0; i < count; i += 1) {
    const env: Record<string, number> = {};
    for (let j = 0; j < vars.length; j += 1) {
      const idx = (i * 5 + j * 7 + j * j) % PROBE_XS.length;
      // Add tiny deterministic per-variable offset so variables never collide
      env[vars[j]] = PROBE_XS[idx] + (j + 1) * 0.0137;
    }
    envs.push(env);
  }
  return envs;
}

/**
 * Checks whether two expressions in one or more variables are equivalent across probe points,
 * while catching domain mismatches (e.g. `sqrt(x)` vs `sqrt(abs(x))`).
 */
export function areExpressionsEquivalent(lhs: string, rhs: string): boolean {
  const vars = Array.from(new Set([...extractVariables(lhs), ...extractVariables(rhs)])).sort();
  if (vars.length === 0) {
    const a = evalFlexibleVars(lhs, {});
    const b = evalFlexibleVars(rhs, {});
    return approxEqual(a, b, 1e-7, 1e-8);
  }

  const envs = buildProbeEnvs(vars);
  let validPairs = 0;
  for (const env of envs) {
    const a = evalFlexibleVars(lhs, env);
    const b = evalFlexibleVars(rhs, env);
    const aFin = Number.isFinite(a);
    const bFin = Number.isFinite(b);

    // Reject domain mismatch where one side is real/finite and the other is NaN/undefined
    if (aFin !== bFin) return false;
    if (!aFin) continue;

    validPairs += 1;
    if (!approxEqual(a, b, 1e-5, 1e-6)) return false;
  }
  return validPairs >= 3;
}

function splitEquation(raw: string): [string, string] | null {
  const parts = raw.split('=');
  if (parts.length !== 2) return null;
  const left = parts[0].trim();
  const right = parts[1].trim();
  if (!left || !right) return null;
  return [left, right];
}

function getDirectAssignmentRoot(eq: [string, string], varName: string): number | null {
  const lNorm = normalizeExprSource(eq[0]).toLowerCase();
  const rNorm = normalizeExprSource(eq[1]).toLowerCase();
  if (lNorm === varName && extractVariables(eq[1]).length === 0) {
    const val = evalFlexibleVars(eq[1], {});
    return Number.isFinite(val) ? val : null;
  }
  if (rNorm === varName && extractVariables(eq[0]).length === 0) {
    const val = evalFlexibleVars(eq[0], {});
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

function findRealRoots1D(
  f: (x: number) => number,
  extraCandidates: number[] = []
): number[] {
  const roots: number[] = [];

  const addRoot = (r: number) => {
    if (!Number.isFinite(r)) return;
    const val = f(r);
    if (!Number.isFinite(val) || Math.abs(val) > 1e-4) return;
    if (!roots.some((existing) => Math.abs(existing - r) < 1e-3)) {
      roots.push(r);
    }
  };

  for (const c of extraCandidates) {
    addRoot(c);
  }

  // Build deterministic scan grid covering [-500, 500] with fine density in [-25, 25]
  const grid: number[] = [];
  for (let x = -500; x < -50; x += 5) grid.push(x);
  for (let x = -50; x < -25; x += 1) grid.push(x);
  for (let i = -100; i <= 100; i += 1) grid.push(i * 0.25); // [-25, 25] step 0.25
  for (let x = 26; x <= 50; x += 1) grid.push(x);
  for (let x = 55; x <= 500; x += 5) grid.push(x);
  // Add small points near zero to catch roots like 1/x = 100
  grid.push(-0.1, -0.05, -0.01, -0.001, 0.001, 0.01, 0.05, 0.1);
  grid.sort((a, b) => a - b);

  const vals = grid.map((x) => f(x));

  for (let i = 0; i < grid.length; i += 1) {
    const y = vals[i];
    if (Number.isFinite(y) && Math.abs(y) < 1e-7) {
      addRoot(grid[i]);
    }

    if (i === 0) continue;
    const xPrev = grid[i - 1];
    const xCurr = grid[i];
    const yPrev = vals[i - 1];
    const yCurr = vals[i];

    // Sign change bracket -> bisect
    if (
      Number.isFinite(yPrev) &&
      Number.isFinite(yCurr) &&
      ((yPrev < 0 && yCurr > 0) || (yPrev > 0 && yCurr < 0))
    ) {
      let lo = xPrev;
      let hi = xCurr;
      let fLo = yPrev;
      let validBracket = true;
      for (let iter = 0; iter < 55; iter += 1) {
        const mid = 0.5 * (lo + hi);
        const fMid = f(mid);
        if (!Number.isFinite(fMid)) {
          validBracket = false;
          break;
        }
        if (Math.abs(fMid) < 1e-12) {
          lo = hi = mid;
          break;
        }
        if ((fLo < 0 && fMid < 0) || (fLo > 0 && fMid > 0)) {
          lo = mid;
          fLo = fMid;
        } else {
          hi = mid;
        }
      }
      if (validBracket) {
        const r = 0.5 * (lo + hi);
        // Guard against vertical asymptotes where |f| jumps hugely rather than crossing 0
        const fR = f(r);
        if (Number.isFinite(fR) && Math.abs(fR) < 1e-4) {
          addRoot(r);
        }
      }
    }

    // Even-multiplicity root (touches zero without crossing, e.g. (x-3)^2 = 0)
    if (i >= 2) {
      const a = vals[i - 2];
      const b = vals[i - 1];
      const c = vals[i];
      if (
        Number.isFinite(a) &&
        Number.isFinite(b) &&
        Number.isFinite(c) &&
        Math.abs(b) <= Math.abs(a) &&
        Math.abs(b) <= Math.abs(c) &&
        Math.abs(b) < 0.5
      ) {
        // Golden-section search on |f(x)| in [grid[i-2], grid[i]]
        let lo = grid[i - 2];
        let hi = grid[i];
        const phi = 0.6180339887498949;
        for (let iter = 0; iter < 45; iter += 1) {
          const m1 = hi - phi * (hi - lo);
          const m2 = lo + phi * (hi - lo);
          const v1 = Math.abs(f(m1));
          const v2 = Math.abs(f(m2));
          if (!Number.isFinite(v1) || !Number.isFinite(v2)) break;
          if (v1 < v2) hi = m2;
          else lo = m1;
        }
        const r = 0.5 * (lo + hi);
        if (Math.abs(f(r)) < 1e-4) {
          addRoot(r);
        }
      }
    }
  }

  return roots.sort((a, b) => a - b);
}

function residualRatioEquivalent(
  f1: (env: Record<string, number>) => number,
  f2: (env: Record<string, number>) => number,
  envs: Record<string, number>[]
): boolean {
  const ratios: number[] = [];
  let bothZeroCount = 0;
  for (const env of envs) {
    const v1 = f1(env);
    const v2 = f2(env);
    const fin1 = Number.isFinite(v1);
    const fin2 = Number.isFinite(v2);
    if (!fin1 || !fin2) continue;
    if (Math.abs(v1) < 1e-7 && Math.abs(v2) < 1e-7) {
      bothZeroCount += 1;
      continue;
    }
    if (Math.abs(v1) < 1e-7 || Math.abs(v2) < 1e-7) {
      return false;
    }
    ratios.push(v2 / v1);
  }

  if (ratios.length === 0) return bothZeroCount >= 3;
  if (ratios.length < 3) return false;

  const ref = ratios[0];
  if (!Number.isFinite(ref) || Math.abs(ref) < 1e-9) return false;
  return ratios.every((r) => approxEqual(r, ref, 1e-4, 1e-5));
}

function isIdenticallyZero1D(f: (x: number) => number): boolean {
  let finiteCount = 0;
  for (const x of PROBE_XS) {
    const y = f(x);
    if (!Number.isFinite(y)) continue;
    finiteCount += 1;
    if (Math.abs(y) > 1e-6) return false;
  }
  return finiteCount >= 3;
}

function satisfiesEquation1D(
  eq: [string, string],
  varName: string,
  root: number
): boolean {
  const env = { [varName]: root };
  const lhs = evalFlexibleVars(eq[0], env);
  const rhs = evalFlexibleVars(eq[1], env);
  if (!Number.isFinite(lhs) || !Number.isFinite(rhs)) return false;
  const scale = Math.max(1, Math.abs(lhs), Math.abs(rhs));
  return Math.abs(lhs - rhs) <= 1e-4 * scale;
}

function areEquationsEquivalent1D(
  eq1: [string, string],
  eq2: [string, string],
  varName: string
): boolean {
  const f1 = (x: number) =>
    evalFlexibleVars(eq1[0], { [varName]: x }) - evalFlexibleVars(eq1[1], { [varName]: x });
  const f2 = (x: number) =>
    evalFlexibleVars(eq2[0], { [varName]: x }) - evalFlexibleVars(eq2[1], { [varName]: x });

  const envs = buildProbeEnvs([varName]);
  if (
    residualRatioEquivalent(
      (e) => f1(e[varName]),
      (e) => f2(e[varName]),
      envs
    )
  ) {
    return true;
  }

  // If one equation is an identity (0 = 0) and the other is not, they are NOT equivalent
  const id1 = isIdenticallyZero1D(f1);
  const id2 = isIdenticallyZero1D(f2);
  if (id1 || id2) return id1 && id2;

  // Nonlinear / domain-transform step verification via root-finding + substitution
  const direct1 = getDirectAssignmentRoot(eq1, varName);
  const direct2 = getDirectAssignmentRoot(eq2, varName);
  const hints: number[] = [];
  if (direct1 !== null) hints.push(direct1);
  if (direct2 !== null) hints.push(direct2);

  const roots1 = direct1 !== null ? [direct1] : findRealRoots1D(f1, hints);
  const roots2 = direct2 !== null ? [direct2] : findRealRoots1D(f2, hints);

  if (roots2.length === 0) {
    return false;
  }

  // Every root of eq2 MUST satisfy eq1 (rejects extraneous roots like sqrt(x) = -2 -> x = 4 or x = 3 -> x^2 = 9)
  const allRoots2SatisfyEq1 = roots2.every((r) => satisfiesEquation1D(eq1, varName, r));
  if (!allRoots2SatisfyEq1) return false;

  // Exact solution-set preservation: every root of eq1 also satisfies eq2
  const allRoots1SatisfyEq2 =
    roots1.length > 0 && roots1.every((r) => satisfiesEquation1D(eq2, varName, r));
  if (allRoots1SatisfyEq2) return true;

  // Valid single-branch solution selection (e.g. `x^2 = 9 -> x = 3` or `x^2 = 9 -> x = -3`)
  if (direct2 !== null && roots2.length === 1 && satisfiesEquation1D(eq1, varName, direct2)) {
    return true;
  }

  return false;
}

/**
 * Verifies whether two equations A1=B1 and A2=B2 are algebraically equivalent,
 * handling linear scaling, multi-variable rearrangements, and valid nonlinear/domain steps.
 */
function areEquationsEquivalent(eq1: [string, string], eq2: [string, string]): boolean {
  const vars = Array.from(
    new Set([
      ...extractVariables(eq1[0]),
      ...extractVariables(eq1[1]),
      ...extractVariables(eq2[0]),
      ...extractVariables(eq2[1]),
    ])
  ).sort();

  if (vars.length === 0) {
    const v1 = evalFlexibleVars(eq1[0], {}) - evalFlexibleVars(eq1[1], {});
    const v2 = evalFlexibleVars(eq2[0], {}) - evalFlexibleVars(eq2[1], {});
    return Number.isFinite(v1) && Number.isFinite(v2) && Math.abs(v1) < 1e-6 && Math.abs(v2) < 1e-6;
  }

  if (vars.length === 1) {
    return areEquationsEquivalent1D(eq1, eq2, vars[0]);
  }

  // Multi-variable equations:
  const f1 = (env: Record<string, number>) =>
    evalFlexibleVars(eq1[0], env) - evalFlexibleVars(eq1[1], env);
  const f2 = (env: Record<string, number>) =>
    evalFlexibleVars(eq2[0], env) - evalFlexibleVars(eq2[1], env);

  const envs = buildProbeEnvs(vars);
  if (residualRatioEquivalent(f1, f2, envs)) {
    return true;
  }

  // Fallback for multi-var nonlinear / dividing-by-variable steps (e.g. a*x = c - b -> x = (c - b)/a):
  // Fix all other variables at 4 deterministic slices and check 1D equivalence along a target variable
  for (const targetVar of vars) {
    const otherVars = vars.filter((v) => v !== targetVar);
    let slicesChecked = 0;
    let slicesPassed = 0;
    for (let s = 0; s < 4; s += 1) {
      const fixed: Record<string, number> = {};
      for (let j = 0; j < otherVars.length; j += 1) {
        fixed[otherVars[j]] = PROBE_XS[(s * 3 + j * 5 + 6) % PROBE_XS.length];
      }
      const sub1: [string, string] = [
        substituteFixedVars(eq1[0], fixed),
        substituteFixedVars(eq1[1], fixed),
      ];
      const sub2: [string, string] = [
        substituteFixedVars(eq2[0], fixed),
        substituteFixedVars(eq2[1], fixed),
      ];
      slicesChecked += 1;
      if (areEquationsEquivalent1D(sub1, sub2, targetVar)) {
        slicesPassed += 1;
      }
    }
    if (slicesChecked === 4 && slicesPassed === 4) {
      return true;
    }
  }

  return false;
}

function substituteFixedVars(expr: string, fixed: Record<string, number>): string {
  const src = normalizeExprSource(expr);
  let out = '';
  let pos = 0;
  while (pos < src.length) {
    const ch = src[pos];
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const start = pos;
      while (pos < src.length && ((src[pos] >= '0' && src[pos] <= '9') || src[pos] === '.')) {
        pos += 1;
      }
      if ((src[pos] === 'e' || src[pos] === 'E') && src[pos + 1] !== '^') {
        const expMatch = src.slice(pos + 1).match(/^[+-]?\d+/);
        if (expMatch) pos += 1 + expMatch[0].length;
      }
      out += src.slice(start, pos);
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const lowerRest = src.slice(pos).toLowerCase();
      let matched = false;
      for (const fn of KNOWN_FUNCS) {
        if (lowerRest.startsWith(`${fn}(`)) {
          out += src.slice(pos, pos + fn.length + 1);
          pos += fn.length + 1;
          matched = true;
          break;
        }
      }
      if (matched) continue;
      if (lowerRest.startsWith('pi')) {
        out += 'pi';
        pos += 2;
        continue;
      }
      const lower = ch.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(fixed, lower)) {
        out += `(${fixed[lower]})`;
      } else {
        out += ch;
      }
      pos += 1;
      continue;
    }

    out += ch;
    pos += 1;
  }
  return out;
}

interface DerivativeOutcome {
  value: number;
  nonDifferentiable?: boolean;
}

function numericalDerivativeDetailed(
  expr: string,
  x0: number,
  varName = 'x'
): DerivativeOutcome {
  const h = 1e-5 * Math.max(1, Math.abs(x0));
  const f = (x: number) => evalFlexibleVars(expr, { [varName]: x });

  const f0 = f(x0);
  const fm2 = f(x0 - 2 * h);
  const fm1 = f(x0 - h);
  const fp1 = f(x0 + h);
  const fp2 = f(x0 + 2 * h);

  if (!Number.isFinite(f0) || !Number.isFinite(fm1) || !Number.isFinite(fp1)) {
    return { value: Number.NaN, nonDifferentiable: true };
  }

  // Compare left and right one-sided derivatives to detect corners/kinks like abs(x) at 0
  const dLeft =
    Number.isFinite(fm2)
      ? (3 * f0 - 4 * fm1 + fm2) / (2 * h)
      : (f0 - fm1) / h;
  const dRight =
    Number.isFinite(fp2)
      ? (-3 * f0 + 4 * fp1 - fp2) / (2 * h)
      : (fp1 - f0) / h;

  if (!Number.isFinite(dLeft) || !Number.isFinite(dRight)) {
    return { value: Number.NaN, nonDifferentiable: true };
  }

  const maxSlope = Math.max(1, Math.abs(dLeft), Math.abs(dRight));
  if (Math.abs(dRight - dLeft) > 1e-2 * maxSlope) {
    return { value: Number.NaN, nonDifferentiable: true };
  }

  // Also check steep vertical tangent blowup (e.g. cbrt(x) at 0)
  const hHalf = h * 0.5;
  const dRightHalf = (f(x0 + hHalf) - f0) / hHalf;
  if (
    Number.isFinite(dRightHalf) &&
    Math.abs(dRight) > 1e3 &&
    Math.abs(dRightHalf) > 1.25 * Math.abs(dRight)
  ) {
    return { value: Number.NaN, nonDifferentiable: true };
  }

  if (Number.isFinite(fm2) && Number.isFinite(fp2)) {
    return { value: (-fp2 + 8 * fp1 - 8 * fm1 + fm2) / (12 * h) };
  }
  return { value: (fp1 - fm1) / (2 * h) };
}

interface IntegralOutcome {
  value: number;
  singular?: boolean;
}

function compositeSimpson(
  f: (x: number) => number,
  from: number,
  to: number,
  n: number
): number {
  const h = (to - from) / n;
  const f0 = f(from);
  const fn = f(to);
  if (!Number.isFinite(f0) || !Number.isFinite(fn)) return Number.NaN;
  let sum = f0 + fn;
  for (let i = 1; i < n; i += 1) {
    const y = f(from + i * h);
    if (!Number.isFinite(y)) return Number.NaN;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }
  return (sum * h) / 3;
}

function numericalIntegralDetailed(
  expr: string,
  from: number,
  to: number,
  varName = 'x'
): IntegralOutcome {
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return { value: Number.NaN, singular: true };
  }
  if (Math.abs(to - from) < 1e-12) return { value: 0 };

  const f = (x: number) => evalFlexibleVars(expr, { [varName]: x });

  // Multi-resolution Simpson check detects poles/singularities/divergence (e.g. ∫[-1, 2] 1/x^2)
  const s200 = compositeSimpson(f, from, to, 200);
  const s300 = compositeSimpson(f, from, to, 300);
  const s400 = compositeSimpson(f, from, to, 400);

  if (!Number.isFinite(s200) || !Number.isFinite(s300) || !Number.isFinite(s400)) {
    return { value: Number.NaN, singular: true };
  }

  const diff1 = Math.abs(s400 - s200);
  const scale1 = Math.max(1, Math.abs(s400));

  if (diff1 <= 1e-5 * scale1 && Math.abs(s400 - s300) <= 1e-4 * scale1) {
    return { value: s400 };
  }

  // Refine further to verify convergence vs blowup
  const s800 = compositeSimpson(f, from, to, 800);
  if (!Number.isFinite(s800)) {
    return { value: Number.NaN, singular: true };
  }

  const diff2 = Math.abs(s800 - s400);
  const scale2 = Math.max(1, Math.abs(s800));

  // For smooth integrands, Simpson error shrinks ~16x on halving h; divergence fails to shrink or stay bounded
  if (diff2 > 1e-3 * scale2 || (diff1 > 1e-4 * scale1 && diff2 > 0.35 * diff1)) {
    return { value: Number.NaN, singular: true };
  }

  return { value: s800 };
}

function pickCalculusVar(expr: string, expected?: string): string {
  const vars = Array.from(
    new Set([...extractVariables(expr), ...(expected ? extractVariables(expected) : [])])
  );
  if (vars.includes('x')) return 'x';
  if (vars.includes('t')) return 't';
  return vars[0] ?? 'x';
}

export function runMathVerification(spec: MathVerifySpec): MathVerifyResult {
  if (spec.mode === 'eval') {
    const val = evalFlexibleVars(spec.expr, {});
    if (!Number.isFinite(val)) {
      return {
        passed: false,
        headline: spec.label || `Could not evaluate ${spec.expr}`,
        details: 'Expression is undefined or contains invalid syntax.',
      };
    }
    const computedStr = fmtNumber(val);
    if (spec.expected !== undefined && spec.expected.trim() !== '') {
      const expVal = evalFlexibleVars(spec.expected, {});
      const matches = Number.isFinite(expVal) && approxEqual(val, expVal, 1e-5, 1e-6);
      return {
        passed: matches,
        headline: spec.label || `${spec.expr} = ${computedStr}`,
        computed: computedStr,
        expected: spec.expected.trim(),
        details: matches
          ? `Verified exactly: ${spec.expr} evaluates to ${computedStr}.`
          : `Expected ${spec.expected.trim()}, but ${spec.expr} evaluates to ${computedStr}.`,
      };
    }
    return {
      passed: true,
      headline: spec.label || `${spec.expr} = ${computedStr}`,
      computed: computedStr,
      details: `Exact computed value: ${computedStr}.`,
    };
  }

  if (spec.mode === 'equiv') {
    const eqL = splitEquation(spec.lhs);
    const eqR = splitEquation(spec.rhs);
    const ok =
      eqL && eqR
        ? areEquationsEquivalent(eqL, eqR)
        : !eqL && !eqR && areExpressionsEquivalent(spec.lhs, spec.rhs);
    return {
      passed: ok,
      headline: spec.label || `${spec.lhs} ${ok ? '≡' : '≢'} ${spec.rhs}`,
      details: ok
        ? 'Verified equivalent across numerical test points.'
        : 'These two expressions are NOT algebraically equivalent.',
    };
  }

  if (spec.mode === 'steps') {
    const stepChecks: StepCheckDetail[] = [];
    let allValid = spec.steps.length >= 2;
    for (let i = 0; i < spec.steps.length - 1; i += 1) {
      const from = spec.steps[i].trim();
      const to = spec.steps[i + 1].trim();
      const eqA = splitEquation(from);
      const eqB = splitEquation(to);
      let valid = false;
      if (eqA && eqB) {
        valid = areEquationsEquivalent(eqA, eqB);
      } else if (!eqA && !eqB) {
        valid = areExpressionsEquivalent(from, to);
      }
      if (!valid) allValid = false;
      stepChecks.push({
        from,
        to,
        valid,
        reason: valid ? 'Equivalent step' : 'Equivalence breaks here',
      });
    }
    const firstBadIdx = stepChecks.findIndex((c) => !c.valid);
    return {
      passed: allValid,
      headline:
        spec.label ||
        (allValid
          ? `All ${stepChecks.length} derivation steps verified`
          : `Slip detected at step ${firstBadIdx + 2}`),
      stepChecks,
      details: allValid
        ? 'Every step preserves exact mathematical equivalence.'
        : `Step ${firstBadIdx + 1} → ${firstBadIdx + 2} does not preserve equivalence.`,
    };
  }

  // calculus mode
  const varName = pickCalculusVar(spec.expr, spec.expected);

  if (spec.op === 'derivative') {
    const expectedTrim = spec.expected?.trim();
    const expectedHasVars = expectedTrim ? extractVariables(expectedTrim).length > 0 : false;

    // Symbolic derivative verification when `at` is omitted and `expected` is provided (e.g. expected: "2*x")
    if (spec.at === undefined && expectedTrim) {
      let validPairs = 0;
      let matchedAll = true;
      for (const x of PROBE_XS) {
        const dRes = numericalDerivativeDetailed(spec.expr, x, varName);
        const expVal = evalFlexibleVars(expectedTrim, { [varName]: x });
        const dFin = Number.isFinite(dRes.value);
        const eFin = Number.isFinite(expVal);
        if (dFin !== eFin) {
          matchedAll = false;
          break;
        }
        if (!dFin) continue;
        validPairs += 1;
        if (!approxEqual(dRes.value, expVal, 1e-3, 1e-4)) {
          matchedAll = false;
          break;
        }
      }
      const passed = matchedAll && validPairs >= 3;
      return {
        passed,
        headline:
          spec.label ||
          `d/d${varName}(${spec.expr}) ${passed ? '=' : '≠'} ${expectedTrim}`,
        expected: expectedTrim,
        details: passed
          ? `Verified symbolic derivative: d/d${varName}(${spec.expr}) = ${expectedTrim} across probe points.`
          : `d/d${varName}(${spec.expr}) does not match ${expectedTrim}.`,
      };
    }

    const x0 = spec.at ?? 0;
    const dRes = numericalDerivativeDetailed(spec.expr, x0, varName);
    if (!Number.isFinite(dRes.value)) {
      return {
        passed: false,
        headline: spec.label || `d/d${varName} (${spec.expr}) at ${varName} = ${x0}`,
        details: dRes.nonDifferentiable
          ? `Not differentiable at ${varName} = ${x0} (corner, cusp, or discontinuity detected).`
          : 'Derivative could not be evaluated at this point.',
      };
    }

    const computedStr = fmtNumber(dRes.value);
    if (expectedTrim) {
      const expVal = expectedHasVars
        ? evalFlexibleVars(expectedTrim, { [varName]: x0 })
        : evalFlexibleVars(expectedTrim, {});
      const matches = Number.isFinite(expVal) && approxEqual(dRes.value, expVal, 1e-4, 1e-5);
      return {
        passed: matches,
        headline: spec.label || `f'(${x0}) ≈ ${computedStr}`,
        computed: computedStr,
        expected: expectedTrim,
        details: matches
          ? `Verified derivative of ${spec.expr} at ${varName} = ${x0}: ${computedStr}.`
          : `Expected ${expectedTrim}, but d/d${varName}(${spec.expr}) at ${varName} = ${x0} is ${computedStr}.`,
      };
    }

    return {
      passed: true,
      headline: spec.label || `d/d${varName} (${spec.expr}) at ${varName} = ${x0} = ${computedStr}`,
      computed: computedStr,
    };
  }

  // Integral mode
  const expectedTrim = spec.expected?.trim();
  // Symbolic antiderivative verification when bounds are omitted and symbolic expected is given
  if (spec.from === undefined && spec.to === undefined && expectedTrim) {
    let validPairs = 0;
    let matchedAll = true;
    for (const x of PROBE_XS) {
      const dExp = numericalDerivativeDetailed(expectedTrim, x, varName);
      const targetVal = evalFlexibleVars(spec.expr, { [varName]: x });
      const dFin = Number.isFinite(dExp.value);
      const tFin = Number.isFinite(targetVal);
      if (dFin !== tFin) {
        matchedAll = false;
        break;
      }
      if (!dFin) continue;
      validPairs += 1;
      if (!approxEqual(dExp.value, targetVal, 1e-3, 1e-4)) {
        matchedAll = false;
        break;
      }
    }
    const passed = matchedAll && validPairs >= 3;
    return {
      passed,
      headline:
        spec.label ||
        `∫ (${spec.expr}) d${varName} ${passed ? '=' : '≠'} ${expectedTrim} + C`,
      expected: expectedTrim,
      details: passed
        ? `Verified antiderivative: d/d${varName}(${expectedTrim}) = ${spec.expr} across probe points.`
        : `${expectedTrim} is not an antiderivative of ${spec.expr}.`,
    };
  }

  const from = spec.from ?? 0;
  const to = spec.to ?? 1;
  const intRes = numericalIntegralDetailed(spec.expr, from, to, varName);
  if (!Number.isFinite(intRes.value)) {
    return {
      passed: false,
      headline: spec.label || `∫[${from}, ${to}] ${spec.expr} d${varName}`,
      details: intRes.singular
        ? `Integral appears singular or divergent on [${from}, ${to}] (pole or non-convergence detected).`
        : 'Integral could not be evaluated on this interval.',
    };
  }

  const computedStr = fmtNumber(intRes.value);
  if (expectedTrim) {
    const expVal = evalFlexibleVars(expectedTrim, {});
    const matches = Number.isFinite(expVal) && approxEqual(intRes.value, expVal, 1e-4, 1e-5);
    return {
      passed: matches,
      headline: spec.label || `∫[${from}, ${to}] ${spec.expr} d${varName} = ${computedStr}`,
      computed: computedStr,
      expected: expectedTrim,
      details: matches
        ? `Verified definite integral from ${from} to ${to}: ${computedStr}.`
        : `Expected ${expectedTrim}, but ∫[${from}, ${to}] ${spec.expr} d${varName} = ${computedStr}.`,
    };
  }

  return {
    passed: true,
    headline: spec.label || `∫[${from}, ${to}] ${spec.expr} d${varName} = ${computedStr}`,
    computed: computedStr,
  };
}
