import type { QuestionChoice } from '../../types/math';
import { formatFraction, gcd } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  fmtSigned,
  fracLatex,
  buildChoices,
  PYTHAGOREAN_TRIPLES,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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
        promptLatex: `\\theta = 30^\\circ, \\quad \\text{hyp} = ${hyp}\\text{ m} \\implies h = ?`,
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
      promptLatex: `\\theta = 45^\\circ, \\quad \\text{adj} = ${dist}\\text{ m} \\implies h = ?`,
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
      promptLatex: `\\sin(\\theta) = ${fracLatex(a, c)}, \\quad \\cos(\\theta) = ?`,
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
    promptLatex: `\\sin(\\theta) = \\frac{${a}}{${c}}, \\; \\cos(\\theta) = \\frac{${b}}{${c}} \\implies \\sin(2\\theta) = ?`,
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

const richT4UnitCircle: RichGen = (tier) => {
  const items = [
    { deg: 30, fn: 'sin' as const, ans: '1/2', latex: '\\frac{1}{2}' },
    { deg: 60, fn: 'cos' as const, ans: '1/2', latex: '\\frac{1}{2}' },
    { deg: 90, fn: 'sin' as const, ans: '1', latex: '1' },
    { deg: 180, fn: 'cos' as const, ans: '-1', latex: '-1' },
    { deg: 150, fn: 'sin' as const, ans: '1/2', latex: '\\frac{1}{2}' },
    { deg: 120, fn: 'cos' as const, ans: '-1/2', latex: '-\\frac{1}{2}' },
    { deg: 270, fn: 'sin' as const, ans: '-1', latex: '-1' },
  ];
  const item = pick(tier === 1 ? items.slice(0, 4) : items);

  return {
    id: makeRichId('t4-unit-circle', tier),
    skillId: 't4-unit-circle',
    tier,
    prompt: `A Ferris wheel cabin stops at $\\theta = ${item.deg}^\\circ$ on the unit circle. Find the exact ${item.fn === 'sin' ? 'vertical height $\\sin(\\theta)$' : 'horizontal position $\\cos(\\theta)$'}.`,
    promptLatex: `\\${item.fn}(${item.deg}^\\circ)`,
    visual: { type: 'unit-circle', angleDeg: item.deg, highlight: item.fn },
    kind: 'fraction',
    correctAnswer: item.ans,
    displayAnswerLatex: item.latex,
    visualHint:
      item.fn === 'sin'
        ? `Look at the pink vertical segment on the unit circle at $${item.deg}^\\circ$.`
        : `Look at the blue horizontal segment on the unit circle at $${item.deg}^\\circ$ (left of center is negative!).`,
    walkthroughSteps: [
      `Locate $${item.deg}^\\circ$ on the unit circle.`,
      `Read the ${item.fn === 'sin' ? '$y$-coordinate ($\\sin$)' : '$x$-coordinate ($\\cos$)'}: $\\${item.fn}(${item.deg}^\\circ) = ${item.latex}$.`,
    ],
  };
};

const richT4RightTrig: RichGen = (tier) => {
  const triples: [number, number, number][] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
  ];
  const [opp, adj, hyp] = pick(triples);
  const fn = pick(['sin', 'cos', 'tan'] as const);
  const num = fn === 'sin' ? opp : fn === 'cos' ? adj : opp;
  const den = fn === 'sin' ? hyp : fn === 'cos' ? hyp : adj;
  const ans = formatFraction(num, den);

  return {
    id: makeRichId('t4-right-trig', tier),
    skillId: 't4-right-trig',
    tier,
    prompt: `For the labeled right triangle below, write the exact fraction for $\\${fn}(\\theta)$.`,
    promptLatex: `\\${fn}(\\theta) = ?`,
    visual: {
      type: 'right-triangle',
      aLabel: `adj = ${adj}`,
      bLabel: `opp = ${opp}`,
      cLabel: `hyp = ${hyp}`,
      angleLabel: 'θ',
      aRatio: adj,
      bRatio: opp,
    },
    kind: 'fraction',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(num, den),
    visualHint: `Remember SOH-CAH-TOA: $\\sin = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos = \\frac{\\text{adj}}{\\text{hyp}}$, $\\tan = \\frac{\\text{opp}}{\\text{adj}}$.`,
    walkthroughSteps: [
      `Identify the required sides for $\\${fn}(\\theta)$: numerator $= ${num}$, denominator $= ${den}$.`,
      `Reduce the ratio: $\\${fn}(\\theta) = ${fracLatex(num, den)}$.`,
    ],
  };
};

