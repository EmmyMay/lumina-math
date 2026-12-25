import type { Question, QuestionTier } from '../types/math';
import { formatFraction } from '../utils/mathEval';

let richCounter = 0;

function makeId(skillId: string, tier: QuestionTier): string {
  richCounter += 1;
  return `${skillId}-rich-t${tier}-${Date.now().toString(36)}-${richCounter}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function fmtLinear(m: number, b: number, v = 'x'): string {
  const lead = m === 1 ? v : m === -1 ? `-${v}` : `${m}${v}`;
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

type RichGen = (tier: QuestionTier, interactiveAllowed: boolean) => Question;

/* ============================================================================
   TIER FOUNDATIONS (Grades 3-5): Arithmetic Foundations
   ============================================================================ */

const richTfPlaceRounding: RichGen = (tier) => {
  if (tier === 1) {
    const baseTen = randInt(2, 8) * 10;
    const ones = pick([1, 2, 3, 4, 6, 7, 8, 9]);
    const num = baseTen + ones;
    const rounded = Math.round(num / 10) * 10;
    return {
      id: makeId('tf-place-rounding', tier),
      skillId: 'tf-place-rounding',
      tier,
      prompt: `Round $${num}$ to the **nearest ten**. Look at which friendly ten sits closer on the number line.`,
      promptLatex: `${num} \\approx ?`,
      visual: {
        type: 'number-line',
        min: baseTen,
        max: baseTen + 10,
        highlight: num,
        label: `Between ${baseTen} and ${baseTen + 10}`,
      },
      kind: 'number',
      correctAnswer: `${rounded}`,
      displayAnswerLatex: `${rounded}`,
      visualHint: `Compare $${num}$ to the halfway mark $${baseTen + 5}$: below rounds down to $${baseTen}$, at or above rounds up to $${baseTen + 10}$.`,
      walkthroughSteps: [
        `The two nearest tens around $${num}$ are $${baseTen}$ and $${baseTen + 10}$ (midpoint $${baseTen + 5}$).`,
        `Since $${num}$ is closer to $${rounded}$, rounding to the nearest ten gives $${rounded}$.`,
      ],
    };
  }

  if (tier === 2) {
    // Estimate differences by rounding: word problems (nearest 10 or 100)
    const useHundred = Math.random() < 0.5;
    if (useHundred) {
      const a = randInt(5, 8) * 100 + pick([-18, -12, 14, 22]);
      const b = randInt(2, 4) * 100 + pick([-16, -11, 15, 24]);
      const rA = Math.round(a / 100) * 100;
      const rB = Math.round(b / 100) * 100;
      const est = rA - rB;
      return {
        id: makeId('tf-place-rounding', tier),
        skillId: 'tf-place-rounding',
        tier,
        prompt: `A school library collected $${a}$ fiction books and $${b}$ science books. **Estimate how many more** fiction books than science books there are by rounding each number to the nearest hundred first.`,
        promptLatex: `${a} - ${b} \\approx ${rA} - ${rB}`,
        visual: {
          type: 'number-line',
          min: 0,
          max: 9,
          start: rB / 100,
          jump: est / 100,
          label: 'Scale in hundreds (1 tick = 100 books)',
        },
        kind: 'number',
        correctAnswer: `${est}`,
        displayAnswerLatex: `${est}`,
        visualHint: `Round $${a} \\to ${rA}$ and $${b} \\to ${rB}$, then subtract the rounded hundreds.`,
        walkthroughSteps: [
          `Round each count to the nearest hundred: $${a} \\approx ${rA}$ and $${b} \\approx ${rB}$.`,
          `Subtract the rounded values: $${rA} - ${rB} = ${est}$.`,
        ],
      };
    }

    const a = randInt(5, 9) * 10 + pick([1, 2, 3, 7, 8, 9]);
    const b = randInt(2, 4) * 10 + pick([1, 2, 3, 7, 8, 9]);
    const rA = Math.round(a / 10) * 10;
    const rB = Math.round(b / 10) * 10;
    const est = rA - rB;
    return {
      id: makeId('tf-place-rounding', tier),
      skillId: 'tf-place-rounding',
      tier,
      prompt: `Maya walked $${a}$ minutes on Saturday and $${b}$ minutes on Sunday. **Estimate the difference** by rounding both numbers to the nearest ten before subtracting.`,
      promptLatex: `${a} - ${b} \\approx ?`,
      visual: {
        type: 'number-line',
        min: 0,
        max: 10,
        start: rB / 10,
        jump: est / 10,
        label: 'Scale in tens (1 tick = 10 minutes)',
      },
      kind: 'number',
      correctAnswer: `${est}`,
      displayAnswerLatex: `${est}`,
      visualHint: `Round $${a}$ to $${rA}$ and $${b}$ to $${rB}$, then find $${rA} - ${rB}$.`,
      walkthroughSteps: [
        `Round each number to the nearest ten: $${a} \\approx ${rA}$ and $${b} \\approx ${rB}$.`,
        `Subtract: $${rA} - ${rB} = ${est}$ minutes.`,
      ],
    };
  }

  // Tier 3: Estimate to compare sums and differences
  const a1 = randInt(3, 5) * 100 + pick([12, 18, -14]);
  const a2 = randInt(2, 3) * 100 + pick([15, -12, 21]);
  const rSum = Math.round(a1 / 100) * 100 + Math.round(a2 / 100) * 100;
  const b1 = rSum + pick([100, 200]) + pick([14, -17]);
  const b2 = pick([100, 200, 300]) + pick([11, -15]);
  const rDiff = Math.round(b1 / 100) * 100 - Math.round(b2 / 100) * 100;
  const rel = rSum > rDiff ? '>' : rSum < rDiff ? '<' : '=';

  return {
    id: makeId('tf-place-rounding', tier),
    skillId: 'tf-place-rounding',
    tier,
    prompt: `Round each number to the nearest hundred to **estimate and compare** the sum and the difference: which sign makes the statement true?`,
    promptLatex: `(${a1} + ${a2}) \\;\\square\\; (${b1} - ${b2})`,
    visual: {
      type: 'number-line',
      min: 0,
      max: 10,
      start: Math.min(rSum, rDiff) / 100,
      highlight: Math.max(rSum, rDiff) / 100,
      label: 'Rounded estimates in hundreds',
    },
    kind: 'choice',
    choices: [
      { label: 'is greater than ($>$)', value: '>' },
      { label: 'is less than ($<$)', value: '<' },
      { label: 'is about equal to ($=$)', value: '=' },
    ],
    correctAnswer: rel,
    displayAnswerLatex: rel,
    visualHint: `Estimate the left side (${Math.round(a1 / 100) * 100} + ${Math.round(a2 / 100) * 100}) and right side (${Math.round(b1 / 100) * 100} - ${Math.round(b2 / 100) * 100}) separately.`,
    walkthroughSteps: [
      `Left estimate: $${a1} + ${a2} \\approx ${Math.round(a1 / 100) * 100} + ${Math.round(a2 / 100) * 100} = ${rSum}$.`,
      `Right estimate: $${b1} - ${b2} \\approx ${Math.round(b1 / 100) * 100} - ${Math.round(b2 / 100) * 100} = ${rDiff}$, so $${rSum} ${rel} ${rDiff}$.`,
    ],
  };
};

const richTfMultArrays: RichGen = (tier) => {
  const rows = tier === 1 ? randInt(2, 4) : randInt(3, 5);
  const cols = tier === 1 ? randInt(3, 5) : randInt(4, 6);
  const total = rows * cols;

  if (tier === 1) {
    return {
      id: makeId('tf-mult-arrays', tier),
      skillId: 'tf-mult-arrays',
      tier,
      prompt: `The array below shows $${rows}$ equal rows with $${cols}$ tiles in each row. How many tiles are in the entire array?`,
      promptLatex: `${rows} \\times ${cols} = ?`,
      visual: {
        type: 'fraction-grid',
        rows,
        cols,
        shaded: total,
        label: `${rows} rows × ${cols} columns`,
      },
      kind: 'number',
      correctAnswer: `${total}`,
      displayAnswerLatex: `${total}`,
      visualHint: `Skip-count by $${cols}$ a total of $${rows}$ times!`,
      walkthroughSteps: [
        `There are $${rows}$ rows and $${cols}$ tiles in each row.`,
        `Multiply: $${rows} \\times ${cols} = ${total}$ tiles.`,
      ],
    };
  }

  if (tier === 2) {
    // Write / match division sentence for an array
    const correctEq = `${total} ÷ ${rows} = ${cols}`;
    return {
      id: makeId('tf-mult-arrays', tier),
      skillId: 'tf-mult-arrays',
      tier,
      prompt: `Look at the array of $${total}$ tiles arranged into $${rows}$ equal rows. Which **division sentence** matches this array?`,
      visual: {
        type: 'fraction-grid',
        rows,
        cols,
        shaded: total,
        label: `${total} total tiles split into ${rows} equal rows`,
      },
      kind: 'choice',
      choices: shuffle([
        { label: `$${total} \\div ${rows} = ${cols}$`, value: correctEq, latex: `${total} \\div ${rows} = ${cols}` },
        { label: `$${rows} \\div ${cols} = ${total}$`, value: 'wrong1', latex: `${rows} \\div ${cols} = ${total}` },
        { label: `$${total} \\div ${rows} = ${cols + 1}$`, value: 'wrong2', latex: `${total} \\div ${rows} = ${cols + 1}` },
        { label: `$${total + rows} \\div ${rows} = ${cols}$`, value: 'wrong3', latex: `${total + rows} \\div ${rows} = ${cols}` },
      ]),
      correctAnswer: correctEq,
      displayAnswerLatex: `${total} \\div ${rows} = ${cols}`,
      visualHint: `In a division sentence for an array, start with the **total** number of tiles ($${total}$) and divide by the number of rows ($${rows}$).`,
      walkthroughSteps: [
        `Count all tiles in the array: $${rows} \\times ${cols} = ${total}$ total tiles.`,
        `Splitting $${total}$ tiles evenly across $${rows}$ rows gives $${cols}$ tiles per row: $${total} \\div ${rows} = ${cols}$.`,
      ],
    };
  }

  // Tier 3: Real-world equal-row array division word problem
  return {
    id: makeId('tf-mult-arrays', tier),
    skillId: 'tf-mult-arrays',
    tier,
    prompt: `A gardener plants $${total}$ flower bulbs in $${rows}$ equal rows, as pictured in the array. How many bulbs are in each row?`,
    promptLatex: `${total} \\div ${rows} = ?`,
    visual: {
      type: 'fraction-grid',
      rows,
      cols,
      shaded: total,
      label: `${total} bulbs arranged in ${rows} equal rows`,
    },
    kind: 'number',
    correctAnswer: `${cols}`,
    displayAnswerLatex: `${cols}`,
    visualHint: `Ask: "$${rows}$ times what number equals $${total}$?"`,
    walkthroughSteps: [
      `Divide the total bulbs by the number of rows: $${total} \\div ${rows}$.`,
      `Since $${rows} \\times ${cols} = ${total}$, each row holds $${cols}$ bulbs.`,
    ],
  };
};

const richTfIntroFractions: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && Math.random() < 0.6) {
    const den = tier === 1 ? pick([3, 4, 5]) : pick([6, 8]);
    const num = tier === 1 ? 1 : randInt(2, den - 1);
    const rows = den <= 5 ? 1 : 2;
    const cols = den / rows;

    return {
      id: makeId('tf-intro-fractions', tier),
      skillId: 'tf-intro-fractions',
      tier,
      prompt: `Click equal pieces of the bar to shade exactly $\\frac{${num}}{${den}}$ of the whole.`,
      promptLatex: `\\frac{${num}}{${den}}`,
      visual: { type: 'fraction-grid', rows, cols },
      kind: 'shade-grid',
      correctAnswer: `${num}/${den}`,
      displayAnswerLatex: `\\frac{${num}}{${den}}`,
      visualHint: `The bar is already divided into $${den}$ equal pieces—click any $${num}$ of them.`,
      walkthroughSteps: [
        `The denominator ($${den}$) matches the $${den}$ equal pieces in the bar.`,
        `The numerator ($${num}$) tells you to shade $${num}$ pieces.`,
      ],
    };
  }

  const den = tier === 1 ? pick([3, 4, 5, 6]) : pick([6, 8, 10]);
  const num = randInt(1, den - 1);
  const rows = den <= 5 ? 1 : 2;
  const cols = den / rows;
  const ans = formatFraction(num, den);

  return {
    id: makeId('tf-intro-fractions', tier),
    skillId: 'tf-intro-fractions',
    tier,
    prompt: `A chocolate bar is snapped into $${den}$ equal squares and $${num}$ squares are shaded blue. What fraction of the whole bar is shaded?`,
    visual: {
      type: 'fraction-grid',
      rows,
      cols,
      shaded: num,
      label: `${num} shaded out of ${den} equal pieces`,
    },
    kind: 'fraction',
    correctAnswer: ans,
    displayAnswerLatex: fracLatex(num, den),
    visualHint: `Put the shaded count ($${num}$) on top and the total equal parts ($${den}$) on the bottom.`,
    walkthroughSteps: [
      `Count shaded parts ($${num}$) and total equal parts ($${den}$): $\\frac{${num}}{${den}}$.`,
      ans !== `${num}/${den}`
        ? `Simplify to lowest terms: $${fracLatex(num, den)}$.`
        : `This fraction is already in simplest form: $${fracLatex(num, den)}$.`,
    ],
  };
};

const richTfGrids: RichGen = (tier, interactiveAllowed) => {
  const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
  const rows = 5;
  const targetColIdx = randInt(0, cols.length - 1);
  const targetCol = cols[targetColIdx];
  const targetRow = randInt(1, rows);

  if (interactiveAllowed && Math.random() < 0.65) {
    if (tier >= 2) {
      // Multi-step grid navigation: start at landmark, move east/west + north/south
      const startColIdx = randInt(0, 3);
      const startRow = randInt(1, 3);
      const dx = randInt(1, 2);
      const dy = randInt(1, 2);
      const endCol = cols[startColIdx + dx];
      const endRow = startRow + dy;

      return {
        id: makeId('tf-grids', tier),
        skillId: 'tf-grids',
        tier,
        prompt: `Start at the **Home** square $(${cols[startColIdx]}, ${startRow})$. Walk $${dx}$ ${dx === 1 ? 'square' : 'squares'} right (east) and $${dy}$ ${dy === 1 ? 'square' : 'squares'} up (north). Click where you land!`,
        visual: {
          type: 'letter-grid',
          cols,
          rows,
          markers: [{ col: cols[startColIdx], row: startRow, label: 'Home', color: '#fbbf24' }],
        },
        kind: 'plot-letter-grid',
        correctAnswer: `(${endCol}, ${endRow})`,
        displayAnswerLatex: `(${endCol}, ${endRow})`,
        visualHint: `Moving right advances the column letter from ${cols[startColIdx]} to ${endCol}; moving up adds $${dy}$ to row $${startRow}$.`,
        walkthroughSteps: [
          `Move $${dx}$ columns right from ${cols[startColIdx]} to column ${endCol}.`,
          `Move $${dy}$ rows up from row $${startRow}$ to row $${endRow}$, landing on $(${endCol}, ${endRow})$.`,
        ],
      };
    }

    return {
      id: makeId('tf-grids', tier),
      skillId: 'tf-grids',
      tier,
      prompt: `Click the exact square located at **$(${targetCol}, ${targetRow})$** on the letter-number grid.`,
      promptLatex: `(${targetCol},\\; ${targetRow})`,
      visual: { type: 'letter-grid', cols, rows },
      kind: 'plot-letter-grid',
      correctAnswer: `(${targetCol}, ${targetRow})`,
      displayAnswerLatex: `(${targetCol}, ${targetRow})`,
      visualHint: `Find column **${targetCol}** along the bottom first, then move straight up to row **${targetRow}**.`,
      walkthroughSteps: [
        `Step across horizontally to column ${targetCol}.`,
        `Climb vertically up to row $${targetRow}$ and select square $(${targetCol}, ${targetRow})$.`,
      ],
    };
  }

  // Read landmark coordinates from the map grid (choice)
  const landmarks = [
    { col: 'B', row: 4, label: 'Park', color: '#34d399' },
    { col: 'E', row: 4, label: 'Library', color: '#38bdf8' },
    { col: 'C', row: 2, label: 'School', color: '#fbbf24' },
    { col: 'F', row: 1, label: 'Station', color: '#c084fc' },
  ];
  const chosen = pick(landmarks);
  const correctCoord = `(${chosen.col}, ${chosen.row})`;

  return {
    id: makeId('tf-grids', tier),
    skillId: 'tf-grids',
    tier,
    prompt: `Look at the neighborhood map grid. What are the letter-number coordinates of the **${chosen.label}**?`,
    visual: {
      type: 'letter-grid',
      cols,
      rows,
      markers: landmarks,
      highlight: { col: chosen.col, row: chosen.row },
      caption: 'Read column letter first, then row number',
    },
    kind: 'choice',
    choices: landmarks.map((l) => ({
      label: `$(${l.col}, ${l.row})$`,
      value: `(${l.col}, ${l.row})`,
    })),
    correctAnswer: correctCoord,
    displayAnswerLatex: correctCoord,
    visualHint: `Trace straight down from the ${chosen.label} to find its column letter, then trace left to read its row number.`,
    walkthroughSteps: [
      `The ${chosen.label} sits directly above column ${chosen.col}.`,
      `Tracing left reaches row $${chosen.row}$, so its address is $(${chosen.col}, ${chosen.row})$.`,
    ],
  };
};

/* ============================================================================
   TIER 0: Number Sense
   ============================================================================ */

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
      id: makeId('t0-negatives', tier),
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
    id: makeId('t0-negatives', tier),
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
      id: makeId('t0-fractions', tier),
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
    id: makeId('t0-fractions', tier),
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
      id: makeId('t0-percentages', tier),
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
    id: makeId('t0-percentages', tier),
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
    id: makeId('t0-primes-mod', tier),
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

/* ============================================================================
   TIER 1: Algebra Foundations
   ============================================================================ */

const richT1Variables: RichGen = (tier) => {
  const rate = randInt(12, 30);
  const setup = randInt(15, 45);
  const hours = tier === 1 ? randInt(2, 5) : randInt(4, 9);
  const total = rate * hours + setup;

  return {
    id: makeId('t1-variables', tier),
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
    id: makeId('t1-linear-eq', tier),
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
    id: makeId('t1-exponents', tier),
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
    id: makeId('t1-roots-sci', tier),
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

/* ============================================================================
   TIER 2: Functions & Graphs
   ============================================================================ */

const richT2Slopes: RichGen = (tier, interactiveAllowed) => {
  if (interactiveAllowed && Math.random() < 0.5) {
    const m = pick([-2, -1, 1, 2]);
    const b = randInt(-3, 3);
    const targetX = tier === 1 ? 0 : randInt(-2, 2);
    const targetY = m * targetX + b;
    if (targetY >= -5 && targetY <= 5) {
      return {
        id: makeId('t2-slopes', tier),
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
    id: makeId('t2-slopes', tier),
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
      id: makeId('t2-systems', tier),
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
    id: makeId('t2-systems', tier),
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
      id: makeId('t2-quadratics', tier),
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
    id: makeId('t2-quadratics', tier),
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
    id: makeId('t2-exp-logs', tier),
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

/* ============================================================================
   TIER 3: Geometry
   ============================================================================ */

const richT3Angles: RichGen = (tier) => {
  const a1 = randInt(28, 62);
  const a2 = randInt(35, 78);
  const a3 = 180 - a1 - a2;
  const askSupp = tier === 1 && Math.random() < 0.5;
  const supp = 180 - a1;

  return {
    id: makeId('t3-angles', tier),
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
    id: makeId('t3-pythagoras', tier),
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
    id: makeId('t3-circles', tier),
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
    id: makeId('t3-area-vol', tier),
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

/* ============================================================================
   TIER 4: Trigonometry
   ============================================================================ */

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
    id: makeId('t4-unit-circle', tier),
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
    id: makeId('t4-right-trig', tier),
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
    id: makeId('t4-waves', tier),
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
    id: makeId('t4-identities', tier),
    skillId: 't4-identities',
    tier,
    prompt: `An acute angle $\\theta$ in Quadrant I has $\\sin(\\theta) = \\frac{${p.sNum}}{${p.sDen}}$. Using $\\sin^2\\theta + \\cos^2\\theta = 1$, find the exact value of $\\cos(\\theta)$.`,
    promptLatex: `\\cos(\\theta) = \\sqrt{1 - \\left(\\frac{${p.sNum}}{${p.sDen}}\\right)^2}`,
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

/* ============================================================================
   TIER 5: Linear Algebra
   ============================================================================ */

const richT5Vectors: RichGen = (tier, interactiveAllowed) => {
  const ux = randInt(-2, 2);
  const uy = randInt(-2, 2);
  const vx = randInt(-2, 2);
  const vy = randInt(-2, 2);
  const sx = ux + vx;
  const sy = uy + vy;

  if (interactiveAllowed && Math.abs(sx) <= 4 && Math.abs(sy) <= 4 && (ux !== 0 || uy !== 0)) {
    return {
      id: makeId('t5-vectors', tier),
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
    id: makeId('t5-vectors', tier),
    skillId: 't5-vectors',
    tier,
    prompt: `A force vector $\\vec{F} = (${x}, ${y})\\text{ N}$ acts on a robot arm. What is the magnitude $\\|\\vec{F}\\|$ of this force (in Newtons)?`,
    promptLatex: `\\|\\vec{F}\\| = \\sqrt{(${x})^2 + (${y})^2}`,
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
    id: makeId('t5-dot-product', tier),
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
    id: makeId('t5-matrices', tier),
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
    id: makeId('t5-det-eigen', tier),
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

/* ============================================================================
   TIER 6: Calculus
   ============================================================================ */

const richT6Limits: RichGen = (tier) => {
  const a = randInt(1, 3);
  const lim = 2 * a;
  const maxAxis = Math.max(6, lim + 1);

  return {
    id: makeId('t6-limits', tier),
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
    id: makeId('t6-derivatives', tier),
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
    id: makeId('t6-chain-rules', tier),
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
      id: makeId('t6-integrals', tier),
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
      id: makeId('t6-integrals', tier),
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
    id: makeId('t6-integrals', tier),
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

/* ============================================================================
   TIER 7: Probability & Statistics
   ============================================================================ */

const richT7Combinatorics: RichGen = (tier) => {
  const shirts = randInt(3, 5);
  const pants = randInt(2, 4);
  const shoes = tier === 3 ? randInt(2, 3) : 1;
  const total = shirts * pants * shoes;

  return {
    id: makeId('t7-combinatorics', tier),
    skillId: 't7-combinatorics',
    tier,
    prompt:
      tier === 3
        ? `A traveler packs $${shirts}$ shirts, $${pants}$ pairs of pants, and $${shoes}$ pairs of shoes. How many distinct outfits can they put together?`
        : `A café offers $${shirts}$ pastry types and $${pants}$ coffee styles. How many different pastry-and-coffee combos are possible?`,
    visual: {
      type: 'fraction-grid',
      rows: pants,
      cols: shirts,
      shaded: pants * shirts,
      label: `${shirts} × ${pants} pairing grid`,
    },
    kind: 'number',
    correctAnswer: `${total}`,
    displayAnswerLatex: `${total}`,
    visualHint: `Independent choices multiply together—count the grid of pairings!`,
    walkthroughSteps:
      tier === 3
        ? [
            `Multiply independent options: $${shirts} \\times ${pants} \\times ${shoes}$.`,
            `Total outfits $= ${total}$.`,
          ]
        : [
            `Each of the $${shirts}$ pastries can pair with any of the $${pants}$ coffees.`,
            `Multiply: $${shirts} \\times ${pants} = ${total}$ combos.`,
          ],
  };
};

const richT7Bayes: RichGen = (tier) => {
  // Clean exact integer-percentage Bayes scenarios using visual area partition
  const scenarios = [
    { base: 0.2, sens: 0.9, fpr: 0.1, tp: 18, fp: 8, pct: 69.2, frac: '9/13' },
    { base: 0.1, sens: 0.9, fpr: 0.1, tp: 9, fp: 9, pct: 50, frac: '1/2' },
    { base: 0.25, sens: 0.8, fpr: 0.2, tp: 20, fp: 15, pct: 57.1, frac: '4/7' },
  ];
  const s = tier === 1 ? scenarios[1] : pick(scenarios);

  return {
    id: makeId('t7-bayes', tier),
    skillId: 't7-bayes',
    tier,
    prompt: `A factory inspects $100$ chips: $${Math.round(s.base * 100)}$ are truly faulty, and $${Math.round((1 - s.base) * 100)}$ are healthy. The scanner flags $${s.tp}$ faulty chips (green) and accidentally flags $${s.fp}$ healthy chips (pink). Given a chip was flagged positive, what fraction of flagged chips are truly faulty?`,
    promptLatex: `P(\\text{Faulty} \\mid +) = \\frac{${s.tp}}{${s.tp} + ${s.fp}}`,
    visual: {
      type: 'bayes-area',
      baseRate: s.base,
      sensitivity: s.sens,
      falsePositiveRate: s.fpr,
      caption: `Green = ${s.tp} true positives · Pink = ${s.fp} false alarms`,
    },
    kind: 'fraction',
    correctAnswer: s.frac,
    displayAnswerLatex: fracLatex(s.tp, s.tp + s.fp),
    visualHint: `Restrict your world to ONLY the positive flags ($${s.tp} + ${s.fp} = ${s.tp + s.fp}$ chips), then divide green by total flagged.`,
    walkthroughSteps: [
      `Total positive flags: $${s.tp} + ${s.fp} = ${s.tp + s.fp}$.`,
      `True positives out of all flags: $\\frac{${s.tp}}{${s.tp + s.fp}} = ${fracLatex(s.tp, s.tp + s.fp)}$.`,
    ],
  };
};

const richT7ExpectedVal: RichGen = (tier) => {
  const prize = pick([12, 16, 20, 24]);
  const slots = 4;
  const ev = prize / slots;

  return {
    id: makeId('t7-expected-val', tier),
    skillId: 't7-expected-val',
    tier,
    prompt: `A carnival spinner has $${slots}$ equal wedges: $1$ winning wedge pays $${prize}$ dollars and the other $3$ pay $0$ dollars. What is the **expected payout** per spin in dollars?`,
    promptLatex: `E[X] = \\frac{1}{${slots}}(${prize}) + \\frac{3}{${slots}}(0)`,
    visual: {
      type: 'fraction-grid',
      rows: 1,
      cols: slots,
      shaded: 1,
      label: `1 winning wedge out of ${slots} equal outcomes`,
    },
    kind: 'number',
    correctAnswer: `${ev}`,
    displayAnswerLatex: `${ev}`,
    visualHint: `Weight each outcome by its probability and add them up.`,
    walkthroughSteps: [
      `Win probability is $\\frac{1}{${slots}}$ with payout $${prize}$ dollars; loss pays $0$ dollars.`,
      `Expected value: $\\frac{1}{${slots}} \\times ${prize} = ${ev}$ dollars.`,
    ],
  };
};

const richT7Distributions: RichGen = (tier) => {
  const mean = pick([70, 100, 120]);
  const std = pick([5, 10, 15]);
  const mode = tier === 1 ? 0 : pick([0, 1]);

  if (mode === 0) {
    const low = mean - std;
    const high = mean + std;
    return {
      id: makeId('t7-distributions', tier),
      skillId: 't7-distributions',
      tier,
      prompt: `Test scores follow a normal bell curve with mean $\\mu = ${mean}$ and standard deviation $\\sigma = ${std}$. Using the $68$-$95$-$99.7$ rule, roughly what **percentage** of scores fall in the shaded zone between $${low}$ and $${high}$?`,
      visual: {
        type: 'bell-curve',
        mean,
        std,
        shadeFromZ: -1,
        shadeToZ: 1,
        caption: `Shaded region: μ − 1σ to μ + 1σ`,
      },
      kind: 'number',
      placeholder: 'Enter percentage (e.g. 68)',
      correctAnswer: '68',
      displayAnswerLatex: '68\\%',
      visualHint: `The interval $[${low}, ${high}]$ spans exactly $\\pm 1$ standard deviation from the mean.`,
      walkthroughSteps: [
        `Notice $${low} = ${mean} - 1(${std})$ and $${high} = ${mean} + 1(${std})$.`,
        `By the Empirical Rule, approximately $68\\%$ of a normal distribution lies within $\\pm 1\\sigma$.`,
      ],
    };
  }

  const z = pick([-2, -1, 1, 2]);
  const xVal = mean + z * std;
  return {
    id: makeId('t7-distributions', tier),
    skillId: 't7-distributions',
    tier,
    prompt: `A normal distribution has mean $\\mu = ${mean}$ and $\\sigma = ${std}$. What is the **$z$-score** of an observation $x = ${xVal}$?`,
    promptLatex: `z = \\frac{${xVal} - ${mean}}{${std}}`,
    visual: {
      type: 'bell-curve',
      mean,
      std,
      shadeFromZ: Math.min(0, z),
      shadeToZ: Math.max(0, z),
      caption: `Distance from μ = ${mean} measured in σ = ${std} steps`,
    },
    kind: 'number',
    correctAnswer: `${z}`,
    displayAnswerLatex: `${z}`,
    visualHint: `A $z$-score counts how many standard deviations $x$ sits above (or below) the mean.`,
    walkthroughSteps: [
      `Subtract the mean: $${xVal} - ${mean} = ${xVal - mean}$.`,
      `Divide by $\\sigma = ${std}$: $z = \\frac{${xVal - mean}}{${std}} = ${z}$.`,
    ],
  };
};

/* ============================================================================
   Registry of all 32 rich visual & word-problem generators
   ============================================================================ */

export const RICH_GENERATORS: Record<string, RichGen> = {
  'tf-place-rounding': richTfPlaceRounding,
  'tf-mult-arrays': richTfMultArrays,
  'tf-intro-fractions': richTfIntroFractions,
  'tf-grids': richTfGrids,
  't0-negatives': richT0Negatives,
  't0-fractions': richT0Fractions,
  't0-percentages': richT0Percentages,
  't0-primes-mod': richT0PrimesMod,
  't1-variables': richT1Variables,
  't1-linear-eq': richT1LinearEq,
  't1-exponents': richT1Exponents,
  't1-roots-sci': richT1RootsSci,
  't2-slopes': richT2Slopes,
  't2-systems': richT2Systems,
  't2-quadratics': richT2Quadratics,
  't2-exp-logs': richT2ExpLogs,
  't3-angles': richT3Angles,
  't3-pythagoras': richT3Pythagoras,
  't3-circles': richT3Circles,
  't3-area-vol': richT3AreaVol,
  't4-unit-circle': richT4UnitCircle,
  't4-right-trig': richT4RightTrig,
  't4-waves': richT4Waves,
  't4-identities': richT4Identities,
  't5-vectors': richT5Vectors,
  't5-dot-product': richT5DotProduct,
  't5-matrices': richT5Matrices,
  't5-det-eigen': richT5DetEigen,
  't6-limits': richT6Limits,
  't6-derivatives': richT6Derivatives,
  't6-chain-rules': richT6ChainRules,
  't6-integrals': richT6Integrals,
  't7-combinatorics': richT7Combinatorics,
  't7-bayes': richT7Bayes,
  't7-expected-val': richT7ExpectedVal,
  't7-distributions': richT7Distributions,
};

export function generateRichQuestion(
  skillId: string,
  tier: QuestionTier,
  interactiveAllowed = true
): Question | null {
  const gen = RICH_GENERATORS[skillId];
  return gen ? gen(tier, interactiveAllowed) : null;
}
