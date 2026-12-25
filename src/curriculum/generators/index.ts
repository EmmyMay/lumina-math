import type { Question, QuestionTier, TierId } from '../../types/math';
import type { RichGen, SkillGenerator } from './helpers';
import { FOUNDATIONS_GENERATORS, FOUNDATIONS_RICH_GENERATORS } from './foundations';
import { NUMBER_SENSE_GENERATORS, NUMBER_SENSE_RICH_GENERATORS } from './numberSense';
import { ALGEBRA_GENERATORS, ALGEBRA_RICH_GENERATORS } from './algebra';
import { FUNCTIONS_GENERATORS, FUNCTIONS_RICH_GENERATORS } from './functions';
import { GEOMETRY_GENERATORS, GEOMETRY_RICH_GENERATORS } from './geometry';
import { TRIG_GENERATORS, TRIG_RICH_GENERATORS } from './trig';
import { LINEAR_ALGEBRA_GENERATORS, LINEAR_ALGEBRA_RICH_GENERATORS } from './linearAlgebra';
import { CALCULUS_GENERATORS, CALCULUS_RICH_GENERATORS } from './calculus';
import { PROBABILITY_GENERATORS, PROBABILITY_RICH_GENERATORS } from './probability';

export const GENERATORS: Record<string, SkillGenerator> = {
  ...FOUNDATIONS_GENERATORS,
  ...NUMBER_SENSE_GENERATORS,
  ...ALGEBRA_GENERATORS,
  ...FUNCTIONS_GENERATORS,
  ...GEOMETRY_GENERATORS,
  ...TRIG_GENERATORS,
  ...LINEAR_ALGEBRA_GENERATORS,
  ...CALCULUS_GENERATORS,
  ...PROBABILITY_GENERATORS,
};

export const RICH_GENERATORS: Record<string, RichGen> = {
  ...FOUNDATIONS_RICH_GENERATORS,
  ...NUMBER_SENSE_RICH_GENERATORS,
  ...ALGEBRA_RICH_GENERATORS,
  ...FUNCTIONS_RICH_GENERATORS,
  ...GEOMETRY_RICH_GENERATORS,
  ...TRIG_RICH_GENERATORS,
  ...LINEAR_ALGEBRA_RICH_GENERATORS,
  ...CALCULUS_RICH_GENERATORS,
  ...PROBABILITY_RICH_GENERATORS,
};

export function generateRichQuestion(
  skillId: string,
  tier: QuestionTier,
  interactiveAllowed = true
): Question | null {
  const gen = RICH_GENERATORS[skillId];
  return gen ? gen(tier, interactiveAllowed) : null;
}

export function generateQuestion(skillId: string, tier: QuestionTier): Question {
  // Blend 65% rich visual/interactive/word-problem variants with 35% procedural fluency
  if (Math.random() < 0.65) {
    const rich = generateRichQuestion(skillId, tier, true);
    if (rich) return rich;
  }
  const generator = GENERATORS[skillId] ?? NUMBER_SENSE_GENERATORS['t0-negatives'];
  return generator(tier);
}

export function generateWorkedExample(skillId: string, tier: QuestionTier): Question {
  const rich = generateRichQuestion(skillId, tier, false);
  if (rich) return rich;
  const generator = GENERATORS[skillId] ?? NUMBER_SENSE_GENERATORS['t0-negatives'];
  return generator(tier);
}

// ---------------------------------------------------------------------------
// Low-Stress 9-Tier Diagnostic Placement Questions (1 per tier)
// ---------------------------------------------------------------------------

