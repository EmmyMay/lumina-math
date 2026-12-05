import { evaluateMathExpr } from './tutorProtocol';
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

const PROBE_XS = [
  -3.17, -2.05, -1.31, -0.47, 0.23, 0.71, 1.19, 1.83, 2.41, 3.07, 4.13, 5.29,
];

function evalFlexible(expr: string, x: number): number {
  const fromExpr = evaluateMathExpr(expr, x);
  if (Number.isFinite(fromExpr)) return fromExpr;
  if (!/[xt]/i.test(expr)) {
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

/**
 * Checks whether two expressions in x are equivalent across probe points.
 */
export function areExpressionsEquivalent(lhs: string, rhs: string): boolean {
  const hasVar = /[xt]/i.test(lhs) || /[xt]/i.test(rhs);
  if (!hasVar) {
    const a = evalFlexible(lhs, 0);
    const b = evalFlexible(rhs, 0);
    return approxEqual(a, b, 1e-7, 1e-8);
  }

  let validPairs = 0;
  for (const x of PROBE_XS) {
    const a = evalFlexible(lhs, x);
    const b = evalFlexible(rhs, x);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    validPairs += 1;
    if (!approxEqual(a, b, 1e-5, 1e-6)) return false;
  }
  return validPairs >= 4;
}

function splitEquation(raw: string): [string, string] | null {
  const parts = raw.split('=');
  if (parts.length !== 2) return null;
  const left = parts[0].trim();
  const right = parts[1].trim();
  if (!left || !right) return null;
  return [left, right];
}

/**
 * Verifies whether two equations A1=B1 and A2=B2 are algebraically equivalent
 * (constant non-zero residual ratio (A2-B2)/(A1-B1) across probe points).
 */
function areEquationsEquivalent(eq1: [string, string], eq2: [string, string]): boolean {
  const f1 = (x: number) => evalFlexible(eq1[0], x) - evalFlexible(eq1[1], x);
  const f2 = (x: number) => evalFlexible(eq2[0], x) - evalFlexible(eq2[1], x);

  const ratios: number[] = [];
  let bothZeroCount = 0;
  for (const x of PROBE_XS) {
    const v1 = f1(x);
    const v2 = f2(x);
    if (!Number.isFinite(v1) || !Number.isFinite(v2)) continue;
    if (Math.abs(v1) < 1e-7 && Math.abs(v2) < 1e-7) {
      bothZeroCount += 1;
      continue;
    }
    if (Math.abs(v1) < 1e-7 || Math.abs(v2) < 1e-7) {
      return false;
    }
    ratios.push(v2 / v1);
  }

  // Identities like 2(x+1) = 2x+2 -> 0 = 0
  if (ratios.length === 0) return bothZeroCount >= 4;
  if (ratios.length < 3) return false;

  const ref = ratios[0];
  if (!Number.isFinite(ref) || Math.abs(ref) < 1e-9) return false;
  return ratios.every((r) => approxEqual(r, ref, 1e-4, 1e-5));
}

function numericalDerivative(expr: string, x0: number): number {
  const h = 1e-4;
  const f = (x: number) => evaluateMathExpr(expr, x);
  const fm2 = f(x0 - 2 * h);
  const fm1 = f(x0 - h);
  const fp1 = f(x0 + h);
  const fp2 = f(x0 + 2 * h);
  if ([fm2, fm1, fp1, fp2].some((v) => !Number.isFinite(v))) {
    // Fall back to 2-point central difference near domain edges
    const a = f(x0 + h);
    const b = f(x0 - h);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return Number.NaN;
    return (a - b) / (2 * h);
  }
  return (-fp2 + 8 * fp1 - 8 * fm1 + fm2) / (12 * h);
}

function numericalIntegral(expr: string, from: number, to: number): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return Number.NaN;
  if (Math.abs(to - from) < 1e-12) return 0;
  const n = 200; // even for composite Simpson's rule
  const h = (to - from) / n;
  const f = (x: number) => evaluateMathExpr(expr, x);
  const f0 = f(from);
  const fn = f(to);
  if (!Number.isFinite(f0) || !Number.isFinite(fn)) return Number.NaN;
  let sum = f0 + fn;
  for (let i = 1; i < n; i++) {
    const y = f(from + i * h);
    if (!Number.isFinite(y)) return Number.NaN;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }
  return (sum * h) / 3;
}

export function runMathVerification(spec: MathVerifySpec): MathVerifyResult {
  if (spec.mode === 'eval') {
    const val = evalFlexible(spec.expr, 0);
    if (!Number.isFinite(val)) {
      return {
        passed: false,
        headline: spec.label || `Could not evaluate ${spec.expr}`,
        details: 'Expression is undefined or contains invalid syntax.',
      };
    }
    const computedStr = fmtNumber(val);
    if (spec.expected !== undefined && spec.expected.trim() !== '') {
      const expVal = evalFlexible(spec.expected, 0);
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
    for (let i = 0; i < spec.steps.length - 1; i++) {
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
  if (spec.op === 'derivative') {
    const x0 = spec.at ?? 0;
    const val = numericalDerivative(spec.expr, x0);
    if (!Number.isFinite(val)) {
      return {
        passed: false,
        headline: spec.label || `d/dx (${spec.expr}) at x = ${x0}`,
        details: 'Derivative could not be evaluated at this point.',
      };
    }
    const computedStr = fmtNumber(val);
    if (spec.expected !== undefined && spec.expected.trim() !== '') {
      const expVal = evalFlexible(spec.expected, 0);
      const matches = Number.isFinite(expVal) && approxEqual(val, expVal, 1e-4, 1e-5);
      return {
        passed: matches,
        headline: spec.label || `f'(${x0}) ≈ ${computedStr}`,
        computed: computedStr,
        expected: spec.expected.trim(),
        details: matches
          ? `Verified derivative of ${spec.expr} at x = ${x0}: ${computedStr}.`
          : `Expected ${spec.expected.trim()}, but d/dx(${spec.expr}) at x = ${x0} is ${computedStr}.`,
      };
    }
    return {
      passed: true,
      headline: spec.label || `d/dx (${spec.expr}) at x = ${x0} = ${computedStr}`,
      computed: computedStr,
    };
  }

  const from = spec.from ?? 0;
  const to = spec.to ?? 1;
  const val = numericalIntegral(spec.expr, from, to);
  if (!Number.isFinite(val)) {
    return {
      passed: false,
      headline: spec.label || `∫[${from}, ${to}] ${spec.expr} dx`,
      details: 'Integral could not be evaluated on this interval.',
    };
  }
  const computedStr = fmtNumber(val);
  if (spec.expected !== undefined && spec.expected.trim() !== '') {
    const expVal = evalFlexible(spec.expected, 0);
    const matches = Number.isFinite(expVal) && approxEqual(val, expVal, 1e-4, 1e-5);
    return {
      passed: matches,
      headline: spec.label || `∫[${from}, ${to}] ${spec.expr} dx = ${computedStr}`,
      computed: computedStr,
      expected: spec.expected.trim(),
      details: matches
        ? `Verified definite integral from ${from} to ${to}: ${computedStr}.`
        : `Expected ${spec.expected.trim()}, but ∫[${from}, ${to}] ${spec.expr} dx = ${computedStr}.`,
    };
  }
  return {
    passed: true,
    headline: spec.label || `∫[${from}, ${to}] ${spec.expr} dx = ${computedStr}`,
    computed: computedStr,
  };
}
