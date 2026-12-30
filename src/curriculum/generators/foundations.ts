import { formatFraction } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  shuffle,
  fracLatex,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

const richTfPlaceRounding: RichGen = (tier) => {
  if (tier === 1) {
    const baseTen = randInt(2, 8) * 10;
    const ones = pick([1, 2, 3, 4, 6, 7, 8, 9]);
    const num = baseTen + ones;
    const rounded = Math.round(num / 10) * 10;
    return {
      id: makeRichId('tf-place-rounding', tier),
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
        id: makeRichId('tf-place-rounding', tier),
        skillId: 'tf-place-rounding',
        tier,
        prompt: `A school library collected $${a}$ fiction books and $${b}$ science books. **Estimate how many more** fiction books than science books there are by rounding each number to the nearest hundred first.`,
        promptLatex: `${a} - ${b} \\approx ?`,
        visual: {
          type: 'number-line',
          min: 0,
          max: 900,
          start: b,
          highlight: a,
          label: 'Locate both counts on the number line (nearest hundred)',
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
      id: makeRichId('tf-place-rounding', tier),
      skillId: 'tf-place-rounding',
      tier,
      prompt: `Maya walked $${a}$ minutes on Saturday and $${b}$ minutes on Sunday. **Estimate the difference** by rounding both numbers to the nearest ten before subtracting.`,
      promptLatex: `${a} - ${b} \\approx ?`,
      visual: {
        type: 'number-line',
        min: 0,
        max: 100,
        start: b,
        highlight: a,
        label: 'Locate both times on the number line (nearest ten)',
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
    id: makeRichId('tf-place-rounding', tier),
    skillId: 'tf-place-rounding',
    tier,
    prompt: `Round each number to the nearest hundred to **estimate and compare** the sum and the difference: which sign makes the statement true?`,
    promptLatex: `(${a1} + ${a2}) \\;\\square\\; (${b1} - ${b2})`,
    visual: {
      type: 'number-line',
      min: 0,
      max: 1000,
      label: 'Benchmark hundreds (0 to 1000)',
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
  if (tier === 1) {
    // Tier 1: Single-digit multiplication arrays & inverse equal-row division
    const rows = randInt(2, 6);
    const cols = randInt(3, 7);
    const total = rows * cols;
    const askDiv = Math.random() < 0.35;

    if (askDiv) {
      return {
        id: makeRichId('tf-mult-arrays', tier),
        skillId: 'tf-mult-arrays',
        tier,
        prompt: `A gardener plants $${total}$ flower bulbs in $${rows}$ equal rows. How many bulbs are in each row?`,
        promptLatex: `${total} \\div ${rows} = ?`,
        visual: {
          type: 'area-model',
          rowParts: [rows],
          colParts: [cols],
          hideColLabels: true,
          totalLabel: `${total} bulbs`,
          label: `${total} bulbs split into ${rows} equal rows`,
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
    }

    return {
      id: makeRichId('tf-mult-arrays', tier),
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
    // Tier 2: 1-digit × 2-digit area-model multiplication (65%) + division fact-family matching (35%)
    if (Math.random() < 0.65) {
      const a = randInt(3, 9);
      const tens = randInt(1, 4) * 10;
      const ones = randInt(2, 9);
      const b = tens + ones;
      const part1 = a * tens;
      const part2 = a * ones;
      const total = part1 + part2;

      return {
        id: makeRichId('tf-mult-arrays', tier),
        skillId: 'tf-mult-arrays',
        tier,
        prompt: `A theater has $${a}$ rows with $${b}$ seats in each row. Use the area model (splitting $${b} = ${tens} + ${ones}$) to find the total number of seats.`,
        promptLatex: `${a} \\times ${b} = ?`,
        visual: {
          type: 'area-model',
          rowParts: [a],
          colParts: [tens, ones],
          label: `Split ${b} into ${tens} + ${ones}`,
        },
        kind: 'number',
        correctAnswer: `${total}`,
        displayAnswerLatex: `${total}`,
        visualHint: `Multiply $${a}$ by the tens part ($${tens}$) and the ones part ($${ones}$) separately, then add both boxes together.`,
        walkthroughSteps: [
          `Split $${b}$ into place values: $${a} \\times (${tens} + ${ones})$.`,
          `Compute each box: $${a} \\times ${tens} = ${part1}$ and $${a} \\times ${ones} = ${part2}$.`,
          `Add the partial products: $${part1} + ${part2} = ${total}$ seats.`,
        ],
      };
    }

    // Write / match division sentence for an array
    const rows = randInt(3, 6);
    const cols = randInt(4, 8);
    const total = rows * cols;
    const correctEq = `${total} ÷ ${rows} = ${cols}`;
    return {
      id: makeRichId('tf-mult-arrays', tier),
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

  // Tier 3: Double-digit × Double-digit multiplication (70%) + 3-digit ÷ 2-digit division (30%)
  if (Math.random() < 0.7) {
    const aTens = randInt(1, 3) * 10;
    const aOnes = randInt(2, 8);
    const bTens = randInt(1, 2) * 10;
    const bOnes = randInt(2, 9);
    const a = aTens + aOnes;
    const b = bTens + bOnes;
    const p1 = aTens * bTens;
    const p2 = aTens * bOnes;
    const p3 = aOnes * bTens;
    const p4 = aOnes * bOnes;
    const total = a * b;

    return {
      id: makeRichId('tf-mult-arrays', tier),
      skillId: 'tf-mult-arrays',
      tier,
      prompt: `A rectangular plaza is $${a}$ tiles tall and $${b}$ tiles wide. Multiply $${a} \\times ${b}$ using the 4-box area model to find the total number of tiles.`,
      promptLatex: `${a} \\times ${b} = ?`,
      visual: {
        type: 'area-model',
        rowParts: [aTens, aOnes],
        colParts: [bTens, bOnes],
        label: `Area model: (${aTens} + ${aOnes}) × (${bTens} + ${bOnes})`,
      },
      kind: 'number',
      correctAnswer: `${total}`,
      displayAnswerLatex: `${total}`,
      visualHint: `Find the 4 box areas — $(${aTens} \\times ${bTens})$, $(${aTens} \\times ${bOnes})$, $(${aOnes} \\times ${bTens})$, and $(${aOnes} \\times ${bOnes})$ — then add all four.`,
      walkthroughSteps: [
        `Split both numbers into tens and ones: $${a} = ${aTens} + ${aOnes}$ and $${b} = ${bTens} + ${bOnes}$.`,
        `Compute the 4 partial products: $${p1} + ${p2} + ${p3} + ${p4}$.`,
        `Add all four boxes together: $${p1 + p2} + ${p3 + p4} = ${total}$.`,
      ],
    };
  }

  // Inverse of double-digit multiplication: exact 2-digit divisor
  const divisor = pick([12, 13, 14, 15, 16, 18, 25]);
  const quotient = randInt(11, 18);
  const total = divisor * quotient;
  return {
    id: makeRichId('tf-mult-arrays', tier),
    skillId: 'tf-mult-arrays',
    tier,
    prompt: `A warehouse packs $${total}$ books into $${divisor}$ equal crates. How many books go into each crate?`,
    promptLatex: `${total} \\div ${divisor} = ?`,
    visual: {
      type: 'area-model',
      rowParts: [divisor],
      colParts: [quotient],
      hideColLabels: true,
      totalLabel: `${total} books`,
      label: `${total} books split across ${divisor} equal crates`,
    },
    kind: 'number',
    correctAnswer: `${quotient}`,
    displayAnswerLatex: `${quotient}`,
    visualHint: `Start with a friendly chunk: $${divisor} \\times 10 = ${divisor * 10}$. How many books are left over after $10$ per crate?`,
    walkthroughSteps: [
      `Put $10$ books in each crate first: $${divisor} \\times 10 = ${divisor * 10}$, leaving $${total} - ${divisor * 10} = ${total - divisor * 10}$ books.`,
      `Divide the remaining $${total - divisor * 10}$ books across $${divisor}$ crates: $${total - divisor * 10} \\div ${divisor} = ${quotient - 10}$.`,
      `Combine chunks: $10 + ${quotient - 10} = ${quotient}$ books per crate.`,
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
      id: makeRichId('tf-intro-fractions', tier),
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
    id: makeRichId('tf-intro-fractions', tier),
    skillId: 'tf-intro-fractions',
    tier,
    prompt: `A chocolate bar is snapped into $${den}$ equal squares and $${num}$ squares are shaded blue. What fraction of the whole bar is shaded?`,
    visual: {
      type: 'fraction-grid',
      rows,
      cols,
      shaded: num,
      label: `Shaded fraction of the whole bar`,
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
        id: makeRichId('tf-grids', tier),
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
      id: makeRichId('tf-grids', tier),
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
    id: makeRichId('tf-grids', tier),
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

const genTfOrderOps: SkillGenerator = (tier) => {
  if (tier === 1) {
    const a = randInt(2, 9);
    const b = randInt(2, 6);
    const c = randInt(2, 6);
    if (Math.random() < 0.65) {
      const ans = a + b * c;
      return {
        id: makeId('tf-order-ops', tier),
        skillId: 'tf-order-ops',
        tier,
        prompt: `Evaluate the expression using order of operations (multiply before adding):`,
        promptLatex: `${a} + ${b} \\times ${c}`,
        kind: 'number',
        placeholder: 'Enter an integer',
        correctAnswer: `${ans}`,
        displayAnswerLatex: `${ans}`,
        visualHint: `Compute the product $${b} \\times ${c}$ first, then add $${a}$.`,
        walkthroughSteps: [
          `Multiplication comes before addition: $${b} \\times ${c} = ${b * c}$.`,
          `Now add $${a}$: $${a} + ${b * c} = ${ans}$.`,
        ],
        encouragement: enc(),
      };
    }
    const base = b * c + randInt(3, 12);
    const ans = base - b * c;
    return {
      id: makeId('tf-order-ops', tier),
      skillId: 'tf-order-ops',
      tier,
      prompt: `Evaluate carefully using order of operations:`,
      promptLatex: `${base} - ${b} \\times ${c}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Evaluate $${b} \\times ${c}$ before subtracting from $${base}$.`,
      walkthroughSteps: [
        `Multiply first: $${b} \\times ${c} = ${b * c}$.`,
        `Subtract from $${base}$: $${base} - ${b * c} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  if (tier === 2) {
    const a = randInt(2, 6);
    const b = randInt(2, 6);
    const c = randInt(2, 5);
    if (Math.random() < 0.55) {
      const ans = (a + b) * c;
      return {
        id: makeId('tf-order-ops', tier),
        skillId: 'tf-order-ops',
        tier,
        prompt: `Parentheses bundle terms together! Evaluate:`,
        promptLatex: `(${a} + ${b}) \\times ${c}`,
        kind: 'number',
        placeholder: 'Enter an integer',
        correctAnswer: `${ans}`,
        displayAnswerLatex: `${ans}`,
        visualHint: `Always finish inside the parentheses first: combine $${a} + ${b}$, then multiply by $${c}$.`,
        walkthroughSteps: [
          `Inside parentheses first: $${a} + ${b} = ${a + b}$.`,
          `Multiply the result by $${c}$: $${a + b} \\times ${c} = ${ans}$.`,
        ],
        encouragement: enc(),
      };
    }
    const d = randInt(2, 8);
    const hi = a + randInt(2, 5);
    const ans = (hi - a) * c + d;
    return {
      id: makeId('tf-order-ops', tier),
      skillId: 'tf-order-ops',
      tier,
      prompt: `Work from the parentheses outward and evaluate:`,
      promptLatex: `(${hi} - ${a}) \\times ${c} + ${d}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `First subtract inside parentheses ($${hi} - ${a}$), next multiply by $${c}$, and finally add $${d}$.`,
      walkthroughSteps: [
        `Parentheses first: $${hi} - ${a} = ${hi - a}$.`,
        `Multiply next: $${hi - a} \\times ${c} = ${(hi - a) * c}$.`,
        `Add last: $${(hi - a) * c} + ${d} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  // Tier 3: nested exponents and exact division
  if (Math.random() < 0.5) {
    const d = pick([2, 3, 4, 5]);
    const k = randInt(1, 2);
    const inside = d * k;
    const a = randInt(1, inside - 1);
    const b = inside - a;
    const extra = randInt(2, 7);
    const sq = inside * inside;
    const ans = sq / d + extra;
    return {
      id: makeId('tf-order-ops', tier),
      skillId: 'tf-order-ops',
      tier,
      prompt: `Follow PEMDAS step-by-step (parentheses, exponents, division, addition):`,
      promptLatex: `(${a} + ${b})^2 \\div ${d} + ${extra}`,
      kind: 'number',
      placeholder: 'Enter an integer',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Evaluate $(${a} + ${b})$ first, square it, divide by $${d}$, and add $${extra}$ last.`,
      walkthroughSteps: [
        `Parentheses: $${a} + ${b} = ${inside}$.`,
        `Exponent: $${inside}^2 = ${sq}$.`,
        `Divide then add: $${sq} \\div ${d} + ${extra} = ${sq / d} + ${extra} = ${ans}$.`,
      ],
      encouragement: enc(),
    };
  }

  const base = randInt(2, 5);
  const mult = randInt(2, 4);
  const div = pick([2, 3, 4]);
  const quot = randInt(2, 6);
  const dividend = div * quot;
  const ans = mult * base * base - quot;
  return {
    id: makeId('tf-order-ops', tier),
    skillId: 'tf-order-ops',
    tier,
    prompt: `Apply exponents before multiplication and division, then subtract:`,
    promptLatex: `${mult} \\times ${base}^2 - ${dividend} \\div ${div}`,
    kind: 'number',
    placeholder: 'Enter an integer',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Compute $${base}^2$ first, then handle $${mult} \\times ${base * base}$ and $${dividend} \\div ${div}$ before subtracting.`,
    walkthroughSteps: [
      `Exponent first: $${base}^2 = ${base * base}$.`,
      `Multiply and divide: $${mult} \\times ${base * base} = ${mult * base * base}$ and $${dividend} \\div ${div} = ${quot}$.`,
      `Subtract last: $${mult * base * base} - ${quot} = ${ans}$.`,
    ],
    encouragement: enc(),
  };
};

const richTfOrderOps: RichGen = (tier) => {
  if (tier === 1) {
    const rows = randInt(2, 4);
    const cols = randInt(3, 5);
    const extra = randInt(2, 6);
    const ans = extra + rows * cols;
    return {
      id: makeRichId('tf-order-ops', tier),
      skillId: 'tf-order-ops',
      tier,
      prompt: `A baker has $${extra}$ loose muffins plus $${rows}$ trays of $${cols}$ muffins each. Evaluate $${extra} + ${rows} \\times ${cols}$ to find the total number of muffins.`,
      promptLatex: `${extra} + ${rows} \\times ${cols}`,
      visual: {
        type: 'fraction-grid',
        rows,
        cols,
        shaded: rows * cols,
        label: `${rows} × ${cols} tray array (+ ${extra} loose muffins)`,
      },
      kind: 'number',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Count the $${rows} \\times ${cols}$ rectangular tray first, then add the $${extra}$ loose muffins.`,
      walkthroughSteps: [
        `Multiplication builds the trays first: $${rows} \\times ${cols} = ${rows * cols}$ muffins.`,
        `Add the loose muffins: $${extra} + ${rows * cols} = ${ans}$ total muffins.`,
      ],
    };
  }

  if (tier === 2) {
    const a = randInt(2, 4);
    const b = randInt(1, 3);
    const rows = randInt(2, 4);
    const ans = rows * (a + b);
    return {
      id: makeRichId('tf-order-ops', tier),
      skillId: 'tf-order-ops',
      tier,
      prompt: `Each row of a garden box holds $${a}$ tomato plants and $${b}$ pepper plants, and there are $${rows}$ identical rows. Evaluate $${rows} \\times (${a} + ${b})$.`,
      promptLatex: `${rows} \\times (${a} + ${b})`,
      visual: {
        type: 'fraction-grid',
        rows,
        cols: a + b,
        shaded: rows * a,
        secondaryShaded: rows * b,
        label: `${rows} rows of (${a} + ${b}) plants`,
      },
      kind: 'number',
      correctAnswer: `${ans}`,
      displayAnswerLatex: `${ans}`,
      visualHint: `Find the total plants in ONE row inside the parentheses ($${a} + ${b}$), then multiply by $${rows}$ rows.`,
      walkthroughSteps: [
        `Parentheses first — one row holds $${a} + ${b} = ${a + b}$ plants.`,
        `Multiply by $${rows}$ rows: $${rows} \\times ${a + b} = ${ans}$ plants.`,
      ],
    };
  }

  // Tier 3: nested exponent + division with number-line visual
  const base = randInt(2, 4);
  const addIn = randInt(1, 2);
  const grouped = base + addIn;
  const sq = grouped * grouped;
  const div = grouped;
  const bonus = randInt(2, 6);
  const ans = sq / div + bonus;
  return {
    id: makeRichId('tf-order-ops', tier),
    skillId: 'tf-order-ops',
    tier,
    prompt: `A game awards $(${base} + ${addIn})^2 \\div ${div} + ${bonus}$ bonus points for a combo streak. What is the exact point total?`,
    promptLatex: `(${base} + ${addIn})^2 \\div ${div} + ${bonus}`,
    visual: {
      type: 'number-line',
      min: 0,
      max: ans + 4,
      label: 'Evaluate parentheses, exponent, and division before adding',
    },
    kind: 'number',
    correctAnswer: `${ans}`,
    displayAnswerLatex: `${ans}`,
    visualHint: `Simplify inside the parentheses ($${grouped}$), square it ($${sq}$), divide by $${div}$, then add $${bonus}$.`,
    walkthroughSteps: [
      `Parentheses first: $${base} + ${addIn} = ${grouped}$.`,
      `Exponent then division: $${grouped}^2 \\div ${div} = ${sq} \\div ${div} = ${sq / div}$.`,
      `Add the final bonus: $${sq / div} + ${bonus} = ${ans}$.`,
    ],
  };
};

export const FOUNDATIONS_GENERATORS: Record<string, SkillGenerator> = {
  'tf-place-rounding': (tier) => richTfPlaceRounding(tier, false),
  'tf-mult-arrays': (tier) => richTfMultArrays(tier, false),
  'tf-intro-fractions': (tier) => richTfIntroFractions(tier, false),
  'tf-grids': (tier) => richTfGrids(tier, false),
  'tf-order-ops': genTfOrderOps,
};

export const FOUNDATIONS_RICH_GENERATORS: Record<string, RichGen> = {
  'tf-place-rounding': richTfPlaceRounding,
  'tf-mult-arrays': richTfMultArrays,
  'tf-intro-fractions': richTfIntroFractions,
  'tf-grids': richTfGrids,
  'tf-order-ops': richTfOrderOps,
};
