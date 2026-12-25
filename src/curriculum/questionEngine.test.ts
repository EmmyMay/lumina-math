import { describe, expect, it } from 'vitest';
import type { Question, QuestionTier, TierId } from '../types/math';
import { checkAnswer, formatFraction, gcd, parseMathAnswer } from '../utils/mathEval';
import { ALL_SKILLS, getSkillById, getTierById, ROADMAP } from './roadmap';
import {
  generateQuestion,
  generateRichQuestion,
  generateWorkedExample,
  PLACEMENT_QUESTIONS,
} from './questionEngine';

function assertBalancedLatex(text: string) {
  const dollarCount = (text.match(/\$/g) ?? []).length;
  expect(dollarCount % 2).toBe(0);
}

function assertValidQuestion(q: Question, expectedSkillId: string) {
  expect(q.id.trim().length).toBeGreaterThan(0);
  expect(q.skillId).toBe(expectedSkillId);

  expect(q.prompt.trim().length).toBeGreaterThan(0);
  expect(q.prompt).not.toContain('NaN');
  expect(q.prompt).not.toContain('undefined');
  expect(q.prompt).not.toContain('Infinity');
  assertBalancedLatex(q.prompt);

  if (q.promptLatex !== undefined) {
    expect(q.promptLatex).not.toContain('NaN');
    expect(q.promptLatex).not.toContain('undefined');
    expect(q.promptLatex).not.toContain('Infinity');
  }

  expect(q.correctAnswer.trim().length).toBeGreaterThan(0);
  expect(q.correctAnswer).not.toContain('NaN');
  expect(q.correctAnswer).not.toContain('undefined');
  expect(q.correctAnswer).not.toContain('Infinity');

  expect(checkAnswer(q.correctAnswer, q.correctAnswer, q.kind, q.numericTolerance)).toBe(true);

  if (q.kind === 'number' || q.kind === 'fraction') {
    const parsed = parseMathAnswer(q.correctAnswer);
    expect(parsed).not.toBeNull();
    expect(Number.isFinite(parsed as number)).toBe(true);
  }

  if (q.kind === 'choice') {
    expect(Array.isArray(q.choices)).toBe(true);
    const choices = q.choices!;
    expect(choices.length).toBeGreaterThanOrEqual(3);

    const uniqueValues = new Set(choices.map((c) => c.value.trim().toLowerCase()));
    const uniqueLabels = new Set(choices.map((c) => c.label.trim().toLowerCase()));
    expect(uniqueValues.size).toBe(choices.length);
    expect(uniqueLabels.size).toBe(choices.length);

    const matching = choices.filter(
      (c) => c.value.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
    );
    expect(matching.length).toBe(1);
  }

  expect(q.visualHint.trim().length).toBeGreaterThan(10);
  expect(q.visualHint).not.toContain('NaN');
  expect(q.visualHint).not.toContain('undefined');
  assertBalancedLatex(q.visualHint);

  expect(q.walkthroughSteps.length).toBeGreaterThanOrEqual(2);
  for (const step of q.walkthroughSteps) {
    expect(step.trim().length).toBeGreaterThan(0);
    expect(step).not.toContain('NaN');
    expect(step).not.toContain('undefined');
    expect(step).not.toContain('Infinity');
    assertBalancedLatex(step);
  }
}

describe('ROADMAP curriculum structure', () => {
  it('defines all 9 tiers (tier-foundations through tier-7) and 40 unique skills', () => {
    expect(ROADMAP).toHaveLength(9);
    expect(ALL_SKILLS).toHaveLength(40);

    const expectedTierIds: TierId[] = [
      'tier-foundations',
      'tier-0',
      'tier-1',
      'tier-2',
      'tier-3',
      'tier-4',
      'tier-5',
      'tier-6',
      'tier-7',
    ];
    expect(ROADMAP.map((t) => t.id)).toEqual(expectedTierIds);

    const uniqueSkillIds = new Set(ALL_SKILLS.map((s) => s.id));
    expect(uniqueSkillIds.size).toBe(40);

    // Ensure the 4 high-impact Zero-to-Hero additions are registered
    for (const id of ['tf-order-ops', 't1-inequalities', 't2-sequences', 't4-complex-euler']) {
      expect(getSkillById(id)).toBeDefined();
    }

    ROADMAP.forEach((tier, idx) => {
      expect(tier.index).toBe(idx);
      expect(tier.skills.length).toBeGreaterThanOrEqual(4);
      expect(getTierById(tier.id)).toBe(tier);
      for (const skill of tier.skills) {
        expect(skill.tierId).toBe(tier.id);
        expect(skill.labId).toBe(tier.labId);
        expect(getSkillById(skill.id)).toBe(skill);
        expect(skill.discoveryChallenges).toHaveLength(3);
        expect(skill.story.whyItFeelsWeird.length).toBeGreaterThan(20);
        expect(skill.story.intuition.length).toBeGreaterThan(20);
        expect(skill.story.realWorld.length).toBeGreaterThan(20);
        expect(skill.story.commonTrap.length).toBeGreaterThan(20);
        expect(skill.story.keyIdeaLatex.length).toBeGreaterThan(3);
        expect(skill.story.keyIdeaCaption.length).toBeGreaterThan(10);
        assertBalancedLatex(skill.title);
        assertBalancedLatex(skill.story.whyItFeelsWeird);
        assertBalancedLatex(skill.story.intuition);
        assertBalancedLatex(skill.story.realWorld);
        assertBalancedLatex(skill.story.commonTrap);
        assertBalancedLatex(skill.story.keyIdeaCaption);
        for (const ch of skill.discoveryChallenges) {
          assertBalancedLatex(ch.prompt);
          assertBalancedLatex(ch.hint);
        }
      }
    });
  });
});

