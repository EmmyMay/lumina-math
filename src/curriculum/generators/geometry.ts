import { gcd } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  fmtSigned,
  fmtLinearExpr,
  fracLatex,
  PYTHAGOREAN_TRIPLES,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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
    promptLatex: `d\\big((${x1}, ${y1}),\\; (${x2}, ${y2})\\big) = ?`,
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
    promptLatex: `r = ${r}, \\quad \\theta = ${fracLatex(num, den)}\\pi \\implies s = ?`,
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

const richT3Angles: RichGen = (tier) => {
  const a1 = randInt(28, 62);
  const a2 = randInt(35, 78);
  const a3 = 180 - a1 - a2;
  const askSupp = tier === 1 && Math.random() < 0.5;
  const supp = 180 - a1;

  return {
    id: makeRichId('t3-angles', tier),
    skillId: 't3-angles',
    tier,
    prompt: askSupp
      ? `Two roof beams meet along a straight line. If one angle measures $${a1}^\\circ$, what is the supplementary angle next to it (in degrees)?`
      : `A triangular truss has two interior angles measuring $${a1}^\\circ$ and $${a2}^\\circ$. What is the third angle (in degrees)?`,
    visual: askSupp
      ? {
          type: 'number-line',
          min: 0,
          max: 180,
          start: 0,
          jump: a1,
          label: `Straight line = 180° (known angle = ${a1}°) — find the supplement`,
        }
      : {
          type: 'right-triangle',
          aLabel: `${a1}°`,
          bLabel: `${a2}°`,
          cLabel: '?',
          hideRightAngle: true,
        },
    kind: 'number',
    correctAnswer: `${askSupp ? supp : a3}`,
    displayAnswerLatex: `${askSupp ? supp : a3}^\\circ`,
    visualHint: askSupp
      ? `Angles on a straight line always add to $180^\\circ$.`
      : `The three interior angles of every triangle add up to $180^\\circ$.`,
    walkthroughSteps: askSupp
      ? [
          `Angles along a straight line sum to $180^\\circ$.`,
          `Subtract: $180^\\circ - ${a1}^\\circ = ${supp}^\\circ$.`,
        ]
      : [
          `Add the two known angles: $${a1}^\\circ + ${a2}^\\circ = ${a1 + a2}^\\circ$.`,
          `Subtract from $180^\\circ$: $180^\\circ - ${a1 + a2}^\\circ = ${a3}^\\circ$.`,
        ],
  };
};

const richT3Pythagoras: RichGen = (tier) => {
  const triples: [number, number, number][] = [
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [8, 15, 17],
    [9, 12, 15],
  ];
  const [a, b, c] = pick(triples);
  const findLeg = tier >= 2;

  return {
    id: makeRichId('t3-pythagoras', tier),
    skillId: 't3-pythagoras',
    tier,
    prompt: findLeg
      ? `A $${c}\\text{ m}$ ladder leans against a vertical wall with its base $${a}\\text{ m}$ away from the wall. How high up the wall does the ladder reach (in meters)?`
      : `A drone flies $${a}\\text{ km}$ east and then $${b}\\text{ km}$ north. What is the straight-line distance $c$ back to its launch pad (in km)?`,
    visual: {
      type: 'right-triangle',
      aLabel: `a = ${a}`,
      bLabel: findLeg ? 'b = ?' : `b = ${b}`,
      cLabel: findLeg ? `c = ${c}` : 'c = ?',
      aRatio: a,
      bRatio: b,
    },
    kind: 'number',
    correctAnswer: `${findLeg ? b : c}`,
    displayAnswerLatex: `${findLeg ? b : c}`,
    visualHint: findLeg
      ? `Since $a^2 + b^2 = c^2$, rearrange to $b^2 = c^2 - a^2$.`
      : `Add the squares of both legs ($a^2 + b^2$) and take the square root.`,
    walkthroughSteps: findLeg
      ? [
          `Use $b^2 = c^2 - a^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`,
          `Take the square root: $b = \\sqrt{${b * b}} = ${b}\\text{ m}$.`,
        ]
      : [
          `Square and add both legs: $${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`,
          `Take the square root: $c = \\sqrt{${c * c}} = ${c}\\text{ km}$.`,
        ],
  };
};

