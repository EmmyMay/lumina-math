import { formatFraction, gcd } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  roundClean,
  fmtSigned,
  fracLatex,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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

const richT0Negatives: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && (tier === 1 || Math.random() < 0.55)) {
    const start = randInt(-6, 4);
    const delta =
      tier === 1
        ? randInt(2, 6)
        : Math.random() < 0.5
          ? randInt(2, 5)
          : -randInt(2, 5);
    const end = Math.max(-8, Math.min(8, start + delta));
    const actualDelta = end - start;
    const isUndo = tier >= 2 && actualDelta > 0;
    const expr = isUndo ? `${start} - (-${actualDelta})` : `${start} ${fmtSigned(actualDelta)}`;

    return {
      id: makeRichId('t0-negatives', tier),
      skillId: 't0-negatives',
      tier,
      prompt: isUndo
        ? `Plot the result of $${expr}$ directly on the number line.`
        : `An elevator starts at floor $${start}$ and moves ${actualDelta > 0 ? `up $${actualDelta}$` : `down $${Math.abs(actualDelta)}$`} floors. Click the number line to plot where it stops.`,
      promptLatex: expr,
      visual: { type: 'number-line', min: -8, max: 8, start },
      kind: 'plot-number-line',
      correctAnswer: `${end}`,
      displayAnswerLatex: `${end}`,
      visualHint: isUndo
        ? `Subtracting a negative undoes a leftward move—walk $${actualDelta}$ units to the right from $${start}$.`
        : `Start at the gold dot ($${start}$) and count $${Math.abs(actualDelta)}$ ticks to the ${actualDelta >= 0 ? 'right' : 'left'}.`,
      walkthroughSteps: [
        `Locate the starting position $${start}$ on the number line.`,
        isUndo
          ? `Subtracting $-${actualDelta}$ is the same as adding $+${actualDelta}$: $${start} + ${actualDelta} = ${end}$.`
          : `Move $${Math.abs(actualDelta)}$ units ${actualDelta >= 0 ? 'right' : 'left'} to land on $${end}$.`,
      ],
    };
  }

  // Real-world multi-step signed word problem with live number line jump
  const depth = -randInt(2, 6);
  const step1 = randInt(3, 7);
  const step2 = tier === 3 ? -randInt(2, 5) : 0;
  const finalPos = depth + step1 + step2;

  return {
    id: makeRichId('t0-negatives', tier),
    skillId: 't0-negatives',
    tier,
    prompt:
      tier === 3
        ? `A diver starts at $${depth}\\text{ m}$ relative to sea level, swims up $${step1}\\text{ m}$, then descends $${Math.abs(step2)}\\text{ m}$. What is their final depth (in meters)?`
        : `The number line shows a jump starting at $${depth}$ and moving $+${step1}$ units right. Where does it land?`,
    promptLatex: tier === 3 ? `${depth} + ${step1} - ${Math.abs(step2)}` : `${depth} + ${step1}`,
    visual: {
      type: 'number-line',
      min: -8,
      max: 8,
      start: depth,
      jump: step1,
      label: 'First directed move shown',
    },
    kind: 'number',
    correctAnswer: `${finalPos}`,
    displayAnswerLatex: `${finalPos}`,
    visualHint: `Track each movement sequentially from $${depth}$: right adds, left subtracts.`,
    walkthroughSteps:
      tier === 3
        ? [
            `After rising $${step1}\\text{ m}$: $${depth} + ${step1} = ${depth + step1}\\text{ m}$.`,
            `After descending $${Math.abs(step2)}\\text{ m}$: $${depth + step1} - ${Math.abs(step2)} = ${finalPos}\\text{ m}$.`,
          ]
        : [
            `Start at $${depth}$ (that is $${Math.abs(depth)}$ units left of $0$).`,
            `Step $${step1}$ units right to reach $${finalPos}$.`,
          ],
  };
};

