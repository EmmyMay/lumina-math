import type { TierDefinition } from '../../types/math';

export const CH09_PROBABILITY: TierDefinition = {
  id: 'tier-7',
  index: 8,
  title: 'Probability & Statistics',
  subtitle: 'Chapter 9 · Reasoning with Uncertainty',
  tagline: "Counting, Bayes' rule, expected value, and bell curves.",
  accent: '#fbbf24',
  labId: 'probability-lab',
  labTitle: 'Probability & Bayes Lab',
  whyItChangesLife:
    'Every medical test result, financial investment, A/B experiment, weather forecast, and AI prediction is probabilistic. Mastering uncertainty protects you from cognitive illusions and turns noisy data into clear judgment.',
  skills: [
    {
      id: 't7-combinatorics',
      tierId: 'tier-7',
      order: 29,
      title: 'Counting & Combinatorics',
      shortDesc: 'Count permutations and combinations based on whether order matters.',
      labId: 'probability-lab',
      labPreset: { mode: 0, mu: 0, sigma: 1, z1: -1, z2: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Explore choosing $2$ items out of $5$ when order matters (podium finishes) vs. when order does not matter (a team).',
          hint: 'Every team of $2$ can be ordered in $2! = 2$ ways, so combinations divide permutations by $k!$.',
        },
        {
          id: 2,
          prompt: 'Check the symmetry of Pascal\'s triangle: compare $\\binom{6}{2}$ with $\\binom{6}{4}$.',
          hint: 'Choosing $2$ people to join the squad is identical to choosing $4$ people to sit out!',
        },
        {
          id: 3,
          prompt: 'Watch how quickly $n!$ explodes as $n$ increases from $3$ to $8$.',
          hint: 'A single deck of $52$ cards has $52!$ shuffles — more than the number of atoms on Earth!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Symbols like $P(n, k)$, $\\binom{n}{k}$, and $n!$ look intimidating, and it is easy to guess the wrong formula on a counting problem.',
        intuition:
          'Always start with the slot method: if you pick $3$ runners for Gold, Silver, Bronze out of $6$, there are $6 \\times 5 \\times 4 = 120$ ordered outcomes (permutations). Now ask: "Wait — what if all $3$ just form an equal committee where order does not matter?" Since each group of $3$ was counted $3! = 6$ different ways, simply divide by $6$ to get $20$ combinations! Never memorize blindly — just count ordered slots, then divide out duplicate orderings.',
        realWorld:
          'Password strength and cybersecurity, lottery odds, clinical trial group assignments, poker hand probabilities, and genetic combinations.',
        commonTrap:
          'Using permutations when order does not matter (overcounting committees by $k!$) or forgetting that $0! = 1$ (there is exactly $1$ way to arrange nothing!).',
        keyIdeaLatex: 'P(n,k) = \\frac{n!}{(n-k)!}, \\qquad \\binom{n}{k} = \\frac{n!}{k!(n-k)!}',
        keyIdeaCaption: 'Permutations count ordered lineups; combinations divide out the $k!$ rearrangements of each group.',
      },
    },
    {
      id: 't7-bayes',
      tierId: 'tier-7',
      order: 30,
      title: "Bayes' Theorem",
      shortDesc: 'Update probabilities accurately when new evidence arrives.',
      labId: 'probability-lab',
      labPreset: { mode: 1, prior: 0.05, sens: 0.9, fpr: 0.1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Set a rare condition ($1\\%$ prevalence) with a $90\\%$ accurate test ($10\\%$ false positives) and watch how many positive tests are actually false alarms!',
          hint: 'Even a tiny false-positive slice of the $99\\%$ healthy crowd can outnumber the true positives from the $1\\%$ sick group.',
        },
        {
          id: 2,
          prompt: 'Raise the prior probability from $1\\%$ to $30\\%$ with the same test accuracy and watch the posterior soar.',
          hint: 'Evidence does not live in a vacuum — what you knew BEFORE the test (the base rate) dramatically shapes what a positive result means.',
        },
        {
          id: 3,
          prompt: 'Use the glowing area rectangle to see $P(A \\mid B)$ as simply zooming your universe into the $B$ box.',
          hint: 'Conditional probability just throws away every outcome where $B$ did not happen and re-measures inside $B$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Even experienced doctors get tripped up by medical test probabilities! When a test is "$95\\%$ accurate," our brains scream "so a positive result means a $95\\%$ chance I have the condition!"',
        intuition:
          'Bayes\' Theorem is easiest when you picture $1{,}000$ real people instead of abstract formulas. Suppose $10$ have a rare bug and $990$ do not. A $90\\%$ sensitive test catches $9$ of the $10$ sick people — great! But if it falsely flags $10\\%$ of the $990$ healthy people, that is $99$ false alarms. Out of $9 + 99 = 108$ positive tests, only $9/108 \\approx 8.3\\%$ are truly sick! Conditioning simply shrinks the denominator to the people who tested positive.',
        realWorld:
          'Interpreting medical screenings, spam email filters, self-driving car sensor fusion, forensic evidence in courtrooms, and Bayesian A/B testing.',
        commonTrap:
          'Confusing $P(A \\mid B)$ with $P(B \\mid A)$ (the prosecutor\'s fallacy)! The chance you are wet given you jumped in a pool ($100\\%$) is very different from the chance you jumped in a pool given you are wet (maybe it rained!).',
        keyIdeaLatex: 'P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}',
        keyIdeaCaption: 'Bayes updates your prior belief by zooming into the outcomes consistent with the new evidence $B$.',
      },
    },
    {
      id: 't7-expected-val',
      tierId: 'tier-7',
      order: 31,
      title: 'Expected Value & Variance',
      shortDesc: 'Balance average long-run outcomes against spread and risk.',
      labId: 'probability-lab',
      labPreset: { mode: 0, mu: 0, sigma: 1.5, z1: -1, z2: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Run $10$ simulated trials vs. $500$ trials and watch the running average wobble wildly at first, then lock onto the expected value.',
          hint: 'That convergence is the Law of Large Numbers — expected value describes the long-run balance point, not a single roll.',
        },
        {
          id: 2,
          prompt: 'Compare two games with the exact same expected value ($0$), one narrow and one extreme. Watch how variance measures the risk!',
          hint: 'Two investments can share the same average return while having completely different rollercoaster rides.',
        },
        {
          id: 3,
          prompt: 'Notice that the expected value of a die ($3.5$) does not even have to be an outcome you can actually roll!',
          hint: 'Expected value is the physical center of mass (balance point) of the probability distribution.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Calling $3.5$ the "expected value" of a six-sided die sounds hilarious — nobody ever expects to roll a $3.5$!',
        intuition:
          'Think of expected value $E[X]$ as the balance point of a weighted seesaw: multiply each outcome by its probability and add them up. Over thousands of repeats, your average per play settles right on that balance point. Variance $\\operatorname{Var}(X)$ measures how far outcomes typically stray from that center (squared, so positives and negatives do not cancel), and standard deviation $\\sigma = \\sqrt{\\operatorname{Var}(X)}$ brings the spread back to the original units.',
        realWorld:
          'Pricing insurance policies, deciding whether an extended warranty is worth buying, portfolio risk management in finance, and poker/game strategy.',
        commonTrap:
          'Assuming a positive expected value is always safe on a single bet (if you risk everything on a $50\\%$ chance to triple your money, $E$ is positive, yet half the time you go broke!) or forgetting to take the square root to get $\\sigma$ from variance.',
        keyIdeaLatex: 'E[X] = \\sum x_i P(x_i), \\qquad \\operatorname{Var}(X) = E[(X - \\mu)^2], \\qquad \\sigma = \\sqrt{\\operatorname{Var}(X)}',
        keyIdeaCaption: 'Expected value locates the long-run center; standard deviation $\\sigma$ measures typical spread.',
      },
    },
    {
      id: 't7-distributions',
      tierId: 'tier-7',
      order: 32,
      title: 'Normal Distributions & CLT',
      shortDesc: 'See why sums of independent random events form a bell curve.',
      labId: 'probability-lab',
      labPreset: { mode: 0, mu: 0, sigma: 1, z1: -2, z2: 2 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Increase the number of summed random steps in the simulator and watch a flat or skewed distribution magically sculpt itself into a glowing bell curve!',
          hint: 'That is the Central Limit Theorem — averages of many independent random things almost always look normal.',
        },
        {
          id: 2,
          prompt: 'Inspect the $68$-$95$-$99.7$ bands at $\\pm 1\\sigma$, $\\pm 2\\sigma$, and $\\pm 3\\sigma$ from the mean.',
          hint: 'About $68\\%$ of data falls within $1$ standard deviation, $95\\%$ within $2$, and $99.7\\%$ within $3$.',
        },
        {
          id: 3,
          prompt: 'Slide $\\sigma$ smaller while keeping total area equal to $1$. Watch the peak shoot upward as the bell narrows!',
          hint: 'Because total probability must always stay $100\\%$ (area $= 1$), squeezing the bell makes it taller.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Why on earth does the exact same bell-shaped curve describe human heights, manufacturing tolerances, measurement errors, and election polling margins?',
        intuition:
          'Whenever an outcome is the sum of dozens of small independent nudges (like genes + nutrition for height, or $30$ coin flips, or polling $1{,}000$ voters), there is only ONE way for every nudge to push extreme high or extreme low — but astronomically many ways for nudges to mostly cancel near the middle! That universal pile-up in the center is the Central Limit Theorem. And converting any value to a $z$-score ($z = \\frac{x - \\mu}{\\sigma}$) simply asks: "How many standard deviations from average is this?"',
        realWorld:
          'Quality control in factories, medical lab reference ranges, political polling margins of error, standardized test percentiles, and A/B test confidence intervals.',
        commonTrap:
          'Assuming EVERYTHING is normal! Wealth, social media virality, and earthquakes follow heavy-tailed distributions where extreme outliers happen far more often than a bell curve predicts.',
        keyIdeaLatex: 'z = \\frac{x - \\mu}{\\sigma} \\qquad \\text{Empirical Rule: } 68\\% \\; / \\; 95\\% \\; / \\; 99.7\\%',
        keyIdeaCaption: 'The $z$-score standardizes any bell curve to units of $\\sigma$, where $68$-$95$-$99.7\\%$ guides your intuition.',
      },
    },
  ],
};
