import {
  makeId,
  makeRichId,
  randInt,
  pick,
  buildChoices,
  PYTHAGOREAN_TRIPLES,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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
      promptLatex: `\\vec{v} = (${vx}, ${vy}) \\implies \\|\\vec{v}\\| = ?`,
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

const richT5Vectors: RichGen = (tier, interactiveAllowed) => {
  const ux = randInt(-2, 2);
  const uy = randInt(-2, 2);
  const vx = randInt(-2, 2);
  const vy = randInt(-2, 2);
  const sx = ux + vx;
  const sy = uy + vy;

  if (interactiveAllowed && Math.abs(sx) <= 4 && Math.abs(sy) <= 4 && (ux !== 0 || uy !== 0)) {
    return {
      id: makeRichId('t5-vectors', tier),
      skillId: 't5-vectors',
      tier,
      prompt: `A drone moves by $\\vec{u} = (${ux}, ${uy})$ and then by wind drift $\\vec{v} = (${vx}, ${vy})$. Click the coordinate grid to plot the final landing point $\\vec{u} + \\vec{v}$.`,
      promptLatex: `\\begin{bmatrix}${ux}\\\\${uy}\\end{bmatrix} + \\begin{bmatrix}${vx}\\\\${vy}\\end{bmatrix}`,
      visual: {
        type: 'coordinate-graph',
        min: -5,
        max: 5,
        points: [{ x: ux, y: uy, label: 'u', color: '#38bdf8' }],
      },
      kind: 'plot-point',
      correctAnswer: `(${sx}, ${sy})`,
      displayAnswerLatex: `(${sx}, ${sy})`,
      visualHint: `Add the $x$-components together and add the $y$-components together.`,
      walkthroughSteps: [
        `Add $x$-components: $${ux} + (${vx}) = ${sx}$.`,
        `Add $y$-components: $${uy} + (${vy}) = ${sy}$, landing at $(${sx}, ${sy})$.`,
      ],
    };
  }

  const triples: [number, number, number][] = [
    [3, 4, 5],
    [-3, 4, 5],
    [4, -3, 5],
  ];
  const [x, y, mag] = pick(triples);

  return {
    id: makeRichId('t5-vectors', tier),
    skillId: 't5-vectors',
    tier,
    prompt: `A force vector $\\vec{F} = (${x}, ${y})\\text{ N}$ acts on a robot arm. What is the magnitude $\\|\\vec{F}\\|$ of this force (in Newtons)?`,
    promptLatex: `\\vec{F} = (${x}, ${y}) \\implies \\|\\vec{F}\\| = ?`,
    visual: {
      type: 'vector-grid',
      vectors: [{ x, y, label: `F=(${x},${y})`, color: '#38bdf8' }],
    },
    kind: 'number',
    correctAnswer: `${mag}`,
    displayAnswerLatex: `${mag}`,
    visualHint: `Vector length is simply the Pythagorean theorem on its two components.`,
    walkthroughSteps: [
      `Square and sum components: $(${x})^2 + (${y})^2 = ${x * x} + ${y * y} = ${mag * mag}$.`,
      `Take the square root: $\\|\\vec{F}\\| = ${mag}\\text{ N}$.`,
    ],
  };
};

const richT5DotProduct: RichGen = (tier) => {
  const ux = randInt(-3, 3);
  const uy = randInt(-3, 3);
  const vx = randInt(-3, 3);
  const vy = randInt(-3, 3);
  const dot = ux * vx + uy * vy;

  return {
    id: makeRichId('t5-dot-product', tier),
    skillId: 't5-dot-product',
    tier,
    prompt: `Compute the dot product $\\vec{u} \\cdot \\vec{v}$ of the two graphed vectors to measure how strongly they align.`,
    promptLatex: `(${ux}, ${uy}) \\cdot (${vx}, ${vy})`,
    visual: {
      type: 'vector-grid',
      vectors: [
        { x: ux, y: uy, label: `u(${ux},${uy})`, color: '#38bdf8' },
        { x: vx, y: vy, label: `v(${vx},${vy})`, color: '#fbbf24' },
      ],
    },
    kind: 'number',
    correctAnswer: `${dot}`,
    displayAnswerLatex: `${dot}`,
    visualHint: `Multiply matching coordinates ($u_x v_x$ and $u_y v_y$), then add the two products.`,
    walkthroughSteps: [
      `Multiply pairwise: $(${ux})(${vx}) = ${ux * vx}$ and $(${uy})(${vy}) = ${uy * vy}$.`,
      `Add them together: $${ux * vx} + (${uy * vy}) = ${dot}$.`,
    ],
  };
};

const richT5Matrices: RichGen = (tier) => {
  const a = randInt(1, 3);
  const b = randInt(-2, 2);
  const c = randInt(-2, 2);
  const d = randInt(1, 3);
  const x = randInt(1, 3);
  const y = randInt(1, 3);
  const rx = a * x + b * y;
  const ry = c * x + d * y;
  const askX = Math.random() < 0.5;

  return {
    id: makeRichId('t5-matrices', tier),
    skillId: 't5-matrices',
    tier,
    prompt: `A 2D game shader transforms vertex $(${x}, ${y})$ by matrix $A$. What is the **${askX ? 'new $x$-coordinate' : 'new $y$-coordinate'}** of $A\\mathbf{v}$?`,
    promptLatex: `\\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix} \\begin{bmatrix}${x} \\\\ ${y}\\end{bmatrix}`,
    visual: {
      type: 'vector-grid',
      vectors: [
        { x: a, y: c, label: `î=(${a},${c})`, color: '#38bdf8' },
        { x: b, y: d, label: `ĵ=(${b},${d})`, color: '#fbbf24' },
      ],
      showParallelogram: true,
    },
    kind: 'number',
    correctAnswer: `${askX ? rx : ry}`,
    displayAnswerLatex: `${askX ? rx : ry}`,
    visualHint: `Take the dot product of the ${askX ? 'top' : 'bottom'} row of $A$ with the vector $(${x}, ${y})$.`,
    walkthroughSteps: askX
      ? [
          `Use the top row $[${a},\\; ${b}]$ with $[${x},\\; ${y}]^T$: $${a}(${x}) + (${b})(${y})$.`,
          `Simplify: $${a * x} + (${b * y}) = ${rx}$.`,
        ]
      : [
          `Use the bottom row $[${c},\\; ${d}]$ with $[${x},\\; ${y}]^T$: $${c}(${x}) + (${d})(${y})$.`,
          `Simplify: $${c * x} + (${d * y}) = ${ry}$.`,
        ],
  };
};

const richT5DetEigen: RichGen = (tier) => {
  const a = randInt(1, 3);
  const b = randInt(0, 2);
  const c = randInt(0, 2);
  const d = randInt(1, 3);
  const det = a * d - b * c;

  return {
    id: makeRichId('t5-det-eigen', tier),
    skillId: 't5-det-eigen',
    tier,
    prompt: `The matrix below maps the unit square into the shaded green parallelogram. Compute the signed area scaling factor $\\det(A)$.`,
    promptLatex: `\\det\\begin{bmatrix}${a} & ${b} \\\\ ${c} & ${d}\\end{bmatrix}`,
    visual: {
      type: 'vector-grid',
      vectors: [
        { x: a, y: c, label: `î(${a},${c})`, color: '#38bdf8' },
        { x: b, y: d, label: `ĵ(${b},${d})`, color: '#fbbf24' },
      ],
      showParallelogram: true,
    },
    kind: 'number',
    correctAnswer: `${det}`,
    displayAnswerLatex: `${det}`,
    visualHint: `Use $ad - bc$ (main diagonal minus off-diagonal).`,
    walkthroughSteps: [
      `Multiply main diagonal: $${a} \\times ${d} = ${a * d}$.`,
      `Subtract off-diagonal: $${a * d} - (${b} \\times ${c}) = ${det}$.`,
    ],
  };
};

export const LINEAR_ALGEBRA_GENERATORS: Record<string, SkillGenerator> = {
  't5-vectors': genT5Vectors,
  't5-dot-product': genT5DotProduct,
  't5-matrices': genT5Matrices,
  't5-det-eigen': genT5DetEigen,
};

export const LINEAR_ALGEBRA_RICH_GENERATORS: Record<string, RichGen> = {
  't5-vectors': richT5Vectors,
  't5-dot-product': richT5DotProduct,
  't5-matrices': richT5Matrices,
  't5-det-eigen': richT5DetEigen,
};
