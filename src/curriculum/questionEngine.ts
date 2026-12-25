import type { Question, QuestionChoice, QuestionTier, TierId } from '../types/math';
import { formatFraction, gcd } from '../utils/mathEval';
import { generateRichQuestion } from './richQuestionBank';

// ---------------------------------------------------------------------------
// Helpers for clean parametric math generation
// ---------------------------------------------------------------------------

let questionCounter = 0;

function makeId(skillId: string, tier: QuestionTier): string {
  questionCounter += 1;
  return `${skillId}-t${tier}-${Date.now().toString(36)}-${questionCounter}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function roundClean(value: number, decimals = 4): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return `${safe}`;
}

function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function fmtLinearTerm(coeff: number, variable = 'x'): string {
  if (coeff === 1) return variable;
  if (coeff === -1) return `-${variable}`;
  return `${coeff}${variable}`;
}

function fmtLinearExpr(m: number, b: number, variable = 'x'): string {
  if (m === 0) return `${b}`;
  const lead = fmtLinearTerm(m, variable);
  if (b === 0) return lead;
  return `${lead} ${fmtSigned(b)}`;
}

function fracLatex(num: number, den: number): string {
  const f = formatFraction(num, den);
  if (!f.includes('/')) return f;
  const [nStr, dStr] = f.split('/');
  const n = Number(nStr);
  const d = Number(dStr);
  return n < 0 ? `-\\frac{${Math.abs(n)}}{${d}}` : `\\frac{${n}}{${d}}`;
}

function buildChoices(
  correct: QuestionChoice,
  distractors: QuestionChoice[]
): QuestionChoice[] {
  const seenValues = new Set<string>([correct.value.trim().toLowerCase()]);
  const seenLabels = new Set<string>([correct.label.trim().toLowerCase()]);
  const unique: QuestionChoice[] = [correct];

  for (const d of distractors) {
    const valKey = d.value.trim().toLowerCase();
    const lblKey = d.label.trim().toLowerCase();
    if (!seenValues.has(valKey) && !seenLabels.has(lblKey)) {
      seenValues.add(valKey);
      seenLabels.add(lblKey);
      unique.push(d);
    }
    if (unique.length >= 4) break;
  }

  return shuffle(unique);
}

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(factorial(n) / (factorial(r) * factorial(n - r)));
}

function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(factorial(n) / factorial(n - r));
}

const PYTHAGOREAN_TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
];

const ENCOURAGEMENTS = [
  'Beautifully reasoned — your intuition is clicking into place.',
  'Spot on! Notice how calm that feels when you picture the idea.',
  'Clean and confident. Every repetition wires this deeper.',
  'Yes! You saw right through the symbols to the structure underneath.',
  'Nailed it — steady progress builds real mastery.',
] as const;

function enc(): string {
  return pick(ENCOURAGEMENTS);
}

type SkillGenerator = (tier: QuestionTier) => Question;

// ---------------------------------------------------------------------------
// TIER 0: Number Sense & Real-World Intuition
// ---------------------------------------------------------------------------

const genT0Negatives: SkillGenerator = (tier) => {
  if (tier === 1) {
    const start = -randInt(2, 9);
    const rise = randInt(3, 14);
    const ans = start + rise;
    return {
      id: makeId('t0-negatives', tier),
      skillId: 't0-negatives',
      tier,
      prompt: `At dawn, the mountain temperature is $${start}^\\circ\\text{C}$. By noon, it rises by $${rise}^\\circ\\text{C}$. What is the new temperature in $^\\circ\\text{C}$?`,
      promptLatex: `${start} + ${rise}`,
      kind: 'number',
      placeholder: 'Enter an integer (e.g. 4 or -2)',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Picture standing at $${start}$ on the number line and walking $${rise}$ steps to the right. Notice how many steps it takes just to reach $0$!`,
      walkthroughSteps: [
        `Start at $${start}$ on the number line (which is $${Math.abs(start)}$ steps to the left of $0$).`,
        `Walk $${rise}$ steps to the right: $${start} + ${rise} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const a = randInt(-8, 7);
      const b = randInt(2, 10);
      const ans = a - -b;
      return {
        id: makeId('t0-negatives', tier),
        skillId: 't0-negatives',
        tier,
        prompt: `Evaluate the expression by thinking of subtracting a negative as undoing a backward step:`,
        promptLatex: `${a} - (-${b})`,
        kind: 'number',
        placeholder: 'Enter an integer',
        correctAnswer: `${ans}`,
        displayAnswerLatex: `${ans}`,
        visualHint: `Removing a debt of $${b}$ (or undoing a step of $-${b}$) moves you $+${b}$ to the right.`,
        walkthroughSteps: [
          `Subtracting $-${b}$ is the exact same as adding $+${b}$.`,
          `Rewrite the expression as $${a} + ${b}$.`,
          `Compute $${a} + ${b} = ${ans}$.`,
        ],
        encouragement: enc(),
      };
    }

    const a = randInt(2, 9);
    const b = randInt(2, 8);
    const ans = a * b;
    return {
      id: makeId('t0-negatives', tier),
      skillId: 't0-negatives',
      tier,
      prompt: `Evaluate the signed product:`,
      promptLatex: `(-${a}) \\times (-${b})`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Each negative sign flips direction across $0$. Two flips spin you right back to positive!`,
      walkthroughSteps: [
        `First multiply the magnitudes: $${a} \\times ${b} = ${ans}$.`,
        `Count the direction flips: two negative signs cancel into a positive direction.`,
        `Therefore, $(-${a}) \\times (-${b}) = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Multi-step or distance across zero
  const a = -randInt(2, 7);
  const b = randInt(2, 6);
  const c = randInt(3, 12);
  const ans = a * b - -c;
  return {
    id: makeId('t0-negatives', tier),
    skillId: 't0-negatives',
    tier,
    prompt: `Evaluate carefully, watching each sign flip step by step:`,
    promptLatex: `(${a})(${b}) - (-${c})`,
    kind: 'number',
    placeholder: 'Enter an integer',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Multiply $(${a})(${b})$ first, then remember that $-(-${c})$ turns into $+${c}$.`,
    walkthroughSteps: [
      `Multiply first: $(${a})(${b}) = ${a * b}$.`,
      `Rewrite subtracting a negative: $-(-${c}) = +${c}$.`,
      `Combine on the number line: $${a * b} + ${c} = ${ans}$.`,
    ],
    encouragement: enc(),
  };
};

const genT0Fractions: SkillGenerator = (tier) => {
  if (tier === 1) {
    const den = pick([2, 3, 4, 5, 6]);
    const num = randInt(1, den - 1);
    const mult = randInt(2, 6);
    const whole = den * mult;
    const ans = num * mult;
    return {
      id: makeId('t0-fractions', tier),
      skillId: 't0-fractions',
      tier,
      prompt: `Find $\\frac{${num}}{${den}}$ of $${whole}$.`,
      promptLatex: `\\frac{${num}}{${den}} \\times ${whole}`,
      kind: 'number',
      placeholder: 'Enter a whole number',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `First split $${whole}$ into $${den}$ equal slices to find the size of $1$ slice, then take $${num}$ of those slices.`,
      walkthroughSteps: [
        `One slice (that is, $\\frac{1}{${den}}$ of $${whole}$) is $${whole} \\div ${den} = ${mult}$.`,
        `Now take $${num}$ slices: $${num} \\times ${mult} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const pairs: [number, number][] = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [4, 5],
      [4, 6],
      [3, 6],
    ];
    const [d1, d2] = pick(pairs);
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    const isAdd = randInt(0, 1) === 1;
    const rawNum = isAdd ? n1 * d2 + n2 * d1 : n1 * d2 - n2 * d1;
    const rawDen = d1 * d2;
    const ans = formatFraction(rawNum, rawDen);
    const op = isAdd ? '+' : '-';
    return {
      id: makeId('t0-fractions', tier),
      skillId: 't0-fractions',
      tier,
      prompt: `Combine these fractions into a single simplified fraction (e.g. \`5/6\`):`,
      promptLatex: `\\frac{${n1}}{${d1}} ${op} \\frac{${n2}}{${d2}}`,
      kind: 'fraction',
      placeholder: 'e.g. 5/6 or -1/4',
      correctAnswer: ans,
      displayAnswerLatex: fracLatex(rawNum, rawDen),
      visualHint: `Give both fractions matching slice sizes using common denominator $${rawDen}$ before combining the tops.`,
      walkthroughSteps: [
        `Scale both fractions to common denominator $${rawDen}$: $\\frac{${n1 * d2}}{${rawDen}} ${op} \\frac{${n2 * d1}}{${rawDen}}$.`,
        `Combine the numerators: $\\frac{${n1 * d2} ${op} ${n2 * d1}}{${rawDen}} = \\frac{${rawNum}}{${rawDen}}$.`,
        `Simplify by dividing top and bottom by their GCD ($${gcd(rawNum, rawDen)}$) to get $${fracLatex(rawNum, rawDen)}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Fraction division
  const n1 = randInt(1, 5);
  const d1 = pick([2, 3, 4, 6]);
  const n2 = randInt(1, 5);
  const d2 = pick([2, 3, 5, 6]);
  const rawNum = n1 * d2;
  const rawDen = d1 * n2;
  const ans = formatFraction(rawNum, rawDen);
  return {
    id: makeId('t0-fractions', tier),
    skillId: 't0-fractions',
    tier,
    prompt: `Divide these fractions and express the result in lowest terms:`,
    promptLatex: `\\frac{${n1}}{${d1}} \\div \\frac{${n2}}{${d2}}`,
    kind: 'fraction',
    placeholder: 'e.g. 3/2',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(rawNum, rawDen),
    visualHint: `Dividing by a fraction asks "how many copies of $\\frac{${n2}}{${d2}}$ fit inside $\\frac{${n1}}{${d1}}$?" — which equals multiplying by the reciprocal $\\frac{${d2}}{${n2}}$.`,
    walkthroughSteps: [
      `Rewrite division as multiplying by the reciprocal: $\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}}$.`,
      `Multiply tops and bottoms: $\\frac{${rawNum}}{${rawDen}}$.`,
      `Reduce by $\\gcd(${rawNum}, ${rawDen}) = ${gcd(rawNum, rawDen)}$ to get $${fracLatex(rawNum, rawDen)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT0Percentages: SkillGenerator = (tier) => {
  if (tier === 1) {
    const pct = pick([10, 20, 25, 50, 75]);
    const base = pick([20, 40, 60, 80, 120, 160, 200]);
    const ans = (pct * base) / 100;
    return {
      id: makeId('t0-percentages', tier),
      skillId: 't0-percentages',
      tier,
      prompt: `What is $${pct}\\%$ of $${base}$?`,
      promptLatex: `${pct}\\% \\text{ of } ${base}`,
      kind: 'number',
      placeholder: 'Enter a number',
      correctAnswer: roundClean(ans),
      displayAnswerLatex: roundClean(ans),
      visualHint: `Think of $${pct}\\%$ as the friendly multiplier $${roundClean(pct / 100)}$ (or break it into chunks of $10\\%$ or $25\\%$).`,
      walkthroughSteps: [
        `Convert $${pct}\\%$ to a decimal multiplier: $\\frac{${pct}}{100} = ${roundClean(pct / 100)}$.`,
        `Multiply: $${roundClean(pct / 100)} \\times ${base} = ${roundClean(ans)}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const original = pick([40, 50, 60, 80, 100, 120, 150, 200]);
    const pct = pick([10, 15, 20, 25, 30]);
    const isDiscount = randInt(0, 1) === 1;
    const mult = isDiscount ? 1 - pct / 100 : 1 + pct / 100;
    const ans = original * mult;
    return {
      id: makeId('t0-percentages', tier),
      skillId: 't0-percentages',
      tier,
      prompt: isDiscount
        ? `A pair of headphones normally costs $${original}$ dollars and is discounted by $${pct}\\%$. What is the sale price in dollars?`
        : `A monthly toolkit costs $${original}$ dollars before a $${pct}\\%$ price increase. What is the new price in dollars?`,
      kind: 'number',
      placeholder: 'Enter price in dollars',
      correctAnswer: roundClean(ans),
      displayAnswerLatex: roundClean(ans),
      visualHint: isDiscount
        ? `Taking $${pct}\\%$ off leaves you paying $${100 - pct}\\%$, so just multiply by $${roundClean(mult)}$.`
        : `Adding $${pct}\\%$ means paying $${100 + pct}\\%$ of the original, so multiply by $${roundClean(mult)}$.`,
      walkthroughSteps: [
        `Turn the percentage change into one multiplier: $1 ${isDiscount ? '-' : '+'} ${roundClean(pct / 100)} = ${roundClean(mult)}$.`,
        `Multiply the starting price by the multiplier: $${original} \\times ${roundClean(mult)} = ${roundClean(ans)}$ dollars.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Inverse percentage or stacked percent change
  const mode = randInt(0, 1);
  if (mode === 0) {
    const pct = pick([20, 25, 50]);
    const mult = 1 - pct / 100;
    const original = pick([40, 60, 80, 100, 120, 160, 200]);
    const sale = original * mult;
    return {
      id: makeId('t0-percentages', tier),
      skillId: 't0-percentages',
      tier,
      prompt: `After a $${pct}\\%$ discount, a backpack sells for $${roundClean(sale)}$ dollars. What was its original full price in dollars?`,
      kind: 'number',
      placeholder: 'Enter original price',
      correctAnswer: `${original}`,
      displayAnswerLatex: `${original}`,
      visualHint: `The sale price is $${100 - pct}\\%$ of the original ($\\text{Original} \\times ${roundClean(mult)} = ${roundClean(sale)}$). Undo multiplication by dividing!`,
      walkthroughSteps: [
        `A $${pct}\\%$ discount means the sale price is $${roundClean(mult)}$ times the original price.`,
        `Set up the balance: $${roundClean(mult)} \\times \\text{Original} = ${roundClean(sale)}$.`,
        `Divide both sides by $${roundClean(mult)}$: $\\text{Original} = \\frac{${roundClean(sale)}}{${roundClean(mult)}} = ${original}$ dollars.`,
      ],
      encouragement: enc(),
    };
  }

  const pct = pick([10, 20, 25, 50]);
  const start = 100;
  const afterUp = start * (1 + pct / 100);
  const ans = afterUp * (1 - pct / 100);
  return {
    id: makeId('t0-percentages', tier),
    skillId: 't0-percentages',
    tier,
    prompt: `A stock starts at $${start}$ dollars, rises by $${pct}\\%$ on Monday, and then drops by $${pct}\\%$ on Tuesday. What is its price in dollars after Tuesday?`,
    kind: 'number',
    placeholder: 'Enter final price',
    correctAnswer: roundClean(ans),
    displayAnswerLatex: roundClean(ans),
    visualHint: `Watch out for the symmetry trap! Tuesday's $${pct}\\%$ drop takes a bite out of the NEW, larger price ($${roundClean(afterUp)}$).`,
    walkthroughSteps: [
      `After Monday's $+${pct}\\%$ rise: $${start} \\times ${roundClean(1 + pct / 100)} = ${roundClean(afterUp)}$ dollars.`,
      `After Tuesday's $-${pct}\\%$ drop: $${roundClean(afterUp)} \\times ${roundClean(1 - pct / 100)} = ${roundClean(ans)}$ dollars.`,
      `Notice it ends slightly below $${start}$ because $(1+p)(1-p) = 1 - p^2 < 1$!`,
    ],
    encouragement: enc(),
  };
};

const genT0PrimesMod: SkillGenerator = (tier) => {
  if (tier === 1) {
    const m = pick([5, 6, 7, 12]);
    const q = randInt(2, 5);
    const r = randInt(1, m - 1);
    const n = q * m + r;
    return {
      id: makeId('t0-primes-mod', tier),
      skillId: 't0-primes-mod',
      tier,
      prompt: `On a wrap-around clock of size $${m}$ (numbered $0$ to $${m - 1}$), where do you land after $${n}$ steps? (Find $${n} \\bmod ${m}$.)`,
      promptLatex: `${n} \\bmod ${m}`,
      kind: 'number',
      placeholder: `Integer from 0 to ${m - 1}`,
      correctAnswer: `${r}`,
      displayAnswerLatex: `${r}`,
      visualHint: `Discard all full laps of $${m}$ inside $${n}$ and keep only the leftover remainder.`,
      walkthroughSteps: [
        `Count full laps of $${m}$ inside $${n}$: $${q} \\times ${m} = ${q * m}$.`,
        `Subtract the full laps to find the remainder: $${n} - ${q * m} = ${r}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const g = pick([3, 4, 5, 6, 7, 8]);
    const coprimePairs: [number, number][] = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [4, 5],
      [3, 7],
      [5, 6],
    ];
    const [p, q] = pick(coprimePairs);
    const a = g * p;
    const b = g * q;
    return {
      id: makeId('t0-primes-mod', tier),
      skillId: 't0-primes-mod',
      tier,
      prompt: `What is the greatest common divisor $\\gcd(${a}, ${b})$?`,
      promptLatex: `\\gcd(${a}, ${b})`,
      kind: 'number',
      placeholder: 'Enter a positive integer',
      correctAnswer: `${g}`,
      displayAnswerLatex: `${g}`,
      visualHint: `Look for the largest shared building-block factor that divides both $${a}$ and $${b}$ cleanly with no remainder.`,
      walkthroughSteps: [
        `Factor out shared pieces: $${a} = ${g} \\times ${p}$ and $${b} = ${g} \\times ${q}$.`,
        `Since $${p}$ and $${q}$ share no common factor greater than $1$, the greatest common divisor is $${g}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Calendar / modular jump
  const startDay = randInt(0, 6);
  const jump = randInt(23, 85);
  const ans = (startDay + jump) % 7;
  const rem = jump % 7;
  return {
    id: makeId('t0-primes-mod', tier),
    skillId: 't0-primes-mod',
    tier,
    prompt: `Days of a 7-day cycle are numbered $0$ through $6$. If today is Day $${startDay}$, what day number will it be $${jump}$ days from now?`,
    promptLatex: `(${startDay} + ${jump}) \\bmod 7`,
    kind: 'number',
    placeholder: 'Integer from 0 to 6',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Every full week of $7$ days brings you right back to Day $${startDay}$ — so reduce $${jump}$ modulo $7$ first!`,
    walkthroughSteps: [
      `Find the extra days beyond full weeks: $${jump} = ${Math.floor(jump / 7)} \\times 7 + ${rem}$, so $${jump} \\equiv ${rem} \\pmod{7}$.`,
      `Advance $${rem}$ days from Day $${startDay}$: $${startDay} + ${rem} = ${startDay + rem}$.`,
      `Wrap around modulo $7$: $${startDay + rem} \\bmod 7 = ${ans}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 1: Algebraic Thinking & Symbolic Power
// ---------------------------------------------------------------------------

const genT1Variables: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(2, 6);
    const b = randInt(-7, 9) || 3;
    const x = randInt(1, 6);
    const ans = a * x + b;
    return {
      id: makeId('t1-variables', tier),
      skillId: 't1-variables',
      tier,
      prompt: `Dial the slider $x$ to $${x}$. What does the expression $${fmtLinearExpr(a, b)}$ output?`,
      promptLatex: `${fmtLinearExpr(a, b)} \\quad \\text{at } x = ${x}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Replace $x$ with $${x}$, multiply by $${a}$ first, and then shift by $${b}$.`,
      walkthroughSteps: [
        `Substitute $x = ${x}$ into $${fmtLinearExpr(a, b)}$: $${a}(${x}) ${fmtSigned(b)}$.`,
        `Multiply first: $${a * x} ${fmtSigned(b)} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(2, 5);
    const b = randInt(-4, 6) || 2;
    const c = randInt(1, 8);
    const x = randInt(-3, 5);
    const ans = a * (x + b) - c;
    return {
      id: makeId('t1-variables', tier),
      skillId: 't1-variables',
      tier,
      prompt: `Evaluate the expression when $x = ${x}$:`,
      promptLatex: `${a}(x ${fmtSigned(b)}) - ${c}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Compute the value inside the parentheses $(x ${fmtSigned(b)})$ first, then scale by $${a}$ and subtract $${c}$.`,
      walkthroughSteps: [
        `Evaluate inside the parentheses: $${x} ${fmtSigned(b)} = ${x + b}$.`,
        `Multiply by $${a}$: $${a} \\times (${x + b}) = ${a * (x + b)}$.`,
        `Subtract $${c}$: $${a * (x + b)} - ${c} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Expand & combine like terms -> find coefficient
  const a = randInt(2, 5);
  const b = randInt(2, 4);
  const c = randInt(-5, 5) || 2;
  const d = randInt(-6, 6) || -3;
  const coeffX = a * b + d;
  const constTerm = a * c;
  return {
    id: makeId('t1-variables', tier),
    skillId: 't1-variables',
    tier,
    prompt: `When you expand and combine like terms in $${a}(${b}x ${fmtSigned(c)}) ${fmtSigned(d)}x$, you get $Px + Q$. What is the coefficient $P$?`,
    promptLatex: `${a}(${b}x ${fmtSigned(c)}) ${fmtSigned(d)}x = Px + Q`,
    kind: 'number',
    placeholder: 'Enter the coefficient P',
    correctAnswer: `${coeffX}`,
    displayAnswerLatex: `${coeffX}`,
    visualHint: `Distribute $${a}$ across both terms inside the parentheses, then group only the $x$-terms together.`,
    walkthroughSteps: [
      `Distribute $${a}$: $${a} \\cdot ${b}x + ${a}(${c}) = ${a * b}x ${fmtSigned(constTerm)}$.`,
      `Combine the $x$-terms: $${a * b}x ${fmtSigned(d)}x = ${coeffX}x$.`,
      `So the simplified form is $${fmtLinearExpr(coeffX, constTerm)}$, making $P = ${coeffX}$.`,
    ],
    encouragement: enc(),
  };
};

const genT1LinearEq: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(2, 6);
    const x = randInt(-4, 8);
    const b = randInt(-9, 9) || 3;
    const c = a * x + b;
    return {
      id: makeId('t1-linear-eq', tier),
      skillId: 't1-linear-eq',
      tier,
      prompt: `Keep the scale balanced to solve for $x$:`,
      promptLatex: `${fmtLinearExpr(a, b)} = ${c}`,
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: `${x}`,
      displayAnswerLatex: `${x}`,
      visualHint: `Peel off the constant term $${fmtSigned(b)}$ from both sides first, then divide both sides equally by $${a}$.`,
      walkthroughSteps: [
        `Undo $${fmtSigned(b)}$ on both sides: $${a}x = ${c} ${fmtSigned(-b)} = ${c - b}$.`,
        `Divide both sides by $${a}$: $x = \\frac{${c - b}}{${a}} = ${x}$.`,
        `Quick check: $${a}(${x}) ${fmtSigned(b)} = ${c}$. Balanced!`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const rightA = randInt(1, 4);
    const diffA = randInt(2, 5);
    const leftA = rightA + diffA;
    const x = randInt(-5, 7);
    const leftB = randInt(-8, 8) || 4;
    const rightB = leftA * x + leftB - rightA * x;
    return {
      id: makeId('t1-linear-eq', tier),
      skillId: 't1-linear-eq',
      tier,
      prompt: `Solve for $x$ by gathering the $x$-terms onto one pan of the balance:`,
      promptLatex: `${fmtLinearExpr(leftA, leftB)} = ${fmtLinearExpr(rightA, rightB)}`,
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: `${x}`,
      displayAnswerLatex: `${x}`,
      visualHint: `Remove $${fmtLinearTerm(rightA)}$ from both sides first so all the $x$'s live on the left.`,
      walkthroughSteps: [
        `Subtract $${fmtLinearTerm(rightA)}$ from both sides: $${fmtLinearExpr(diffA, leftB)} = ${rightB}$.`,
        `Undo $${fmtSigned(leftB)}$ on both sides: $${diffA}x = ${rightB - leftB}$.`,
        `Divide both sides by $${diffA}$: $x = ${x}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Parentheses & negatives
  const a = randInt(2, 5);
  const h = randInt(-4, 5) || 2;
  const c = randInt(1, a - 1);
  const x = randInt(-5, 6);
  const d = a * (x - h) - c * x;
  const diff = a - c;
  const rhs = d + a * h;
  return {
    id: makeId('t1-linear-eq', tier),
    skillId: 't1-linear-eq',
    tier,
    prompt: `Unpack the parentheses cleanly and solve for $x$:`,
    promptLatex: `${a}(x ${fmtSigned(-h)}) = ${fmtLinearExpr(c, d)}`,
    kind: 'number',
    placeholder: 'x = ?',
    correctAnswer: `${x}`,
    displayAnswerLatex: `${x}`,
    visualHint: `Distribute $${a}$ on the left side first, then collect $x$'s on the left and constants on the right.`,
    walkthroughSteps: [
      `Distribute $${a}$: $${fmtLinearExpr(a, -a * h)} = ${fmtLinearExpr(c, d)}$.`,
      `Subtract $${fmtLinearTerm(c)}$ from both sides: $${fmtLinearExpr(diff, -a * h)} = ${d}$.`,
      `Add $${a * h}$ to both sides: $${fmtLinearTerm(diff)} = ${rhs}$, so $x = \\frac{${rhs}}{${diff}} = ${x}$.`,
    ],
    encouragement: enc(),
  };
};

const genT1Exponents: SkillGenerator = (tier) => {
  if (tier === 1) {
    const base = pick([2, 3, 4, 5]);
    const exp = pick([0, 2, 3]);
    const ans = Math.pow(base, exp);
    return {
      id: makeId('t1-exponents', tier),
      skillId: 't1-exponents',
      tier,
      prompt: `Evaluate this power by counting scaling steps starting from $1$:`,
      promptLatex: `${base}^{${exp}}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint:
        exp === 0
          ? `Zero scaling steps from $1$ leaves you right at $1$!`
          : `Start at $1$ and multiply by $${base}$ exactly $${exp}$ times.`,
      walkthroughSteps:
        exp === 0
          ? [
              `Any nonzero base to the $0$ power takes $0$ scaling steps from $1$.`,
              `Therefore $${base}^0 = 1$.`,
            ]
          : [
              `Multiply $${base}$ by itself $${exp}$ times.`,
              `$${base}^{${exp}} = ${ans}$.`,
            ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const base = pick([2, 3, 5]);
      const exp = pick([1, 2, 3]);
      const den = Math.pow(base, exp);
      const ans = `1/${den}`;
      return {
        id: makeId('t1-exponents', tier),
        skillId: 't1-exponents',
        tier,
        prompt: `Write this negative-exponent power as an exact fraction (e.g. \`1/8\`):`,
        promptLatex: `${base}^{-${exp}}`,
        kind: 'fraction',
        placeholder: 'e.g. 1/8',
        correctAnswer: ans,
        displayAnswerLatex: `\\frac{1}{${den}}`,
        visualHint: `A negative exponent does NOT make the number negative — it takes $${exp}$ dividing steps from $1$!`,
        walkthroughSteps: [
          `Use the negative exponent rule: $b^{-n} = \\frac{1}{b^n}$.`,
          `Compute $${base}^{${exp}} = ${den}$.`,
          `Therefore $${base}^{-${exp}} = \\frac{1}{${den}}$.`,
        ],
        encouragement: enc(),
      };
    }

    const base = pick([2, 3, 5, 7]);
    const m = randInt(3, 8);
    const n = randInt(2, 6);
    const ans = m + n;
    return {
      id: makeId('t1-exponents', tier),
      skillId: 't1-exponents',
      tier,
      prompt: `If $${base}^{${m}} \\cdot ${base}^{${n}} = ${base}^k$, what is the exponent $k$?`,
      promptLatex: `${base}^{${m}} \\cdot ${base}^{${n}} = ${base}^k`,
      kind: 'number',
      placeholder: 'k = ?',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Multiplying powers with the same base simply stacks their scaling steps together!`,
      walkthroughSteps: [
        `Since the bases match ($${base}$), add the exponents: $b^m \\cdot b^n = b^{m+n}$.`,
        `$k = ${m} + ${n} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Power of a power + quotient rule
  const base = pick([2, 3, 5]);
  const p = randInt(2, 4);
  const q = randInt(2, 3);
  const r = randInt(2, p * q - 1);
  const exp = p * q - r;
  return {
    id: makeId('t1-exponents', tier),
    skillId: 't1-exponents',
    tier,
    prompt: `Simplify $\\frac{(${base}^{${p}})^{${q}}}{${base}^{${r}}}$ into a single power $${base}^k$. What is $k$?`,
    promptLatex: `\\frac{(${base}^{${p}})^{${q}}}{${base}^{${r}}} = ${base}^k`,
    kind: 'number',
    placeholder: 'k = ?',
    correctAnswer: `${exp}`,
    displayAnswerLatex: `${exp}`,
    visualHint: `Raising a power to a power multiplies exponents ($(b^p)^q = b^{pq}$), and dividing subtracts the bottom exponent.`,
    walkthroughSteps: [
      `Simplify the numerator: $(${base}^{${p}})^{${q}} = ${base}^{${p} \\times ${q}} = ${base}^{${p * q}}$.`,
      `Subtract the denominator's exponent: $k = ${p * q} - ${r} = ${exp}$.`,
    ],
    encouragement: enc(),
  };
};

const genT1RootsSci: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(2, 11);
    const b = randInt(2, 9);
    const ans = a + b;
    return {
      id: makeId('t1-roots-sci', tier),
      skillId: 't1-roots-sci',
      tier,
      prompt: `Evaluate the sum of two square roots:`,
      promptLatex: `\\sqrt{${a * a}} + \\sqrt{${b * b}}`,
      kind: 'number',
      placeholder: 'Enter a whole number',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Find each square's side length separately before adding them together.`,
      walkthroughSteps: [
        `$\\sqrt{${a * a}} = ${a}$ because $${a}^2 = ${a * a}$, and $\\sqrt{${b * b}} = ${b}$ because $${b}^2 = ${b * b}$.`,
        `Add the two side lengths: $${a} + ${b} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const a = pick([2, 3, 4]);
      const b = pick([2, 3]);
      // Ensure a * b < 10 for clean scientific notation
      const prod = a * b <= 9 ? a * b : 6;
      const aa = a * b <= 9 ? a : 2;
      const bb = a * b <= 9 ? b : 3;
      const p = randInt(2, 7);
      const q = randInt(2, 6);
      const exp = p + q;
      return {
        id: makeId('t1-roots-sci', tier),
        skillId: 't1-roots-sci',
        tier,
        prompt: `When you multiply $(${aa} \\times 10^{${p}}) \\cdot (${bb} \\times 10^{${q}})$ in scientific notation as $${prod} \\times 10^k$, what is the exponent $k$?`,
        promptLatex: `(${aa} \\times 10^{${p}})(${bb} \\times 10^{${q}}) = ${prod} \\times 10^k`,
        kind: 'number',
        placeholder: 'k = ?',
        correctAnswer: `${exp}`,
        displayAnswerLatex: `${exp}`,
        visualHint: `Multiply the front shapes ($${aa} \\times ${bb} = ${prod}$) and add the zoom-level powers of $10$!`,
        walkthroughSteps: [
          `Multiply the front numbers: $${aa} \\times ${bb} = ${prod}$ (still neatly between $1$ and $10$).`,
          `Add the powers of $10$: $10^{${p}} \\cdot 10^{${q}} = 10^{${p} + ${q}} = 10^{${exp}}$.`,
          `So $k = ${exp}$.`,
        ],
        encouragement: enc(),
      };
    }

    const low = randInt(3, 9);
    const n = low * low + randInt(2, 2 * low - 1);
    return {
      id: makeId('t1-roots-sci', tier),
      skillId: 't1-roots-sci',
      tier,
      prompt: `Between which two consecutive whole numbers does $\\sqrt{${n}}$ live? Enter the LOWER whole number.`,
      promptLatex: `\\lfloor \\sqrt{${n}} \\rfloor`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${low}`,
      displayAnswerLatex: `${low}`,
      visualHint: `Compare $${n}$ against nearby perfect squares like $${low}^2 = ${low * low}$ and $${low + 1}^2 = ${(low + 1) * (low + 1)}$.`,
      walkthroughSteps: [
        `Check surrounding squares: $${low}^2 = ${low * low}$ and $${low + 1}^2 = ${(low + 1) * (low + 1)}$.`,
        `Since $${low * low} < ${n} < ${(low + 1) * (low + 1)}$, $\\sqrt{${n}}$ sits cleanly between $${low}$ and $${low + 1}$.`,
        `The lower whole number is $${low}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Simplify radical sqrt(k^2 * p) = k * sqrt(p)
  const k = randInt(2, 6);
  const p = pick([2, 3, 5, 7]);
  const inside = k * k * p;
  return {
    id: makeId('t1-roots-sci', tier),
    skillId: 't1-roots-sci',
    tier,
    prompt: `Simplify $\\sqrt{${inside}}$ into the form $k\\sqrt{${p}}$. What is the whole number $k$?`,
    promptLatex: `\\sqrt{${inside}} = k\\sqrt{${p}}`,
    kind: 'number',
    placeholder: 'k = ?',
    correctAnswer: `${k}`,
    displayAnswerLatex: `${k}`,
    visualHint: `Divide $${inside}$ by $${p}$ to reveal the perfect square hiding inside!`,
    walkthroughSteps: [
      `Factor out the perfect square: $${inside} = ${k * k} \\times ${p}$.`,
      `Split the root over multiplication: $\\sqrt{${inside}} = \\sqrt{${k * k}} \\cdot \\sqrt{${p}} = ${k}\\sqrt{${p}}$.`,
      `Therefore $k = ${k}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 2: Functions, Graphs & The Language of Change
// ---------------------------------------------------------------------------

const genT2Slopes: SkillGenerator = (tier) => {
  if (tier === 1) {
    const x1 = randInt(-3, 3);
    const dx = randInt(1, 5);
    const m = randInt(-4, 5) || 2;
    const y1 = randInt(-5, 5);
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    return {
      id: makeId('t2-slopes', tier),
      skillId: 't2-slopes',
      tier,
      prompt: `Find the slope $m$ of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
      promptLatex: `m = \\frac{y_2 - y_1}{x_2 - x_1}`,
      kind: 'number',
      placeholder: 'Enter the slope m',
      correctAnswer: `${m}`,
      displayAnswerLatex: `${m}`,
      visualHint: `Compute how much $y$ rises ($${y2} - (${y1})$) and divide by how far $x$ runs ($${x2} - (${x1})$).`,
      walkthroughSteps: [
        `Rise: $\\Delta y = ${y2} - (${y1}) = ${y2 - y1}$.`,
        `Run: $\\Delta x = ${x2} - (${x1}) = ${dx}$.`,
        `Slope: $m = \\frac{${y2 - y1}}{${dx}} = ${m}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const m = randInt(-4, 4) || 3;
    const b = randInt(-8, 8);
    const x1 = randInt(1, 5);
    const y1 = m * x1 + b;
    return {
      id: makeId('t2-slopes', tier),
      skillId: 't2-slopes',
      tier,
      prompt: `A line with slope $m = ${m}$ passes through the point $(${x1}, ${y1})$. What is its $y$-intercept $b$ in $y = mx + b$?`,
      promptLatex: `y = ${m}x + b \\quad \\text{through } (${x1}, ${y1})`,
      kind: 'number',
      placeholder: 'b = ?',
      correctAnswer: `${b}`,
      displayAnswerLatex: `${b}`,
      visualHint: `Walk backward $${x1}$ steps to reach $x = 0$, or plug $(${x1}, ${y1})$ directly into $y = ${m}x + b$ and solve for $b$.`,
      walkthroughSteps: [
        `Plug $x = ${x1}$ and $y = ${y1}$ into $y = ${m}x + b$: $${y1} = ${m}(${x1}) + b$.`,
        `Simplify: $${y1} = ${m * x1} + b$.`,
        `Subtract $${m * x1}$ from both sides: $b = ${b}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Perpendicular slope (exact negative reciprocal)
  const pairs: [number, number][] = [
    [2, 3],
    [3, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [-2, 3],
    [-3, 4],
    [-4, 3],
  ];
  const [p, q] = pick(pairs);
  const ans = formatFraction(-q, p);
  return {
    id: makeId('t2-slopes', tier),
    skillId: 't2-slopes',
    tier,
    prompt: `A line has slope $m_1 = ${fracLatex(p, q)}$. What is the slope $m_2$ of a line perpendicular ($90^\\circ$) to it?`,
    promptLatex: `m_1 \\cdot m_2 = -1`,
    kind: 'fraction',
    placeholder: 'e.g. -3/2',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(-q, p),
    visualHint: `Rotating a slope by $90^\\circ$ swaps rise and run and flips the sign: take the negative reciprocal!`,
    walkthroughSteps: [
      `Perpendicular slopes multiply to $-1$, so $m_2 = -\\frac{1}{m_1}$.`,
      `Flip the fraction $${fracLatex(p, q)}$ and reverse its sign to get $${fracLatex(-q, p)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT2Systems: SkillGenerator = (tier) => {
  if (tier === 1) {
    const xStar = randInt(-3, 5);
    const m1 = randInt(1, 3);
    const m2 = -randInt(1, 3);
    const yStar = randInt(-4, 6);
    const b1 = yStar - m1 * xStar;
    const b2 = yStar - m2 * xStar;
    return {
      id: makeId('t2-systems', tier),
      skillId: 't2-systems',
      tier,
      prompt: `Find the $x$-coordinate where these two lines intersect:`,
      promptLatex: `\\begin{cases} y = ${fmtLinearExpr(m1, b1)} \\\\ y = ${fmtLinearExpr(m2, b2)} \\end{cases}`,
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: `${xStar}`,
      displayAnswerLatex: `${xStar}`,
      visualHint: `At the crossroads point, both lines share the exact same $y$-height — so set their right-hand sides equal!`,
      walkthroughSteps: [
        `Set the two $y$-expressions equal: $${fmtLinearExpr(m1, b1)} = ${fmtLinearExpr(m2, b2)}$.`,
        `Gather $x$-terms on the left: $${m1 - m2}x = ${b2 - b1}$.`,
        `Divide by $${m1 - m2}$: $x = ${xStar}$ (and plugging back gives $y = ${yStar}$).`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const xStar = randInt(1, 9);
    const yStar = randInt(-4, 7);
    const sum = xStar + yStar;
    const diff = xStar - yStar;
    return {
      id: makeId('t2-systems', tier),
      skillId: 't2-systems',
      tier,
      prompt: `Use elimination (add the two equations together!) to find $x$:`,
      promptLatex: `\\begin{cases} x + y = ${sum} \\\\ x - y = ${diff} \\end{cases}`,
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: `${xStar}`,
      displayAnswerLatex: `${xStar}`,
      visualHint: `Notice $+y$ and $-y$ cancel cleanly to $0$ the instant you add the two equations vertically!`,
      walkthroughSteps: [
        `Add the two equations: $(x + y) + (x - y) = ${sum} + (${diff})$.`,
        `The $y$'s vanish, leaving $2x = ${sum + diff}$.`,
        `Divide by $2$: $x = ${xStar}$ (and $y = ${yStar}$).`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: General 2x2 elimination with coefficients
  const xStar = randInt(-3, 5);
  const yStar = randInt(-3, 5);
  const a1 = randInt(2, 4);
  const b1 = randInt(1, 3);
  const a2 = randInt(1, 3);
  const b2 = -b1; // clean elimination when adding!
  const c1 = a1 * xStar + b1 * yStar;
  const c2 = a2 * xStar + b2 * yStar;
  const total = xStar + yStar;
  return {
    id: makeId('t2-systems', tier),
    skillId: 't2-systems',
    tier,
    prompt: `Solve the system below for $(x, y)$, then enter the sum $x + y$:`,
    promptLatex: `\\begin{cases} ${a1}x + ${b1 === 1 ? '' : b1}y = ${c1} \\\\ ${a2 === 1 ? '' : a2}x - ${b1 === 1 ? '' : b1}y = ${c2} \\end{cases}`,
    kind: 'number',
    placeholder: 'x + y = ?',
    correctAnswer: `${total}`,
    displayAnswerLatex: `${total}`,
    visualHint: `Add the two equations to eliminate $y$ and find $x$, plug $x$ back in to get $y$, and finally compute $x + y$.`,
    walkthroughSteps: [
      `Add both equations to cancel $y$: $${a1 + a2}x = ${c1 + c2}$, so $x = ${xStar}$.`,
      `Substitute $x = ${xStar}$ into the first equation: $${a1}(${xStar}) + ${b1}y = ${c1} \\implies y = ${yStar}$.`,
      `Finally, $x + y = ${xStar} + (${yStar}) = ${total}$.`,
    ],
    encouragement: enc(),
  };
};

const genT2Quadratics: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = pick([1, 2, -1, -2]);
    const h = randInt(-5, 6) || 3;
    const k = randInt(-6, 7);
    const askH = randInt(0, 1) === 1;
    const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
    const inner = h >= 0 ? `x - ${h}` : `x + ${Math.abs(h)}`;
    const expr = `y = ${aStr}(${inner})^2 ${k === 0 ? '' : fmtSigned(k)}`;
    return {
      id: makeId('t2-quadratics', tier),
      skillId: 't2-quadratics',
      tier,
      prompt: askH
        ? `What is the $x$-coordinate of the vertex (turning point) of this parabola?`
        : `What is the $y$-coordinate of the vertex (${a > 0 ? 'minimum' : 'maximum'} value) of this parabola?`,
      promptLatex: expr,
      kind: 'number',
      placeholder: askH ? 'x-coordinate h' : 'y-coordinate k',
      correctAnswer: `${askH ? h : k}`,
      displayAnswerLatex: `${askH ? h : k}`,
      visualHint: `Ask yourself: what value of $x$ makes the squared piece $(${inner})^2$ vanish to $0$? That gives $(h, k) = (${h}, ${k})$!`,
      walkthroughSteps: [
        `Compare with vertex form $y = a(x - h)^2 + k$.`,
        `Setting $${inner} = 0$ gives $h = ${h}$, and at $x = ${h}$ the output is $y = ${k}$.`,
        `So the vertex is $(${h}, ${k})$, and the requested coordinate is $${askH ? h : k}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const r1 = randInt(-5, 3);
    const r2 = r1 + randInt(2, 6);
    const b = -(r1 + r2);
    const c = r1 * r2;
    const bPart = b === 0 ? '' : b > 0 ? `+ ${b === 1 ? '' : b}x` : `- ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
    const cPart = c === 0 ? '' : fmtSigned(c);
    const fmtRootFactor = (r: number) => (r === 0 ? 'x' : `(x ${fmtSigned(-r)})`);
    return {
      id: makeId('t2-quadratics', tier),
      skillId: 't2-quadratics',
      tier,
      prompt: `Find the LARGER real root (solution) of the quadratic equation:`,
      promptLatex: `x^2 ${bPart} ${cPart} = 0`,
      kind: 'number',
      placeholder: 'Enter the larger root',
      correctAnswer: `${r2}`,
      displayAnswerLatex: `${r2}`,
      visualHint: `Look for two numbers that multiply to $${c}$ and add to $${b}$, then flip their signs to read the roots!`,
      walkthroughSteps: [
        `Factor the quadratic: $${fmtRootFactor(r1)}${fmtRootFactor(r2)} = 0$.`,
        `The two roots are $x = ${r1}$ and $x = ${r2}$.`,
        `The larger root is $${r2}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Discriminant -> how many real roots? (choice)
  const scenario = pick(['two', 'one', 'zero'] as const);
  let a = 1;
  let b = 0;
  let c = 0;
  if (scenario === 'two') {
    a = pick([1, 2]);
    b = pick([5, 6, 7]);
    c = pick([1, 2, -2]);
  } else if (scenario === 'one') {
    a = 1;
    const h = randInt(2, 5);
    b = 2 * h;
    c = h * h;
  } else {
    a = pick([1, 2]);
    b = pick([1, 2, 3]);
    c = pick([4, 5, 6]);
  }
  const disc = b * b - 4 * a * c;
  const correctVal = scenario === 'two' ? '2' : scenario === 'one' ? '1' : '0';
  const choices = buildChoices(
    { label: `${correctVal} real ${correctVal === '1' ? 'root' : 'roots'}`, value: correctVal },
    [
      { label: '0 real roots', value: '0' },
      { label: '1 real root', value: '1' },
      { label: '2 real roots', value: '2' },
      { label: 'Infinitely many roots', value: 'inf' },
    ]
  );

  return {
    id: makeId('t2-quadratics', tier),
    skillId: 't2-quadratics',
    tier,
    prompt: `Use the discriminant $\\Delta = b^2 - 4ac$ to determine how many real roots this quadratic has:`,
    promptLatex: `${a === 1 ? '' : a}x^2 + ${b}x ${fmtSigned(c)} = 0`,
    kind: 'choice',
    choices,
    correctAnswer: correctVal,
    displayAnswerLatex: `${correctVal}`,
    visualHint: `Compute $b^2 - 4ac$: positive means $2$ crossings, zero means the vertex kisses the axis ($1$ root), negative means it never touches the axis ($0$ real roots).`,
    walkthroughSteps: [
      `Identify $a = ${a}$, $b = ${b}$, and $c = ${c}$.`,
      `Compute the discriminant: $\\Delta = (${b})^2 - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${disc}$.`,
      `Since $\\Delta ${disc > 0 ? '> 0' : disc === 0 ? '= 0' : '< 0'}$, there ${correctVal === '1' ? 'is 1 real root' : `are ${correctVal} real roots`}.`,
    ],
    encouragement: enc(),
  };
};

const genT2ExpLogs: SkillGenerator = (tier) => {
  if (tier === 1) {
    const base = pick([2, 3, 5, 10]);
    const exp = base === 10 ? randInt(1, 5) : base === 2 ? randInt(1, 6) : randInt(1, 4);
    const val = Math.pow(base, exp);
    return {
      id: makeId('t2-exp-logs', tier),
      skillId: 't2-exp-logs',
      tier,
      prompt: `Translate the logarithm into plain English ("$${base}$ to WHAT power gives $${val}$?") and find its value:`,
      promptLatex: `\\log_{${base}}(${val})`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${exp}`,
      displayAnswerLatex: `${exp}`,
      visualHint: `Count how many times you multiply $${base}$ by itself to reach $${val}$.`,
      walkthroughSteps: [
        `Ask: "$${base}^? = ${val}$"`,
        `Since $${base}^{${exp}} = ${val}$, we have $\\log_{${base}}(${val}) = ${exp}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const base = pick([2, 3, 5, 10]);
      const k = base === 2 ? randInt(1, 4) : randInt(1, 3);
      const den = Math.pow(base, k);
      return {
        id: makeId('t2-exp-logs', tier),
        skillId: 't2-exp-logs',
        tier,
        prompt: `Evaluate the logarithm of a unit fraction:`,
        promptLatex: `\\log_{${base}}\\left(\\frac{1}{${den}}\\right)`,
        kind: 'number',
        placeholder: 'Enter a negative integer',
        correctAnswer: `${-k}`,
        displayAnswerLatex: `${-k}`,
        visualHint: `Remember that negative exponents produce fractions: $${base}^{-k} = \\frac{1}{${base}^k}$.`,
        walkthroughSteps: [
          `Notice that $\\frac{1}{${den}} = \\frac{1}{${base}^{${k}}} = ${base}^{-${k}}$.`,
          `Therefore the exponent that turns $${base}$ into $\\frac{1}{${den}}$ is $-${k}$.`,
        ],
        encouragement: enc(),
      };
    }

    const p0 = pick([5, 10, 20, 50]);
    const t = randInt(2, 5);
    const ans = p0 * Math.pow(2, t);
    return {
      id: makeId('t2-exp-logs', tier),
      skillId: 't2-exp-logs',
      tier,
      prompt: `A glowing bacteria colony starts with $${p0}$ cells and doubles every hour: $P(t) = ${p0} \\cdot 2^t$. How many cells are there after $t = ${t}$ hours?`,
      promptLatex: `P(${t}) = ${p0} \\cdot 2^{${t}}`,
      kind: 'number',
      placeholder: 'Enter total cells',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Double $${p0}$ repeatedly — $${t}$ doublings means multiplying by $2^{${t}} = ${Math.pow(2, t)}$.`,
      walkthroughSteps: [
        `Evaluate the exponential factor: $2^{${t}} = ${Math.pow(2, t)}$.`,
        `Multiply by the starting count: $${p0} \\times ${Math.pow(2, t)} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Log product law
  const base = pick([2, 3, 10]);
  const e1 = randInt(1, 3);
  const e2 = randInt(1, 3);
  const v1 = Math.pow(base, e1);
  const v2 = Math.pow(base, e2);
  // Make it interesting by splitting a factor when possible: e.g. log_2(12) + log_2(4/3)? Keep integers!
  // Better: solve log_b(a*x + c) = k
  const x = randInt(2, 6);
  const a = randInt(2, 4);
  const k = base === 2 ? randInt(3, 5) : 2;
  const target = Math.pow(base, k);
  const c = target - a * x;
  if (randInt(0, 1) === 0) {
    return {
      id: makeId('t2-exp-logs', tier),
      skillId: 't2-exp-logs',
      tier,
      prompt: `Solve the logarithmic equation for $x$:`,
      promptLatex: `\\log_{${base}}(${fmtLinearExpr(a, c)}) = ${k}`,
      kind: 'number',
      placeholder: 'x = ?',
      correctAnswer: `${x}`,
      displayAnswerLatex: `${x}`,
      visualHint: `Rewrite $\\log_{${base}}(\\text{inside}) = ${k}$ in exponential form: $\\text{inside} = ${base}^{${k}}$.`,
      walkthroughSteps: [
        `Convert from log form to exponential form: $${fmtLinearExpr(a, c)} = ${base}^{${k}} = ${target}$.`,
        `Isolate $${a}x$: $${a}x = ${target - c}$.`,
        `Divide by $${a}$: $x = ${x}$.`,
      ],
      encouragement: enc(),
    };
  }

  return {
    id: makeId('t2-exp-logs', tier),
    skillId: 't2-exp-logs',
    tier,
    prompt: `Use the log product rule $\\log_b(A) + \\log_b(B) = \\log_b(AB)$ to evaluate:`,
    promptLatex: `\\log_{${base}}(${v1}) + \\log_{${base}}(${v2})`,
    kind: 'number',
    placeholder: 'Enter an integer',
    correctAnswer: `${e1 + e2}`,
    displayAnswerLatex: `${e1 + e2}`,
    visualHint: `Evaluate each exponent separately ($${e1}$ and $${e2}$) — or multiply inside to get $${base}^{${e1 + e2}}$!`,
    walkthroughSteps: [
      `Combine into one log: $\\log_{${base}}(${v1} \\times ${v2}) = \\log_{${base}}(${v1 * v2})$.`,
      `Notice $${v1 * v2} = ${base}^{${e1 + e2}}$, so the result is $${e1 + e2}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 3: Visual Geometry & Spatial Reasoning
// ---------------------------------------------------------------------------

const genT3Angles: SkillGenerator = (tier) => {
  if (tier === 1) {
    const isComp = randInt(0, 1) === 1;
    const total = isComp ? 90 : 180;
    const given = isComp ? randInt(12, 78) : randInt(25, 155);
    const ans = total - given;
    return {
      id: makeId('t3-angles', tier),
      skillId: 't3-angles',
      tier,
      prompt: `Two angles are ${isComp ? 'complementary (forming a $90^\\circ$ corner)' : 'supplementary (forming a $180^\\circ$ straight line)'}. If one angle is $${given}^\\circ$, what is the other angle in degrees?`,
      promptLatex: `${given}^\\circ + \\theta = ${total}^\\circ`,
      kind: 'number',
      placeholder: 'Degrees',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}^\\circ`,
      visualHint: isComp
        ? `Complementary = Corner ($90^\\circ$). Subtract $${given}^\\circ$ from $90^\\circ$.`
        : `Supplementary = Straight line ($180^\\circ$). Subtract $${given}^\\circ$ from $180^\\circ$.`,
      walkthroughSteps: [
        `${isComp ? 'Complementary' : 'Supplementary'} angles always sum to $${total}^\\circ$.`,
        `Subtract: $\\theta = ${total}^\\circ - ${given}^\\circ = ${ans}^\\circ$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(28, 75);
    const b = randInt(28, 75);
    const c = 180 - a - b;
    return {
      id: makeId('t3-angles', tier),
      skillId: 't3-angles',
      tier,
      prompt: `Two interior angles of a triangle measure $${a}^\\circ$ and $${b}^\\circ$. What is the third interior angle in degrees?`,
      promptLatex: `${a}^\\circ + ${b}^\\circ + \\gamma = 180^\\circ`,
      kind: 'number',
      placeholder: 'Degrees',
      correctAnswer: `${c}`,
      displayAnswerLatex: `${c}^\\circ`,
      visualHint: `Every flat triangle's three corners always add up to half a full turn ($180^\\circ$).`,
      walkthroughSteps: [
        `Add the two known angles: $${a}^\\circ + ${b}^\\circ = ${a + b}^\\circ$.`,
        `Subtract from $180^\\circ$: $\\gamma = 180^\\circ - ${a + b}^\\circ = ${c}^\\circ$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Algebraic supplementary angles along parallel transversal
  const x = randInt(12, 32);
  const k1 = pick([2, 3]);
  const k2 = pick([1, 2]);
  const b1 = randInt(5, 25);
  const b2 = 180 - (k1 + k2) * x - b1;
  return {
    id: makeId('t3-angles', tier),
    skillId: 't3-angles',
    tier,
    prompt: `A straight transversal cuts two parallel lines, creating two co-interior angles measuring $(${fmtLinearExpr(k1, b1)})^\\circ$ and $(${fmtLinearExpr(k2, b2)})^\\circ$, which sum to $180^\\circ$. Find $x$.`,
    promptLatex: `(${fmtLinearExpr(k1, b1)}) + (${fmtLinearExpr(k2, b2)}) = 180`,
    kind: 'number',
    placeholder: 'x = ?',
    correctAnswer: `${x}`,
    displayAnswerLatex: `${x}`,
    visualHint: `Co-interior angles between parallel rails form a supplementary pair ($180^\\circ$). Combine the $x$'s and constants first!`,
    walkthroughSteps: [
      `Combine like terms: $${k1 + k2}x ${fmtSigned(b1 + b2)} = 180$.`,
      `Isolate the $x$-term: $${k1 + k2}x = ${180 - (b1 + b2)}$.`,
      `Divide by $${k1 + k2}$: $x = ${x}$.`,
    ],
    encouragement: enc(),
  };
};

const genT3Pythagoras: SkillGenerator = (tier) => {
  const [a, b, c] = pick(PYTHAGOREAN_TRIPLES);

  if (tier === 1) {
    return {
      id: makeId('t3-pythagoras', tier),
      skillId: 't3-pythagoras',
      tier,
      prompt: `A right triangle has legs of length $${a}$ and $${b}$. What is the length of its hypotenuse $c$?`,
      promptLatex: `${a}^2 + ${b}^2 = c^2`,
      kind: 'number',
      placeholder: 'c = ?',
      correctAnswer: `${c}`,
      displayAnswerLatex: `${c}`,
      visualHint: `Add the areas of the two leg squares ($${a}^2 + ${b}^2$), then take the square root to get the hypotenuse length.`,
      walkthroughSteps: [
        `Compute the sum of squares: $${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`,
        `Take the positive square root: $c = \\sqrt{${c * c}} = ${c}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    return {
      id: makeId('t3-pythagoras', tier),
      skillId: 't3-pythagoras',
      tier,
      prompt: `A right triangle has hypotenuse $${c}$ and one leg of length $${a}$. What is the length of the other leg $b$?`,
      promptLatex: `${a}^2 + b^2 = ${c}^2`,
      kind: 'number',
      placeholder: 'b = ?',
      correctAnswer: `${b}`,
      displayAnswerLatex: `${b}`,
      visualHint: `Since you already know the largest side (the hypotenuse $${c}$), subtract $${a}^2$ from $${c}^2$ before taking the square root.`,
      walkthroughSteps: [
        `Rearrange Pythagoras: $b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`,
        `Take the square root: $b = \\sqrt{${b * b}} = ${b}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Coordinate distance using a triple
  const x1 = randInt(-4, 4);
  const y1 = randInt(-4, 4);
  const sx = pick([-1, 1]);
  const sy = pick([-1, 1]);
  const x2 = x1 + sx * a;
  const y2 = y1 + sy * b;
  return {
    id: makeId('t3-pythagoras', tier),
    skillId: 't3-pythagoras',
    tier,
    prompt: `Find the exact straight-line distance between $(${x1}, ${y1})$ and $(${x2}, ${y2})$ on the coordinate plane.`,
    promptLatex: `d = \\sqrt{(${x2} - (${x1}))^2 + (${y2} - (${y1}))^2}`,
    kind: 'number',
    placeholder: 'Distance d',
    correctAnswer: `${c}`,
    displayAnswerLatex: `${c}`,
    visualHint: `Measure the horizontal step $|\\Delta x| = ${a}$ and vertical step $|\\Delta y| = ${b}$ — those are the legs of a right triangle!`,
    walkthroughSteps: [
      `Find the horizontal and vertical steps: $\\Delta x = ${sx * a}$ and $\\Delta y = ${sy * b}$.`,
      `Apply Pythagoras: $d = \\sqrt{(${sx * a})^2 + (${sy * b})^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$.`,
    ],
    encouragement: enc(),
  };
};

const genT3Circles: SkillGenerator = (tier) => {
  const angleBank: readonly { deg: number; rad: string; radLatex: string }[] = [
    { deg: 30, rad: 'pi/6', radLatex: '\\frac{\\pi}{6}' },
    { deg: 45, rad: 'pi/4', radLatex: '\\frac{\\pi}{4}' },
    { deg: 60, rad: 'pi/3', radLatex: '\\frac{\\pi}{3}' },
    { deg: 90, rad: 'pi/2', radLatex: '\\frac{\\pi}{2}' },
    { deg: 120, rad: '2pi/3', radLatex: '\\frac{2\\pi}{3}' },
    { deg: 180, rad: 'pi', radLatex: '\\pi' },
    { deg: 270, rad: '3pi/2', radLatex: '\\frac{3\\pi}{2}' },
    { deg: 360, rad: '2pi', radLatex: '2\\pi' },
  ];

  if (tier === 1) {
    const item = pick(angleBank);
    const toDeg = randInt(0, 1) === 1;
    if (toDeg) {
      return {
        id: makeId('t3-circles', tier),
        skillId: 't3-circles',
        tier,
        prompt: `Convert the angle $${item.radLatex}$ radians into degrees:`,
        promptLatex: `${item.radLatex}\\text{ rad} = ?^\\circ`,
        kind: 'number',
        placeholder: 'Degrees',
        correctAnswer: `${item.deg}`,
        displayAnswerLatex: `${item.deg}^\\circ`,
        visualHint: `Remember the golden bridge: $\\pi$ radians is a half-turn ($180^\\circ$). Just swap $\\pi$ for $180^\\circ$!`,
        walkthroughSteps: [
          `Use $\\pi\\text{ rad} = 180^\\circ$ (multiply by $\\frac{180^\\circ}{\\pi}$).`,
          `Replacing $\\pi$ with $180^\\circ$ in $${item.radLatex}$ gives $${item.deg}^\\circ$.`,
        ],
        encouragement: enc(),
      };
    }

    return {
      id: makeId('t3-circles', tier),
      skillId: 't3-circles',
      tier,
      prompt: `Convert $${item.deg}^\\circ$ into radians (you can type expressions like \`pi/3\` or \`2pi/3\`):`,
      promptLatex: `${item.deg}^\\circ = ?\\text{ rad}`,
      kind: 'number',
      placeholder: 'e.g. pi/3',
      correctAnswer: item.rad,
      displayAnswerLatex: item.radLatex,
      visualHint: `Ask what fraction of a half-turn ($180^\\circ$) your angle is, then multiply by $\\pi$!`,
      walkthroughSteps: [
        `Multiply by $\\frac{\\pi}{180^\\circ}$: $\\frac{${item.deg}\\pi}{180}$.`,
        `Reduce the fraction $\\frac{${item.deg}}{180}$ to lowest terms to get $${item.radLatex}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const r = randInt(2, 9);
    const isArea = randInt(0, 1) === 1;
    const coeff = isArea ? r * r : 2 * r;
    return {
      id: makeId('t3-circles', tier),
      skillId: 't3-circles',
      tier,
      prompt: isArea
        ? `A circle has radius $r = ${r}$. Its exact area is $k\\pi$. What is the number $k$?`
        : `A circle has radius $r = ${r}$. Its exact circumference is $k\\pi$. What is the number $k$?`,
      promptLatex: isArea ? `A = \\pi r^2 \\quad (r = ${r})` : `C = 2\\pi r \\quad (r = ${r})`,
      kind: 'number',
      placeholder: 'k = ?',
      correctAnswer: `${coeff}`,
      displayAnswerLatex: `${coeff}`,
      visualHint: isArea
        ? `Area uses the radius SQUARED ($\\pi r^2$), not doubled!`
        : `Circumference is $\\pi$ times the diameter ($2r$).`,
      walkthroughSteps: isArea
        ? [
            `Apply $A = \\pi r^2$ with $r = ${r}$.`,
            `$A = \\pi (${r})^2 = ${coeff}\\pi$, so $k = ${coeff}$.`,
          ]
        : [
            `Apply $C = 2\\pi r$ with $r = ${r}$.`,
            `$C = 2\\pi (${r}) = ${coeff}\\pi$, so $k = ${coeff}$.`,
          ],
      encouragement: enc(),
    };
  }

  // Tier 3: Arc length s = r * theta
  const mult = pick([2, 3, 4]);
  const den = pick([2, 3, 4, 6]);
  const r = den * mult;
  const num = pick([1, 2, 3].filter((n) => gcd(n, den) === 1));
  const arcCoeff = (r * num) / den;
  return {
    id: makeId('t3-circles', tier),
    skillId: 't3-circles',
    tier,
    prompt: `On a circle of radius $r = ${r}$, an angle sweeps $\\theta = ${fracLatex(num, den)}\\pi$ radians. The arc length is $k\\pi$. What is $k$?`,
    promptLatex: `s = r\\theta = ${r} \\cdot ${fracLatex(num, den)}\\pi`,
    kind: 'number',
    placeholder: 'k = ?',
    correctAnswer: `${arcCoeff}`,
    displayAnswerLatex: `${arcCoeff}`,
    visualHint: `In radians, arc length is effortlessly $s = r\\theta$ — literally radius times angle!`,
    walkthroughSteps: [
      `Use the radian arc-length formula $s = r\\theta$.`,
      `Multiply: $s = ${r} \\cdot \\frac{${num}\\pi}{${den}} = ${arcCoeff}\\pi$.`,
      `Therefore $k = ${arcCoeff}$.`,
    ],
    encouragement: enc(),
  };
};

const genT3AreaVol: SkillGenerator = (tier) => {
  if (tier === 1) {
    const base = randInt(4, 14);
    const height = randInt(2, 10) * 2; // even so 1/2*b*h is integer
    const area = (base * height) / 2;
    return {
      id: makeId('t3-area-vol', tier),
      skillId: 't3-area-vol',
      tier,
      prompt: `A triangle has base $${base}$ units and perpendicular height $${height}$ units. What is its area?`,
      promptLatex: `A = \\frac{1}{2} b h`,
      kind: 'number',
      placeholder: 'Enter area',
      correctAnswer: `${area}`,
      displayAnswerLatex: `${area}`,
      visualHint: `Every triangle is exactly half of a rectangle (or parallelogram) with the same base and height!`,
      walkthroughSteps: [
        `The surrounding box has area $b \\times h = ${base} \\times ${height} = ${base * height}$.`,
        `Cut it in half for the triangle: $A = \\frac{${base * height}}{2} = ${area}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const k = pick([2, 3, 4]);
    const isVol = randInt(0, 1) === 1;
    const baseMeasure = pick([5, 10, 12, 15, 20]);
    const factor = isVol ? k * k * k : k * k;
    const ans = baseMeasure * factor;
    return {
      id: makeId('t3-area-vol', tier),
      skillId: 't3-area-vol',
      tier,
      prompt: isVol
        ? `A 3D sculpture has volume $${baseMeasure}\\text{ cm}^3$. If you scale every linear dimension up by a factor of $k = ${k}$, what is its new volume in $\\text{cm}^3$?`
        : `A 2D tile has area $${baseMeasure}\\text{ cm}^2$. If you scale both width and height by a factor of $k = ${k}$, what is its new area in $\\text{cm}^2$?`,
      promptLatex: isVol ? `V' = k^3 V` : `A' = k^2 A`,
      kind: 'number',
      placeholder: isVol ? 'New volume' : 'New area',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: isVol
        ? `By the Square-Cube Law, scaling lengths by $${k}$ scales 3D volume by $k^3 = ${k}^3 = ${factor}$!`
        : `Scaling lengths by $${k}$ stretches BOTH width and height, multiplying 2D area by $k^2 = ${k}^2 = ${factor}$!`,
      walkthroughSteps: [
        `Find the scaling multiplier: $${k}^{${isVol ? 3 : 2}} = ${factor}$.`,
        `Multiply the original ${isVol ? 'volume' : 'area'}: $${baseMeasure} \\times ${factor} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Cone volume = (1/3) pi r^2 h
  const r = randInt(2, 6);
  const h = randInt(1, 5) * 3; // divisible by 3!
  const k = (r * r * h) / 3;
  return {
    id: makeId('t3-area-vol', tier),
    skillId: 't3-area-vol',
    tier,
    prompt: `A cone has base radius $r = ${r}$ and height $h = ${h}$. Its exact volume is $k\\pi$. What is $k$?`,
    promptLatex: `V = \\frac{1}{3}\\pi r^2 h`,
    kind: 'number',
    placeholder: 'k = ?',
    correctAnswer: `${k}`,
    displayAnswerLatex: `${k}`,
    visualHint: `A cone fills exactly $\\frac{1}{3}$ of the cylinder with the same circular base ($\\pi r^2$) and height ($h$).`,
    walkthroughSteps: [
      `Base circle area: $\\pi r^2 = \\pi (${r})^2 = ${r * r}\\pi$.`,
      `Cylinder volume would be $${r * r}\\pi \\times ${h} = ${r * r * h}\\pi$.`,
      `Take one-third for the cone: $V = \\frac{${r * r * h}\\pi}{3} = ${k}\\pi$, so $k = ${k}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 4: Trigonometry, Circles & Waves
// ---------------------------------------------------------------------------

const genT4UnitCircle: SkillGenerator = (tier) => {
  if (tier === 1) {
    const bank = [
      { fn: 'sin', deg: 0, ans: '0', hint: 'At $0^\\circ$ you sit on the right edge $(1, 0)$, so height ($y$) is $0$.' },
      { fn: 'cos', deg: 0, ans: '1', hint: 'At $0^\\circ$ you sit all the way right at $(1, 0)$, so horizontal shadow ($x$) is $1$.' },
      { fn: 'sin', deg: 90, ans: '1', hint: 'At $90^\\circ$ you are at the top of the wheel $(0, 1)$, so height ($y$) is $1$.' },
      { fn: 'cos', deg: 90, ans: '0', hint: 'At $90^\\circ$ you are directly above the axle $(0, 1)$, so horizontal shadow ($x$) is $0$.' },
      { fn: 'cos', deg: 180, ans: '-1', hint: 'At $180^\\circ$ you sit on the far left $(-1, 0)$, so horizontal shadow ($x$) is $-1$.' },
      { fn: 'sin', deg: 270, ans: '-1', hint: 'At $270^\\circ$ you are at the very bottom $(0, -1)$, so height ($y$) is $-1$.' },
      { fn: 'sin', deg: 30, ans: '1/2', hint: 'At $30^\\circ$ you have climbed exactly halfway up to the top of the unit circle!' },
      { fn: 'cos', deg: 60, ans: '1/2', hint: 'At $60^\\circ$ your horizontal shadow is exactly halfway from the center to the edge.' },
    ] as const;
    const item = pick(bank);
    return {
      id: makeId('t4-unit-circle', tier),
      skillId: 't4-unit-circle',
      tier,
      prompt: `On the unit circle, find the exact value of $\\${item.fn}(${item.deg}^\\circ)$:`,
      promptLatex: `\\${item.fn}(${item.deg}^\\circ)`,
      kind: item.ans.includes('/') ? 'fraction' : 'number',
      placeholder: 'e.g. 1/2, 0, -1',
      correctAnswer: item.ans,
      displayAnswerLatex: item.ans === '1/2' ? '\\frac{1}{2}' : item.ans,
      visualHint: item.hint,
      walkthroughSteps: [
        `Recall that every point on the unit circle is $(\\cos\\theta, \\sin\\theta) = (x, y)$.`,
        `At $\\theta = ${item.deg}^\\circ$, the ${item.fn === 'cos' ? 'horizontal $x$-shadow' : 'vertical $y$-height'} is $${item.ans === '1/2' ? '\\frac{1}{2}' : item.ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const bank = [
      { expr: '\\cos(120^\\circ)', ans: '-1/2', quad: 'II (left of center, so $x < 0$)', ref: '60^\\circ' },
      { expr: '\\sin(150^\\circ)', ans: '1/2', quad: 'II (above center, so $y > 0$)', ref: '30^\\circ' },
      { expr: '\\sin(210^\\circ)', ans: '-1/2', quad: 'III (below center, so $y < 0$)', ref: '30^\\circ' },
      { expr: '\\cos(240^\\circ)', ans: '-1/2', quad: 'III (left of center, so $x < 0$)', ref: '60^\\circ' },
      { expr: '\\sin(330^\\circ)', ans: '-1/2', quad: 'IV (below center, so $y < 0$)', ref: '30^\\circ' },
      { expr: '\\cos(300^\\circ)', ans: '1/2', quad: 'IV (right of center, so $x > 0$)', ref: '60^\\circ' },
      { expr: '\\sin\\left(\\frac{5\\pi}{6}\\right)', ans: '1/2', quad: 'II ($150^\\circ$, above center)', ref: '30^\\circ' },
      { expr: '\\cos\\left(\\frac{2\\pi}{3}\\right)', ans: '-1/2', quad: 'II ($120^\\circ$, left of center)', ref: '60^\\circ' },
    ] as const;
    const item = pick(bank);
    return {
      id: makeId('t4-unit-circle', tier),
      skillId: 't4-unit-circle',
      tier,
      prompt: `Find the exact value (watch the quadrant sign!):`,
      promptLatex: item.expr,
      kind: 'fraction',
      placeholder: 'e.g. -1/2 or 1/2',
      correctAnswer: item.ans,
      displayAnswerLatex: item.ans.startsWith('-') ? '-\\frac{1}{2}' : '\\frac{1}{2}',
      visualHint: `Locate the angle in Quadrant ${item.quad}, and match its reference angle of $${item.ref}$.`,
      walkthroughSteps: [
        `Identify the quadrant: Quadrant ${item.quad}.`,
        `The reference angle is $${item.ref}$, giving magnitude $\\frac{1}{2}$.`,
        `Applying the quadrant sign yields $${item.ans.startsWith('-') ? '-\\frac{1}{2}' : '\\frac{1}{2}'}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Radical unit circle values in radians (clean multiple choice!)
  const bank = [
    { expr: '\\sin\\left(\\frac{2\\pi}{3}\\right)', val: 'sqrt3/2', latex: '\\frac{\\sqrt{3}}{2}', why: '$\\frac{2\\pi}{3} = 120^\\circ$ sits in Quadrant II (above the $x$-axis) with reference angle $60^\\circ$, so sine is $+\\frac{\\sqrt{3}}{2}$.' },
    { expr: '\\cos\\left(\\frac{5\\pi}{6}\\right)', val: '-sqrt3/2', latex: '-\\frac{\\sqrt{3}}{2}', why: '$\\frac{5\\pi}{6} = 150^\\circ$ sits in Quadrant II (left of the $y$-axis) with reference angle $30^\\circ$, so cosine is $-\\frac{\\sqrt{3}}{2}$.' },
    { expr: '\\sin\\left(\\frac{5\\pi}{4}\\right)', val: '-sqrt2/2', latex: '-\\frac{\\sqrt{2}}{2}', why: '$\\frac{5\\pi}{4} = 225^\\circ$ sits in Quadrant III (below the $x$-axis) with reference angle $45^\\circ$, so sine is $-\\frac{\\sqrt{2}}{2}$.' },
    { expr: '\\cos\\left(\\frac{7\\pi}{4}\\right)', val: 'sqrt2/2', latex: '\\frac{\\sqrt{2}}{2}', why: '$\\frac{7\\pi}{4} = 315^\\circ$ sits in Quadrant IV (right of the $y$-axis) with reference angle $45^\\circ$, so cosine is $+\\frac{\\sqrt{2}}{2}$.' },
    { expr: '\\sin\\left(\\frac{4\\pi}{3}\\right)', val: '-sqrt3/2', latex: '-\\frac{\\sqrt{3}}{2}', why: '$\\frac{4\\pi}{3} = 240^\\circ$ sits in Quadrant III (below the $x$-axis) with reference angle $60^\\circ$, so sine is $-\\frac{\\sqrt{3}}{2}$.' },
  ] as const;
  const item = pick(bank);
  const allOpts: QuestionChoice[] = [
    { label: 'sqrt(3)/2', value: 'sqrt3/2', latex: '\\frac{\\sqrt{3}}{2}' },
    { label: '-sqrt(3)/2', value: '-sqrt3/2', latex: '-\\frac{\\sqrt{3}}{2}' },
    { label: 'sqrt(2)/2', value: 'sqrt2/2', latex: '\\frac{\\sqrt{2}}{2}' },
    { label: '-sqrt(2)/2', value: '-sqrt2/2', latex: '-\\frac{\\sqrt{2}}{2}' },
  ];
  const correctChoice = allOpts.find((o) => o.value === item.val)!;
  const choices = buildChoices(correctChoice, allOpts.filter((o) => o.value !== item.val));

  return {
    id: makeId('t4-unit-circle', tier),
    skillId: 't4-unit-circle',
    tier,
    prompt: `Which exact value matches this point on the unit circle?`,
    promptLatex: item.expr,
    kind: 'choice',
    choices,
    correctAnswer: item.val,
    displayAnswerLatex: item.latex,
    visualHint: `Convert the radian angle to degrees first, picture its quadrant sign ($x$ for cosine, $y$ for sine), then match the $30^\\circ/45^\\circ/60^\\circ$ triangle.`,
    walkthroughSteps: [
      `Locate the angle on the unit circle using $\\pi = 180^\\circ$.`,
      item.why,
    ],
    encouragement: enc(),
  };
};

const genT4RightTrig: SkillGenerator = (tier) => {
  if (tier === 1) {
    const [opp, adj, hyp] = pick(PYTHAGOREAN_TRIPLES);
    const fn = pick(['sin', 'cos', 'tan'] as const);
    const num = fn === 'cos' ? adj : opp;
    const den = fn === 'tan' ? adj : hyp;
    const ans = formatFraction(num, den);
    const ratioName =
      fn === 'sin'
        ? '\\frac{\\text{opposite}}{\\text{hypotenuse}}'
        : fn === 'cos'
          ? '\\frac{\\text{adjacent}}{\\text{hypotenuse}}'
          : '\\frac{\\text{opposite}}{\\text{adjacent}}';
    return {
      id: makeId('t4-right-trig', tier),
      skillId: 't4-right-trig',
      tier,
      prompt: `In a right triangle with angle $\\theta$, the opposite side is $${opp}$, the adjacent side is $${adj}$, and the hypotenuse is $${hyp}$. Find $\\${fn}(\\theta)$ as a simplified fraction.`,
      promptLatex: `\\${fn}(\\theta) = ${ratioName}`,
      kind: 'fraction',
      placeholder: 'e.g. 3/5',
      correctAnswer: ans,
      displayAnswerLatex: fracLatex(num, den),
      visualHint: `Match the ratio definition: $\\sin = \\text{opp}/\\text{hyp}$, $\\cos = \\text{adj}/\\text{hyp}$, $\\tan = \\text{opp}/\\text{adj}$ (slope!).`,
      walkthroughSteps: [
        `Plug the side lengths into $\\${fn}(\\theta) = ${ratioName} = \\frac{${num}}{${den}}$.`,
        `Simplify by $\\gcd(${num}, ${den}) = ${gcd(num, den)}$ to get $${fracLatex(num, den)}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const hyp = randInt(3, 12) * 2;
      const opp = hyp / 2;
      return {
        id: makeId('t4-right-trig', tier),
        skillId: 't4-right-trig',
        tier,
        prompt: `A ramp rises at an angle of $30^\\circ$ and has a slanted length (hypotenuse) of $${hyp}$ meters. How high is the top of the ramp in meters?`,
        promptLatex: `h = ${hyp}\\sin(30^\\circ)`,
        kind: 'number',
        placeholder: 'Height in meters',
        correctAnswer: `${opp}`,
        displayAnswerLatex: `${opp}`,
        visualHint: `At $30^\\circ$, $\\sin(30^\\circ) = \\frac{1}{2}$ — so the opposite side is always exactly half the hypotenuse!`,
        walkthroughSteps: [
          `Use $\\sin(30^\\circ) = \\frac{\\text{height}}{${hyp}}$.`,
          `Since $\\sin(30^\\circ) = \\frac{1}{2}$, multiply: $h = ${hyp} \\times \\frac{1}{2} = ${opp}$ meters.`,
        ],
        encouragement: enc(),
      };
    }

    const dist = randInt(5, 25);
    return {
      id: makeId('t4-right-trig', tier),
      skillId: 't4-right-trig',
      tier,
      prompt: `Standing $${dist}$ meters from a flagpole, you look up at a $45^\\circ$ angle to its tip (ignoring eye height). How tall is the flagpole in meters?`,
      promptLatex: `h = ${dist}\\tan(45^\\circ)`,
      kind: 'number',
      placeholder: 'Height in meters',
      correctAnswer: `${dist}`,
      displayAnswerLatex: `${dist}`,
      visualHint: `Remember tangent is slope! A $45^\\circ$ sightline has slope $\\tan(45^\\circ) = 1$, meaning rise equals run.`,
      walkthroughSteps: [
        `Set up the tangent ratio: $\\tan(45^\\circ) = \\frac{\\text{height}}{${dist}}$.`,
        `Since $\\tan(45^\\circ) = 1$, the height equals the horizontal distance: $h = ${dist}$ meters.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Given sin(theta) = a/c in Q1, find tan(theta)
  const [opp, adj, hyp] = pick(PYTHAGOREAN_TRIPLES);
  const sinStr = fracLatex(opp, hyp);
  const ans = formatFraction(opp, adj);
  return {
    id: makeId('t4-right-trig', tier),
    skillId: 't4-right-trig',
    tier,
    prompt: `For an acute angle $\\theta$, $\\sin(\\theta) = ${sinStr}$. Find the exact value of $\\tan(\\theta)$ as a simplified fraction.`,
    promptLatex: `\\sin(\\theta) = ${sinStr} \\implies \\tan(\\theta) = ?`,
    kind: 'fraction',
    placeholder: 'e.g. 3/4',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(opp, adj),
    visualHint: `Sketch a right triangle with opposite $= ${opp}$ and hypotenuse $= ${hyp}$, find the missing adjacent leg with Pythagoras, then compute $\\text{opp}/\\text{adj}$!`,
    walkthroughSteps: [
      `From $\\sin(\\theta) = \\frac{${opp}}{${hyp}}$, take opposite $= ${opp}$ and hypotenuse $= ${hyp}$.`,
      `By Pythagoras, $\\text{adjacent} = \\sqrt{${hyp}^2 - ${opp}^2} = \\sqrt{${adj * adj}} = ${adj}$.`,
      `Now compute $\\tan(\\theta) = \\frac{\\text{opp}}{\\text{adj}} = ${fracLatex(opp, adj)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT4Waves: SkillGenerator = (tier) => {
  if (tier === 1) {
    const amp = randInt(2, 7);
    const omega = randInt(2, 5);
    const mid = randInt(-3, 6);
    const askPeak = randInt(0, 1) === 1;
    const ans = askPeak ? mid + amp : amp;
    return {
      id: makeId('t4-waves', tier),
      skillId: 't4-waves',
      tier,
      prompt: askPeak
        ? `What is the MAXIMUM (peak) $y$-value reached by this wave?`
        : `What is the amplitude (distance from midline to peak) of this wave?`,
      promptLatex: `y = ${amp}\\sin(${omega}x) ${mid === 0 ? '' : fmtSigned(mid)}`,
      kind: 'number',
      placeholder: 'Enter a number',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `$\\sin(\\cdot)$ oscillates smoothly between $-1$ and $+1$. Scale by $${amp}$ and shift the midline to $${mid}$.`,
      walkthroughSteps: askPeak
        ? [
            `The midline is $D = ${mid}$ and the amplitude is $A = ${amp}$.`,
            `The highest peak reaches $D + A = ${mid} + ${amp} = ${ans}$.`,
          ]
        : [
            `In $y = A\\sin(\\omega x) + D$, the amplitude is $|A|$.`,
            `Here the amplitude is $${amp}$ (the midline shift $${mid}$ lifts the wave without changing its height).`,
          ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const omega = pick([2, 3, 4, 6]);
    const ans = omega === 2 ? 'pi' : formatFraction(2, omega).replace(/(\d+)\/(\d+)/, (_, n, d) => `${n === '1' ? '' : n}pi/${d}`);
    const latex = omega === 2 ? '\\pi' : omega === 4 ? '\\frac{\\pi}{2}' : omega === 3 ? '\\frac{2\\pi}{3}' : '\\frac{\\pi}{3}';
    return {
      id: makeId('t4-waves', tier),
      skillId: 't4-waves',
      tier,
      prompt: `What is the period $T$ (length of one complete cycle) of $y = 3\\sin(${omega}x)$? (You can type e.g. \`pi/2\` or \`2pi/3\`.)`,
      promptLatex: `T = \\frac{2\\pi}{\\omega} \\quad \\text{for } y = 3\\sin(${omega}x)`,
      kind: 'number',
      placeholder: 'e.g. pi/2',
      correctAnswer: ans,
      displayAnswerLatex: latex,
      visualHint: `Spinning $${omega}$ times faster completes one full $2\\pi$ revolution in $\\frac{1}{${omega}}$ of the time!`,
      walkthroughSteps: [
        `Read the angular frequency $\\omega = ${omega}$ inside $\\sin(${omega}x)$.`,
        `Compute the period: $T = \\frac{2\\pi}{${omega}} = ${latex}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Evaluate shifted wave at a clean point
  const amp = randInt(2, 6);
  const mid = randInt(-4, 5);
  const isCos = randInt(0, 1) === 1;
  // Evaluate y = A*sin(x + pi/2) + D at x = 0 -> A*1 + D, OR y = A*cos(2x) + D at x = pi/2 -> -A + D
  const ans = isCos ? -amp + mid : amp + mid;
  return {
    id: makeId('t4-waves', tier),
    skillId: 't4-waves',
    tier,
    prompt: isCos
      ? `Evaluate $y = ${amp}\\cos(2x) ${mid === 0 ? '' : fmtSigned(mid)}$ at $x = \\frac{\\pi}{2}$.`
      : `Evaluate $y = ${amp}\\sin\\left(x + \\frac{\\pi}{2}\\right) ${mid === 0 ? '' : fmtSigned(mid)}$ at $x = 0$.`,
    promptLatex: isCos
      ? `y\\left(\\frac{\\pi}{2}\\right) = ${amp}\\cos\\left(2 \\cdot \\frac{\\pi}{2}\\right) ${mid === 0 ? '' : fmtSigned(mid)}`
      : `y(0) = ${amp}\\sin\\left(0 + \\frac{\\pi}{2}\\right) ${mid === 0 ? '' : fmtSigned(mid)}`,
    kind: 'number',
    placeholder: 'Enter y',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: isCos
      ? `Inside cosine you get $2 \\cdot \\frac{\\pi}{2} = \\pi$, and remember $\\cos(\\pi) = -1$!`
      : `At $x = 0$, the angle inside sine is $\\frac{\\pi}{2}$ ($90^\\circ$), where $\\sin(\\frac{\\pi}{2}) = 1$!`,
    walkthroughSteps: isCos
      ? [
          `Simplify the angle: $2 \\cdot \\frac{\\pi}{2} = \\pi$.`,
          `Evaluate $\\cos(\\pi) = -1$.`,
          `Combine: $${amp}(-1) ${fmtSigned(mid)} = ${ans}$.`,
        ]
      : [
          `Evaluate the phase-shifted angle: $0 + \\frac{\\pi}{2} = \\frac{\\pi}{2}$.`,
          `Since $\\sin(\\frac{\\pi}{2}) = 1$, we get $${amp}(1) ${fmtSigned(mid)} = ${ans}$.`,
        ],
    encouragement: enc(),
  };
};

const genT4Identities: SkillGenerator = (tier) => {
  if (tier === 1) {
    const r = randInt(2, 10) * 2;
    const configs = [
      { deg: 60, axis: 'x', val: r / 2, fn: 'cos', ratio: '\\frac{1}{2}' },
      { deg: 30, axis: 'y', val: r / 2, fn: 'sin', ratio: '\\frac{1}{2}' },
      { deg: 120, axis: 'x', val: -r / 2, fn: 'cos', ratio: '-\\frac{1}{2}' },
      { deg: 180, axis: 'x', val: -r, fn: 'cos', ratio: '-1' },
      { deg: 90, axis: 'y', val: r, fn: 'sin', ratio: '1' },
    ] as const;
    const c = pick(configs);
    return {
      id: makeId('t4-identities', tier),
      skillId: 't4-identities',
      tier,
      prompt: `A point has polar coordinates $(r, \\theta) = (${r}, ${c.deg}^\\circ)$. What is its Cartesian $${c.axis}$-coordinate?`,
      promptLatex: `${c.axis} = r\\${c.fn}\\theta = ${r}\\${c.fn}(${c.deg}^\\circ)`,
      kind: 'number',
      placeholder: `${c.axis} = ?`,
      correctAnswer: `${c.val}`,
      displayAnswerLatex: `${c.val}`,
      visualHint: `Convert polar to Cartesian with $x = r\\cos\\theta$ and $y = r\\sin\\theta$.`,
      walkthroughSteps: [
        `Use $${c.axis} = ${r}\\${c.fn}(${c.deg}^\\circ)$.`,
        `Substitute $\\${c.fn}(${c.deg}^\\circ) = ${c.ratio}$: $${c.axis} = ${r} \\cdot (${c.ratio}) = ${c.val}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const [a, b, c] = pick(PYTHAGOREAN_TRIPLES);
    const ans = formatFraction(b, c);
    return {
      id: makeId('t4-identities', tier),
      skillId: 't4-identities',
      tier,
      prompt: `Suppose $\\theta$ is in Quadrant I ($0^\\circ < \\theta < 90^\\circ$) and $\\sin(\\theta) = ${fracLatex(a, c)}$. Use $\\cos^2\\theta + \\sin^2\\theta = 1$ to find $\\cos(\\theta)$.`,
      promptLatex: `\\cos\\theta = \\sqrt{1 - \\left(${fracLatex(a, c)}\\right)^2}`,
      kind: 'fraction',
      placeholder: 'e.g. 4/5',
      correctAnswer: ans,
      displayAnswerLatex: fracLatex(b, c),
      visualHint: `Subtract $\\sin^2\\theta = \\frac{${a * a}}{${c * c}}$ from $1 = \\frac{${c * c}}{${c * c}}$, then take the positive square root (Quadrant I)!`,
      walkthroughSteps: [
        `$\\cos^2\\theta = 1 - \\frac{${a * a}}{${c * c}} = \\frac{${c * c - a * a}}{${c * c}} = \\frac{${b * b}}{${c * c}}$.`,
        `Since $\\theta$ is in Quadrant I, cosine is positive: $\\cos\\theta = ${fracLatex(b, c)}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Double-angle sin(2*theta) = 2 sin(theta) cos(theta)
  const [a, b, c] = pick([
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
  ] as const);
  const rawNum = 2 * a * b;
  const rawDen = c * c;
  const ans = formatFraction(rawNum, rawDen);
  return {
    id: makeId('t4-identities', tier),
    skillId: 't4-identities',
    tier,
    prompt: `For an acute angle $\\theta$ with $\\sin\\theta = \\frac{${a}}{${c}}$ and $\\cos\\theta = \\frac{${b}}{${c}}$, use the double-angle identity $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$ to find $\\sin(2\\theta)$.`,
    promptLatex: `\\sin(2\\theta) = 2\\left(\\frac{${a}}{${c}}\\right)\\left(\\frac{${b}}{${c}}\\right)`,
    kind: 'fraction',
    placeholder: 'e.g. 24/25',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(rawNum, rawDen),
    visualHint: `Notice $\\sin(2\\theta)$ is NOT $2\\sin\\theta$! Multiply $2 \\cdot \\sin\\theta \\cdot \\cos\\theta$ directly.`,
    walkthroughSteps: [
      `Substitute into $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$: $2 \\cdot \\frac{${a}}{${c}} \\cdot \\frac{${b}}{${c}}$.`,
      `Multiply numerators and denominators: $${fracLatex(rawNum, rawDen)}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 5: Linear Algebra & The Geometry of Space
// ---------------------------------------------------------------------------

const genT5Vectors: SkillGenerator = (tier) => {
  if (tier === 1) {
    const ux = randInt(-4, 5);
    const uy = randInt(-4, 5);
    const vx = randInt(-4, 5);
    const vy = randInt(-4, 5);
    const c = randInt(2, 3);
    const askX = randInt(0, 1) === 1;
    const rx = c * ux + vx;
    const ry = c * uy + vy;
    return {
      id: makeId('t5-vectors', tier),
      skillId: 't5-vectors',
      tier,
      prompt: `Let $\\vec{u} = (${ux}, ${uy})$ and $\\vec{v} = (${vx}, ${vy})$. What is the $${askX ? 'x' : 'y'}$-component of $${c}\\vec{u} + \\vec{v}$?`,
      promptLatex: `${c}\\begin{bmatrix}${ux} \\\\ ${uy}\\end{bmatrix} + \\begin{bmatrix}${vx} \\\\ ${vy}\\end{bmatrix}`,
      kind: 'number',
      placeholder: `${askX ? 'x' : 'y'}-component`,
      correctAnswer: `${askX ? rx : ry}`,
      displayAnswerLatex: `${askX ? rx : ry}`,
      visualHint: `Scale every entry of $\\vec{u}$ by $${c}$ first, then add the matching component of $\\vec{v}$!`,
      walkthroughSteps: [
        `Scale $\\vec{u}$: $${c}\\vec{u} = (${c * ux}, ${c * uy})$.`,
        `Add tip-to-tail: $(${c * ux} + (${vx}),\\; ${c * uy} + (${vy})) = (${rx}, ${ry})$.`,
        `The $${askX ? 'x' : 'y'}$-component is $${askX ? rx : ry}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const [a, b, c] = pick(PYTHAGOREAN_TRIPLES);
    const vx = pick([-1, 1]) * a;
    const vy = pick([-1, 1]) * b;
    return {
      id: makeId('t5-vectors', tier),
      skillId: 't5-vectors',
      tier,
      prompt: `Find the length (magnitude) $\\|\\vec{v}\\|$ of the vector $\\vec{v} = (${vx}, ${vy})$:`,
      promptLatex: `\\|\\vec{v}\\| = \\sqrt{(${vx})^2 + (${vy})^2}`,
      kind: 'number',
      placeholder: 'Magnitude',
      correctAnswer: `${c}`,
      displayAnswerLatex: `${c}`,
      visualHint: `Squaring removes any negative signs — magnitude is always a non-negative Pythagorean arrow length!`,
      walkthroughSteps: [
        `Square both components: $(${vx})^2 = ${a * a}$ and $(${vy})^2 = ${b * b}$.`,
        `Add and take the square root: $\\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Magnitude of difference u - v engineered as a Pythagorean triple
  const [a, b, c] = pick(PYTHAGOREAN_TRIPLES);
  const vx = randInt(-3, 4);
  const vy = randInt(-3, 4);
  const ux = vx + pick([-1, 1]) * a;
  const uy = vy + pick([-1, 1]) * b;
  const dx = ux - vx;
  const dy = uy - vy;
  return {
    id: makeId('t5-vectors', tier),
    skillId: 't5-vectors',
    tier,
    prompt: `Find the distance $\\|\\vec{u} - \\vec{v}\\|$ between $\\vec{u} = (${ux}, ${uy})$ and $\\vec{v} = (${vx}, ${vy})$:`,
    promptLatex: `\\|\\vec{u} - \\vec{v}\\|`,
    kind: 'number',
    placeholder: 'Length',
    correctAnswer: `${c}`,
    displayAnswerLatex: `${c}`,
    visualHint: `Subtract components first to get the arrow connecting $\\vec{v}$ to $\\vec{u}$, then compute its Pythagorean length.`,
    walkthroughSteps: [
      `Compute the difference vector: $\\vec{u} - \\vec{v} = (${ux} - (${vx}),\\; ${uy} - (${vy})) = (${dx}, ${dy})$.`,
      `Find its magnitude: $\\sqrt{(${dx})^2 + (${dy})^2} = \\sqrt{${a * a} + ${b * b}} = ${c}$.`,
    ],
    encouragement: enc(),
  };
};

const genT5DotProduct: SkillGenerator = (tier) => {
  if (tier === 1) {
    const ux = randInt(-4, 5);
    const uy = randInt(-4, 5);
    const vx = randInt(-4, 5);
    const vy = randInt(-4, 5);
    const dot = ux * vx + uy * vy;
    return {
      id: makeId('t5-dot-product', tier),
      skillId: 't5-dot-product',
      tier,
      prompt: `Compute the dot product $\\vec{u} \\cdot \\vec{v}$ of $\\vec{u} = (${ux}, ${uy})$ and $\\vec{v} = (${vx}, ${vy})$:`,
      promptLatex: `\\begin{bmatrix}${ux} \\\\ ${uy}\\end{bmatrix} \\cdot \\begin{bmatrix}${vx} \\\\ ${vy}\\end{bmatrix}`,
      kind: 'number',
      placeholder: 'Enter a single number',
      correctAnswer: `${dot}`,
      displayAnswerLatex: `${dot}`,
      visualHint: `Multiply the matching $x$-components, multiply the matching $y$-components, and add the two products into one scalar score!`,
      walkthroughSteps: [
        `Multiply matching pairs: $(${ux})(${vx}) = ${ux * vx}$ and $(${uy})(${vy}) = ${uy * vy}$.`,
        `Add them together: $${ux * vx} + (${uy * vy}) = ${dot}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // Engineer (a, b) . (c, k) = 0 with clean integer k: set a = m*b so k = -m*c
    const b = pick([1, 2, 3]);
    const m = pick([-3, -2, -1, 1, 2, 3]);
    const a = m * b;
    const c = pick([-4, -3, -2, 2, 3, 4]);
    const k = -m * c;
    return {
      id: makeId('t5-dot-product', tier),
      skillId: 't5-dot-product',
      tier,
      prompt: `Find the value of $k$ that makes $\\vec{u} = (${a}, ${b})$ and $\\vec{v} = (${c}, k)$ perpendicular ($90^\\circ$):`,
      promptLatex: `(${a}, ${b}) \\cdot (${c}, k) = 0`,
      kind: 'number',
      placeholder: 'k = ?',
      correctAnswer: `${k}`,
      displayAnswerLatex: `${k}`,
      visualHint: `Perpendicular vectors ALWAYS have a dot product of exactly $0$! Set $${a}(${c}) + ${b}k = 0$ and solve.`,
      walkthroughSteps: [
        `Set the dot product to $0$: $(${a})(${c}) + ${b}k = 0$.`,
        `Simplify: $${a * c} + ${b}k = 0 \\implies ${b}k = ${-a * c}$.`,
        `Divide by $${b}$: $k = ${k}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Angle classification via dot product sign (choice)
  const kind = pick(['acute', 'right', 'obtuse'] as const);
  let ux = 2;
  let uy = 3;
  let vx = 1;
  let vy = 1;
  if (kind === 'acute') {
    ux = randInt(2, 5);
    uy = randInt(1, 4);
    vx = randInt(1, 4);
    vy = randInt(1, 4);
  } else if (kind === 'right') {
    ux = randInt(2, 5);
    uy = randInt(1, 4);
    vx = -uy;
    vy = ux;
  } else {
    ux = randInt(2, 5);
    uy = randInt(1, 4);
    vx = -randInt(2, 5);
    vy = -randInt(1, 3);
  }
  const dot = ux * vx + uy * vy;
  const choices = buildChoices(
    {
      label:
        kind === 'acute'
          ? 'Acute (less than 90°)'
          : kind === 'right'
            ? 'Right angle (exactly 90°)'
            : 'Obtuse (greater than 90°)',
      value: kind,
    },
    [
      { label: 'Acute (less than 90°)', value: 'acute' },
      { label: 'Right angle (exactly 90°)', value: 'right' },
      { label: 'Obtuse (greater than 90°)', value: 'obtuse' },
      { label: 'Impossible to tell without a protractor', value: 'unknown' },
    ]
  );

  return {
    id: makeId('t5-dot-product', tier),
    skillId: 't5-dot-product',
    tier,
    prompt: `Without using a calculator, classify the angle between $\\vec{u} = (${ux}, ${uy})$ and $\\vec{v} = (${vx}, ${vy})$ using their dot product:`,
    promptLatex: `\\vec{u} \\cdot \\vec{v} = \\|\\vec{u}\\|\\|\\vec{v}\\|\\cos\\theta`,
    kind: 'choice',
    choices,
    correctAnswer: kind,
    visualHint: `Check only the SIGN of $\\vec{u} \\cdot \\vec{v}$: positive = acute, zero = right ($90^\\circ$), negative = obtuse!`,
    walkthroughSteps: [
      `Compute the dot product: $(${ux})(${vx}) + (${uy})(${vy}) = ${ux * vx} + (${uy * vy}) = ${dot}$.`,
      `Since the dot product is ${dot > 0 ? 'positive' : dot === 0 ? 'zero' : 'negative'}, $\\cos\\theta$ has the same sign, so the angle is ${kind}.`,
    ],
    encouragement: enc(),
  };
};

const genT5Matrices: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(-3, 5);
    const b = randInt(-3, 5);
    const c = randInt(-3, 5);
    const d = randInt(-3, 5);
    const useI = randInt(0, 1) === 1;
    const askTop = randInt(0, 1) === 1;
    const ans = useI ? (askTop ? a : c) : askTop ? b : d;
    return {
      id: makeId('t5-matrices', tier),
      skillId: 't5-matrices',
      tier,
      prompt: `Where does the matrix send the unit basis vector $${useI ? '\\hat{i} = (1, 0)' : '\\hat{j} = (0, 1)'}$? Enter the ${askTop ? 'top ($x$)' : 'bottom ($y$)'} coordinate of the result.`,
      promptLatex: `\\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}\\begin{bmatrix}${useI ? 1 : 0} \\\\ ${useI ? 0 : 1}\\end{bmatrix}`,
      kind: 'number',
      placeholder: 'Enter coordinate',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Zero work needed! Column 1 is always where $(1, 0)$ lands, and Column 2 is always where $(0, 1)$ lands!`,
      walkthroughSteps: [
        `The columns of a matrix directly record the landing spots of $\\hat{i}$ and $\\hat{j}$.`,
        `$${useI ? '\\hat{i}' : '\\hat{j}'}$ lands on Column ${useI ? '1' : '2'}: $(${useI ? a : b}, ${useI ? c : d})$.`,
        `Its ${askTop ? 'top ($x$)' : 'bottom ($y$)'} coordinate is $${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(-3, 4);
    const b = randInt(-3, 4);
    const c = randInt(-3, 4);
    const d = randInt(-3, 4);
    const x = randInt(-3, 4) || 2;
    const y = randInt(-3, 4) || -1;
    const rx = a * x + b * y;
    const ry = c * x + d * y;
    const askTop = randInt(0, 1) === 1;
    return {
      id: makeId('t5-matrices', tier),
      skillId: 't5-matrices',
      tier,
      prompt: `Transform the vector $(${x}, ${y})$ by the matrix below and enter the ${askTop ? 'top ($x$)' : 'bottom ($y$)'} coordinate of the output vector:`,
      promptLatex: `\\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}\\begin{bmatrix}${x} \\\\ ${y}\\end{bmatrix}`,
      kind: 'number',
      placeholder: 'Enter coordinate',
      correctAnswer: `${askTop ? rx : ry}`,
      displayAnswerLatex: `${askTop ? rx : ry}`,
      visualHint: `Blend Column 1 (weighted by $x = ${x}$) and Column 2 (weighted by $y = ${y}$)!`,
      walkthroughSteps: [
        `Combine columns: $(${x})\\begin{bmatrix}${a}\\\\${c}\\end{bmatrix} + (${y})\\begin{bmatrix}${b}\\\\${d}\\end{bmatrix}$.`,
        `Top entry: $(${a})(${x}) + (${b})(${y}) = ${rx}$; bottom entry: $(${c})(${x}) + (${d})(${y}) = ${ry}$.`,
        `The requested ${askTop ? 'top' : 'bottom'} coordinate is $${askTop ? rx : ry}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Geometric transformation recognition (choice)
  const transforms = [
    {
      latex: '\\begin{bmatrix} 0 & -1 \\\\ 1 & 0 \\end{bmatrix}',
      value: 'rot90',
      label: '90° counterclockwise rotation',
      why: '$\\hat{i} = (1,0) \\to (0,1)$ and $\\hat{j} = (0,1) \\to (-1,0)$ rotates the entire plane $90^\\circ$ counterclockwise.',
    },
    {
      latex: '\\begin{bmatrix} -1 & 0 \\\\ 0 & 1 \\end{bmatrix}',
      value: 'reflectY',
      label: 'Reflection across the y-axis',
      why: '$\\hat{i}$ flips to $(-1,0)$ while $\\hat{j}$ stays at $(0,1)$, mirroring space across the vertical $y$-axis.',
    },
    {
      latex: '\\begin{bmatrix} 1 & 2 \\\\ 0 & 1 \\end{bmatrix}',
      value: 'shearX',
      label: 'Horizontal shear',
      why: '$\\hat{i}$ stays put at $(1,0)$ while $\\hat{j}$ tilts sideways to $(2,1)$, leaning the grid horizontally.',
    },
    {
      latex: '\\begin{bmatrix} 3 & 0 \\\\ 0 & 3 \\end{bmatrix}',
      value: 'scale3',
      label: 'Uniform scaling by 3×',
      why: 'Both basis arrows stretch to $3$ times their length along their original axes.',
    },
  ] as const;

  const target = pick(transforms);
  const choices = buildChoices(
    { label: target.label, value: target.value },
    transforms.filter((t) => t.value !== target.value).map((t) => ({ label: t.label, value: t.value }))
  );

  return {
    id: makeId('t5-matrices', tier),
    skillId: 't5-matrices',
    tier,
    prompt: `Read the two columns (where $\\hat{i}$ and $\\hat{j}$ land!) to identify what geometric transformation this matrix performs:`,
    promptLatex: target.latex,
    kind: 'choice',
    choices,
    correctAnswer: target.value,
    visualHint: `Picture where $(1, 0)$ (Column 1) and $(0, 1)$ (Column 2) move on the coordinate plane!`,
    walkthroughSteps: [
      `Read Column 1 as the new $\\hat{i}$ and Column 2 as the new $\\hat{j}$.`,
      target.why,
    ],
    encouragement: enc(),
  };
};

const genT5DetEigen: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(-4, 5);
    const b = randInt(-4, 5);
    const c = randInt(-4, 5);
    const d = randInt(-4, 5);
    const det = a * d - b * c;
    return {
      id: makeId('t5-det-eigen', tier),
      skillId: 't5-det-eigen',
      tier,
      prompt: `Compute the determinant (signed area-scaling factor) of this $2 \\times 2$ matrix:`,
      promptLatex: `\\det\\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}`,
      kind: 'number',
      placeholder: 'det = ?',
      correctAnswer: `${det}`,
      displayAnswerLatex: `${det}`,
      visualHint: `Multiply the main diagonal ($a \\cdot d$) and subtract the off-diagonal product ($b \\cdot c$).`,
      walkthroughSteps: [
        `Apply $\\det = ad - bc$: $(${a})(${d}) - (${b})(${c})$.`,
        `Evaluate: $${a * d} - (${b * c}) = ${det}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      const a = pick([2, 3, 4]);
      const d = pick([2, 3]);
      const b = randInt(1, 3);
      const c = randInt(-2, 1);
      const det = a * d - b * c;
      const area0 = pick([4, 5, 6, 10]);
      const newArea = Math.abs(det) * area0;
      return {
        id: makeId('t5-det-eigen', tier),
        skillId: 't5-det-eigen',
        tier,
        prompt: `A shape of area $${area0}$ is warped by the matrix below. What is the new area of the transformed shape?`,
        promptLatex: `A = \\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}`,
        kind: 'number',
        placeholder: 'New area',
        correctAnswer: `${newArea}`,
        displayAnswerLatex: `${newArea}`,
        visualHint: `The absolute value $|\\det(A)|$ multiplies EVERY area in the plane!`,
        walkthroughSteps: [
          `Compute the determinant: $\\det(A) = (${a})(${d}) - (${b})(${c}) = ${det}$.`,
          `Multiply the original area by $|\\det(A)|$: $${area0} \\times ${Math.abs(det)} = ${newArea}$.`,
        ],
        encouragement: enc(),
      };
    }

    // Find k so matrix is singular (det = 0)
    const a = pick([2, 3, 4]);
    const mult = pick([2, 3]);
    const c = a * mult;
    const b = randInt(1, 5);
    const k = b * mult;
    return {
      id: makeId('t5-det-eigen', tier),
      skillId: 't5-det-eigen',
      tier,
      prompt: `Find the value of $k$ that collapses 2D space onto a line (making $\\det(A) = 0$, non-invertible):`,
      promptLatex: `\\det\\begin{bmatrix}${a} & ${b} \\\\ ${c} & k\\end{bmatrix} = 0`,
      kind: 'number',
      placeholder: 'k = ?',
      correctAnswer: `${k}`,
      displayAnswerLatex: `${k}`,
      visualHint: `Set $ad - bc = 0$ (or notice that Row 2 is simply $${mult}$ times Row 1!).`,
      walkthroughSteps: [
        `Write the determinant equation: $${a}k - (${b})(${c}) = 0$.`,
        `Solve: $${a}k = ${b * c} \\implies k = ${k}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Eigenvalue from A*v = lambda*v
  const lambda = pick([-3, -2, 2, 3, 4, 5]);
  // Build A = [[a, b], [c, d]] with eigenvector (1, 1): a + b = lambda, c + d = lambda
  const b = randInt(-3, 4) || 2;
  const c = randInt(-3, 4) || -1;
  const a = lambda - b;
  const d = lambda - c;
  return {
    id: makeId('t5-det-eigen', tier),
    skillId: 't5-det-eigen',
    tier,
    prompt: `The vector $\\vec{v} = \\begin{bmatrix}1 \\\\ 1\\end{bmatrix}$ is an eigenvector of the matrix $A$ below (so $A\\vec{v} = \\lambda\\vec{v}$). What is its eigenvalue $\\lambda$?`,
    promptLatex: `A = \\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}, \\quad \\vec{v} = \\begin{bmatrix}1 \\\\ 1\\end{bmatrix}`,
    kind: 'number',
    placeholder: 'lambda = ?',
    correctAnswer: `${lambda}`,
    displayAnswerLatex: `${lambda}`,
    visualHint: `Just multiply $A\\vec{v}$! Since $\\vec{v} = (1, 1)$ stays on its own line, see what factor stretched it.`,
    walkthroughSteps: [
      `Multiply $A\\vec{v} = \\begin{bmatrix}${a}(1) + ${b}(1) \\\\ ${c}(1) + ${d}(1)\\end{bmatrix} = \\begin{bmatrix}${lambda} \\\\ ${lambda}\\end{bmatrix}$.`,
      `Compare with $\\lambda\\vec{v} = \\lambda\\begin{bmatrix}1 \\\\ 1\\end{bmatrix}$: the stretch factor is $\\lambda = ${lambda}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 6: Calculus: Motion, Curves & Accumulation
// ---------------------------------------------------------------------------

const genT6Limits: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(-3, 5);
    const m = randInt(2, 5);
    const b = randInt(-6, 7);
    const ans = m * a + b;
    return {
      id: makeId('t6-limits', tier),
      skillId: 't6-limits',
      tier,
      prompt: `Find the limit as $x$ approaches $${a}$:`,
      promptLatex: `\\lim_{x \\to ${a}} (${fmtLinearExpr(m, b)})`,
      kind: 'number',
      placeholder: 'Enter limit value',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Linear functions have no holes or jumps — you can simply zoom right onto $x = ${a}$ by plugging it in!`,
      walkthroughSteps: [
        `Since $${fmtLinearExpr(m, b)}$ is continuous everywhere, substitute $x = ${a}$ directly.`,
        `$${m}(${a}) ${fmtSigned(b)} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(2, 8);
    const ans = 2 * a;
    return {
      id: makeId('t6-limits', tier),
      skillId: 't6-limits',
      tier,
      prompt: `Direct substitution gives $0/0$ — a removable pinhole! Simplify and find the exact limit:`,
      promptLatex: `\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}`,
      kind: 'number',
      placeholder: 'Enter limit value',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Factor the numerator as a difference of squares: $x^2 - ${a * a} = (x - ${a})(x + ${a})$, then cancel the common factor!`,
      walkthroughSteps: [
        `Factor the top: $\\frac{(x - ${a})(x + ${a})}{x - ${a}}$.`,
        `For all $x \\ne ${a}$, the $(x - ${a})$ factor cancels cleanly, leaving simply $x + ${a}$.`,
        `Now let $x \\to ${a}$: $${a} + ${a} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Limit at infinity of rational function
  const p = randInt(2, 9);
  const s = pick([1, 2, 3, 4]);
  const q = randInt(-5, 7);
  const r = randInt(1, 9);
  const t = randInt(1, 8);
  const ans = formatFraction(p, s);
  return {
    id: makeId('t6-limits', tier),
    skillId: 't6-limits',
    tier,
    prompt: `As $x$ grows enormously large ($x \\to \\infty$), which value does this ratio settle toward?`,
    promptLatex: `\\lim_{x \\to \\infty} \\frac{${p}x^2 ${fmtSigned(q)}x + ${r}}{${s === 1 ? '' : s}x^2 + ${t}}`,
    kind: ans.includes('/') ? 'fraction' : 'number',
    placeholder: 'e.g. 3/2 or 4',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(p, s),
    visualHint: `When $x$ is huge (like $1{,}000{,}000$), the $x^2$ terms completely dwarf the smaller terms — just compare their leading coefficients!`,
    walkthroughSteps: [
      `Divide top and bottom by $x^2$: $\\frac{${p} ${fmtSigned(q)}/x + ${r}/x^2}{${s} + ${t}/x^2}$.`,
      `As $x \\to \\infty$, every term with $x$ in the denominator vanishes to $0$.`,
      `The ratio settles calmly to $${fracLatex(p, s)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT6Derivatives: SkillGenerator = (tier) => {
  if (tier === 1) {
    const c = randInt(1, 5);
    const n = pick([2, 3]);
    const x0 = randInt(1, 4);
    const slope = c * n * Math.pow(x0, n - 1);
    return {
      id: makeId('t6-derivatives', tier),
      skillId: 't6-derivatives',
      tier,
      prompt: `Find the instantaneous slope $f'(${x0})$ of the curve $f(x) = ${c === 1 ? '' : c}x^{${n}}$ at $x = ${x0}$:`,
      promptLatex: `f(x) = ${c === 1 ? '' : c}x^{${n}} \\implies f'(${x0}) = ?`,
      kind: 'number',
      placeholder: 'Slope',
      correctAnswer: `${slope}`,
      displayAnswerLatex: `${slope}`,
      visualHint: `Use the power rule: bring the exponent $${n}$ down in front and drop the exponent by $1$, then plug in $x = ${x0}$.`,
      walkthroughSteps: [
        `Apply the power rule: $f'(x) = ${c} \\cdot ${n}x^{${n - 1}} = ${c * n}x${n - 1 === 1 ? '' : `^{${n - 1}}`}$.`,
        `Evaluate at $x = ${x0}$: $f'(${x0}) = ${c * n}(${x0})${n - 1 === 1 ? '' : `^{${n - 1}}`} = ${slope}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(1, 3);
    const b = randInt(-4, 5) || 2;
    const c = randInt(-5, 6);
    const d = randInt(-7, 7);
    const x0 = randInt(-2, 3);
    const slope = 3 * a * x0 * x0 + 2 * b * x0 + c;
    return {
      id: makeId('t6-derivatives', tier),
      skillId: 't6-derivatives',
      tier,
      prompt: `Find the derivative $f'(${x0})$ for the polynomial below:`,
      promptLatex: `f(x) = ${a === 1 ? '' : a}x^3 ${fmtSigned(b)}x^2 ${fmtSigned(c)}x ${fmtSigned(d)}`,
      kind: 'number',
      placeholder: "f'(x0) = ?",
      correctAnswer: `${slope}`,
      displayAnswerLatex: `${slope}`,
      visualHint: `Differentiate each term independently (and remember the constant $${d}$ vanishes to $0$ because a flat shift has zero slope!).`,
      walkthroughSteps: [
        `Differentiate term by term: $f'(x) = ${3 * a}x^2 ${fmtSigned(2 * b)}x ${fmtSigned(c)}$.`,
        `Plug in $x = ${x0}$: $${3 * a}(${x0})^2 ${fmtSigned(2 * b)}(${x0}) ${fmtSigned(c)} = ${slope}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Horizontal tangent (where f'(x) = 0)
  const a = randInt(1, 4);
  const h = randInt(-5, 6) || 3;
  const b = -2 * a * h;
  const c = randInt(-8, 9);
  return {
    id: makeId('t6-derivatives', tier),
    skillId: 't6-derivatives',
    tier,
    prompt: `At what $x$-value does the curve $f(x) = ${a === 1 ? '' : a}x^2 ${fmtSigned(b)}x ${fmtSigned(c)}$ have a completely flat (horizontal) tangent line?`,
    promptLatex: `f'(x) = 0 \\quad \\text{for } f(x) = ${a === 1 ? '' : a}x^2 ${fmtSigned(b)}x ${fmtSigned(c)}`,
    kind: 'number',
    placeholder: 'x = ?',
    correctAnswer: `${h}`,
    displayAnswerLatex: `${h}`,
    visualHint: `A horizontal tangent means instantaneous slope $= 0$. Compute $f'(x)$ and set it equal to $0$!`,
    walkthroughSteps: [
      `Differentiate: $f'(x) = ${2 * a}x ${fmtSigned(b)}$.`,
      `Set the slope to $0$: $${2 * a}x ${fmtSigned(b)} = 0 \\implies x = ${h}$.`,
    ],
    encouragement: enc(),
  };
};

const genT6ChainRules: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(2, 4);
    const b = randInt(-3, 4) || 1;
    const x0 = randInt(0, 2);
    const inner = a * x0 + b;
    const ans = 2 * inner * a;
    return {
      id: makeId('t6-chain-rules', tier),
      skillId: 't6-chain-rules',
      tier,
      prompt: `Use the chain rule to find $f'(${x0})$ for $f(x) = (${fmtLinearExpr(a, b)})^2$:`,
      promptLatex: `f(x) = (${fmtLinearExpr(a, b)})^2 \\implies f'(${x0}) = ?`,
      kind: 'number',
      placeholder: "f'(x0) = ?",
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Differentiate the outer square ($2(\\text{inside})$) AND multiply by the inner gear's speed ($${a}$)!`,
      walkthroughSteps: [
        `Outer derivative $\\times$ inner derivative: $f'(x) = 2(${fmtLinearExpr(a, b)}) \\cdot ${a} = ${2 * a}(${fmtLinearExpr(a, b)})$.`,
        `Evaluate at $x = ${x0}$: inside is $${inner}$, so $f'(${x0}) = ${2 * a}(${inner}) = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const fVal = randInt(-3, 6);
    const fpVal = randInt(-4, 5);
    const gVal = randInt(-3, 6);
    const gpVal = randInt(-4, 5);
    const ans = fpVal * gVal + fVal * gpVal;
    return {
      id: makeId('t6-chain-rules', tier),
      skillId: 't6-chain-rules',
      tier,
      prompt: `At $x = 2$, suppose $f(2) = ${fVal}$, $f'(2) = ${fpVal}$, $g(2) = ${gVal}$, and $g'(2) = ${gpVal}$. Use the product rule to find $(fg)'(2)$:`,
      promptLatex: `(fg)'(2) = f'(2)g(2) + f(2)g'(2)`,
      kind: 'number',
      placeholder: 'Enter integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Remember the growing rectangle: sum the two edge strips $f'g + fg'$ (never just $f' \\cdot g'$!).`,
      walkthroughSteps: [
        `First strip: $f'(2)g(2) = (${fpVal})(${gVal}) = ${fpVal * gVal}$.`,
        `Second strip: $f(2)g'(2) = (${fVal})(${gpVal}) = ${fVal * gpVal}$.`,
        `Add them: $${fpVal * gVal} + (${fVal * gpVal}) = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Classic optimization — max rectangular area for fixed perimeter 4s
  const side = randInt(4, 15);
  const perim = 4 * side;
  const maxArea = side * side;
  return {
    id: makeId('t6-chain-rules', tier),
    skillId: 't6-chain-rules',
    tier,
    prompt: `You have $${perim}$ meters of fencing to enclose a rectangular garden. What is the MAXIMUM possible area (in $\\text{m}^2$) you can enclose?`,
    promptLatex: `A(x) = x(${2 * side} - x)`,
    kind: 'number',
    placeholder: 'Maximum area',
    correctAnswer: `${maxArea}`,
    displayAnswerLatex: `${maxArea}`,
    visualHint: `With half-perimeter $${2 * side}$, the area is $A(x) = ${2 * side}x - x^2$. Set $A'(x) = 0$ to find the optimal side length!`,
    walkthroughSteps: [
      `Express area in one variable: $A(x) = ${2 * side}x - x^2$.`,
      `Differentiate and set to $0$: $A'(x) = ${2 * side} - 2x = 0 \\implies x = ${side}$ meters (a perfect square!).`,
      `Plug $x = ${side}$ back in: $A_{\\max} = ${side} \\times ${side} = ${maxArea}\\text{ m}^2$.`,
    ],
    encouragement: enc(),
  };
};

const genT6Integrals: SkillGenerator = (tier) => {
  if (tier === 1) {
    const m = randInt(1, 4) * 2; // even so (m/2)*b^2 is clean integer
    const b = randInt(2, 6);
    const ans = (m / 2) * b * b;
    return {
      id: makeId('t6-integrals', tier),
      skillId: 't6-integrals',
      tier,
      prompt: `Evaluate this definite integral (you can check it both by antiderivative AND as the area of a right triangle!):`,
      promptLatex: `\\int_0^{${b}} ${m}x\\,dx`,
      kind: 'number',
      placeholder: 'Enter exact area',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `An antiderivative of $${m}x$ is $${m / 2}x^2$ — or picture a triangle with base $${b}$ and height $${m * b}$!`,
      walkthroughSteps: [
        `Find an antiderivative: $F(x) = ${m / 2}x^2$ (check: $F'(x) = ${m}x$).`,
        `Evaluate $F(${b}) - F(0) = ${m / 2}(${b})^2 - 0 = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const k = pick([3, 6, 9]);
    const b = randInt(2, 4);
    const coeff = k / 3;
    const ans = coeff * Math.pow(b, 3);
    return {
      id: makeId('t6-integrals', tier),
      skillId: 't6-integrals',
      tier,
      prompt: `Use the Fundamental Theorem of Calculus to find the exact area under the curve:`,
      promptLatex: `\\int_0^{${b}} ${k}x^2\\,dx`,
      kind: 'number',
      placeholder: 'Enter exact value',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Reverse the power rule: raise the exponent from $2$ to $3$ and divide by $3$ ($\\int ${k}x^2\\,dx = ${coeff === 1 ? '' : coeff}x^3$).`,
      walkthroughSteps: [
        `Find an antiderivative: $F(x) = \\frac{${k}}{3}x^3 = ${coeff === 1 ? '' : coeff}x^3$.`,
        `Subtract endpoint values: $F(${b}) - F(0) = ${coeff === 1 ? '' : `${coeff} \\cdot `}${b}^3 - 0 = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Nonzero lower bound polynomial integral
  const a = randInt(1, 2);
  const b = a + randInt(1, 2);
  const c1 = pick([3, 6]);
  const c2 = pick([2, 4]);
  const c3 = randInt(1, 4);
  const F = (x: number) => (c1 / 3) * x * x * x + (c2 / 2) * x * x + c3 * x;
  const fb = F(b);
  const fa = F(a);
  const ans = fb - fa;
  return {
    id: makeId('t6-integrals', tier),
    skillId: 't6-integrals',
    tier,
    prompt: `Evaluate the definite integral from $x = ${a}$ to $x = ${b}$:`,
    promptLatex: `\\int_{${a}}^{${b}} (${c1}x^2 + ${c2}x + ${c3})\\,dx`,
    kind: 'number',
    placeholder: 'Enter exact value',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Find $F(x)$ term-by-term, then carefully compute $F(${b}) - F(${a})$ (remember the lower limit is $${a}$, not $0$!).`,
    walkthroughSteps: [
      `Antiderivative: $F(x) = ${c1 / 3 === 1 ? '' : c1 / 3}x^3 + ${c2 / 2 === 1 ? '' : c2 / 2}x^2 + ${c3}x$.`,
      `Evaluate endpoints: $F(${b}) = ${fb}$ and $F(${a}) = ${fa}$.`,
      `Subtract: $F(${b}) - F(${a}) = ${fb} - ${fa} = ${ans}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// TIER 7: Probability, Statistics & Thinking Under Uncertainty
// ---------------------------------------------------------------------------

const genT7Combinatorics: SkillGenerator = (tier) => {
  if (tier === 1) {
    const shirts = randInt(3, 6);
    const pants = randInt(2, 5);
    const shoes = randInt(2, 4);
    const ans = shirts * pants * shoes;
    return {
      id: makeId('t7-combinatorics', tier),
      skillId: 't7-combinatorics',
      tier,
      prompt: `A traveler packs $${shirts}$ shirts, $${pants}$ pairs of pants, and $${shoes}$ pairs of shoes. How many distinct outfits can they assemble?`,
      promptLatex: `${shirts} \\times ${pants} \\times ${shoes}`,
      kind: 'number',
      placeholder: 'Total outfits',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Each independent choice branches the tree of possibilities — simply multiply the options in each slot!`,
      walkthroughSteps: [
        `Apply the Fundamental Counting Principle across the three independent slots.`,
        `$${shirts} \\times ${pants} \\times ${shoes} = ${ans}$ distinct outfits.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const isPerm = randInt(0, 1) === 1;
    const n = randInt(5, 8);
    const k = pick([2, 3]);
    const ans = isPerm ? nPr(n, k) : nCr(n, k);
    return {
      id: makeId('t7-combinatorics', tier),
      skillId: 't7-combinatorics',
      tier,
      prompt: isPerm
        ? `In a race with $${n}$ runners, how many different ways can the top $${k}$ ordered podium spots be awarded?`
        : `From a club of $${n}$ friends, how many different unordered teams of $${k}$ people can be chosen?`,
      promptLatex: isPerm ? `P(${n}, ${k}) = \\frac{${n}!}{(${n}-${k})!}` : `\\binom{${n}}{${k}} = \\frac{${n}!}{${k}!(${n}-${k})!}`,
      kind: 'number',
      placeholder: 'Enter count',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: isPerm
        ? `Order MATTERS for a podium! Fill $${k}$ slots starting with $${n}$ choices, then $${n - 1}$, and so on.`
        : `Order does NOT matter for a team! Count the ordered slots ($${nPr(n, k)}$), then divide out the $${k}! = ${factorial(k)}$ duplicate rearrangements.`,
      walkthroughSteps: isPerm
        ? [
            `Fill the $${k}$ ordered podium slots: $${k === 2 ? `${n} \\times ${n - 1}` : `${n} \\times ${n - 1} \\times ${n - 2}`}$.`,
            `Multiply to get $P(${n}, ${k}) = ${ans}$.`,
          ]
        : [
            `Ordered picks: $P(${n}, ${k}) = ${nPr(n, k)}$.`,
            `Divide by $${k}! = ${factorial(k)}$ because team order does not matter: $\\frac{${nPr(n, k)}}{${factorial(k)}} = ${ans}$.`,
          ],
      encouragement: enc(),
    };
  }

  // Tier 3: Probability of drawing 2 red marbles without replacement
  const red = randInt(3, 6);
  const blue = randInt(2, 5);
  const total = red + blue;
  const num = nCr(red, 2);
  const den = nCr(total, 2);
  const ans = formatFraction(num, den);
  return {
    id: makeId('t7-combinatorics', tier),
    skillId: 't7-combinatorics',
    tier,
    prompt: `A velvet pouch holds $${red}$ red marbles and $${blue}$ blue marbles. If you draw $2$ marbles at random without replacement, what is the probability BOTH are red? (Enter a simplified fraction.)`,
    promptLatex: `P(\\text{2 red}) = \\frac{\\binom{${red}}{2}}{\\binom{${total}}{2}}`,
    kind: 'fraction',
    placeholder: 'e.g. 2/7',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(num, den),
    visualHint: `Multiply step-by-step probabilities ($\\frac{${red}}{${total}} \\times \\frac{${red - 1}}{${total - 1}}$) — or divide $\\binom{${red}}{2}$ by $\\binom{${total}}{2}$!`,
    walkthroughSteps: [
      `Ways to choose $2$ red marbles: $\\binom{${red}}{2} = ${num}$.`,
      `Total ways to choose any $2$ marbles from $${total}$: $\\binom{${total}}{2} = ${den}$.`,
      `Divide and simplify: $\\frac{${num}}{${den}} = ${fracLatex(num, den)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT7Bayes: SkillGenerator = (tier) => {
  if (tier === 1) {
    const both = randInt(6, 18);
    const onlyB = randInt(4, 16);
    const totalB = both + onlyB;
    const ans = formatFraction(both, totalB);
    return {
      id: makeId('t7-bayes', tier),
      skillId: 't7-bayes',
      tier,
      prompt: `In a survey of cafe regulars, $${totalB}$ people ordered espresso, and $${both}$ of those espresso drinkers also ordered a croissant. Given that a customer ordered espresso, what is the probability they also ordered a croissant?`,
      promptLatex: `P(\\text{Croissant} \\mid \\text{Espresso})`,
      kind: 'fraction',
      placeholder: 'e.g. 3/5',
      correctAnswer: ans,
      displayAnswerLatex: fracLatex(both, totalB),
      visualHint: `Conditioning on "ordered espresso" shrinks your entire universe down to just those $${totalB}$ people!`,
      walkthroughSteps: [
        `Zoom into the conditioned group: $${totalB}$ espresso drinkers.`,
        `Count how many in that group also got a croissant: $${both}$.`,
        `Reduce the fraction: $\\frac{${both}}{${totalB}} = ${fracLatex(both, totalB)}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // Clean sequential probability P(A and B) = P(A) * P(B|A)
    const pA_n = pick([1, 2, 3]);
    const pA_d = pick([4, 5]);
    const pB_n = pick([1, 2, 3]);
    const pB_d = pick([3, 4, 5]);
    const rawN = pA_n * pB_n;
    const rawD = pA_d * pB_d;
    const ans = formatFraction(rawN, rawD);
    return {
      id: makeId('t7-bayes', tier),
      skillId: 't7-bayes',
      tier,
      prompt: `Suppose $P(A) = ${fracLatex(pA_n, pA_d)}$ and $P(B \\mid A) = ${fracLatex(pB_n, pB_d)}$. Find the joint probability $P(A \\text{ and } B)$ as a simplified fraction:`,
      promptLatex: `P(A \\cap B) = P(A) \\cdot P(B \\mid A)`,
      kind: 'fraction',
      placeholder: 'e.g. 3/20',
      correctAnswer: ans,
      displayAnswerLatex: fracLatex(rawN, rawD),
      visualHint: `For both $A$ and $B$ to happen, first $A$ must happen ($P(A)$), and THEN $B$ must happen given $A$ ($P(B \\mid A)$).`,
      walkthroughSteps: [
        `Multiply along the probability tree: $\\frac{${pA_n}}{${pA_d}} \\times \\frac{${pB_n}}{${pB_d}} = \\frac{${rawN}}{${rawD}}$.`,
        `Simplify to lowest terms: $${fracLatex(rawN, rawD)}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Full Bayes' Theorem via natural frequencies!
  const scenarios = [
    { pop: 1000, sick: 100, sensPct: 80, fpPct: 10, tp: 80, fp: 90 },
    { pop: 1000, sick: 50, sensPct: 80, fpPct: 20, tp: 40, fp: 190 },
    { pop: 1000, sick: 200, sensPct: 90, fpPct: 15, tp: 180, fp: 120 },
    { pop: 1000, sick: 100, sensPct: 90, fpPct: 10, tp: 90, fp: 90 },
    { pop: 1000, sick: 200, sensPct: 75, fpPct: 25, tp: 150, fp: 200 },
  ] as const;
  const s = pick(scenarios);
  const healthy = s.pop - s.sick;
  const totalPos = s.tp + s.fp;
  const ans = formatFraction(s.tp, totalPos);
  return {
    id: makeId('t7-bayes', tier),
    skillId: 't7-bayes',
    tier,
    prompt: `In a town of $${s.pop}$ people, $${s.sick}$ have a condition and $${healthy}$ do not. A test catches $${s.sensPct}\\%$ of people with the condition (true positives) but falsely flags $${s.fpPct}\\%$ of healthy people (false positives). If someone tests POSITIVE, what is the exact probability they truly have the condition?`,
    promptLatex: `P(\\text{Condition} \\mid \\text{Positive}) = \\frac{\\text{True Positives}}{\\text{All Positives}}`,
    kind: 'fraction',
    placeholder: 'e.g. 1/2 or 3/5',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(s.tp, totalPos),
    visualHint: `Count real people! Find how many of the $${s.sick}$ sick people test positive, and how many of the $${healthy}$ healthy people falsely test positive.`,
    walkthroughSteps: [
      `True positives: $${s.sensPct}\\%$ of $${s.sick} = ${s.tp}$ people.`,
      `False positives: $${s.fpPct}\\%$ of $${healthy} = ${s.fp}$ people.`,
      `Total positive tests: $${s.tp} + ${s.fp} = ${totalPos}$ people.`,
      `Posterior probability: $\\frac{${s.tp}}{${totalPos}} = ${fracLatex(s.tp, totalPos)}$.`,
    ],
    encouragement: enc(),
  };
};

const genT7ExpectedVal: SkillGenerator = (tier) => {
  if (tier === 1) {
    const den = pick([2, 4, 5]);
    const win = den * randInt(2, 8);
    const ev = win / den;
    return {
      id: makeId('t7-expected-val', tier),
      skillId: 't7-expected-val',
      tier,
      prompt: `A fair spinner wins you $${win}$ points with probability $\\frac{1}{${den}}$ and $0$ points otherwise. What is your expected value $E[X]$ per spin?`,
      promptLatex: `E[X] = ${win} \\cdot \\frac{1}{${den}} + 0 \\cdot \\frac{${den - 1}}{${den}}`,
      kind: 'number',
      placeholder: 'Expected points',
      correctAnswer: `${ev}`,
      displayAnswerLatex: `${ev}`,
      visualHint: `Multiply each possible payoff by its probability and add them together to find the long-run average.`,
      walkthroughSteps: [
        `Multiply each outcome by its chance: $${win} \\times \\frac{1}{${den}} + 0 = ${ev}$.`,
        `Over many spins, you average $${ev}$ points per spin.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // 3-outcome distribution with clean integer EV
    const a = randInt(2, 6);
    const b = randInt(8, 14);
    const c = randInt(16, 24);
    // Probabilities 1/4, 1/2, 1/4 -> ensure (a + 2b + c) is divisible by 4 by adjusting c
    const rem = (a + 2 * b + c) % 4;
    const cAdj = rem === 0 ? c : c + (4 - rem);
    const ev = (a + 2 * b + cAdj) / 4;
    return {
      id: makeId('t7-expected-val', tier),
      skillId: 't7-expected-val',
      tier,
      prompt: `A reward chest pays $${a}$ coins ($25\\%$ chance), $${b}$ coins ($50\\%$ chance), or $${cAdj}$ coins ($25\\%$ chance). What is the expected number of coins $E[X]$?`,
      promptLatex: `E[X] = 0.25(${a}) + 0.50(${b}) + 0.25(${cAdj})`,
      kind: 'number',
      placeholder: 'Expected coins',
      correctAnswer: `${ev}`,
      displayAnswerLatex: `${ev}`,
      visualHint: `Weight each payoff by its probability ($0.25$, $0.50$, and $0.25$) and sum all three pieces.`,
      walkthroughSteps: [
        `Compute each weighted piece: $0.25(${a}) = ${roundClean(0.25 * a)}$, $0.50(${b}) = ${roundClean(0.5 * b)}$, and $0.25(${cAdj}) = ${roundClean(0.25 * cAdj)}$.`,
        `Sum the pieces: $E[X] = ${ev}$ coins.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Variance / Standard Deviation of a clean symmetric distribution
  const mu = randInt(5, 20);
  const d = randInt(2, 7);
  const askVar = randInt(0, 1) === 1;
  const lo = mu - d;
  const hi = mu + d;
  const variance = d * d;
  return {
    id: makeId('t7-expected-val', tier),
    skillId: 't7-expected-val',
    tier,
    prompt: `A random variable $X$ takes the value $${lo}$ with probability $0.5$ and $${hi}$ with probability $0.5$ (mean $\\mu = ${mu}$). What is its ${askVar ? 'variance $\\operatorname{Var}(X)$' : 'standard deviation $\\sigma$'}?`,
    promptLatex: askVar ? `\\operatorname{Var}(X) = E[(X - ${mu})^2]` : `\\sigma = \\sqrt{\\operatorname{Var}(X)}`,
    kind: 'number',
    placeholder: askVar ? 'Variance' : 'Standard deviation',
    correctAnswer: `${askVar ? variance : d}`,
    displayAnswerLatex: `${askVar ? variance : d}`,
    visualHint: `Both outcomes sit exactly $${d}$ units away from the mean $${mu}$! Square the distance for variance, or keep it as-is for $\\sigma$.`,
    walkthroughSteps: [
      `Deviations from the mean $\\mu = ${mu}$ are $-${d}$ and $+${d}$.`,
      `Squared deviations are both $(${d})^2 = ${variance}$, so $\\operatorname{Var}(X) = 0.5(${variance}) + 0.5(${variance}) = ${variance}$.`,
      askVar
        ? `Therefore $\\operatorname{Var}(X) = ${variance}$.`
        : `Take the square root to return to original units: $\\sigma = \\sqrt{${variance}} = ${d}$.`,
    ],
    encouragement: enc(),
  };
};

const genT7Distributions: SkillGenerator = (tier) => {
  if (tier === 1) {
    const mu = pick([50, 70, 100, 120]);
    const sigma = pick([4, 5, 10, 15]);
    const z = pick([-2, -1, 1, 2, 3]);
    const x = mu + z * sigma;
    return {
      id: makeId('t7-distributions', tier),
      skillId: 't7-distributions',
      tier,
      prompt: `Test scores follow a normal distribution with mean $\\mu = ${mu}$ and standard deviation $\\sigma = ${sigma}$. What is the $z$-score of a score $x = ${x}$?`,
      promptLatex: `z = \\frac{x - \\mu}{\\sigma}`,
      kind: 'number',
      placeholder: 'z = ?',
      correctAnswer: `${z}`,
      displayAnswerLatex: `${z}`,
      visualHint: `Ask: "How many standard deviations ($${sigma}$) above or below the mean ($${mu}$) is $${x}$?"`,
      walkthroughSteps: [
        `Find the signed gap from the mean: $x - \\mu = ${x} - ${mu} = ${x - mu}$.`,
        `Measure that gap in units of $\\sigma = ${sigma}$: $z = \\frac{${x - mu}}{${sigma}} = ${z}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const bank = [
      {
        desc: 'within $1$ standard deviation of the mean (between $\\mu - \\sigma$ and $\\mu + \\sigma$)',
        val: '68%',
        why: 'By the Empirical Rule ($68$-$95$-$99.7$), about $68\\%$ of data falls inside $\\mu \\pm 1\\sigma$.',
      },
      {
        desc: 'within $2$ standard deviations of the mean (between $\\mu - 2\\sigma$ and $\\mu + 2\\sigma$)',
        val: '95%',
        why: 'By the Empirical Rule ($68$-$95$-$99.7$), about $95\\%$ of data falls inside $\\mu \\pm 2\\sigma$.',
      },
      {
        desc: 'between the mean $\\mu$ and $\\mu + \\sigma$ (the upper half of the middle band)',
        val: '34%',
        why: 'Because the bell curve is perfectly symmetric, half of the $68\\%$ middle band ($34\\%$) lies between $\\mu$ and $\\mu + \\sigma$.',
      },
      {
        desc: 'ABOVE $\\mu + 2\\sigma$ (the upper extreme tail)',
        val: '2.5%',
        why: '$95\\%$ lies inside $\\mu \\pm 2\\sigma$, leaving $5\\%$ split equally across the two outer tails — so $2.5\\%$ lies above $\\mu + 2\\sigma$.',
      },
    ] as const;
    const item = pick(bank);
    const choices = buildChoices(
      { label: item.val, value: item.val },
      [
        { label: '68%', value: '68%' },
        { label: '95%', value: '95%' },
        { label: '34%', value: '34%' },
        { label: '2.5%', value: '2.5%' },
        { label: '16%', value: '16%' },
      ]
    );
    return {
      id: makeId('t7-distributions', tier),
      skillId: 't7-distributions',
      tier,
      prompt: `Using the $68$-$95$-$99.7$ Empirical Rule for a normal bell curve, approximately what percentage of observations fall ${item.desc}?`,
      kind: 'choice',
      choices,
      correctAnswer: item.val,
      visualHint: `Picture the symmetric bell curve: $68\\%$ inside $\\pm 1\\sigma$, $95\\%$ inside $\\pm 2\\sigma$, and $99.7\\%$ inside $\\pm 3\\sigma$.`,
      walkthroughSteps: [
        `Recall the $68$-$95$-$99.7$ rule and the left-right symmetry around $\\mu$.`,
        item.why,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Central Limit Theorem — Standard Error of the Mean sigma / sqrt(n)
  const rootN = pick([2, 3, 4, 5, 6, 10]);
  const n = rootN * rootN;
  const se = randInt(2, 6);
  const sigma = se * rootN;
  return {
    id: makeId('t7-distributions', tier),
    skillId: 't7-distributions',
    tier,
    prompt: `Individual measurements have standard deviation $\\sigma = ${sigma}$. By the Central Limit Theorem, if you average a random sample of $n = ${n}$ measurements, what is the standard error $\\sigma_{\\bar{x}} = \\frac{\\sigma}{\\sqrt{n}}$ of the sample mean?`,
    promptLatex: `\\sigma_{\\bar{x}} = \\frac{${sigma}}{\\sqrt{${n}}}`,
    kind: 'number',
    placeholder: 'Standard error',
    correctAnswer: `${se}`,
    displayAnswerLatex: `${se}`,
    visualHint: `Averaging $n$ independent samples shrinks noise by $\\sqrt{n}$ — not by $n$! Compute $\\sqrt{${n}} = ${rootN}$ first.`,
    walkthroughSteps: [
      `Find the square root of the sample size: $\\sqrt{${n}} = ${rootN}$.`,
      `Divide the individual standard deviation by $${rootN}$: $\\sigma_{\\bar{x}} = \\frac{${sigma}}{${rootN}} = ${se}$.`,
    ],
    encouragement: enc(),
  };
};

// ---------------------------------------------------------------------------
// Registry of all 36 skill generators
// ---------------------------------------------------------------------------

const GENERATORS: Record<string, SkillGenerator> = {
  // Tier Foundations (Grades 3-5)
  'tf-place-rounding': (tier) => generateRichQuestion('tf-place-rounding', tier, false)!,
  'tf-mult-arrays': (tier) => generateRichQuestion('tf-mult-arrays', tier, false)!,
  'tf-intro-fractions': (tier) => generateRichQuestion('tf-intro-fractions', tier, false)!,
  'tf-grids': (tier) => generateRichQuestion('tf-grids', tier, false)!,
  // Tier 0
  't0-negatives': genT0Negatives,
  't0-fractions': genT0Fractions,
  't0-percentages': genT0Percentages,
  't0-primes-mod': genT0PrimesMod,
  // Tier 1
  't1-variables': genT1Variables,
  't1-linear-eq': genT1LinearEq,
  't1-exponents': genT1Exponents,
  't1-roots-sci': genT1RootsSci,
  // Tier 2
  't2-slopes': genT2Slopes,
  't2-systems': genT2Systems,
  't2-quadratics': genT2Quadratics,
  't2-exp-logs': genT2ExpLogs,
  // Tier 3
  't3-angles': genT3Angles,
  't3-pythagoras': genT3Pythagoras,
  't3-circles': genT3Circles,
  't3-area-vol': genT3AreaVol,
  // Tier 4
  't4-unit-circle': genT4UnitCircle,
  't4-right-trig': genT4RightTrig,
  't4-waves': genT4Waves,
  't4-identities': genT4Identities,
  // Tier 5
  't5-vectors': genT5Vectors,
  't5-dot-product': genT5DotProduct,
  't5-matrices': genT5Matrices,
  't5-det-eigen': genT5DetEigen,
  // Tier 6
  't6-limits': genT6Limits,
  't6-derivatives': genT6Derivatives,
  't6-chain-rules': genT6ChainRules,
  't6-integrals': genT6Integrals,
  // Tier 7
  't7-combinatorics': genT7Combinatorics,
  't7-bayes': genT7Bayes,
  't7-expected-val': genT7ExpectedVal,
  't7-distributions': genT7Distributions,
};

export function generateQuestion(skillId: string, tier: QuestionTier): Question {
  // Blend 65% rich visual/interactive/word-problem variants with 35% procedural fluency
  if (Math.random() < 0.65) {
    const rich = generateRichQuestion(skillId, tier, true);
    if (rich) return rich;
  }
  const generator = GENERATORS[skillId] ?? genT0Negatives;
  return generator(tier);
}

export function generateWorkedExample(skillId: string, tier: QuestionTier): Question {
  const rich = generateRichQuestion(skillId, tier, false);
  if (rich) return rich;
  const generator = GENERATORS[skillId] ?? genT0Negatives;
  return generator(tier);
}

// ---------------------------------------------------------------------------
// Low-Stress 8-Tier Diagnostic Placement Questions (1 per tier)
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
      prompt: 'What is the instantaneous slope $f\'(3)$ of the parabola $f(x) = x^2$ at $x = 3$?',
      promptLatex: 'f(x) = x^2 \\implies f\'(3) = ?',
      kind: 'number',
      placeholder: 'Slope',
      correctAnswer: '6',
      displayAnswerLatex: '6',
      visualHint: 'By the power rule, the derivative of $x^2$ is $2x$.',
      walkthroughSteps: [
        'Differentiate $f(x) = x^2$ to get $f\'(x) = 2x$.',
        'Plug in $x = 3$: $f\'(3) = 2(3) = 6$.',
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
