import { formatFraction } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  fmtSigned,
  fmtLinearExpr,
  fracLatex,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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

const richT6Limits: RichGen = (tier) => {
  const a = randInt(1, 3);
  const lim = 2 * a;
  const maxAxis = Math.max(6, lim + 1);

  return {
    id: makeRichId('t6-limits', tier),
    skillId: 't6-limits',
    tier,
    prompt: `The rational function $f(x) = \\frac{x^2 - ${a * a}}{x - ${a}}$ has a tiny hole at $x = ${a}$. What height does the graph approach as $x \\to ${a}$?`,
    promptLatex: `\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}`,
    visual: {
      type: 'coordinate-graph',
      min: -2,
      max: maxAxis,
      lines: [{ m: 1, b: a, color: '#38bdf8' }],
      points: [{ x: a, y: lim, label: `hole at x=${a}`, color: '#fbbf24' }],
      caption: 'Factor and cancel the removable hole to find the approach height',
    },
    kind: 'number',
    correctAnswer: `${lim}`,
    displayAnswerLatex: `${lim}`,
    visualHint: `Factor the difference of squares $x^2 - ${a * a} = (x - ${a})(x + ${a})$, then cancel $(x - ${a})$.`,
    walkthroughSteps: [
      `Factor the numerator: $\\frac{(x - ${a})(x + ${a})}{x - ${a}} = x + ${a}$ for all $x \\neq ${a}$.`,
      `Evaluate as $x \\to ${a}$: $${a} + ${a} = ${lim}$.`,
    ],
  };
};

const richT6Derivatives: RichGen = (tier) => {
  const a = randInt(1, 3);
  const b = randInt(1, 5);
  const t0 = randInt(1, 4);
  const vel = 2 * a * t0 + b;

  return {
    id: makeRichId('t6-derivatives', tier),
    skillId: 't6-derivatives',
    tier,
    prompt: `A car's position along a test track is $s(t) = ${a === 1 ? '' : a}t^2 + ${b}t$ meters. What is its **instantaneous velocity** $s'(${t0})$ at $t = ${t0}$ seconds (in m/s)?`,
    promptLatex: `s(t) = ${a === 1 ? '' : a}t^2 + ${b}t \\implies s'(${t0}) = ?`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: 5,
      parabola: { a: 0.45, b: 0.4, c: 0, color: '#c084fc' },
      lines: [{ m: 2.2, b: -1.8, color: '#fbbf24' }],
      points: [{ x: 2, y: 2.6, label: 'Tangent slope', color: '#34d399' }],
      caption: 'Instantaneous velocity = slope of the tangent line at t₀',
    },
    kind: 'number',
    correctAnswer: `${vel}`,
    displayAnswerLatex: `${vel}`,
    visualHint: `Differentiate term by term using the power rule, then plug in $t = ${t0}$.`,
    walkthroughSteps: [
      `Differentiate $s(t)$: $s'(t) = ${2 * a}t + ${b}$.`,
      `Evaluate at $t = ${t0}$: $s'(${t0}) = ${2 * a}(${t0}) + ${b} = ${vel}\\text{ m/s}$.`,
    ],
  };
};

const richT6ChainRules: RichGen = (tier) => {
  const k = randInt(2, 4);
  const c = randInt(1, 3);
  const x0 = randInt(1, 2);
  const inner = k * x0 + c;
  const ans = 2 * inner * k;

  return {
    id: makeRichId('t6-chain-rules', tier),
    skillId: 't6-chain-rules',
    tier,
    prompt: `Use the chain rule to find the instantaneous rate of change $f'(${x0})$ for the composite function $f(x) = (${k}x + ${c})^2$.`,
    promptLatex: `f(x) = (${k}x + ${c})^2 \\implies f'(${x0}) = ?`,
    visual: {
      type: 'coordinate-graph',
      min: -2,
      max: 5,
      parabola: { a: 0.8, b: 1.2, c: 0.45, color: '#c084fc' },
      caption: 'Chain rule = outer rate × inner rate',
    },
    kind: 'number',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Differentiate the outer square $2(\\text{inside})$, then multiply by the derivative of the inside ($${k}$).`,
    walkthroughSteps: [
      `Chain rule: $f'(x) = 2(${k}x + ${c}) \\cdot ${k} = ${2 * k}(${k}x + ${c})$.`,
      `Plug in $x = ${x0}$: $${2 * k}(${inner}) = ${ans}$.`,
    ],
  };
};

