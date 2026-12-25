import { formatFraction } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  fmtSigned,
  fmtLinearExpr,
  fmtLinear,
  fracLatex,
  buildChoices,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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

const richT2Slopes: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && Math.random() < 0.5) {
    const m = pick([-2, -1, 1, 2]);
    const b = randInt(-3, 3);
    const targetX = tier === 1 ? 0 : randInt(-2, 2);
    const targetY = m * targetX + b;
    if (targetY >= -5 && targetY <= 5) {
      return {
        id: makeRichId('t2-slopes', tier),
        skillId: 't2-slopes',
        tier,
        prompt:
          tier === 1
            ? `Click the coordinate plane to plot the **y-intercept** of the line $y = ${fmtLinear(m, b)}$.`
            : `Click the coordinate plane to plot the point on $y = ${fmtLinear(m, b)}$ where $x = ${targetX}$.`,
        promptLatex: `y = ${fmtLinear(m, b)}`,
        visual: { type: 'coordinate-graph', min: -5, max: 5 },
        kind: 'plot-point',
        correctAnswer: `(${targetX}, ${targetY})`,
        displayAnswerLatex: `(${targetX}, ${targetY})`,
        visualHint: `Plug $x = ${targetX}$ into $y = ${fmtLinear(m, b)}$ to get the height $y$.`,
        walkthroughSteps: [
          `Substitute $x = ${targetX}$: $y = ${m}(${targetX}) ${fmtSigned(b)} = ${targetY}$.`,
          `Plot the ordered pair $(${targetX}, ${targetY})$ on the grid.`,
        ],
      };
    }
  }

  // Read slope directly from a live graphed line with rise/run triangle!
  const m = pick([-2, -1, 1, 2, 3]);
  const b = randInt(-2, 2);
  const x1 = 0;
  const y1 = b;
  const x2 = 1;
  const y2 = m + b;

  return {
    id: makeRichId('t2-slopes', tier),
    skillId: 't2-slopes',
    tier,
    prompt: `Look at the graphed line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the **slope** $m$ of this line?`,
    visual: {
      type: 'coordinate-graph',
      min: -5,
      max: 5,
      lines: [{ m, b, color: '#38bdf8' }],
      points: [
        { x: x1, y: y1, label: `(${x1},${y1})`, color: '#fbbf24' },
        { x: x2, y: y2, label: `(${x2},${y2})`, color: '#34d399' },
      ],
      riseRun: { x1, y1, x2, y2 },
      caption: 'Use rise ÷ run between the two highlighted points',
    },
    kind: 'number',
    correctAnswer: `${m}`,
    displayAnswerLatex: `${m}`,
    visualHint: `Count how much $y$ changes (green dashed rise) when $x$ increases by $1$ (gold dashed run).`,
    walkthroughSteps: [
      `Compute the rise: $\\Delta y = ${y2} - (${y1}) = ${y2 - y1}$.`,
      `Divide by the run ($\\Delta x = ${x2} - ${x1} = 1$): $m = \\frac{${y2 - y1}}{1} = ${m}$.`,
    ],
  };
};