const richT0Fractions: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && tier <= 2 && Math.random() < 0.55) {
    const configs =
      tier === 1
        ? [
            { rows: 2, cols: 4, num: 3, den: 4, targetTiles: 6 },
            { rows: 2, cols: 3, num: 2, den: 3, targetTiles: 4 },
            { rows: 2, cols: 5, num: 3, den: 5, targetTiles: 6 },
          ]
        : [
            { rows: 3, cols: 4, num: 5, den: 6, targetTiles: 10 },
            { rows: 3, cols: 4, num: 2, den: 3, targetTiles: 8 },
            { rows: 2, cols: 6, num: 3, den: 4, targetTiles: 9 },
          ];
    const cfg = pick(configs);
    const total = cfg.rows * cfg.cols;

    return {
      id: makeRichId('t0-fractions', tier),
      skillId: 't0-fractions',
      tier,
      prompt: `Click tiles on the $${cfg.rows} \\times ${cfg.cols}$ grid so that exactly $\\frac{${cfg.num}}{${cfg.den}}$ of the whole rectangle is shaded.`,
      visual: { type: 'fraction-grid', rows: cfg.rows, cols: cfg.cols },
      kind: 'shade-grid',
      correctAnswer: `${cfg.num}/${cfg.den}`,
      displayAnswerLatex: `\\frac{${cfg.num}}{${cfg.den}} = \\frac{${cfg.targetTiles}}{${total}}`,
      visualHint: `There are $${total}$ equal tiles in total. Scale $\\frac{${cfg.num}}{${cfg.den}}$ so the denominator is $${total}$.`,
      walkthroughSteps: [
        `Count the total tiles: $${cfg.rows} \\times ${cfg.cols} = ${total}$.`,
        `Convert to an equivalent fraction: $\\frac{${cfg.num}}{${cfg.den}} = \\frac{${cfg.targetTiles}}{${total}}$, so shade any $${cfg.targetTiles}$ tiles.`,
      ],
    };
  }

  // Real-world recipe / area model word problem
  const rows = pick([3, 4]);
  const cols = pick([4, 5]);
  const a = randInt(1, rows - 1);
  const b = randInt(1, cols - 1);
  const prodNum = a * b;
  const prodDen = rows * cols;
  const ans = formatFraction(prodNum, prodDen);

  return {
    id: makeRichId('t0-fractions', tier),
    skillId: 't0-fractions',
    tier,
    prompt: `A baker uses $\\frac{${a}}{${rows}}$ of a pan of dough for morning loaves, and $\\frac{${b}}{${cols}}$ of that portion gets cinnamon swirl. What fraction of the entire pan has cinnamon swirl?`,
    promptLatex: `\\frac{${a}}{${rows}} \\times \\frac{${b}}{${cols}}`,
    visual: {
      type: 'fraction-grid',
      rows,
      cols,
      shaded: a * cols,
      secondaryShaded: prodNum,
      label: `Total grid = ${prodDen} parts; overlap = ${prodNum}`,
    },
    kind: 'fraction',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(prodNum, prodDen),
    visualHint: `Taking a fraction of a fraction means multiplying: multiply the numerators and denominators.`,
    walkthroughSteps: [
      `Multiply across: $\\frac{${a} \\times ${b}}{${rows} \\times ${cols}} = \\frac{${prodNum}}{${prodDen}}$.`,
      `Simplify to lowest terms: $${fracLatex(prodNum, prodDen)}$.`,
    ],
  };
};