export const PLACEMENT_QUESTIONS: {
  tierId: TierId;
  skillId: string;
  title: string;
  question: Question;
}[] = [
  {
    tierId: 'tier-foundations',
    skillId: 'tf-mult-arrays',
    title: 'Arithmetic Foundations',
    question: {
      id: 'placement-tier-foundations',
      skillId: 'tf-mult-arrays',
      tier: 1,
      prompt: 'A classroom arranges $24$ chairs into $4$ equal rows. How many chairs are in each row?',
      promptLatex: '24 \\div 4 = ?',
      visual: {
        type: 'fraction-grid',
        rows: 4,
        cols: 6,
        shaded: 24,
        label: '24 chairs in 4 equal rows',
      },
      kind: 'number',
      placeholder: 'Enter a whole number',
      correctAnswer: '6',
      displayAnswerLatex: '6',
      visualHint: 'Count how many chairs fit in a single row of the $4$-row array.',
      walkthroughSteps: [
        'Divide the total $24$ chairs equally across $4$ rows.',
        'Since $4 \\times 6 = 24$, each row has $6$ chairs.',
      ],
      encouragement: 'Solid arithmetic foundations!',
    },
  },
  {
    tierId: 'tier-0',
    skillId: 't0-percentages',
    title: 'Number Sense & Percents',
    question: {
      id: 'placement-tier-0',
      skillId: 't0-percentages',
      tier: 1,
      prompt: 'A notebook costs $40$ dollars and is $25\\%$ off today. What is the sale price in dollars?',
      promptLatex: '40 \\times (1 - 0.25)',
      kind: 'number',
      placeholder: 'Enter price in dollars',
      correctAnswer: '30',
      displayAnswerLatex: '30',
      visualHint: 'A quarter ($25\\%$) of $40$ is $10$ dollars taken off the price.',
      walkthroughSteps: [
        'Find $25\\%$ (one quarter) of $40$: $40 \\div 4 = 10$ dollars off.',
        'Subtract from the original price: $40 - 10 = 30$ dollars.',
      ],
      encouragement: 'Clean mental math — great start!',
    },
  },
  {
    tierId: 'tier-1',
    skillId: 't1-linear-eq',
    title: 'Balancing Equations',
    question: {
      id: 'placement-tier-1',
      skillId: 't1-linear-eq',
      tier: 1,
      prompt: 'Keep both sides balanced and solve for $x$:',
      promptLatex: '3x + 5 = 20',
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: '5',
      displayAnswerLatex: '5',
      visualHint: 'Take $5$ away from both pans of the scale first, then split equally by $3$.',
      walkthroughSteps: [
        'Subtract $5$ from both sides: $3x = 15$.',
        'Divide both sides by $3$: $x = 5$.',
      ],
      encouragement: 'Smooth algebraic balance!',
    },
  },
  {
    tierId: 'tier-2',
    skillId: 't2-exp-logs',
    title: 'Functions & Logarithms',
    question: {
      id: 'placement-tier-2',
      skillId: 't2-exp-logs',
      tier: 1,
      prompt: 'What exponent turns $2$ into $32$? Evaluate:',
      promptLatex: '\\log_2(32)',
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: '5',
      displayAnswerLatex: '5',
      visualHint: 'Count the doublings starting from $1$: $2, 4, 8, 16, 32$.',
      walkthroughSteps: [
        'Rewrite $\\log_2(32) = ?$ as "$2$ to what power gives $32$?"',
        'Since $2^5 = 32$, $\\log_2(32) = 5$.',
      ],
      encouragement: 'You read logarithms like a native!',
    },
  },
  {
    tierId: 'tier-3',
    skillId: 't3-pythagoras',
    title: 'Visual Geometry & Distance',
    question: {
      id: 'placement-tier-3',
      skillId: 't3-pythagoras',
      tier: 1,
      prompt: 'A right triangle has legs of length $6$ and $8$. How long is its hypotenuse?',
      promptLatex: '6^2 + 8^2 = c^2',
      kind: 'number',
      placeholder: 'c = ?',
      correctAnswer: '10',
      displayAnswerLatex: '10',
      visualHint: 'Notice $(6, 8, c)$ is simply a $2\\times$ scaled copy of the classic $3$-$4$-$5$ triangle!',
      walkthroughSteps: [
        'Add the leg squares: $6^2 + 8^2 = 36 + 64 = 100$.',
        'Take the square root: $c = \\sqrt{100} = 10$.',
      ],
      encouragement: 'Spatial intuition locked in!',
    },
  },
  {
    tierId: 'tier-4',
    skillId: 't4-unit-circle',
    title: 'Trigonometry & Waves',
    question: {
      id: 'placement-tier-4',
      skillId: 't4-unit-circle',
      tier: 1,
      prompt: 'On the unit circle, what is the exact value of $\\sin(30^\\circ)$?',
      promptLatex: '\\sin(30^\\circ)',
      kind: 'fraction',
      placeholder: 'e.g. 1/2 or 0.5',
      correctAnswer: '1/2',
      displayAnswerLatex: '\\frac{1}{2}',
      visualHint: 'At $30^\\circ$ around the Ferris wheel, your vertical height is exactly halfway to the top.',
      walkthroughSteps: [
        'In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle, the side opposite $30^\\circ$ is half the hypotenuse.',
        'Therefore $\\sin(30^\\circ) = \\frac{1}{2}$.',
      ],
      encouragement: 'The unit circle is already your friend!',
    },
  },
  {
    tierId: 'tier-5',
    skillId: 't5-det-eigen',
    title: 'Linear Algebra & Matrices',
    question: {
      id: 'placement-tier-5',
      skillId: 't5-det-eigen',
      tier: 1,
      prompt: 'Compute the determinant (area-scaling factor) of this $2 \\times 2$ matrix:',
      promptLatex: '\\det\\begin{bmatrix} 3 & 1 \\\\ 2 & 4 \\end{bmatrix}',
      kind: 'number',
      placeholder: 'det = ?',
      correctAnswer: '10',
      displayAnswerLatex: '10',
      visualHint: 'Use the cross-diagonal formula $ad - bc$.',
      walkthroughSteps: [
        'Multiply the main diagonal: $3 \\times 4 = 12$.',
        'Subtract the off-diagonal product: $12 - (1 \\times 2) = 10$.',
      ],
      encouragement: 'You see space warping clearly!',
    },
  },
  {
    tierId: 'tier-6',
    skillId: 't6-derivatives',
    title: 'Calculus & Slopes',
    question: {
      id: 'placement-tier-6',
      skillId: 't6-derivatives',
      tier: 1,
      prompt: "What is the instantaneous slope $f'(3)$ of the parabola $f(x) = x^2$ at $x = 3$?",
      promptLatex: "f(x) = x^2 \\implies f'(3) = ?",
      kind: 'number',
      placeholder: 'Slope',
      correctAnswer: '6',
      displayAnswerLatex: '6',
      visualHint: 'By the power rule, the derivative of $x^2$ is $2x$.',
      walkthroughSteps: [
        "Differentiate $f(x) = x^2$ to get $f'(x) = 2x$.",
        "Plug in $x = 3$: $f'(3) = 2(3) = 6$.",
      ],
      encouragement: 'Calculus intuition is alive and well!',
    },
  },
  {
    tierId: 'tier-7',
    skillId: 't7-combinatorics',
    title: 'Probability & Counting',
    question: {
      id: 'placement-tier-7',
      skillId: 't7-combinatorics',
      tier: 2,
      prompt: 'How many different unordered committees of $2$ people can be chosen from a group of $5$ friends?',
      promptLatex: '\\binom{5}{2}',
      kind: 'number',
      placeholder: 'Enter count',
      correctAnswer: '10',
      displayAnswerLatex: '10',
      visualHint: 'There are $5 \\times 4 = 20$ ordered pairs, and each pair of $2$ people is counted twice!',
      walkthroughSteps: [
        'Ordered picks: $5 \\times 4 = 20$.',
        'Divide by $2! = 2$ since order does not matter: $\\binom{5}{2} = \\frac{20}{2} = 10$.',
      ],
      encouragement: 'Strong probabilistic reasoning!',
    },
  },
];
