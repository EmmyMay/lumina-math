import type { TierDefinition } from '../../types/math';

export const CH02_NUMBER_SENSE: TierDefinition = {
  id: 'tier-0',
  index: 1,
  title: 'Number Sense',
  subtitle: 'Chapter 2 · Foundations of Quantity',
  tagline: 'Directions, fractions, percentages, and factors.',
  accent: '#38bdf8',
  labId: 'number-sense',
  labTitle: 'Number Sense Lab',
  whyItChangesLife:
    'Every grocery discount, loan rate, recipe adjustment, and time-zone calculation becomes calm and effortless once numbers feel like physical movement instead of rigid rules.',
  skills: [
    {
      id: 't0-negatives',
      tierId: 'tier-0',
      order: 1,
      title: 'Negative Numbers & Direction',
      shortDesc: 'See signs as direction flips and movement on a continuous line.',
      labId: 'number-sense',
      labPreset: { mode: 3, start: -3, step: 5 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Start at a negative position and walk right past zero. Notice how zero is just a landmark, not a wall.',
          hint: 'Set the starting value negative and drag the step slider positive until your landing glow crosses 0.',
        },
        {
          id: 2,
          prompt: 'Flip a negative number with a negative multiplier and watch it swing across zero into positive territory.',
          hint: 'Think of multiplying by $-1$ as a $180^\\circ$ turnaround — doing two turnarounds faces you forward again.',
        },
        {
          id: 3,
          prompt: 'Find two different number pairs whose distance apart is exactly $7$, including one pair that straddles zero.',
          hint: 'Distance is $|a - b|$. Try placing one marker on the negative side and one on the positive side.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Most of us learned counting with physical objects like apples, so "minus three apples" sounds absurd. And being told "two negatives make a positive" without a reason feels like an arbitrary grammar rule.',
        intuition:
          'Stop thinking of numbers as piles of stuff and start seeing them as locations and movements on a road. Zero is home base, positive is east, and negative is west. Subtracting a negative means undoing a step west — which pushes you east. Multiplying by $-1$ is simply a half-turn around zero: turn around twice, and you are facing forward again.',
        realWorld:
          'Bank balances and debt, winter temperatures dropping below freezing, ocean depth vs. mountain elevation, and even video-game physics where velocity flips sign when a ball bounces off a wall.',
        commonTrap:
          'Confusing "adding two negatives" (walking west, then walking even further west, so you stay negative: $-3 + (-4) = -7$) with "multiplying two negatives" (flipping direction twice, which turns positive: $(-3)(-4) = 12$).',
        keyIdeaLatex: 'a - (-b) = a + b \\qquad \\text{and} \\qquad (-a)(-b) = ab',
        keyIdeaCaption: 'Subtracting a negative undoes a backward step; two flips restore forward direction.',
      },
    },
    {
      id: 't0-fractions',
      tierId: 'tier-0',
      order: 2,
      title: 'Fractions as Scaling & Area',
      shortDesc: 'See fractions as stretch-and-shrink ratios and parts of a whole.',
      labId: 'number-sense',
      labPreset: { mode: 0, num: 3, den: 4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Create two different fractions that fill the exact same fraction of the glowing bar (for example, $2/3$ and $4/6$).',
          hint: 'Double both the numerator (pieces taken) and denominator (pieces per whole) — the shaded amount never moves.',
        },
        {
          id: 2,
          prompt: 'Explore what happens when the numerator becomes larger than the denominator.',
          hint: 'An "improper" fraction is nothing improper at all — it simply scales beyond one whole unit.',
        },
        {
          id: 3,
          prompt: 'Visualize multiplying two fractions less than $1$ and notice why the product gets smaller.',
          hint: 'Taking $\\frac{1}{2}$ of $\\frac{3}{4}$ means taking half of an already-shrunken piece.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Fractions have two numbers doing completely different jobs, yet schools rush straight into slogans like "keep-change-flip" before letting you feel what a fraction actually does.',
        intuition:
          'Read $\\frac{3}{4}$ as an action: "cut the whole into $4$ equal parts, then take $3$ of them." The bottom number names the size of the slice (its denomination, just like a bill denomination), and the top number counts how many slices you hold. You can only add slices directly when they are the same size — which is the only reason common denominators exist!',
        realWorld:
          'Scaling a baking recipe for more guests, reading musical rhythm ($3/4$ waltz time vs. $4/4$ rock beat), woodworking measurements, and mixing paint or concrete ratios.',
        commonTrap:
          'Adding straight across the top and bottom (writing $\\frac{1}{2} + \\frac{1}{3} = \\frac{2}{5}$). Remember: half a pizza plus a third of a pizza is clearly more than half, whereas $2/5$ is less than half!',
        keyIdeaLatex: '\\frac{a}{b} + \\frac{c}{d} = \\frac{ad + bc}{bd} \\qquad \\frac{a}{b} \\cdot \\frac{c}{d} = \\frac{ac}{bd}',
        keyIdeaCaption: 'Addition needs matching slice sizes; multiplication simply scales the top and bottom together.',
      },
    },
    {
      id: 't0-percentages',
      tierId: 'tier-0',
      order: 3,
      title: 'Ratios & Percentages',
      shortDesc: 'Use percentages as clean multipliers for discounts, interest, and change.',
      labId: 'number-sense',
      labPreset: { mode: 0, num: 1, den: 4, scale: 2 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Test a $20\\%$ increase followed by a $20\\%$ decrease on the same starting bar. Does it land back where it started?',
          hint: 'Watch the second step: the $20\\%$ decrease takes a bite out of the new, bigger total, so you end up slightly lower ($96\\%$).',
        },
        {
          id: 2,
          prompt: 'Check the symmetry trick: compare $16\\%$ of $25$ with $25\\%$ of $16$.',
          hint: 'Because $\\frac{a}{100} \\cdot b = \\frac{b}{100} \\cdot a$, you can always swap the numbers to pick the easier mental calculation!',
        },
        {
          id: 3,
          prompt: 'Slide the percentage to $150\\%$ and notice how percents smoothly extend past $100\\%$ as growth multipliers.',
          hint: '$150\\%$ simply means multiplying by $1.5$ — keeping the whole ($100\\%$) plus half again ($50\\%$).',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Percentage problems get wrapped in wordy stories about markups, tax, and "percent more than," which hides the fact that a percent is just a friendly fraction out of $100$.',
        intuition:
          '"Per cent" literally means "per hundred." Even better: turn every percentage change into a single multiplier. A $15\\%$ discount leaves you paying $85\\%$, so you just multiply by $0.85$. An $8\\%$ sales tax means multiplying by $1.08$. Once you think in multipliers, stacked discounts and compound growth become one clean multiplication.',
        realWorld:
          'Calculating tips in two seconds, spotting fake "50% off after a 100% markup" sales, comparing interest rates on savings vs. credit cards, and reading election or medical headlines accurately.',
        commonTrap:
          'Thinking a $25\\%$ drop is undone by a $25\\%$ rise. Going down $25\\%$ multiplies by $0.75$; to get back to $1$, you must divide by $0.75$, which is a $33.3\\%$ rise!',
        keyIdeaLatex: '\\text{New} = \\text{Old} \\times \\left(1 \\pm \\frac{p}{100}\\right)',
        keyIdeaCaption: 'Every percentage increase or decrease is just scaling by a single clean multiplier.',
      },
    },
    {
      id: 't0-primes-mod',
      tierId: 'tier-0',
      order: 4,
      title: 'Factors, Primes & Modular Math',
      shortDesc: 'Break numbers into prime building blocks and work with wrap-around remainders.',
      labId: 'number-sense',
      labPreset: { mode: 1, modulus: 12, multiplier: 2, probeN: 17 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Spin the clock dial with modulus $12$ and see which numbers land on the exact same hour.',
          hint: 'Numbers that differ by a multiple of $12$ (like $5$, $17$, and $29$) share the same remainder modulo $12$.',
        },
        {
          id: 2,
          prompt: 'Try modulus $7$ (days of the week) and jump forward $100$ days from Day $0$. Which day do you land on?',
          hint: 'Divide $100$ by $7$: $100 = 14 \\times 7 + 2$, so only the remainder $2$ matters!',
        },
        {
          id: 3,
          prompt: 'Compare stepping by $2$ vs. stepping by $5$ around a $12$-hour clock. Which step visits every single hour?',
          hint: 'When your step size shares no common factor with $12$ (like $5$), it hits all $12$ positions before repeating.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Prime numbers sound like a trivia quiz from fifth grade, and "modulo" sounds like intimidating computer-science jargon — until you realize you have used modular math every time you checked a clock.',
        intuition:
          'Every whole number greater than $1$ has a unique "chemical formula" made of prime atoms multiplied together (like $12 = 2^2 \\cdot 3$). Meanwhile, modular arithmetic just asks: "If we wrap the number line around a circle of size $m$, where do we land?" All full laps disappear, leaving only the remainder.',
        realWorld:
          'RSA internet encryption (keeping credit cards and messages safe using giant prime products), music octaves wrapping every $12$ semitones, scheduling rotating shifts, and check digits on ISBNs and barcodes.',
        commonTrap:
          'Thinking $1$ is a prime number (it is not — if $1$ were prime, prime factorizations would not be unique!) or forgetting that $a \\equiv b \\pmod{m}$ simply means $a - b$ is divisible by $m$.',
        keyIdeaLatex: 'n = q \\cdot m + r \\quad \\Longleftrightarrow \\quad n \\equiv r \\pmod{m}',
        keyIdeaCaption: 'Modular math discards complete loops of size $m$ and keeps the crisp remainder $r$.',
      },
    },
  ],
};