describe('Parametric Question Engine (all 40 skills × 3 tiers × 15 samples = 1,800 questions)', () => {
  const tiers: QuestionTier[] = [1, 2, 3];

  for (const skill of ALL_SKILLS) {
    it(`generates 45 valid questions across tiers 1–3 for ${skill.id}`, () => {
      for (const tier of tiers) {
        for (let i = 0; i < 15; i += 1) {
          const q = generateQuestion(skill.id, tier);
          expect(q.tier).toBe(tier);
          assertValidQuestion(q, skill.id);
          expect(q.prompt).not.toContain('(x + 0)');
          expect(q.promptLatex ?? '').not.toContain('(x + 0)');
          for (const step of q.walkthroughSteps) {
            expect(step).not.toContain('(x + 0)');
          }
        }
      }
    });
  }
});

describe('PLACEMENT_QUESTIONS', () => {
  it('provides 9 low-stress placement questions covering every tier from foundations through tier 7', () => {
    expect(PLACEMENT_QUESTIONS).toHaveLength(9);
    const expectedTierIds: TierId[] = [
      'tier-foundations',
      'tier-0',
      'tier-1',
      'tier-2',
      'tier-3',
      'tier-4',
      'tier-5',
      'tier-6',
      'tier-7',
    ];
    expect(PLACEMENT_QUESTIONS.map((p) => p.tierId)).toEqual(expectedTierIds);

    for (const item of PLACEMENT_QUESTIONS) {
      const skill = getSkillById(item.skillId);
      expect(skill).toBeDefined();
      expect(skill?.tierId).toBe(item.tierId);
      expect(item.title.trim().length).toBeGreaterThan(0);
      assertValidQuestion(item.question, item.skillId);
    }
  });
});

