import type { TierDefinition } from '../../types/math';

export const CH04_FUNCTIONS: TierDefinition = {
  id: 'tier-2',
  index: 3,
  title: 'Functions & Graphs',
  subtitle: 'Chapter 4 · Curves & Relationships',
  tagline: 'Lines, intersections, parabolas, and logarithms.',
  accent: '#a78bfa',
  labId: 'algebra-field',
  labTitle: 'Function & Curve Lab',
  whyItChangesLife:
    'Graphs are the universal language of science, economics, medicine, and engineering. Reading slopes, peaks, intersections, and exponential curves lets you spot trends and BS charts in seconds.',
  skills: [
    {
      id: 't2-slopes',
      tierId: 'tier-2',
      order: 9,
      title: 'Lines & Slope',
      shortDesc: 'Read slope as steady rate of change and intercept as the starting value.',
      labId: 'algebra-field',
      labPreset: { mode: 0, m: 1.5, b: -1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Sweep the slope $m$ from $+2$ through $0$ down to $-2$ and watch the glowing line tilt.',
          hint: 'Slope $0$ is a completely flat horizon; positive tilts uphill left-to-right, negative tilts downhill.',
        },
        {
          id: 2,
          prompt: 'Keep the slope fixed and slide $b$ up and down. Notice what changes and what stays identical.',
          hint: 'Changing $b$ lifts or lowers the entire line like an elevator without ever changing its angle.',
        },
        {
          id: 3,
          prompt: 'Aim the line so it passes through $(0, -2)$ and $(4, 6)$. What slope did you need?',
          hint: 'You rose $8$ units over a run of $4$ units, so $m = 8 / 4 = 2$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Memorizing $y = mx + b$ as four disconnected letters hides how wonderfully simple a straight line is.',
        intuition:
          'A straight line is just a steady journey: $b$ is where you start (when $x = 0$), and $m$ is your constant pace — how much $y$ rises for every $1$-step walk to the right. Whether you measure kilometers per hour, dollars per gigabyte, or meters per second, slope is always "change in output per $1$ unit of input."',
        realWorld:
          'Constant-speed travel, taxi fare meters (base fee $b$ plus per-mile rate $m$), battery drain curves, and wheelchair ramp steepness standards.',
        commonTrap:
          'Flipping rise and run (computing $\\Delta x / \\Delta y$ instead of $\\Delta y / \\Delta x$) or subtracting the two points in opposite orders in the numerator and denominator.',
        keyIdeaLatex: 'm = \\frac{y_2 - y_1}{x_2 - x_1}, \\qquad y = mx + b',
        keyIdeaCaption: 'Slope is rise over run — the steady amount $y$ climbs each time $x$ steps forward by $1$.',
      },
    },
    {
      id: 't2-systems',
      tierId: 'tier-2',
      order: 10,
      title: 'Systems of Equations',
      shortDesc: 'Solve two equations together by finding where their paths cross.',
      labId: 'algebra-field',
      labPreset: { mode: 2, m1: 1, b1: 1, m2: -1, b2: 5 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Adjust the two lines until their glowing intersection lands cleanly on $(2, 3)$.',
          hint: 'At $(2, 3)$, plugging $x = 2$ into BOTH equations must output $y = 3$ simultaneously.',
        },
        {
          id: 2,
          prompt: 'Make the two lines have the exact same slope but different $y$-intercepts. Where is the intersection now?',
          hint: 'Parallel train tracks never meet — that is what a system with "no solution" looks like!',
        },
        {
          id: 3,
          prompt: 'Slide both lines right on top of each other to see an infinite-solutions system.',
          hint: 'When two equations describe the exact same line, every point on the line satisfies both.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Substitution and elimination can feel like shuffling algebraic paperwork without knowing what you are actually hunting for.',
        intuition:
          'Each equation draws a line of all points that make it true. A system of two equations simply asks: "Is there a single magic point $(x, y)$ that sits on BOTH lines at the same time?" Geometrically, you are just finding the crossroads! And algebraically, adding two true equations together keeps the truth intact while knocking out one variable.',
        realWorld:
          'Comparing two phone plans to find the exact usage where they cost the same, supply-and-demand equilibrium in economics, and balancing chemical or nutritional mixtures.',
        commonTrap:
          'Finding $x$ cleanly and stopping before plugging it back in to find $y$ — or forgetting to check your final pair $(x, y)$ in BOTH original equations.',
        keyIdeaLatex: '\\begin{cases} y = m_1 x + b_1 \\\\ y = m_2 x + b_2 \\end{cases} \\implies m_1 x + b_1 = m_2 x + b_2',
        keyIdeaCaption: 'At the intersection point, both rules agree on the exact same $(x, y)$ coordinates.',
      },
    },
    {
      id: 't2-quadratics',
      tierId: 'tier-2',
      order: 11,
      title: 'Quadratics & Parabolas',
      shortDesc: 'Read parabolas from their vertex, symmetry, and x-intercepts.',
      labId: 'algebra-field',
      labPreset: { mode: 1, a: 1, h: 2, k: -4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Move the vertex $(h, k)$ around the plane and watch how the entire parabola glides without changing shape.',
          hint: 'In $y = a(x - h)^2 + k$, $(h, k)$ is the exact bottom (or top) turning point.',
        },
        {
          id: 2,
          prompt: 'Flip $a$ from positive to negative and watch the valley turn into a hill.',
          hint: 'When $a > 0$, the parabola holds water (opens up); when $a < 0$, it arcs like a thrown ball.',
        },
        {
          id: 3,
          prompt: 'Lift $k$ above zero while $a > 0$. Watch the $x$-intercepts disappear — what does that mean for the roots?',
          hint: 'When the parabola never touches the $x$-axis, there are no real roots (the discriminant $b^2 - 4ac$ turns negative)!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Everyone remembers being forced to chant the quadratic formula like a spell, without ever being shown why it has a $\\pm$ sign or what it means on a graph.',
        intuition:
          'Every parabola is perfectly symmetric around a vertical mirror line through its vertex at $x = -\\frac{b}{2a}$. The quadratic formula is literally saying: "Start at the mirror center $-\\frac{b}{2a}$, then step an equal distance left and right ($\\pm \\frac{\\sqrt{b^2 - 4ac}}{2a}$) to land on the two roots!" Vertex form $a(x-h)^2 + k$ makes the peak or valley immediately visible.',
        realWorld:
          'The arc of a basketball shot or water fountain, satellite dishes focusing radio waves to one point, and maximizing profit when raising prices reduces sales volume.',
        commonTrap:
          'Reading the vertex of $y = (x - 3)^2 + 2$ as $(-3, 2)$ instead of $(+3, 2)$. Ask: "What $x$ makes the squared piece zero?" Here $x = 3$ makes $(x - 3)^2 = 0$.',
        keyIdeaLatex: 'y = a(x - h)^2 + k \\qquad x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
        keyIdeaCaption: 'A parabola is symmetric around its vertex — its roots sit equidistant left and right of the center.',
      },
    },
    {
      id: 't2-exp-logs',
      tierId: 'tier-2',
      order: 12,
      title: 'Exponentials & Logarithms',
      shortDesc: 'Compare exponential growth with logarithms as their exact inverse.',
      labId: 'algebra-field',
      labPreset: { mode: 3, base: 2, a: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Compare $y = 2^x$ with $y = x^2$ as $x$ grows past $4$. Watch which curve rockets upward forever.',
          hint: 'Exponentials double their height every single step — eventually overtaking every polynomial.',
        },
        {
          id: 2,
          prompt: 'Toggle the mirror line $y = x$ and watch $y = \\log_2(x)$ appear as the exact reflection of $y = 2^x$.',
          hint: 'Swapping input and output reflects a graph across the diagonal $y = x$.',
        },
        {
          id: 3,
          prompt: 'Notice that $\\log_b(1)$ is always $0$, no matter which base $b$ you choose.',
          hint: 'Because $b^0 = 1$ for every valid base, the exponent that produces $1$ is always $0$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'The word "logarithm" sounds painfully technical, and seeing $\\log_2(8)$ makes people freeze because it does not look like arithmetic.',
        intuition:
          'Replace the scary word "$\\log_2(8)$" in your head with one plain English question: "2 to WHAT power gives 8?" Answer: $3$! That is the entire secret of logarithms. While exponentials start with an exponent and explode outward, logarithms start with a giant number and count how many scaling steps it took to get there. That is why logs turn multiplication into gentle addition!',
        realWorld:
          'Compound savings growth and radioactive half-life, the Richter scale for earthquakes, decibels for sound loudness, pH in chemistry, and $O(\\log n)$ binary search in computer science.',
        commonTrap:
          'Thinking $\\log(a + b) = \\log(a) + \\log(b)$. Actually, logs turn MULTIPLICATION into addition: $\\log(a \\cdot b) = \\log(a) + \\log(b)$ — because multiplying powers adds their exponents!',
        keyIdeaLatex: 'b^y = x \\iff \\log_b(x) = y \\qquad \\log_b(xy) = \\log_b(x) + \\log_b(y)',
        keyIdeaCaption: 'A logarithm simply asks: "What exponent turns base $b$ into $x$?"',
      },
    },
    {
      id: 't2-sequences',
      tierId: 'tier-2',
      order: 13,
      title: 'Arithmetic & Geometric Sequences',
      shortDesc: 'Spot constant-step vs. constant-ratio patterns, jump straight to the $n$-th term, and sum series fast.',
      labId: 'algebra-field',
      labPreset: { mode: 3, base: 2, zoom: 8 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Compare a linear climb $y = 3x + 2$ against an exponential curve $y = 2^x$ at whole-number steps $x = 1, 2, 3, 4, 5$.',
          hint: 'Arithmetic sequences sample a straight line at integer steps; geometric sequences sample an exponential curve.',
        },
        {
          id: 2,
          prompt: 'Jump directly to the $10$-th term of $4, 7, 10, 13, \\dots$ without listing all ten numbers.',
          hint: 'From term $1$ to term $10$ is $9$ steps of $+3$, giving $4 + 9(3) = 31$.',
        },
        {
          id: 3,
          prompt: 'Pair the first and last terms of $2 + 4 + 6 + 8 + 10$ to discover Gauss’s shortcut for summing any arithmetic series.',
          hint: 'Each pair $(2+10), (4+8), \\dots$ has the same sum — multiply the average of first and last by the number of terms!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Sequence formulas like $a_n = a_1 + (n-1)d$ and $a_n = a_1 r^{n-1}$ often look like alphabet soup, and people constantly wonder why $(n - 1)$ shows up instead of $n$.',
        intuition:
          'Think of a staircase where you are already standing on step $1$ ($a_1$). To reach step $n$, you only take $n - 1$ hops! In an **arithmetic** sequence every hop adds the same amount $d$, so $a_n = a_1 + (n-1)d$. In a **geometric** sequence every hop multiplies by the same ratio $r$, so $a_n = a_1 \\cdot r^{n-1}$. Arithmetic grows steadily like a line; geometric compounds like an avalanche!',
        realWorld:
          'Monthly savings deposits (arithmetic), compound interest and loan amortization (geometric), musical fret spacing on a guitar, algorithmic runtime step counts, and bouncing ball heights.',
        commonTrap:
          'Using $n$ steps instead of $n - 1$ steps from $a_1$ — remember $a_1$ is already term $1$, so reaching term $5$ takes $4$ steps, not $5$!',
        keyIdeaLatex: 'a_n = a_1 + (n-1)d \\qquad a_n = a_1 r^{n-1} \\qquad S_n = \\frac{n(a_1 + a_n)}{2}',
        keyIdeaCaption: 'Arithmetic sequences add $d$ each step; geometric sequences multiply by $r$ each step.',
      },
    },
  ],
};
