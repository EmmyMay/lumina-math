import { describe, expect, it } from 'vitest';
import type { Question } from '../types/math';
import { detectMisconception } from './misconceptionDetector';

function makeQuestion(overrides: Partial<Question>): Question {
  return {
    id: 'q-test',
    skillId: 't0-negatives',
    tier: 1,
    prompt: 'Compute the value.',
    kind: 'number',
    correctAnswer: '10',
    visualHint: 'Check carefully.',
    walkthroughSteps: ['Step 1', 'Step 2'],
    ...overrides,
  };
}

describe('detectMisconception', () => {
  it('returns null for correct answers, blank input, or choice questions', () => {
    const q = makeQuestion({ correctAnswer: '10' });
    expect(detectMisconception(q, '10')).toBeNull();
    expect(detectMisconception(q, '')).toBeNull();
    expect(
      detectMisconception(makeQuestion({ kind: 'choice', correctAnswer: 'a' }), 'b')
    ).toBeNull();
  });

  it('detects sign flips on nonzero numeric answers', () => {
    const q = makeQuestion({ correctAnswer: '-12' });
    const res = detectMisconception(q, '12');
    expect(res).not.toBeNull();
    expect(res!.label).toContain('Sign');
  });

  it('detects percentage / decimal shifts (×100 or ÷100)', () => {
    const q1 = makeQuestion({ skillId: 't0-percentages', correctAnswer: '0.25' });
    expect(detectMisconception(q1, '25')?.label).toContain('Percent');

    const q2 = makeQuestion({ skillId: 't0-percentages', correctAnswer: '75' });
    expect(detectMisconception(q2, '0.75')?.label).toContain('Percent');
  });

  it('detects reciprocal / inverted fractions', () => {
    const q = makeQuestion({ skillId: 't2-slopes', kind: 'fraction', correctAnswer: '3/4' });
    const res = detectMisconception(q, '4/3');
    expect(res).not.toBeNull();
    expect(res!.label).toContain('Reciprocal');
  });

  it('detects added denominators on fraction addition (a/b + c/d -> (a+c)/(b+d))', () => {
    const q = makeQuestion({
      skillId: 't0-fractions',
      kind: 'fraction',
      prompt: 'Compute $\\frac{1}{2} + \\frac{1}{3}$.',
      promptLatex: '\\frac{1}{2} + \\frac{1}{3}',
      correctAnswer: '5/6',
    });
    const res = detectMisconception(q, '2/5');
    expect(res).not.toBeNull();
    expect(res!.label).toContain('Denominator');
  });

  it('detects circumference vs. area slips on circle prompts', () => {
    const qArea = makeQuestion({
      skillId: 't3-circles',
      prompt: 'Find the area of a circle with radius $r = 5$.',
      promptLatex: 'A = \\pi r^2,\\; r = 5',
      correctAnswer: '25pi',
    });
    const res1 = detectMisconception(qArea, '10pi');
    expect(res1).not.toBeNull();
    expect(res1!.label).toContain('Circumference vs. Area');

    const qCirc = makeQuestion({
      skillId: 't3-circles',
      prompt: 'Find the circumference of a circle with radius $r = 5$.',
      promptLatex: 'C = 2\\pi r,\\; r = 5',
      correctAnswer: '10pi',
    });
    const res2 = detectMisconception(qCirc, '25pi');
    expect(res2).not.toBeNull();
    expect(res2!.label).toContain('Circumference vs. Area');
  });

  it('detects generic off-by-factor-of-2 slips', () => {
    const q = makeQuestion({ skillId: 't3-area-vol', correctAnswer: '18' });
    expect(detectMisconception(q, '36')?.label).toContain('Factor of 2');
    expect(detectMisconception(q, '9')?.label).toContain('Factor of 2');
  });

  it('detects missing inner derivative factor on chain rule prompts', () => {
    const q = makeQuestion({
      skillId: 't6-chain-rules',
      prompt: 'Differentiate $f(x) = (3x + 1)^2$ and evaluate $f\'(1)$.',
      promptLatex: "f(x) = (3x + 1)^2, \\; f'(1) = ?",
      correctAnswer: '24', // 2*(3*1+1)*3 = 24; forgetting *3 gives 8
    });
    const res = detectMisconception(q, '8');
    expect(res).not.toBeNull();
    expect(res!.label).toContain('Chain Rule');
  });

  it('detects order-of-operations slips', () => {
    const q1 = makeQuestion({
      skillId: 't1-variables',
      prompt: 'Evaluate $2 + 3 \\times 4$.',
      correctAnswer: '14',
    });
    expect(detectMisconception(q1, '20')?.label).toContain('Order of Operations');

    const q2 = makeQuestion({
      skillId: 't1-variables',
      prompt: 'Evaluate $3x + 2$ at $x = 4$.',
      correctAnswer: '14',
    });
    expect(detectMisconception(q2, '18')?.label).toContain('Order of Operations');
  });

  it('detects forgot negative sign in 2x2 determinant (ad + bc instead of ad - bc)', () => {
    const q = makeQuestion({
      skillId: 't5-det-eigen',
      prompt: 'Find the determinant of the matrix:',
      promptLatex: '\\det\\begin{bmatrix} 3 & 2 \\\\ 1 & 4 \\end{bmatrix}',
      correctAnswer: '10',
    });
    const res = detectMisconception(q, '14');
    expect(res).not.toBeNull();
    expect(res!.label).toContain('Determinant');
  });

  it('returns null for unrelated wrong guesses', () => {
    const q = makeQuestion({ correctAnswer: '17' });
    expect(detectMisconception(q, '41')).toBeNull();
  });
});
