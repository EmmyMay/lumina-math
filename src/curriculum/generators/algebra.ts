import {
  makeId,
  makeRichId,
  randInt,
  pick,
  fmtSigned,
  fmtLinearTerm,
  fmtLinearExpr,
  buildChoices,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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

const richT1Variables: RichGen = (tier) => {
  const rate = randInt(12, 30);
  const setup = randInt(15, 45);
  const hours = tier === 1 ? randInt(2, 5) : randInt(4, 9);
  const total = rate * hours + setup;

  return {
    id: makeRichId('t1-variables', tier),
    skillId: 't1-variables',
    tier,
    prompt: `A recording studio charges a flat $${setup}$ dollar setup fee plus $${rate}$ dollars per hour ($C = ${rate}h + ${setup}$). What is the total cost in dollars for $h = ${hours}$ hours?`,
    promptLatex: `C(${hours}) = ${rate}(${hours}) + ${setup}`,
    visual: {
      type: 'balance-scale',
      leftX: hours,
      leftUnits: setup,
      rightX: 0,
      rightUnits: 0,
      rightLabel: '?',
      label: `Each x-block = $${rate} per hour`,
    },
    kind: 'number',
    correctAnswer: `${total}`,
    displayAnswerLatex: `${total}`,
    visualHint: `Substitute $h = ${hours}$ into the expression and multiply before adding the flat fee.`,
    walkthroughSteps: [
      `Multiply the hourly rate by hours: $${rate} \\times ${hours} = ${rate * hours}$.`,
      `Add the setup fee: $${rate * hours} + ${setup} = ${total}$.`,
    ],
  };
};

const richT1LinearEq: RichGen = (tier) => {
  const x = randInt(2, 9);
  const a = tier === 1 ? randInt(2, 4) : randInt(3, 5);
  const c = tier === 1 ? 0 : randInt(1, a - 1);
  const b = randInt(2, 12);
  const d = (a - c) * x + b;

  return {
    id: makeRichId('t1-linear-eq', tier),
    skillId: 't1-linear-eq',
    tier,
    prompt:
      c === 0
        ? `The balance scale is perfectly level. Each blue box weighs $x$ kg. Find the value of $x$.`
        : `Both pans hold identical blue $x$-boxes and unit weights, keeping the beam level. Solve for $x$.`,
    promptLatex: c === 0 ? `${a}x + ${b} = ${d}` : `${a}x + ${b} = ${c === 1 ? 'x' : `${c}x`} + ${d}`,
    visual: {
      type: 'balance-scale',
      leftX: a,
      leftUnits: b,
      rightX: c,
      rightUnits: d,
      label: 'Keep both pans equal at every step',
    },
    kind: 'number',
    correctAnswer: `${x}`,
    displayAnswerLatex: `${x}`,
    visualHint:
      c === 0
        ? `Subtract $${b}$ from both pans first, then divide by $${a}$.`
        : `Remove $${c}x$ from both sides, then subtract $${b}$ from both sides.`,
    walkthroughSteps:
      c === 0
        ? [
            `Subtract $${b}$ from both sides: $${a}x = ${d - b}$.`,
            `Divide both sides by $${a}$: $x = \\frac{${d - b}}{${a}} = ${x}$.`,
          ]
        : [
            `Subtract $${c === 1 ? 'x' : `${c}x`}$ from both sides: $${a - c}x + ${b} = ${d}$.`,
            `Subtract $${b}$ from both sides: $${a - c}x = ${d - b}$.`,
            `Divide by $${a - c}$: $x = ${x}$.`,
          ],
  };
};

const richT1Exponents: RichGen = (tier) => {
  const init = pick([5, 10, 25, 50]);
  const hours = tier === 1 ? randInt(2, 4) : tier === 2 ? randInt(3, 5) : randInt(4, 6);
  const ans = init * Math.pow(2, hours);

  return {
    id: makeRichId('t1-exponents', tier),
    skillId: 't1-exponents',
    tier,
    prompt: `A yeast culture starts with $${init}$ cells and **doubles every hour** ($N = ${init} \\cdot 2^t$). How many cells are present after $t = ${hours}$ hours?`,
    promptLatex: `${init} \\cdot 2^{${hours}}`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: 6,
      expCurve: { base: 2, scale: 0.25, color: '#fbbf24' },
      caption: 'Exponential doubling curves upward rapidly',
    },
    kind: 'number',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Compute the power $2^{${hours}}$ first, then multiply by the starting count $${init}$.`,
    walkthroughSteps: [
      `Evaluate the doubling factor: $2^{${hours}} = ${Math.pow(2, hours)}$.`,
      `Multiply by the initial population: $${init} \\times ${Math.pow(2, hours)} = ${ans}$.`,
    ],
  };
};

const richT1RootsSci: RichGen = (tier) => {
  const side = tier === 1 ? randInt(4, 9) : tier === 2 ? randInt(10, 15) : randInt(16, 22);
  const area = side * side;
  const perim = 4 * side;

  return {
    id: makeRichId('t1-roots-sci', tier),
    skillId: 't1-roots-sci',
    tier,
    prompt:
      tier === 3
        ? `A square solar panel has an area of $${area}\\text{ m}^2$. What is its **perimeter** (total edge length around all $4$ sides)?`
        : `A square courtyard has an area of $${area}\\text{ m}^2$. How long is one side of the square?`,
    promptLatex: tier === 3 ? `4\\sqrt{${area}}` : `\\sqrt{${area}}`,
    visual: {
      type: 'fraction-grid',
      rows: 4,
      cols: 4,
      shaded: 16,
      label: `Square area = s² = ${area} m²`,
    },
    kind: 'number',
    correctAnswer: `${tier === 3 ? perim : side}`,
    displayAnswerLatex: `${tier === 3 ? perim : side}`,
    visualHint: `The square root $\\sqrt{${area}}$ recovers the side length $s$ from the area $s^2$.`,
    walkthroughSteps:
      tier === 3
        ? [
            `Find one side length: $s = \\sqrt{${area}} = ${side}\\text{ m}$.`,
            `Multiply by $4$ sides for the perimeter: $4 \\times ${side} = ${perim}\\text{ m}$.`,
          ]
        : [
            `Since $${side} \\times ${side} = ${area}$, we have $\\sqrt{${area}} = ${side}\\text{ m}$.`,
            `Each side of the square courtyard measures $${side}\\text{ m}$.`,
          ],
  };
};

const genT1Inequalities: SkillGenerator = (tier) => {
  if (tier === 1) {
    // One-step: x + a > b or x - a < b
    const bound = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const shift = randInt(2, 9);
    const isGreater = Math.random() < 0.5;
    const rhs = bound + shift;
    const op = isGreater ? '>' : '<';
    const flippedOp = isGreater ? '<' : '>';
    const correctVal = `x ${op} ${bound}`;
    return {
      id: makeId('t1-inequalities', tier),
      skillId: 't1-inequalities',
      tier,
      prompt: `Solve the one-step linear inequality for $x$:`,
      promptLatex: `x + ${shift} ${op} ${rhs}`,
      kind: 'choice',
      choices: buildChoices(
        { label: `x ${op} ${bound}`, value: correctVal, latex: `x ${op} ${bound}` },
        [
          { label: `x ${flippedOp} ${bound}`, value: `x ${flippedOp} ${bound}`, latex: `x ${flippedOp} ${bound}` },
          { label: `x ${op} ${rhs + shift}`, value: `x ${op} ${rhs + shift}`, latex: `x ${op} ${rhs + shift}` },
          { label: `x ${op} ${-bound}`, value: `x ${op} ${-bound}`, latex: `x ${op} ${-bound}` },
          { label: `x ${op} ${bound + 1}`, value: `x ${op} ${bound + 1}`, latex: `x ${op} ${bound + 1}` },
        ]
      ),
      correctAnswer: correctVal,
      displayAnswerLatex: `x ${op} ${bound}`,
      visualHint: `Subtract $${shift}$ from both sides. Adding or subtracting NEVER flips the inequality sign!`,
      walkthroughSteps: [
        `Subtract $${shift}$ from both sides: $x ${op} ${rhs} - ${shift}$.`,
        `Simplify: $x ${op} ${bound}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // Two-step with positive coefficient: m x + b <= c -> ask for largest/smallest integer OR boundary
    const m = randInt(2, 5);
    const bound = pick([-4, -3, -2, 2, 3, 4, 5, 6]);
    const b = pick([-7, -5, -3, 3, 5, 7]);
    const c = m * bound + b;
    return {
      id: makeId('t1-inequalities', tier),
      skillId: 't1-inequalities',
      tier,
      prompt: `What is the **largest** value of $x$ that satisfies the inequality?`,
      promptLatex: `${fmtLinearExpr(m, b)} \\le ${c}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${bound}`,
      displayAnswerLatex: `${bound}`,
      visualHint: `Isolate $${m}x$ first, then divide by the positive number $${m}$ (sign stays $\\le$).`,
      walkthroughSteps: [
        `Move the constant to the right side: $${m}x \\le ${c - b}$.`,
        `Divide by positive $${m}$: $x \\le ${bound}$, so the largest valid $x$ is $${bound}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Negative coefficient sign flip! -m x + b > c  (or <=)
  const m = randInt(2, 5);
  const bound = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
  const b = randInt(2, 9);
  const c = -m * bound + b;
  const origOp = Math.random() < 0.5 ? '>' : '<';
  const flippedOp = origOp === '>' ? '<' : '>';
  const correctVal = `x ${flippedOp} ${bound}`;
  return {
    id: makeId('t1-inequalities', tier),
    skillId: 't1-inequalities',
    tier,
    prompt: `Watch the negative coefficient! Solve for $x$:`,
    promptLatex: `-${m}x + ${b} ${origOp} ${c}`,
    kind: 'choice',
    choices: buildChoices(
      { label: `x ${flippedOp} ${bound}`, value: correctVal, latex: `x ${flippedOp} ${bound}` },
      [
        { label: `x ${origOp} ${bound}`, value: `x ${origOp} ${bound}`, latex: `x ${origOp} ${bound}` },
        { label: `x ${flippedOp} ${-bound}`, value: `x ${flippedOp} ${-bound}`, latex: `x ${flippedOp} ${-bound}` },
        { label: `x ${origOp} ${-bound}`, value: `x ${origOp} ${-bound}`, latex: `x ${origOp} ${-bound}` },
      ]
    ),
    correctAnswer: correctVal,
    displayAnswerLatex: `x ${flippedOp} ${bound}`,
    visualHint: `Subtract $${b}$ first, then when dividing both sides by $-${m}$, **flip** the inequality direction!`,
    walkthroughSteps: [
      `Subtract $${b}$ from both sides: $-${m}x ${origOp} ${c - b}$.`,
      `Divide both sides by $-${m}$ and flip $${origOp}$ to $${flippedOp}$: $x ${flippedOp} ${bound}$.`,
    ],
    encouragement: enc(),
  };
};

const richT1Inequalities: RichGen = (tier) => {
  if (tier === 1) {
    const bound = randInt(2, 6);
    const shift = randInt(2, 5);
    const rhs = bound + shift;
    return {
      id: makeRichId('t1-inequalities', tier),
      skillId: 't1-inequalities',
      tier,
      prompt: `A backpack currently weighs $${shift}\\text{ kg}$ and can hold at most $${rhs}\\text{ kg}$ total. If you add $x\\text{ kg}$ of gear ($x + ${shift} \\le ${rhs}$), what is the **maximum** weight $x$ you can pack?`,
      promptLatex: `x + ${shift} \\le ${rhs}`,
      visual: {
        type: 'number-line',
        min: 0,
        max: rhs + 2,
        start: 0,
        jump: bound,
        highlight: bound,
        label: `Valid weights x ≤ ${bound} kg`,
      },
      kind: 'number',
      correctAnswer: `${bound}`,
      displayAnswerLatex: `${bound}`,
      visualHint: `Subtract the existing $${shift}\\text{ kg}$ from the $${rhs}\\text{ kg}$ limit to find the boundary.`,
      walkthroughSteps: [
        `Subtract $${shift}$ from both sides: $x \\le ${rhs} - ${shift} = ${bound}$.`,
        `The maximum weight you can add is $${bound}\\text{ kg}$.`,
      ],
    };
  }

  if (tier === 2) {
    const m = randInt(2, 4);
    const bound = randInt(2, 6);
    const fee = randInt(2, 6);
    const budget = m * bound + fee;
    return {
      id: makeRichId('t1-inequalities', tier),
      skillId: 't1-inequalities',
      tier,
      prompt: `A delivery app charges $${fee}$ dollars plus $${m}$ dollars per item, and your budget is at most $${budget}$ dollars ($${m}x + ${fee} \\le ${budget}$). What is the **most** items $x$ you can buy?`,
      promptLatex: `${m}x + ${fee} \\le ${budget}`,
      visual: {
        type: 'balance-scale',
        leftX: m,
        leftUnits: fee,
        rightX: 0,
        rightUnits: budget,
        label: `Keep ${m}x + ${fee} ≤ ${budget}`,
      },
      kind: 'number',
      correctAnswer: `${bound}`,
      displayAnswerLatex: `${bound}`,
      visualHint: `Subtract the $${fee}$-dollar fee from the $${budget}$-dollar budget, then divide by $${m}$ dollars per item.`,
      walkthroughSteps: [
        `Subtract $${fee}$ from both sides: $${m}x \\le ${budget - fee}$.`,
        `Divide by $${m}$: $x \\le ${bound}$, so you can buy at most $${bound}$ items.`,
      ],
    };
  }

  // Tier 3: Negative coefficient sign flip with visual number-line reflection
  const m = randInt(2, 4);
  const bound = pick([-4, -3, -2, 2, 3, 4]);
  const b = randInt(3, 8);
  const c = -m * bound + b;
  const correctVal = `x < ${bound}`;
  return {
    id: makeRichId('t1-inequalities', tier),
    skillId: 't1-inequalities',
    tier,
    prompt: `Which solution set matches the inequality $-${m}x + ${b} > ${c}$ after reflecting across $0$ by dividing by $-${m}$?`,
    promptLatex: `-${m}x + ${b} > ${c}`,
    visual: {
      type: 'number-line',
      min: bound - 4,
      max: bound + 4,
      highlight: bound,
      label: `Boundary at x = ${bound} (remember to flip > when dividing by -${m}!)`,
    },
    kind: 'choice',
    choices: buildChoices(
      { label: `x < ${bound}`, value: correctVal, latex: `x < ${bound}` },
      [
        { label: `x > ${bound}`, value: `x > ${bound}`, latex: `x > ${bound}` },
        { label: `x < ${-bound}`, value: `x < ${-bound}`, latex: `x < ${-bound}` },
        { label: `x > ${-bound}`, value: `x > ${-bound}`, latex: `x > ${-bound}` },
      ]
    ),
    correctAnswer: correctVal,
    displayAnswerLatex: `x < ${bound}`,
    visualHint: `Dividing both sides by $-${m}$ mirrors the number line, flipping $>$ into $<$.`,
    walkthroughSteps: [
      `Subtract $${b}$ from both sides: $-${m}x > ${c - b}$.`,
      `Divide by $-${m}$ and flip the inequality sign: $x < ${bound}$.`,
    ],
  };
};

export const ALGEBRA_GENERATORS: Record<string, SkillGenerator> = {
  't1-variables': genT1Variables,
  't1-linear-eq': genT1LinearEq,
  't1-exponents': genT1Exponents,
  't1-roots-sci': genT1RootsSci,
  't1-inequalities': genT1Inequalities,
};

export const ALGEBRA_RICH_GENERATORS: Record<string, RichGen> = {
  't1-variables': richT1Variables,
  't1-linear-eq': richT1LinearEq,
  't1-exponents': richT1Exponents,
  't1-roots-sci': richT1RootsSci,
  't1-inequalities': richT1Inequalities,
};
