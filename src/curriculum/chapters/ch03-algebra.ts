import type { TierDefinition } from '../../types/math';

export const CH03_ALGEBRA: TierDefinition = {
  id: 'tier-1',
  index: 2,
  title: 'Algebra Foundations',
  subtitle: 'Chapter 3 · Patterns & Balance',
  tagline: 'Variables, balanced equations, powers, and roots.',
  accent: '#f59e0b',
  labId: 'balance-scale',
  labTitle: 'Equation Balance Lab',
  whyItChangesLife:
    'Once you can name an unknown quantity and manipulate relationships cleanly, you can budget backward from a goal, decode any formula in physics or finance, and automate decisions in spreadsheets or code.',
  skills: [
    {
      id: 't1-variables',
      tierId: 'tier-1',
      order: 5,
      title: 'Variables & Expressions',
      shortDesc: 'Use letters as adjustable inputs to describe general patterns.',
      labId: 'balance-scale',
      labPreset: { mode: 0, a: 2, b: 3, x: 4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Slide $x$ smoothly and watch how $3x + 2$ responds compared to $x + 2$.',
          hint: 'The coefficient $3$ acts as a gear ratio: every $1$-unit nudge of $x$ moves the output by $3$.',
        },
        {
          id: 2,
          prompt: 'Verify visually that $2(x + 3)$ and $2x + 6$ always balance for every value of $x$ you pick.',
          hint: 'Two bags that each hold one $x$ and $3$ coins contain $2$ unknowns and $6$ coins in total.',
        },
        {
          id: 3,
          prompt: 'Find the value of $x$ where $2x + 4$ equals $0$ by sliding the knob until the expression settles to zero.',
          hint: 'Try sliding $x$ into negative numbers!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'The moment letters show up in math class, many people feel a sudden jolt: "Wait, math was supposed to be numbers!" Seeing $3x + 5$ can look like a scrambled password.',
        intuition:
          'A variable is simply a reusable box or a slider knob on a soundboard. When you write $3x + 5$, you are building a mini machine: whatever number you dial in for $x$, triple it and add $5$. Combining like terms ($2x + 3x = 5x$) is no fancier than saying "two boxes plus three identical boxes is five boxes."',
        realWorld:
          'Spreadsheet formulas like `=B2*1.08 + 15`, pricing quotes for freelancers (hourly rate times hours plus materials), and every variable in software engineering.',
        commonTrap:
          'Merging unlike terms — for example, turning $3x + 4$ into $7x$. Remember: $3$ mystery boxes plus $4$ loose coins cannot become $7$ mystery boxes!',
        keyIdeaLatex: 'a(x + b) = ax + ab',
        keyIdeaCaption: 'The distributive law simply unpacks $a$ identical groups of $(x + b)$.',
      },
    },
    {
      id: 't1-linear-eq',
      tierId: 'tier-1',
      order: 6,
      title: 'Balancing Linear Equations',
      shortDesc: 'Solve equations by peeling off operations symmetrically from both sides.',
      labId: 'balance-scale',
      labPreset: { mode: 0, a: 3, b: 4, c: 1, d: 12 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Peel away the constant blocks on both pans first, keeping the golden beam level.',
          hint: 'Subtracting the same constant from both sides isolates the $x$-terms without tilting the balance.',
        },
        {
          id: 2,
          prompt: 'When $x$ appears on both pans, remove the smaller pile of $x$ from both sides.',
          hint: 'That immediately gathers all the unknowns onto a single pan!',
        },
        {
          id: 3,
          prompt: 'Divide both pans equally to reveal the weight of a single $x$, then plug it back in to verify.',
          hint: 'Plugging your answer back into the original equation is a superpower — you can know with $100\\%$ certainty you are right.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Rules like "move the 5 to the other side and flip its sign" feel like magic tricks — and if you forget one tiny detail, the whole trick breaks.',
        intuition:
          'Nothing ever "moves across" an equals sign! An equation is a perfectly balanced scale. Whatever you do to one side — subtract $5$, divide by $3$, add $2x$ — you do the exact same thing to the other side so the beam stays level. You are simply unwrapping a gift around $x$ in reverse order of how it was wrapped.',
        realWorld:
          'Figuring out how many hours you need to work to hit a savings target, converting Celsius to Fahrenheit backward, or finding the exact break-even point for a small business.',
        commonTrap:
          'Forgetting to divide EVERY term on a side when scaling, or losing a negative sign when distributing something like $-2(x - 3) = -2x + 6$.',
        keyIdeaLatex: 'ax + b = c \\implies ax = c - b \\implies x = \\frac{c - b}{a}',
        keyIdeaCaption: 'Undo addition/subtraction first, then undo multiplication/division — identically on both sides.',
      },
    },
    {
      id: 't1-exponents',
      tierId: 'tier-1',
      order: 7,
      title: 'Exponents & Powers',
      shortDesc: 'Work with positive, zero, and negative exponents as repeated scaling.',
      labId: 'balance-scale',
      labPreset: { mode: 1, base: 2, exp: 3 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Step the exponent down one click at a time: $2^3, 2^2, 2^1, 2^0, 2^{-1}$. Watch what happens at every step.',
          hint: 'Each step down divides by $2$! That is why $2^0 = 1$ and $2^{-1} = \\frac{1}{2}$ — there is nothing arbitrary about it.',
        },
        {
          id: 2,
          prompt: 'Multiply $2^2 \\cdot 2^3$ by counting total doublings.',
          hint: 'Two doublings followed by three more doublings gives $2 + 3 = 5$ doublings total ($2^5 = 32$).',
        },
        {
          id: 3,
          prompt: 'Compare $(2^3)^2$ with $2^{(3^2)}$ and notice why parentheses matter so much with powers.',
          hint: '$(2^3)^2 = 8^2 = 64$, while $2^{3^2} = 2^9 = 512$!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'If $2^3$ means "multiply $2$ by itself $3$ times," then $2^0 = 1$ and $2^{-2} = 1/4$ sound completely nonsensical — how can you multiply a number by itself zero or negative two times?',
        intuition:
          'Instead of counting copies, think of an exponent as a number of scaling steps starting from $1$. Going up by $+1$ in the exponent multiplies by the base; going down by $-1$ divides by the base. At $0$ steps from $1$, you are still at $1$! At $-2$ steps, you have divided by the base twice ($1/b^2$). Suddenly every exponent law falls into place automatically.',
        realWorld:
          'Compound interest, computer memory doubling ($2^{10} = 1024$ bytes), viral growth, and earthquake or sound intensity scales.',
        commonTrap:
          'Thinking a negative exponent makes a number negative! Remember: $5^{-2}$ is NOT $-25$; it is a tiny positive number, $\\frac{1}{25}$.',
        keyIdeaLatex: 'b^m \\cdot b^n = b^{m+n}, \\quad b^0 = 1, \\quad b^{-n} = \\frac{1}{b^n}',
        keyIdeaCaption: 'Exponents count scaling steps: adding steps multiplies, subtracting steps divides.',
      },
    },
    {
      id: 't1-roots-sci',
      tierId: 'tier-1',
      order: 8,
      title: 'Roots & Scientific Notation',
      shortDesc: 'Reverse powers with roots and compare very large or tiny scales.',
      labId: 'balance-scale',
      labPreset: { mode: 1, base: 4, exp: 0.5 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Trap $\\sqrt{20}$ between two consecutive whole numbers before checking its decimal value.',
          hint: 'Since $4^2 = 16$ and $5^2 = 25$, $\\sqrt{20}$ must live peacefully between $4$ and $5$ (around $4.47$).',
        },
        {
          id: 2,
          prompt: 'Simplify a radical like $\\sqrt{18}$ by spotting the largest square hiding inside $18$.',
          hint: '$18 = 9 \\times 2$, and $\\sqrt{9} = 3$, so $\\sqrt{18} = 3\\sqrt{2}$.',
        },
        {
          id: 3,
          prompt: 'Jump up and down by powers of $10$ to feel the difference between a million ($10^6$) and a billion ($10^9$).',
          hint: 'A million seconds is about $11.5$ days; a billion seconds is nearly $32$ years!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Square roots produce endless, non-repeating decimals like $\\sqrt{2} \\approx 1.41421\\dots$, and scientific notation like $6.02 \\times 10^{23}$ can feel abstract when you cannot picture that many zeros.',
        intuition:
          'A square root simply asks a geometric question: "If a square has area $A$, how long is its side?" Even if the side is irrational (cannot be written as a tidy fraction), it is still a totally real length — $\\sqrt{2}$ is literally the diagonal of a $1 \\times 1$ tile! And scientific notation separates a number into two clean parts: its shape ($1$ to $10$) and its zoom level ($10^n$).',
        realWorld:
          'Measuring TV screen diagonals, estimating braking distances, comparing national budgets or tech storage (megabytes to petabytes), and describing atomic vs. cosmic distances.',
        commonTrap:
          'Assuming $\\sqrt{a + b} = \\sqrt{a} + \\sqrt{b}$. Test it right now: $\\sqrt{9 + 16} = \\sqrt{25} = 5$, whereas $\\sqrt{9} + \\sqrt{16} = 3 + 4 = 7$. Roots split cleanly across multiplication, NOT addition!',
        keyIdeaLatex: '\\sqrt{a \\cdot b} = \\sqrt{a}\\cdot\\sqrt{b} \\qquad \\text{and} \\qquad x = m \\times 10^k',
        keyIdeaCaption: 'Roots reverse area back to side length; powers of $10$ track order-of-magnitude zoom.',
      },
    },
    {
      id: 't1-inequalities',
      tierId: 'tier-1',
      order: 9,
      title: 'Linear Inequalities & Sign Flips',
      shortDesc: 'Solve tilted scales with ranges of solutions and see why multiplying by a negative flips the sign.',
      labId: 'balance-scale',
      labPreset: { mode: 0, a: 2, b: -3, c: 0, d: 7, x: 5 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Set the balance scale to $2x - 3$ vs. $7$, find the exact balance point $x = 5$, then slide $x$ lower and watch which pan stays lighter.',
          hint: 'Every $x \\le 5$ keeps the left pan at or below $7$ — an inequality captures a whole ray of solutions, not just one number.',
        },
        {
          id: 2,
          prompt: 'Test the true statement $2 < 5$, then multiply both sides by $-1$: compare $-2$ and $-5$ on a number line.',
          hint: 'Reflecting across $0$ flips left and right! Since $-2$ sits to the RIGHT of $-5$, we get $-2 > -5$.',
        },
        {
          id: 3,
          prompt: 'Solve $-3x + 4 > 13$ and plug $x = -4$ back into the original inequality to confirm the flipped direction works.',
          hint: 'Subtract $4$ to get $-3x > 9$, then divide by $-3$ and flip the arrow to $x < -3$. Testing $-4$: $-3(-4)+4 = 16 > 13$!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Students are told "flip the inequality sign when you divide by a negative" as a brittle rule to memorize, which feels like a weird exception to normal equation solving until you picture a number line mirror.',
        intuition:
          'An equation asks when a scale sits perfectly flat; an inequality asks for **all** values of $x$ that keep one side heavier than the other. Adding or subtracting the same weight from both sides shifts both numbers equally without changing who is bigger. Multiplying or dividing by a **negative** number reflects the entire number line across $0$ like a mirror — what used to be farther right is now farther left, so $<$ flips to $>$!',
        realWorld:
          'Budgets ("keep spending $\\le 500$ dollars"), bridge weight limits, speed limits, server latency SLAs, and battery-life constraints are almost always inequalities rather than exact equalities.',
        commonTrap:
          'Flipping the inequality sign when subtracting a number or when the right-hand side is negative! You ONLY flip when multiplying or dividing both sides by a **negative** number.',
        keyIdeaLatex: 'a < b \\iff -a > -b \\qquad (-3x > 9 \\implies x < -3)',
        keyIdeaCaption: 'Multiplying or dividing by a negative reflects the number line, reversing which side is greater.',
      },
    },
  ],
};
