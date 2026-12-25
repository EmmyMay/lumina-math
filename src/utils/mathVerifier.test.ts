import { describe, expect, it } from 'vitest';
import {
  areExpressionsEquivalent,
  evaluateExprMultiVar,
  extractVariables,
  runMathVerification,
} from './mathVerifier';

describe('extractVariables & evaluateExprMultiVar', () => {
  it('extracts arbitrary single-letter variables without false-matching function names or constants', () => {
    expect(extractVariables('exp(x) + tan(x) + atan(y)')).toEqual(['x', 'y']);
    expect(extractVariables('sqrt(a^2 + b^2)')).toEqual(['a', 'b']);
    expect(extractVariables('2*pi*r*h')).toEqual(['h', 'r']);
    expect(extractVariables('sin(t) + cos(t) + abs(k) + ln(n) + log(p)')).toEqual([
      'k',
      'n',
      'p',
      't',
    ]);
    expect(extractVariables('e^2 + 3e5 + pi')).toEqual([]);
  });

  it('evaluates multi-variable expressions accurately', () => {
    expect(evaluateExprMultiVar('a*x + b', { a: 3, x: 4, b: -2 })).toBe(10);
    expect(evaluateExprMultiVar('2*pi*r*h', { r: 3, h: 5 })).toBeCloseTo(30 * Math.PI, 8);
    expect(evaluateExprMultiVar('sqrt(u^2 + v^2)', { u: 3, v: 4 })).toBe(5);
    expect(evaluateExprMultiVar('exp(t)', { t: 0 })).toBe(1);
    expect(evaluateExprMultiVar('ln(e^2)', {})).toBeCloseTo(2, 8);
  });
});

describe('areExpressionsEquivalent', () => {
  it('verifies algebraic equivalence across arbitrary variables', () => {
    expect(areExpressionsEquivalent('2*(y + 3)', '2*y + 6')).toBe(true);
    expect(areExpressionsEquivalent('a*(b + c)', 'a*b + a*c')).toBe(true);
    expect(areExpressionsEquivalent('(t + 1)^2', 't^2 + 2*t + 1')).toBe(true);
    expect(areExpressionsEquivalent('2*pi*r + 2*pi*r', '4*pi*r')).toBe(true);
    expect(areExpressionsEquivalent('a*(b + c)', 'a*b + c')).toBe(false);
  });

  it('catches domain-mismatch false positives', () => {
    expect(areExpressionsEquivalent('sqrt(x)', 'sqrt(abs(x))')).toBe(false);
    expect(areExpressionsEquivalent('ln(x)', 'ln(abs(x))')).toBe(false);
  });

  it('handles shifted domains via larger positive probes (e.g. sqrt(x - 10))', () => {
    expect(areExpressionsEquivalent('sqrt(x - 10)', '(x - 10)^(1/2)')).toBe(true);
    expect(areExpressionsEquivalent('sqrt(x - 10)^2', 'x - 10')).toBe(false); // domain mismatch for x < 10
    expect(areExpressionsEquivalent('sqrt(x - 20)', '(x - 20)^0.5')).toBe(true);
  });
});

describe('runMathVerification (steps & equations)', () => {
  it('verifies linear, multi-variable, and nonlinear/domain-transform equation steps', () => {
    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['1/x = 2', '1 = 2*x', 'x = 1/2'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['sqrt(x) = 4', 'x = 16'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['2^x = 8', 'x = 3'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['ln(x) = 2', 'x = e^2'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['x^2 = 9', 'x = 3'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['x^2 = 9', 'x = -3'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['3*y + 4 = 19', '3*y = 15', 'y = 5'],
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['a*x + b = c', 'a*x = c - b', 'x = (c - b)/a'],
      }).passed
    ).toBe(true);
  });

  it('rejects invalid algebraic slips and extraneous roots', () => {
    const slip = runMathVerification({
      mode: 'steps',
      steps: ['2*x + 3 = 11', '2*x = 14', 'x = 7'],
    });
    expect(slip.passed).toBe(false);
    expect(slip.stepChecks?.[0].valid).toBe(false);

    // Extraneous root from squaring a negative square-root equation
    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['sqrt(x) = -2', 'x = 4'],
      }).passed
    ).toBe(false);

    // Introducing extraneous root
    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['x = 3', 'x^2 = 9'],
      }).passed
    ).toBe(false);

    // Wrong root
    expect(
      runMathVerification({
        mode: 'steps',
        steps: ['x^2 = 9', 'x = 4'],
      }).passed
    ).toBe(false);
  });
});

describe('runMathVerification (calculus)', () => {
  it('computes accurate derivatives and detects non-differentiable corners like abs(x) at 0', () => {
    const smooth = runMathVerification({
      mode: 'calculus',
      op: 'derivative',
      expr: 'x^3',
      at: 2,
      expected: '12',
    });
    expect(smooth.passed).toBe(true);

    const largeX = runMathVerification({
      mode: 'calculus',
      op: 'derivative',
      expr: 'x^2',
      at: 1000,
      expected: '2000',
    });
    expect(largeX.passed).toBe(true);

    const corner = runMathVerification({
      mode: 'calculus',
      op: 'derivative',
      expr: 'abs(x)',
      at: 0,
    });
    expect(corner.passed).toBe(false);
    expect(corner.details?.toLowerCase()).toContain('not differentiable');
  });

  it('supports symbolic expected in calculus mode (derivatives and antiderivatives)', () => {
    expect(
      runMathVerification({
        mode: 'calculus',
        op: 'derivative',
        expr: 'x^2',
        expected: '2*x',
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'calculus',
        op: 'derivative',
        expr: 'sin(2*t)',
        expected: '2*cos(2*t)',
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'calculus',
        op: 'derivative',
        expr: 'x^3',
        expected: '2*x^2',
      }).passed
    ).toBe(false);

    expect(
      runMathVerification({
        mode: 'calculus',
        op: 'derivative',
        expr: 'x^2',
        at: 3,
        expected: '2*x',
      }).passed
    ).toBe(true);

    expect(
      runMathVerification({
        mode: 'calculus',
        op: 'integral',
        expr: '3*x^2',
        expected: 'x^3',
      }).passed
    ).toBe(true);
  });

  it('computes definite integrals and flags singularities / divergent integrals', () => {
    const ok = runMathVerification({
      mode: 'calculus',
      op: 'integral',
      expr: 'x^2',
      from: 0,
      to: 3,
      expected: '9',
    });
    expect(ok.passed).toBe(true);

    const singular = runMathVerification({
      mode: 'calculus',
      op: 'integral',
      expr: '1/x^2',
      from: -1,
      to: 2,
    });
    expect(singular.passed).toBe(false);
    expect(singular.details?.toLowerCase()).toMatch(/singular|divergent/);

    const singularOdd = runMathVerification({
      mode: 'calculus',
      op: 'integral',
      expr: '1/x',
      from: -1,
      to: 1,
    });
    expect(singularOdd.passed).toBe(false);
  });
});