const richT3Circles: RichGen = (tier) => {
  const r = randInt(2, 9);
  const askArea = tier >= 2;

  return {
    id: makeRichId('t3-circles', tier),
    skillId: 't3-circles',
    tier,
    prompt: askArea
      ? `A circular pizza oven floor has radius $r = ${r}\\text{ ft}$. What is its exact area in terms of $\\pi$? (Type like \`${r * r}pi\` or decimal.)`
      : `A bicycle wheel has radius $r = ${r}\\text{ in}$. How far does it roll in one complete turn (its circumference $2\\pi r$)?`,
    promptLatex: askArea ? `A = \\pi r^2,\\; r = ${r}` : `C = 2\\pi r,\\; r = ${r}`,
    visual: { type: 'unit-circle', angleDeg: 35, highlight: 'radian', radiusLabel: `r = ${r}` },
    kind: 'number',
    correctAnswer: askArea ? `${r * r}pi` : `${2 * r}pi`,
    displayAnswerLatex: askArea ? `${r * r}\\pi` : `${2 * r}\\pi`,
    visualHint: askArea
      ? `Area scales with the radius squared: $A = \\pi r^2$.`
      : `One full revolution covers the circumference $C = 2\\pi r$.`,
    walkthroughSteps: askArea
      ? [
          `Square the radius: $r^2 = ${r}^2 = ${r * r}$.`,
          `Multiply by $\\pi$: $A = ${r * r}\\pi$.`,
        ]
      : [
          `Double the radius to get the diameter: $2 \\times ${r} = ${2 * r}$.`,
          `Multiply by $\\pi$: $C = ${2 * r}\\pi$.`,
        ],
  };
};

const richT3AreaVol: RichGen = (tier) => {
  const k = randInt(2, 4);
  const baseArea = randInt(5, 14);
  const isVol = tier >= 2;
  const factor = isVol ? k * k * k : k * k;
  const ans = baseArea * factor;

  return {
    id: makeRichId('t3-area-vol', tier),
    skillId: 't3-area-vol',
    tier,
    prompt: isVol
      ? `A 3D-printed model has a volume of $${baseArea}\\text{ cm}^3$. If you scale every dimension (width, height, and depth) by $${k}\\times$, what is the new volume in $\\text{cm}^3$?`
      : `A rectangular poster has an area of $${baseArea}\\text{ ft}^2$. If both width and height are enlarged by $${k}\\times$, what is the new area in $\\text{ft}^2$?`,
    visual: {
      type: 'fraction-grid',
      rows: k,
      cols: k,
      shaded: k * k,
      label: isVol
        ? `Each face scales by ${k}² = ${k * k}×; across ${k} layers volume scales by ${k}³ = ${k * k * k}×`
        : `2D scaling multiplies area by ${k}² = ${k * k}×`,
    },
    kind: 'number',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: isVol
      ? `Volume scales by the cube of the linear scale factor: $k^3 = ${k}^3$.`
      : `Area scales by the square of the linear scale factor: $k^2 = ${k}^2$.`,
    walkthroughSteps: isVol
      ? [
          `All 3 dimensions grow by $${k}\\times$, so volume multiplies by $${k}^3 = ${factor}$.`,
          `Multiply: $${baseArea} \\times ${factor} = ${ans}\\text{ cm}^3$.`,
        ]
      : [
          `Both dimensions grow by $${k}\\times$, so area multiplies by $${k}^2 = ${factor}$.`,
          `Multiply: $${baseArea} \\times ${factor} = ${ans}\\text{ ft}^2$.`,
        ],
  };
};

export const GEOMETRY_GENERATORS: Record<string, SkillGenerator> = {
  't3-angles': genT3Angles,
  't3-pythagoras': genT3Pythagoras,
  't3-circles': genT3Circles,
  't3-area-vol': genT3AreaVol,
};

export const GEOMETRY_RICH_GENERATORS: Record<string, RichGen> = {
  't3-angles': richT3Angles,
  't3-pythagoras': richT3Pythagoras,
  't3-circles': richT3Circles,
  't3-area-vol': richT3AreaVol,
};