describe('mathEval helpers (parseMathAnswer, checkAnswer, gcd, formatFraction)', () => {
  it('parses integers, decimals, fractions, percentages, pi, sqrt, and powers accurately', () => {
    expect(parseMathAnswer('42')).toBe(42);
    expect(parseMathAnswer('  -7.5 ')).toBe(-7.5);
    expect(parseMathAnswer('−3/4')).toBeCloseTo(-0.75, 8);
    expect(parseMathAnswer('25%')).toBeCloseTo(0.25, 8);
    expect(parseMathAnswer('pi/2')).toBeCloseTo(Math.PI / 2, 8);
    expect(parseMathAnswer('2π')).toBeCloseTo(2 * Math.PI, 8);
    expect(parseMathAnswer('sqrt(2)')).toBeCloseTo(Math.SQRT2, 8);
    expect(parseMathAnswer('2sqrt(9)')).toBeCloseTo(6, 8);
    expect(parseMathAnswer('2^5')).toBe(32);
    expect(parseMathAnswer('(-2)')).toBe(-2);
    expect(parseMathAnswer('(-3)/4')).toBeCloseTo(-0.75, 8);
    expect(parseMathAnswer('-(1/2)')).toBeCloseTo(-0.5, 8);
    expect(parseMathAnswer('2/3*pi')).toBeCloseTo((2 / 3) * Math.PI, 8);
    expect(parseMathAnswer('-2^2')).toBe(-4);
    expect(parseMathAnswer('.5^2')).toBeCloseTo(0.25, 8);

    expect(parseMathAnswer('')).toBeNull();
    expect(parseMathAnswer('1/0')).toBeNull();
    expect(parseMathAnswer('sqrt(-4)')).toBeNull();
    expect(parseMathAnswer('(-2)^0.5')).toBeNull();
    expect(parseMathAnswer('10^400')).toBeNull();
    expect(parseMathAnswer('not-a-number')).toBeNull();
  });

  it('checks numeric, fraction, and choice answers accurately', () => {
    expect(checkAnswer('0.5', '1/2', 'fraction')).toBe(true);
    expect(checkAnswer('50%', '1/2', 'fraction')).toBe(true);
    expect(checkAnswer('-3/4', '-0.75', 'number')).toBe(true);
    expect(checkAnswer('3.1416', 'pi', 'number')).toBe(true);
    expect(checkAnswer('2pi/3', '2.094', 'number')).toBe(true);
    expect(checkAnswer('2/3*pi', '2pi/3', 'fraction')).toBe(true);
    expect(checkAnswer('(-2)', '-2', 'number')).toBe(true);
    expect(checkAnswer('4', '5', 'number')).toBe(false);
    // Exact integer/rational targets must NOT pass off-by-1 errors via loose relative tolerance
    expect(checkAnswer('100', '99', 'number')).toBe(false);
    expect(checkAnswer('304', '300', 'number')).toBe(false);
    expect(checkAnswer('', '5', 'number')).toBe(false);

    expect(checkAnswer('rot90', 'rot90', 'choice')).toBe(true);
    expect(checkAnswer('ROT90', 'rot90', 'choice')).toBe(true);
    expect(checkAnswer('shearX', 'rot90', 'choice')).toBe(false);

    // Interactive question types: plot-number-line, shade-grid, plot-point
    expect(checkAnswer('-3', '-3', 'plot-number-line')).toBe(true);
    expect(checkAnswer('6/8', '3/4', 'shade-grid')).toBe(true);
    expect(checkAnswer('(2, -3)', '(2,-3)', 'plot-point')).toBe(true);
    expect(checkAnswer('2, -3', '(2, -3)', 'plot-point')).toBe(true);
    expect(checkAnswer('(2, 3)', '(2, -3)', 'plot-point')).toBe(false);
    expect(checkAnswer('(C, 4)', '(C, 4)', 'plot-letter-grid')).toBe(true);
    expect(checkAnswer('c4', '(C, 4)', 'plot-letter-grid')).toBe(true);
    expect(checkAnswer('(B, 4)', '(C, 4)', 'plot-letter-grid')).toBe(false);
  });

  it('generates valid rich visual questions and worked examples across all 40 skills', () => {
    const tiers: QuestionTier[] = [1, 2, 3];
    for (const skill of ALL_SKILLS) {
      for (const tier of tiers) {
        const rich = generateRichQuestion(skill.id, tier, true);
        expect(rich).not.toBeNull();
        expect(rich!.visual).toBeDefined();
        assertValidQuestion(rich!, skill.id);

        const ex = generateWorkedExample(skill.id, tier);
        expect(ex.kind).not.toBe('plot-number-line');
        expect(ex.kind).not.toBe('shade-grid');
        expect(ex.kind).not.toBe('plot-point');
        expect(ex.kind).not.toBe('plot-letter-grid');
        assertValidQuestion(ex, skill.id);
      }
    }

    // Verify richT6Integrals Tiers 2-3 reliably produce quadratic/cubic integrals (never linear)
    for (let i = 0; i < 20; i += 1) {
      const q2 = generateRichQuestion('t6-integrals', 2, false)!;
      expect(q2.promptLatex).toMatch(/x\^2/);
      const q3 = generateRichQuestion('t6-integrals', 3, false)!;
      expect(q3.promptLatex).toMatch(/x\^[23]/);
    }

    // Verify richT2Quadratics peak & richT2Systems break-even match their visual point x-coordinates
    for (let i = 0; i < 15; i += 1) {
      const qQuad = generateRichQuestion('t2-quadratics', 2, false)!;
      if (qQuad.visual?.type === 'coordinate-graph' && qQuad.visual.points?.[0]) {
        expect(qQuad.visual.points[0].x).toBe(Number(qQuad.correctAnswer));
      }
      const qSys = generateRichQuestion('t2-systems', 2, false)!;
      if (qSys.visual?.type === 'coordinate-graph' && qSys.visual.points?.[0]) {
        expect(qSys.visual.points[0].x).toBe(Number(qSys.correctAnswer));
      }
    }
  });

  it('computes gcd and reduces fractions cleanly', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(-24, 36)).toBe(12);
    expect(formatFraction(6, 8)).toBe('3/4');
    expect(formatFraction(-6, 8)).toBe('-3/4');
    expect(formatFraction(6, -8)).toBe('-3/4');
    expect(formatFraction(-6, -8)).toBe('3/4');
    expect(formatFraction(10, 5)).toBe('2');
    expect(formatFraction(0, 7)).toBe('0');
  });
});