const richT4Waves: RichGen = (tier) => {
  const amp = randInt(2, 7);
  const mid = randInt(4, 12);
  const askMax = tier <= 2;
  const ans = askMax ? mid + amp : mid - amp;

  return {
    id: makeRichId('t4-waves', tier),
    skillId: 't4-waves',
    tier,
    prompt: `Ocean tide height is modeled by $h(t) = ${amp}\\sin(\\omega t) + ${mid}$ meters. What is the **${askMax ? 'highest' : 'lowest'}** tide height (in meters)?`,
    promptLatex: `h(t) = ${amp}\\sin(\\omega t) + ${mid}`,
    visual: { type: 'unit-circle', angleDeg: askMax ? 90 : 270, highlight: 'sin' },
    kind: 'number',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Since $\\sin(\\omega t)$ swings strictly between $-1$ and $+1$, replace $\\sin$ with $${askMax ? '+1' : '-1'}$.`,
    walkthroughSteps: [
      `The ${askMax ? 'maximum' : 'minimum'} value of $\\sin(\\omega t)$ is $${askMax ? '1' : '-1'}$.`,
      `Compute: $${amp}(${askMax ? '1' : '-1'}) + ${mid} = ${ans}\\text{ m}$.`,
    ],
  };
};

const richT4Identities: RichGen = (tier) => {
  const pairs = [
    { sNum: 3, sDen: 5, cNum: 4, cDen: 5 },
    { sNum: 4, sDen: 5, cNum: 3, cDen: 5 },
    { sNum: 5, sDen: 13, cNum: 12, cDen: 13 },
    { sNum: 8, sDen: 17, cNum: 15, cDen: 17 },
  ];
  const p = pick(pairs);
  const ans = formatFraction(p.cNum, p.cDen);

  return {
    id: makeRichId('t4-identities', tier),
    skillId: 't4-identities',
    tier,
    prompt: `An acute angle $\\theta$ in Quadrant I has $\\sin(\\theta) = \\frac{${p.sNum}}{${p.sDen}}$. Using $\\sin^2\\theta + \\cos^2\\theta = 1$, find the exact value of $\\cos(\\theta)$.`,
    promptLatex: `\\sin(\\theta) = \\frac{${p.sNum}}{${p.sDen}}, \\quad \\cos(\\theta) = ?`,
    visual: {
      type: 'right-triangle',
      aLabel: 'cos θ = ?',
      bLabel: `sin θ = ${p.sNum}/${p.sDen}`,
      cLabel: 'r = 1',
      angleLabel: 'θ',
      aRatio: p.cNum,
      bRatio: p.sNum,
    },
    kind: 'fraction',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(p.cNum, p.cDen),
    visualHint: `Compute $1 - \\sin^2\\theta$ as a single fraction, then take the positive square root.`,
    walkthroughSteps: [
      `Square $\\sin\\theta$: $\\left(\\frac{${p.sNum}}{${p.sDen}}\\right)^2 = \\frac{${p.sNum * p.sNum}}{${p.sDen * p.sDen}}$.`,
      `Subtract from $1$: $\\cos^2\\theta = \\frac{${p.cNum * p.cNum}}{${p.cDen * p.cDen}} \\implies \\cos\\theta = ${fracLatex(p.cNum, p.cDen)}$.`,
    ],
  };
};

const genT4ComplexEuler: SkillGenerator = (tier) => {
  if (tier === 1) {
    if (Math.random() < 0.55) {
      // Powers of i cycling every 4 quarter-turns
      const exp = randInt(5, 23);
      const rem = exp % 4;
      const cycle = [
        { val: '1', latex: '1' },
        { val: 'i', latex: 'i' },
        { val: '-1', latex: '-1' },
        { val: '-i', latex: '-i' },
      ] as const;
      const correct = cycle[rem];
      return {
        id: makeId('t4-complex-euler', tier),
        skillId: 't4-complex-euler',
        tier,
        prompt: `Since multiplying by $i$ rotates $90^\\circ$ on the complex plane ($i^4 = 1$), what is the exact value of $i^{${exp}}$?`,
        promptLatex: `i^{${exp}} = ?`,
        kind: 'choice',
        choices: buildChoices(
          { label: correct.val, value: correct.val, latex: correct.latex },
          cycle
            .filter((c) => c.val !== correct.val)
            .map((c) => ({ label: c.val, value: c.val, latex: c.latex }))
        ),
        correctAnswer: correct.val,
        displayAnswerLatex: correct.latex,
        visualHint: `Divide the exponent $${exp}$ by $4$ and keep only the remainder — every $4$ quarter-turns brings you right back to $1$!`,
        walkthroughSteps: [
          `Divide $${exp}$ by $4$: $${exp} = 4(${Math.floor(exp / 4)}) + ${rem}$.`,
          `Therefore $i^{${exp}} = i^{${rem}} = ${correct.latex}$.`,
        ],
        encouragement: enc(),
      };
    }

    // Complex addition: real or imaginary part
    const a = randInt(-5, 6) || 2;
    const b = randInt(1, 6);
    const c = randInt(-4, 6) || 3;
    const d = randInt(1, 6);
    const askImag = Math.random() < 0.5;
    const ans = askImag ? b + d : a + c;
    return {
      id: makeId('t4-complex-euler', tier),
      skillId: 't4-complex-euler',
      tier,
      prompt: `Add the complex numbers $(${a} + ${b}i) + (${c} + ${d}i)$. What is the **${askImag ? 'imaginary' : 'real'}** part of the result?`,
      promptLatex: `(${a} + ${b}i) + (${c} + ${d}i)`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Add complex numbers just like 2D vectors: real parts add with real parts, and imaginary parts add with imaginary parts.`,
      walkthroughSteps: [
        `Combine real and imaginary components separately: $(${a} ${fmtSigned(c)}) + (${b} + ${d})i = ${a + c} + ${b + d}i$.`,
        `The ${askImag ? 'imaginary' : 'real'} part is $${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    // Modulus |a + bi| using Pythagorean triples
    const [a, b, r] = pick(PYTHAGOREAN_TRIPLES);
    const signA = pick([1, -1]);
    const signB = pick([1, -1]);
    const sa = a * signA;
    const sb = b * signB;
    const expr = `${sa} ${fmtSigned(sb)}i`;
    return {
      id: makeId('t4-complex-euler', tier),
      skillId: 't4-complex-euler',
      tier,
      prompt: `Find the modulus (distance from the origin) of the complex number $z = ${expr}$.`,
      promptLatex: `|${expr}| = ?`,
      kind: 'number',
      placeholder: 'Enter a positive integer',
      correctAnswer: `${r}`,
      displayAnswerLatex: `${r}`,
      visualHint: `Plot $(${sa}, ${sb})$ in the complex plane and find the hypotenuse $\\sqrt{a^2 + b^2}$.`,
      walkthroughSteps: [
        `Square the real and imaginary coordinates: $(${sa})^2 + (${sb})^2 = ${a * a} + ${b * b} = ${r * r}$.`,
        `Take the square root: $|z| = \\sqrt{${r * r}} = ${r}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: Euler's formula e^{i theta} & 90-degree rotation by i
  if (Math.random() < 0.5) {
    const bank = [
      {
        prompt: `Using Euler's formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, what is the exact value of $e^{i\\pi} + 1$?`,
        latex: `e^{i\\pi} + 1 = ?`,
        correct: { label: '0', value: '0', latex: '0' },
        distractors: [
          { label: '2', value: '2', latex: '2' },
          { label: '-1', value: '-1', latex: '-1' },
          { label: 'i', value: 'i', latex: 'i' },
        ],
        hint: `At $\\theta = \\pi$ ($180^\\circ$), $\\cos\\pi = -1$ and $\\sin\\pi = 0$.`,
        steps: [
          `Evaluate $e^{i\\pi} = \\cos\\pi + i\\sin\\pi = -1 + 0i = -1$.`,
          `Add $1$: $e^{i\\pi} + 1 = -1 + 1 = 0$ — Euler's celebrated identity!`,
        ],
      },
      {
        prompt: `Using Euler's formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, what is $e^{i\\pi/2}$?`,
        latex: `e^{i\\pi/2} = ?`,
        correct: { label: 'i', value: 'i', latex: 'i' },
        distractors: [
          { label: '-1', value: '-1', latex: '-1' },
          { label: '1', value: '1', latex: '1' },
          { label: '-i', value: '-i', latex: '-i' },
        ],
        hint: `At $\\theta = \\frac{\\pi}{2}$ ($90^\\circ$), you sit at the top of the unit circle $(0, 1)$.`,
        steps: [
          `Plug $\\theta = \\frac{\\pi}{2}$ into Euler's formula: $\\cos(\\pi/2) + i\\sin(\\pi/2)$.`,
          `Since $\\cos(\\pi/2) = 0$ and $\\sin(\\pi/2) = 1$, $e^{i\\pi/2} = i$.`,
        ],
      },
      {
        prompt: `Using Euler's formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, what is $e^{i3\\pi/2}$?`,
        latex: `e^{i3\\pi/2} = ?`,
        correct: { label: '-i', value: '-i', latex: '-i' },
        distractors: [
          { label: 'i', value: 'i', latex: 'i' },
          { label: '-1', value: '-1', latex: '-1' },
          { label: '1', value: '1', latex: '1' },
        ],
        hint: `At $\\theta = \\frac{3\\pi}{2}$ ($270^\\circ$), you sit at the bottom of the unit circle $(0, -1)$.`,
        steps: [
          `Compute $\\cos(3\\pi/2) = 0$ and $\\sin(3\\pi/2) = -1$.`,
          `Thus $e^{i3\\pi/2} = 0 + (-1)i = -i$.`,
        ],
      },
    ];
    const item = pick(bank);
    return {
      id: makeId('t4-complex-euler', tier),
      skillId: 't4-complex-euler',
      tier,
      prompt: item.prompt,
      promptLatex: item.latex,
      kind: 'choice',
      choices: buildChoices(item.correct, item.distractors),
      correctAnswer: item.correct.value,
      displayAnswerLatex: item.correct.latex,
      visualHint: item.hint,
      walkthroughSteps: item.steps,
      encouragement: enc(),
    };
  }

  // 90-degree rotation by multiplying by i: i(a + bi) = -b + ai
  const a = randInt(2, 6);
  const b = randInt(1, 5);
  const ansStr = `${-b} + ${a}i`;
  return {
    id: makeId('t4-complex-euler', tier),
    skillId: 't4-complex-euler',
    tier,
    prompt: `Multiplying any complex number by $i$ rotates it $90^\\circ$ counterclockwise. Compute $i(${a} + ${b}i)$:`,
    promptLatex: `i(${a} + ${b}i) = ?`,
    kind: 'choice',
    choices: buildChoices(
      { label: ansStr, value: ansStr, latex: ansStr },
      [
        { label: `${b} + ${a}i`, value: `${b} + ${a}i`, latex: `${b} + ${a}i` },
        { label: `${-a} - ${b}i`, value: `${-a} - ${b}i`, latex: `${-a} - ${b}i` },
        { label: `${b} - ${a}i`, value: `${b} - ${a}i`, latex: `${b} - ${a}i` },
      ]
    ),
    correctAnswer: ansStr,
    displayAnswerLatex: ansStr,
    visualHint: `Distribute $i$ and replace $i^2$ with $-1$: $(a, b)$ rotates $90^\\circ$ to $(-b, a)$.`,
    walkthroughSteps: [
      `Distribute $i$: $i(${a}) + i(${b}i) = ${a}i + ${b}i^2$.`,
      `Substitute $i^2 = -1$: $${a}i - ${b} = ${ansStr}$.`,
    ],
    encouragement: enc(),
  };
};

const richT4ComplexEuler: RichGen = (tier) => {
  if (tier === 1) {
    const k = pick([1, 2, 3, 5, 6, 7]);
    const rem = k % 4;
    const angles = [0, 90, 180, 270];
    const labels = ['1', 'i', '-1', '-i'] as const;
    const ans = labels[rem];
    return {
      id: makeRichId('t4-complex-euler', tier),
      skillId: 't4-complex-euler',
      tier,
      prompt: `Starting from $1$ on the complex unit circle, each multiplication by $i$ makes a $90^\\circ$ counterclockwise turn. Where do you land after $${k}$ quarter-turns ($i^{${k}}$)?`,
      promptLatex: `i^{${k}} = ?`,
      visual: {
        type: 'unit-circle',
        angleDeg: angles[rem],
        highlight: 'both',
        radiusLabel: 'r = 1',
      },
      kind: 'choice',
      choices: buildChoices(
        { label: ans, value: ans, latex: ans },
        labels
          .filter((l) => l !== ans)
          .map((l) => ({ label: l, value: l, latex: l }))
      ),
      correctAnswer: ans,
      displayAnswerLatex: ans,
      visualHint: `Every $4$ turns completes a full $360^\\circ$ circle back to $1$. Count the remaining $${rem}$ quarter-turn(s) from $(1, 0)$!`,
      walkthroughSteps: [
        `$${k}$ divided by $4$ leaves remainder $${rem}$ ($${angles[rem]}^\\circ$).`,
        `On the complex plane, $${angles[rem]}^\\circ$ corresponds to $${ans}$.`,
      ],
    };
  }

  if (tier === 2) {
    const [a, b, r] = pick([
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
    ] as const);
    return {
      id: makeRichId('t4-complex-euler', tier),
      skillId: 't4-complex-euler',
      tier,
      prompt: `An AC circuit has complex impedance $z = ${a} + ${b}i$ ohms (real resistance $${a}$ and imaginary reactance $${b}$). Find its total magnitude $|z| = |${a} + ${b}i|$.`,
      promptLatex: `|${a} + ${b}i| = ?`,
      visual: {
        type: 'right-triangle',
        aLabel: `${a} (real)`,
        bLabel: `${b}i (imag)`,
        cLabel: '|z| = ?',
        aRatio: a,
        bRatio: b,
      },
      kind: 'number',
      correctAnswer: `${r}`,
      displayAnswerLatex: `${r}`,
      visualHint: `The real and imaginary axes are perpendicular — apply Pythagoras: $|z| = \\sqrt{${a}^2 + ${b}^2}$.`,
      walkthroughSteps: [
        `Compute $|z|^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${r * r}$.`,
        `Take the positive square root: $|z| = \\sqrt{${r * r}} = ${r}$.`,
      ],
    };
  }

  // Tier 3: 90-degree rotation by i visualized on vector-grid
  const a = randInt(2, 4);
  const b = randInt(1, 3);
  const ansStr = `${-b} + ${a}i`;
  return {
    id: makeRichId('t4-complex-euler', tier),
    skillId: 't4-complex-euler',
    tier,
    prompt: `A 2D game sprite at complex position $z = ${a} + ${b}i$ is rotated $90^\\circ$ counterclockwise by multiplying by $e^{i\\pi/2} = i$. What is its new complex position $i \\cdot z$?`,
    promptLatex: `e^{i\\pi/2}(${a} + ${b}i) = i(${a} + ${b}i)`,
    visual: {
      type: 'vector-grid',
      vectors: [
        { x: a, y: b, label: `z = ${a}+${b}i`, color: '#38bdf8' },
        { x: -b, y: a, label: 'i·z (90° turn)', color: '#c084fc' },
      ],
    },
    kind: 'choice',
    choices: buildChoices(
      { label: ansStr, value: ansStr, latex: ansStr },
      [
        { label: `${b} + ${a}i`, value: `${b} + ${a}i`, latex: `${b} + ${a}i` },
        { label: `${-a} - ${b}i`, value: `${-a} - ${b}i`, latex: `${-a} - ${b}i` },
        { label: `${b} - ${a}i`, value: `${b} - ${a}i`, latex: `${b} - ${a}i` },
      ]
    ),
    correctAnswer: ansStr,
    displayAnswerLatex: ansStr,
    visualHint: `Look at the rotated purple vector in the second quadrant: its real part is $-${b}$ and its imaginary part is $+${a}$.`,
    walkthroughSteps: [
      `Multiply by $e^{i\\pi/2} = i$: $i(${a} + ${b}i) = ${a}i + ${b}i^2$.`,
      `Replace $i^2 = -1$ to get $${ansStr}$.`,
    ],
  };
};

export const TRIG_GENERATORS: Record<string, SkillGenerator> = {
  't4-unit-circle': genT4UnitCircle,
  't4-right-trig': genT4RightTrig,
  't4-waves': genT4Waves,
  't4-identities': genT4Identities,
  't4-complex-euler': genT4ComplexEuler,
};

export const TRIG_RICH_GENERATORS: Record<string, RichGen> = {
  't4-unit-circle': richT4UnitCircle,
  't4-right-trig': richT4RightTrig,
  't4-waves': richT4Waves,
  't4-identities': richT4Identities,
  't4-complex-euler': richT4ComplexEuler,
};
