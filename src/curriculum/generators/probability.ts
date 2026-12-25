import { formatFraction } from '../../utils/mathEval';
import {
  makeId,
  makeRichId,
  randInt,
  pick,
  roundClean,
  fracLatex,
  buildChoices,
  factorial,
  nCr,
  nPr,
  enc,
  type SkillGenerator,
  type RichGen,
} from './helpers';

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

const richT7Combinatorics: RichGen = (tier) => {
  const shirts = randInt(3, 5);
  const pants = randInt(2, 4);
  const shoes = tier === 3 ? randInt(2, 3) : 1;
  const total = shirts * pants * shoes;

  return {
    id: makeRichId('t7-combinatorics', tier),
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
    id: makeRichId('t7-bayes', tier),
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
    id: makeRichId('t7-expected-val', tier),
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
      id: makeRichId('t7-distributions', tier),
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
    id: makeRichId('t7-distributions', tier),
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

export const PROBABILITY_GENERATORS: Record<string, SkillGenerator> = {
  't7-combinatorics': genT7Combinatorics,
  't7-bayes': genT7Bayes,
  't7-expected-val': genT7ExpectedVal,
  't7-distributions': genT7Distributions,
};

export const PROBABILITY_RICH_GENERATORS: Record<string, RichGen> = {
  't7-combinatorics': richT7Combinatorics,
  't7-bayes': richT7Bayes,
  't7-expected-val': richT7ExpectedVal,
  't7-distributions': richT7Distributions,
};