const richT2Systems: RichGen = (tier, interactiveAllowed) => {
  const ix = randInt(-3, 3);
  const iy = randInt(-3, 3);
  const m1 = 1;
  const b1 = iy - m1 * ix;
  const m2 = -1;
  const b2 = iy - m2 * ix;

  if (interactiveAllowed && Math.random() < 0.55) {
    return {
      id: makeRichId('t2-systems', tier),
      skillId: 't2-systems',
      tier,
      prompt: `Two linear equations are graphed below. Click the exact **intersection point** $(x, y)$ that solves both equations at once.`,
      promptLatex: `y = ${fmtLinear(m1, b1)} \\quad \\text{and} \\quad y = ${fmtLinear(m2, b2)}`,
      visual: {
        type: 'coordinate-graph',
        min: -5,
        max: 5,
        lines: [
          { m: m1, b: b1, color: '#38bdf8' },
          { m: m2, b: b2, color: '#fbbf24' },
        ],
      },
      kind: 'plot-point',
      correctAnswer: `(${ix}, ${iy})`,
      displayAnswerLatex: `(${ix}, ${iy})`,
      visualHint: `Find the grid crossing where the blue line and gold line physically meet.`,
      walkthroughSteps: [
        `Set the right-hand sides equal: $${fmtLinear(m1, b1)} = ${fmtLinear(m2, b2)} \\implies 2x = ${b2 - b1} \\implies x = ${ix}$.`,
        `Substitute $x = ${ix}$ into the first line: $y = ${ix} ${fmtSigned(b1)} = ${iy}$, giving $(${ix}, ${iy})$.`,
      ],
    };
  }

  // Real-world break-even word problem with visual intersection matching exact breakEven
  const breakEven = randInt(2, 8);
  const rateDiff = pick([3, 4, 5, 6, 8]);
  const fixedDiff = rateDiff * breakEven;
  const rateA = 15;
  const rateB = rateA - rateDiff;
  const graphMax = Math.max(6, breakEven + 3);
  const yBreakVis = Number((graphMax * 0.72).toFixed(2));
  const yScale = yBreakVis / (rateA * breakEven);

  return {
    id: makeRichId('t2-systems', tier),
    skillId: 't2-systems',
    tier,
    prompt: `Plan A charges $${rateA}$ dollars per ride with no membership fee. Plan B charges a $${fixedDiff}$ dollar monthly pass plus $${rateB}$ dollars per ride. After how many rides do both plans cost the exact same amount?`,
    promptLatex: `${rateA}r = ${rateB}r + ${fixedDiff}`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: graphMax,
      lines: [
        { m: rateA * yScale, b: 0, color: '#38bdf8' },
        { m: rateB * yScale, b: fixedDiff * yScale, color: '#fbbf24' },
      ],
      points: [{ x: breakEven, y: yBreakVis, label: 'Break-even', color: '#34d399' }],
      caption: 'Break-even occurs where the two cost lines cross',
    },
    kind: 'number',
    correctAnswer: `${breakEven}`,
    displayAnswerLatex: `${breakEven}`,
    visualHint: `Plan B saves $${rateDiff}$ dollars per ride—how many rides does it take to earn back the $${fixedDiff}$ dollar pass?`,
    walkthroughSteps: [
      `Subtract $${rateB}r$ from both sides: $${rateDiff}r = ${fixedDiff}$.`,
      `Divide by $${rateDiff}$: $r = ${breakEven}$ rides.`,
    ],
  };
};

const richT2Quadratics: RichGen = (tier, interactiveAllowed) => {
  const h = randInt(-2, 2);
  const k = randInt(-3, 2);
  const a = 1;
  const b = -2 * h;
  const c = h * h + k;

  if (interactiveAllowed && Math.random() < 0.55) {
    const sqTerm = h === 0 ? 'x^2' : `(x ${fmtSigned(-h)})^2`;
    const kTerm = k === 0 ? '' : ` ${fmtSigned(k)}`;
    const vertexLatex = `y = ${sqTerm}${kTerm}`;
    return {
      id: makeRichId('t2-quadratics', tier),
      skillId: 't2-quadratics',
      tier,
      prompt: `Click on the coordinate plane to plot the **vertex** (lowest point) of the graphed parabola $${vertexLatex}$.`,
      promptLatex: vertexLatex,
      visual: {
        type: 'coordinate-graph',
        min: -5,
        max: 5,
        parabola: { a, b, c, color: '#c084fc' },
      },
      kind: 'plot-point',
      correctAnswer: `(${h}, ${k})`,
      displayAnswerLatex: `(${h}, ${k})`,
      visualHint: `In vertex form $y = (x - h)^2 + k$, the turning point sits right at $(h, k)$.`,
      walkthroughSteps: [
        `The squared term $${sqTerm}$ hits its minimum $0$ when $x = ${h}$.`,
        `At $x = ${h}$, the height is $y = ${k}$, so the vertex is $(${h}, ${k})$.`,
      ],
    };
  }

  // Real-world projectile peak height word problem with visual peak matching exact tPeak
  const v0 = pick([16, 24, 32, 40]);
  const tPeak = v0 / 8; // using h(t) = -4t^2 + v0*t for crisp integer peaks (2, 3, 4, or 5)
  const maxH = -4 * tPeak * tPeak + v0 * tPeak;
  const graphMax = Math.max(6, 2 * tPeak + 1);
  const yPeakVis = Number((graphMax * 0.72).toFixed(2));
  const visA = -yPeakVis / (tPeak * tPeak);
  const visB = (2 * yPeakVis) / tPeak;

  return {
    id: makeRichId('t2-quadratics', tier),
    skillId: 't2-quadratics',
    tier,
    prompt: `A fountain shoots water upward with height $h(t) = -4t^2 + ${v0}t$ meters after $t$ seconds. At what time $t$ (in seconds) does the water reach its highest point?`,
    promptLatex: `h(t) = -4t^2 + ${v0}t \\quad (\\text{max height } ${maxH}\\text{ m})`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: graphMax,
      parabola: { a: visA, b: visB, c: 0, color: '#c084fc' },
      points: [{ x: tPeak, y: yPeakVis, label: 'Peak', color: '#fbbf24' }],
      caption: 'The peak sits halfway between the two roots',
    },
    kind: 'number',
    correctAnswer: `${tPeak}`,
    displayAnswerLatex: `${tPeak}`,
    visualHint: `Use the vertex formula $t = -\\frac{b}{2a}$ with $a = -4$ and $b = ${v0}$.`,
    walkthroughSteps: [
      `Apply the parabola symmetry axis formula: $t = -\\frac{${v0}}{2(-4)} = \\frac{${v0}}{8} = ${tPeak}\\text{ s}$.`,
      `Notice the water hits $0$ at $t = 0$ and $t = ${2 * tPeak}$, so the peak sits exactly halfway at $t = ${tPeak}$.`,
    ],
  };
};