const richT0Percentages: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && tier === 1 && Math.random() < 0.5) {
    const pct = pick([20, 30, 40, 60, 70, 80]);
    const tiles = pct / 10;
    return {
      id: makeRichId('t0-percentages', tier),
      skillId: 't0-percentages',
      tier,
      prompt: `A battery bar has $10$ equal cells. Click cells to show a $${pct}\\%$ charge.`,
      visual: { type: 'fraction-grid', rows: 2, cols: 5 },
      kind: 'shade-grid',
      correctAnswer: `${tiles}/10`,
      displayAnswerLatex: `${pct}\\% = \\frac{${tiles}}{10}`,
      visualHint: `Each of the $10$ cells represents $10\\%$. How many $10\\%$ cells make $${pct}\\%$?`,
      walkthroughSteps: [
        `Since $100\\% \\div 10 = 10\\%$ per cell, divide $${pct}\\%$ by $10\\%$.`,
        `Shade $${tiles}$ out of $10$ cells.`,
      ],
    };
  }

  const price = pick([40, 50, 60, 80, 120, 150, 200]);
  const discount = pick([10, 15, 20, 25, 30]);
  const sale = (price * (100 - discount)) / 100;
  const finalPrice = tier === 3 ? +(sale * 1.1).toFixed(2) : sale;

  return {
    id: makeRichId('t0-percentages', tier),
    skillId: 't0-percentages',
    tier,
    prompt:
      tier === 3
        ? `Headphones listed at $${price}$ dollars are discounted by $${discount}\\%$, and then a $10\\%$ sales tax is added to the sale price. What is the final checkout price in dollars?`
        : `A jacket priced at $${price}$ dollars is on sale for $${discount}\\%$ off. What is the sale price in dollars?`,
    visual: {
      type: 'fraction-grid',
      rows: 2,
      cols: 10,
      shaded: Math.round(((100 - discount) / 100) * 20),
      label: `You pay ${100 - discount}% of the original price`,
    },
    kind: 'number',
    correctAnswer: `${finalPrice}`,
    displayAnswerLatex: `${finalPrice}`,
    visualHint: `A $${discount}\\%$ discount means multiplying by $${(100 - discount) / 100}$.`,
    walkthroughSteps:
      tier === 3
        ? [
            `Apply the $${discount}\\%$ discount: $${price} \\times ${(100 - discount) / 100} = ${sale}$.`,
            `Add $10\\%$ tax on the discounted price: $${sale} \\times 1.10 = ${finalPrice}$.`,
          ]
        : [
            `Paying $${discount}\\%$ less leaves $${100 - discount}\\%$ of the price.`,
            `Multiply: $${price} \\times ${(100 - discount) / 100} = ${sale}$.`,
          ],
  };
};

const richT0PrimesMod: RichGen = (tier) => {
  const startHour = randInt(1, 11);
  const elapsed = tier === 1 ? randInt(6, 18) : tier === 2 ? randInt(25, 65) : randInt(75, 160);
  const raw = (startHour + elapsed) % 12;
  const clockAns = raw === 0 ? 12 : raw;

  return {
    id: makeRichId('t0-primes-mod', tier),
    skillId: 't0-primes-mod',
    tier,
    prompt: `A satellite logs an event at $${startHour}:00$ on a $12$-hour clock. What hour ($1$ through $12$) will the clock show exactly $${elapsed}$ hours later?`,
    promptLatex: `${startHour}:00 + ${elapsed}\\text{ h} \\pmod{12}`,
    visual: {
      type: 'number-line',
      min: 1,
      max: 12,
      highlight: startHour,
      label: `Start at ${startHour}:00 — advance ${elapsed} hours around the 12-hour clock`,
    },
    kind: 'number',
    correctAnswer: `${clockAns}`,
    displayAnswerLatex: `${clockAns}`,
    visualHint: `Every full $12$ hours brings the clock back to the exact same hour—only the remainder matters!`,
    walkthroughSteps: [
      `Divide $${elapsed}$ by $12$: $${elapsed} = 12 \\times ${Math.floor(elapsed / 12)} + ${elapsed % 12}$.`,
      `Advance $${elapsed % 12}$ hours past $${startHour}:00$ (wrapping at $12$) to land on $${clockAns}:00$.`,
    ],
  };
};

export const NUMBER_SENSE_GENERATORS: Record<string, SkillGenerator> = {
  't0-negatives': genT0Negatives,
  't0-fractions': genT0Fractions,
  't0-percentages': genT0Percentages,
  't0-primes-mod': genT0PrimesMod,
};

export const NUMBER_SENSE_RICH_GENERATORS: Record<string, RichGen> = {
  't0-negatives': richT0Negatives,
  't0-fractions': richT0Fractions,
  't0-percentages': richT0Percentages,
  't0-primes-mod': richT0PrimesMod,
};