const richT6Integrals: RichGen = (tier) => {
  if (tier === 1) {
    const b = randInt(2, 5);
    const m = 2;
    const finalAns = b * b;
    return {
      id: makeRichId('t6-integrals', tier),
      skillId: 't6-integrals',
      tier,
      prompt: `Water flows into a tank at rate $r(t) = 2t$ liters/min. Find the **total liters accumulated** (shaded area under $y = 2x$) from $x = 0$ to $x = ${b}$.`,
      promptLatex: `\\int_0^{${b}} 2x\\,dx`,
      visual: {
        type: 'coordinate-graph',
        min: -1,
        max: Math.max(6, b * m + 1),
        lines: [{ m, b: 0, color: '#38bdf8' }],
        shadeArea: { fn: 'line', m, b: 0, from: 0, to: b },
        caption: `Shaded area under y = 2x from 0 to ${b}`,
      },
      kind: 'number',
      correctAnswer: `${finalAns}`,
      displayAnswerLatex: `${finalAns}`,
      visualHint: `Antiderivative of $2x$ is $x^2$—or simply compute the triangle area $\\frac{1}{2} \\times \\text{base} \\times \\text{height}$.`,
      walkthroughSteps: [
        `Antiderivative: $\\int 2x\\,dx = x^2$.`,
        `Evaluate $[x^2]_0^{${b}} = ${b}^2 - 0 = ${finalAns}$.`,
      ],
    };
  }

  if (tier === 2) {
    const quadCases = [
      { coeff: 1, from: 0, to: 3, ans: 9, label: 'x^2', anti: '\\frac{x^3}{3}', maxY: 10 },
      { coeff: 3, from: 0, to: 2, ans: 8, label: '3x^2', anti: 'x^3', maxY: 13 },
      { coeff: 3, from: 1, to: 2, ans: 7, label: '3x^2', anti: 'x^3', maxY: 13 },
      { coeff: 2, from: 0, to: 3, ans: 18, label: '2x^2', anti: '\\frac{2x^3}{3}', maxY: 19 },
    ];
    const cfg = pick(quadCases);
    return {
      id: makeRichId('t6-integrals', tier),
      skillId: 't6-integrals',
      tier,
      prompt: `Find the exact shaded area under the parabola $y = ${cfg.label}$ from $x = ${cfg.from}$ to $x = ${cfg.to}$.`,
      promptLatex: `\\int_{${cfg.from}}^{${cfg.to}} ${cfg.label}\\,dx`,
      visual: {
        type: 'coordinate-graph',
        min: -1,
        max: cfg.maxY,
        parabola: { a: cfg.coeff, b: 0, c: 0, color: '#c084fc' },
        shadeArea: { fn: 'parabola', a: cfg.coeff, from: cfg.from, to: cfg.to },
        caption: `Shaded area under y = ${cfg.label.replace('^2', '²')} from ${cfg.from} to ${cfg.to}`,
      },
      kind: 'number',
      correctAnswer: `${cfg.ans}`,
      displayAnswerLatex: `${cfg.ans}`,
      visualHint: `Use the power rule in reverse: the antiderivative of $${cfg.label}$ is $${cfg.anti}$; evaluate from $${cfg.from}$ to $${cfg.to}$.`,
      walkthroughSteps: [
        `Find an antiderivative: $\\int ${cfg.label}\\,dx = ${cfg.anti}$.`,
        `Apply the Fundamental Theorem of Calculus from $${cfg.from}$ to $${cfg.to}$ to get $${cfg.ans}$.`,
      ],
    };
  }

  // Tier 3: reliably generate cubic & non-zero-bound quadratic integrals
  const tier3Cases = [
    {
      kind: 'cubic' as const,
      coeff: 4,
      from: 0,
      to: 2,
      ans: 16,
      label: '4x^3',
      anti: 'x^4',
      visA: 2,
      maxY: 10,
    },
    {
      kind: 'cubic' as const,
      coeff: 1,
      from: 0,
      to: 2,
      ans: 4,
      label: 'x^3',
      anti: '\\frac{x^4}{4}',
      visA: 2,
      maxY: 10,
    },
    {
      kind: 'cubic' as const,
      coeff: 4,
      from: 1,
      to: 2,
      ans: 15,
      label: '4x^3',
      anti: 'x^4',
      visA: 2,
      maxY: 10,
    },
    {
      kind: 'quad' as const,
      coeff: 3,
      from: 1,
      to: 3,
      ans: 26,
      label: '3x^2',
      anti: 'x^3',
      visA: 1,
      maxY: 11,
    },
  ];
  const cfg = pick(tier3Cases);
  return {
    id: makeRichId('t6-integrals', tier),
    skillId: 't6-integrals',
    tier,
    prompt: `Evaluate the exact definite integral (accumulated area under $y = ${cfg.label}$) from $x = ${cfg.from}$ to $x = ${cfg.to}$.`,
    promptLatex: `\\int_{${cfg.from}}^{${cfg.to}} ${cfg.label}\\,dx`,
    visual: {
      type: 'coordinate-graph',
      min: -1,
      max: cfg.maxY,
      parabola: { a: cfg.visA, b: 0, c: 0, color: '#c084fc' },
      shadeArea: { fn: 'parabola', a: cfg.visA, from: cfg.from, to: cfg.to },
      caption: `Shaded area under y = ${cfg.label.replace('^3', '³').replace('^2', '²')} from ${cfg.from} to ${cfg.to}`,
    },
    kind: 'number',
    correctAnswer: `${cfg.ans}`,
    displayAnswerLatex: `${cfg.ans}`,
    visualHint: `Reverse the power rule: $\\int ${cfg.label}\\,dx = ${cfg.anti}$, then compute $F(${cfg.to}) - F(${cfg.from})$.`,
    walkthroughSteps: [
      `Find an antiderivative: $F(x) = ${cfg.anti}$.`,
      `Evaluate $F(${cfg.to}) - F(${cfg.from}) = ${cfg.ans}$.`,
    ],
  };
};

export const CALCULUS_GENERATORS: Record<string, SkillGenerator> = {
  't6-limits': genT6Limits,
  't6-derivatives': genT6Derivatives,
  't6-chain-rules': genT6ChainRules,
  't6-integrals': genT6Integrals,
};

export const CALCULUS_RICH_GENERATORS: Record<string, RichGen> = {
  't6-limits': richT6Limits,
  't6-derivatives': richT6Derivatives,
  't6-chain-rules': richT6ChainRules,
  't6-integrals': richT6Integrals,
};