const richT2ExpLogs: RichGen = (tier) => {
  const base = pick([2, 3, 10]);
  const exp = tier === 1 ? randInt(2, 3) : randInt(3, 4);
  const val = Math.pow(base, exp);

  return {
    id: makeRichId('t2-exp-logs', tier),
    skillId: 't2-exp-logs',
    tier,
    prompt: `A sound signal is amplified by a factor of $${val}$. If each stage multiplies power by $${base}$, how many stages $\\log_{${base}}(${val})$ were applied?`,
    promptLatex: `\\log_{${base}}(${val}) = ?`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: 5,
      expCurve: { base: base === 10 ? 2 : base, scale: 0.4, color: '#34d399' },
      caption: 'Logarithms undo exponential growth—asking “what power?”',
    },
    kind: 'number',
    correctAnswer: `${exp}`,
    displayAnswerLatex: `${exp}`,
    visualHint: `Translate $\\log_{${base}}(${val}) = x$ into the exponential question: "$${base}^x = ${val}$".`,
    walkthroughSteps: [
      `Rewrite the logarithm as a power: $${base}^x = ${val}$.`,
      `Since $${base}^{${exp}} = ${val}$, the answer is $${exp}$.`,
    ],
  };
};

const genT2Sequences: SkillGenerator = (tier) => {
  if (tier === 1) {
    // Arithmetic sequence nth term
    const a1 = randInt(2, 9);
    const d = pick([2, 3, 4, 5, 6]);
    const n = randInt(6, 12);
    const an = a1 + (n - 1) * d;
    return {
      id: makeId('t2-sequences', tier),
      skillId: 't2-sequences',
      tier,
      prompt: `Find the $${n}$-th term $a_{${n}}$ of the arithmetic sequence $${a1},\\; ${a1 + d},\\; ${a1 + 2 * d},\\; ${a1 + 3 * d},\\; \\dots$`,
      promptLatex: `a_n = a_1 + (n - 1)d \\implies a_{${n}} = ?`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${an}`,
      displayAnswerLatex: `${an}`,
      visualHint: `Each step adds $d = ${d}$. From term $1$ to term $${n}$ takes $${n - 1}$ steps!`,
      walkthroughSteps: [
        `Identify $a_1 = ${a1}$ and common difference $d = ${d}$.`,
        `Use $a_{${n}} = ${a1} + (${n} - 1)(${d}) = ${a1} + ${(n - 1) * d} = ${an}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // Geometric sequence nth term
    const a1 = randInt(1, 5);
    const r = pick([2, 3]);
    const n = r === 2 ? randInt(5, 7) : randInt(4, 5);
    const an = a1 * Math.pow(r, n - 1);
    return {
      id: makeId('t2-sequences', tier),
      skillId: 't2-sequences',
      tier,
      prompt: `Find the $${n}$-th term $a_{${n}}$ of the geometric sequence $${a1},\\; ${a1 * r},\\; ${a1 * r * r},\\; \\dots$`,
      promptLatex: `a_n = a_1 \\cdot r^{n-1} \\implies a_{${n}} = ?`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${an}`,
      displayAnswerLatex: `${an}`,
      visualHint: `Each term multiplies by $r = ${r}$. Apply $${n - 1}$ multiplications starting from $a_1 = ${a1}$.`,
      walkthroughSteps: [
        `Identify $a_1 = ${a1}$ and common ratio $r = ${r}$.`,
        `Compute $a_{${n}} = ${a1} \\cdot ${r}^{${n - 1}} = ${a1} \\cdot ${Math.pow(r, n - 1)} = ${an}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Partial sum of arithmetic series OR growth comparison
  if (Math.random() < 0.6) {
    const a1 = randInt(2, 8);
    const d = pick([2, 3, 4]);
    const n = pick([6, 8, 10]);
    const an = a1 + (n - 1) * d;
    const sum = (n * (a1 + an)) / 2;
    return {
      id: makeId('t2-sequences', tier),
      skillId: 't2-sequences',
      tier,
      prompt: `Find the partial sum $S_{${n}}$ of the first $${n}$ terms of the arithmetic sequence starting at $a_1 = ${a1}$ with common difference $d = ${d}$.`,
      promptLatex: `S_{${n}} = \\frac{${n}(a_1 + a_{${n}})}{2}`,
      kind: 'number',
      placeholder: 'Enter the sum',
      correctAnswer: `${sum}`,
      displayAnswerLatex: `${sum}`,
      visualHint: `Find the last term $a_{${n}}$ first, then pair first and last terms: $S_n = \\frac{n(a_1 + a_n)}{2}$.`,
      walkthroughSteps: [
        `Compute the $${n}$-th term: $a_{${n}} = ${a1} + (${n - 1})(${d}) = ${an}$.`,
        `Apply Gauss's sum formula: $S_{${n}} = \\frac{${n}(${a1} + ${an})}{2} = ${n / 2} \\times ${a1 + an} = ${sum}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Geometric partial sum: a1 * (r^n - 1) / (r - 1)
  const a1 = randInt(1, 3);
  const r = 2;
  const n = pick([4, 5, 6]);
  const sum = a1 * (Math.pow(r, n) - 1);
  return {
    id: makeId('t2-sequences', tier),
    skillId: 't2-sequences',
    tier,
    prompt: `Find the sum of the first $${n}$ terms of the geometric series $${a1} + ${a1 * 2} + ${a1 * 4} + \\dots$ (ratio $r = 2$).`,
    promptLatex: `S_{${n}} = a_1 \\frac{r^{${n}} - 1}{r - 1}`,
    kind: 'number',
    placeholder: 'Enter the sum',
    correctAnswer: `${sum}`,
    displayAnswerLatex: `${sum}`,
    visualHint: `With $r = 2$, the sum of $1 + 2 + 4 + \\dots + 2^{n-1}$ is always $2^n - 1$, scaled by $a_1 = ${a1}$.`,
    walkthroughSteps: [
      `Use $S_{${n}} = ${a1} \\cdot \\frac{2^{${n}} - 1}{2 - 1} = ${a1} \\cdot (${Math.pow(2, n)} - 1)$.`,
      `Multiply: $${a1} \\times ${Math.pow(2, n) - 1} = ${sum}$.`,
    ],
    encouragement: enc(),
  };
};

const richT2Sequences: RichGen = (tier) => {
  if (tier === 1) {
    const a1 = randInt(1, 4);
    const d = pick([2, 3]);
    const n = randInt(6, 9);
    const an = a1 + (n - 1) * d;
    return {
      id: makeRichId('t2-sequences', tier),
      skillId: 't2-sequences',
      tier,
      prompt: `A runner adds $${d}\\text{ km}$ to their weekly training distance every week, starting at $${a1}\\text{ km}$ in week $1$ (plotted below). How many kilometers will they run in week $${n}$?`,
      promptLatex: `a_1 = ${a1}, \\quad d = ${d} \\implies a_{${n}} = ?`,
      visual: {
        type: 'coordinate-graph',
        min: 0,
        max: 12,
        lines: [{ m: d, b: a1 - d, color: '#38bdf8', label: `a_n = ${a1} + (n-1)(${d})` }],
        points: [
          { x: 1, y: a1, label: `(1, ${a1})`, color: '#fbbf24' },
          { x: 2, y: a1 + d, label: `(2, ${a1 + d})`, color: '#fbbf24' },
          { x: 3, y: a1 + 2 * d, label: `(3, ${a1 + 2 * d})`, color: '#fbbf24' },
        ],
        caption: 'Arithmetic sequence = straight line sampled at integer steps',
      },
      kind: 'number',
      correctAnswer: `${an}`,
      displayAnswerLatex: `${an}`,
      visualHint: `Start at $a_1 = ${a1}$ and take $${n - 1}$ steady steps of $+${d}$.`,
      walkthroughSteps: [
        `From week $1$ to week $${n}$ is $${n - 1}$ weekly increases of $${d}\\text{ km}$.`,
        `$a_{${n}} = ${a1} + (${n - 1})(${d}) = ${an}\\text{ km}$.`,
      ],
    };
  }

  if (tier === 2) {
    const a1 = pick([1, 2, 3]);
    const r = 2;
    const n = pick([5, 6]);
    const an = a1 * Math.pow(r, n - 1);
    return {
      id: makeRichId('t2-sequences', tier),
      skillId: 't2-sequences',
      tier,
      prompt: `A cell colony starts with $${a1}$ cells in generation $1$ and **doubles** every generation ($r = 2$). How many cells exist in generation $${n}$?`,
      promptLatex: `a_{${n}} = ${a1} \\cdot 2^{${n - 1}}`,
      visual: {
        type: 'coordinate-graph',
        min: 0,
        max: 10,
        expCurve: { base: 2, scale: a1 / 2, color: '#a855f7' },
        points: [
          { x: 1, y: a1, label: `(1, ${a1})`, color: '#34d399' },
          { x: 2, y: a1 * 2, label: `(2, ${a1 * 2})`, color: '#34d399' },
          { x: 3, y: a1 * 4, label: `(3, ${a1 * 4})`, color: '#34d399' },
        ],
        caption: 'Geometric growth doubles each step along an exponential curve',
      },
      kind: 'number',
      correctAnswer: `${an}`,
      displayAnswerLatex: `${an}`,
      visualHint: `Doubling $${n - 1}$ times multiplies $a_1 = ${a1}$ by $2^{${n - 1}} = ${Math.pow(2, n - 1)}$.`,
      walkthroughSteps: [
        `From generation $1$ to generation $${n}$, the colony doubles $${n - 1}$ times.`,
        `$a_{${n}} = ${a1} \\times 2^{${n - 1}} = ${a1} \\times ${Math.pow(2, n - 1)} = ${an}$.`,
      ],
    };
  }

  // Tier 3: Growth comparison visual (arithmetic vs geometric)
  const step = pick([3, 4]);
  const n = 5;
  const arith5 = 2 + (n - 1) * step;
  const geom5 = 2 * Math.pow(2, n - 1); // 32
  const diff = geom5 - arith5;
  return {
    id: makeRichId('t2-sequences', tier),
    skillId: 't2-sequences',
    tier,
    prompt: `Plan A starts at $2$ dollars on day $1$ and adds $${step}$ dollars each day (arithmetic). Plan B starts at $2$ dollars on day $1$ and **doubles** each day (geometric). On day $5$, how many dollars MORE does Plan B pay than Plan A?`,
    promptLatex: `2 \\cdot 2^{4} - (2 + 4 \\cdot ${step})`,
    visual: {
      type: 'coordinate-graph',
      min: 0,
      max: 12,
      lines: [{ m: step, b: 2 - step, color: '#38bdf8', label: `Plan A (+${step}/day)` }],
      expCurve: { base: 2, scale: 1, color: '#f43f5e' },
      points: [
        { x: 1, y: 2, label: 'Start (1, 2)', color: '#fbbf24' },
        { x: 3, y: 8, label: 'Plan B (3, 8)', color: '#f43f5e' },
      ],
      caption: 'Linear (arithmetic) vs. Exponential (geometric) growth',
    },
    kind: 'number',
    correctAnswer: `${diff}`,
    displayAnswerLatex: `${diff}`,
    visualHint: `Compute day $5$ for both plans separately: Plan A uses $2 + 4(${step})$, while Plan B uses $2 \\cdot 2^4 = 32$.`,
    walkthroughSteps: [
      `Plan A on day $5$: $2 + (5 - 1)(${step}) = ${arith5}$ dollars.`,
      `Plan B on day $5$: $2 \\cdot 2^{5 - 1} = 2 \\cdot 16 = ${geom5}$ dollars.`,
      `Difference: $${geom5} - ${arith5} = ${diff}$ dollars more for Plan B.`,
    ],
  };
};

export const FUNCTIONS_GENERATORS: Record<string, SkillGenerator> = {
  't2-slopes': genT2Slopes,
  't2-systems': genT2Systems,
  't2-quadratics': genT2Quadratics,
  't2-exp-logs': genT2ExpLogs,
  't2-sequences': genT2Sequences,
};

export const FUNCTIONS_RICH_GENERATORS: Record<string, RichGen> = {
  't2-slopes': richT2Slopes,
  't2-systems': richT2Systems,
  't2-quadratics': richT2Quadratics,
  't2-exp-logs': richT2ExpLogs,
  't2-sequences': richT2Sequences,
};
