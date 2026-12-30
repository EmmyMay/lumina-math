import type { MentalTrick } from '../types/math';

/**
 * High-signal mental calculation, estimation, and sanity-check shortcuts
 * keyed by skillId. Only genuine, practical tricks—no filler.
 */
export const MENTAL_TRICKS: Record<string, MentalTrick[]> = {
  // ── Chapter 1: Arithmetic Foundations ──────────────────────────────────────
  'tf-place-rounding': [
    {
      title: 'Left-to-Right Front-End Addition',
      rule: 'Add the biggest place values first, then tack on the leftovers—far easier in your head than paper column addition.',
      example: '$348 + 275 \\to (300 + 200) + (40 + 70) + (8 + 5) = 500 + 110 + 13 = 623$',
    },
    {
      title: 'Round & Compensate',
      rule: 'Round a messy number to the nearest ten or hundred, compute cleanly, then undo the tiny tweak at the end.',
      example: '$74 - 29 \\to 74 - 30 + 1 = 45$',
    },
    {
      title: 'Equal-Shift Subtraction',
      rule: 'Shift BOTH numbers by the same amount to erase borrowing completely without changing the gap between them.',
      example: '$503 - 198 \\xrightarrow{+2\\text{ to both}} 505 - 200 = 305$',
    },
  ],
  'tf-mult-arrays': [
    {
      title: 'Halve & Double',
      rule: 'Halve an even factor and double the other until one lands on a friendly $10$, $50$, or $100$.',
      example: '$16 \\times 25 = 8 \\times 50 = 4 \\times 100 = 400$',
    },
    {
      title: 'Split by Place Value (Mental Area Model)',
      rule: 'Break any two-digit factor into tens plus ones, multiply each piece separately, and add the boxes.',
      example: '$24 \\times 15 = (24 \\times 10) + (24 \\times 5) = 240 + 120 = 360$',
    },
    {
      title: 'Times 9 = Times 10 Minus Once',
      rule: 'Multiply by $10$ (add a zero), then subtract the original number once.',
      example: '$37 \\times 9 = 370 - 37 = 333$',
    },
    {
      title: 'Times 11 (2-Digit Split & Sum)',
      rule: 'Split a 2-digit number apart and drop the sum of its digits in the middle (carrying $1$ left if the sum is $10$ or more).',
      example: '$43 \\times 11 \\to 4\\,(4+3)\\,3 = 473$',
    },
  ],
  'tf-intro-fractions': [
    {
      title: 'Benchmark Against Half ($\\frac{1}{2}$)',
      rule: 'Compare each numerator against half its denominator—you can often tell which fraction is bigger without finding a common denominator.',
      example: '$\\frac{3}{7} < \\frac{1}{2} < \\frac{5}{8} \\implies \\frac{3}{7} < \\frac{5}{8}$',
    },
    {
      title: 'Missing-Slice Comparison',
      rule: 'When two fractions are each one slice short of $1$ whole, the one missing the smaller slice is larger.',
      example: '$\\frac{7}{8}$ misses $\\frac{1}{8}$ while $\\frac{4}{5}$ misses $\\frac{1}{5} \\implies \\frac{7}{8} > \\frac{4}{5}$',
    },
  ],
  'tf-grids': [
    {
      title: 'Hallway First, Elevator Second',
      rule: 'Always walk horizontally first and climb vertically second—matching $(x, y)$ coordinates across all of algebra.',
      example: '$(C, 4) \\to \\text{across to } C, \\text{ then up } 4$',
    },
    {
      title: 'Separate-Axis Step Counting',
      rule: 'Count horizontal columns and vertical rows separately instead of counting square by square along the path.',
      example: '$(A, 1) \\to (D, 5)$ is $3\\text{ east} + 4\\text{ north} = 7\\text{ blocks}$',
    },
  ],
  'tf-order-ops': [
    {
      title: 'Slice at Top-Level $+$ and $-$ Signs',
      rule: 'Visually chop any long expression at bare $+$ and $-$ signs into independent chunks, simplify each chunk, then combine.',
      example: '$4 + 3 \\times 5 - 12 \\div 3 \\to [4] + [15] - [4] = 15$',
    },
    {
      title: 'Left-to-Right for Ties',
      rule: 'Multiplication and division have equal priority (just like $+$ and $-$)—sweep strictly left to right instead of forcing $\\times$ before $\\div$.',
      example: '$24 \\div 6 \\times 2 = (24 \\div 6) \\times 2 = 8$',
    },
  ],

  // ── Chapter 2: Number Sense ──────────────────────────────────────────────
  't0-negatives': [
    {
      title: 'Double-Negative Flip',
      rule: 'Subtracting a negative reverses direction twice—immediately rewrite minus-a-negative as plain addition.',
      example: '$7 - (-12) = 7 + 12 = 19$',
    },
    {
      title: 'Sign-Parity Count for Products',
      rule: 'Multiply the positive sizes first, then count negative signs: an even count gives $+$, an odd count gives $-$.',
      example: '$(-2)(-3)(-5) \\to 3\\text{ minuses (odd)} \\implies -30$',
    },
  ],
  't0-fractions': [
    {
      title: 'Cross-Cancel Before Multiplying',
      rule: 'Divide out shared factors between any numerator and any denominator BEFORE multiplying so the numbers stay tiny.',
      example: '$\\frac{8}{15} \\times \\frac{5}{12} \\to \\frac{2}{3} \\times \\frac{1}{3} = \\frac{2}{9}$',
    },
    {
      title: 'Butterfly Cross-Comparison',
      rule: 'To compare $\\frac{a}{b}$ against $\\frac{c}{d}$ in one second, compare the cross products $a \\cdot d$ and $b \\cdot c$.',
      example: '$\\frac{5}{8}\\text{ vs }\\frac{7}{11}: 5 \\times 11 = 55 < 8 \\times 7 = 56 \\implies \\frac{5}{8} < \\frac{7}{11}$',
    },
    {
      title: 'Divide by 5 = Double & Slide Decimal',
      rule: 'Since $\\div 5$ is the same as $\\times \\frac{2}{10}$, just double the number and move the decimal one place left.',
      example: '$134 \\div 5 = 268 \\div 10 = 26.8$',
    },
  ],
  't0-percentages': [
    {
      title: 'Percent Symmetry Swap ($x\\%$ of $y = y\\%$ of $x$)',
      rule: 'Because multiplication commutes, flip any awkward percentage into a friendly one instantly.',
      example: '$16\\%\\text{ of }50 = 50\\%\\text{ of }16 = 8$',
    },
    {
      title: 'The 10% + 1% Building Blocks',
      rule: 'Slide the decimal left once for $10\\%$, halve it for $5\\%$, slide twice for $1\\%$, then stack any target percentage.',
      example: '$15\\%\\text{ of }84 = 8.4 + 4.2 = 12.6$',
    },
    {
      title: 'Discount Complement',
      rule: 'For a discount like $25\\%$ off, multiply directly by the $75\\%$ ($\\frac{3}{4}$) you keep instead of subtracting.',
      example: '$\\$60$ at $25\\%$ off $= \\frac{3}{4} \\times 60 = \\$45$',
    },
  ],
  't0-primes-mod': [
    {
      title: 'Digit-Sum Rule for 3 & 9',
      rule: 'A number divides cleanly by $3$ (or $9$) if and only if the sum of its digits does—no long division needed.',
      example: '$471 \\to 4 + 7 + 1 = 12 \\implies \\text{divisible by } 3$',
    },
    {
      title: 'Last-Two-Digits Rule for 4',
      rule: 'Because $100$ is already a multiple of $4$, only the last two digits decide divisibility by $4$.',
      example: '$3{,}824 \\to 24 \\div 4 = 6 \\implies \\text{divisible by } 4$',
    },
    {
      title: 'Reduce Early in Modular Math',
      rule: 'Replace large numbers with their remainders modulo $m$ BEFORE adding or multiplying to keep mental math tiny.',
      example: '$(29 + 36) \\bmod 7 \\equiv (1 + 1) = 2 \\pmod 7$',
    },
  ],

  // ── Chapter 3: Algebra Foundations ───────────────────────────────────────
  't1-variables': [
    {
      title: 'Difference of Squares Mental Multiply',
      rule: 'Any two numbers equally spaced around a clean midpoint $n$ multiply to $n^2 - d^2$.',
      example: '$29 \\times 31 = (30 - 1)(30 + 1) = 900 - 1 = 899$',
    },
    {
      title: 'Instant Squares Ending in 5',
      rule: 'To square a number ending in $5$ (like $a5$), multiply $a(a + 1)$ and append $25$—a direct result of $(10a + 5)^2 = 100a(a+1) + 25$.',
      example: '$65^2 \\to 6 \\times 7 = 42 \\implies 4{,}225$',
    },
  ],
  't1-linear-eq': [
    {
      title: 'Unwrap in Reverse PEMDAS Order',
      rule: 'To isolate $x$ mentally, peel operations off from the outside in—undo loose $+$ / $-$ first, then $\\times$ / $\\div$.',
      example: '$3x - 7 = 20 \\xrightarrow{+7} 3x = 27 \\xrightarrow{\\div 3} x = 9$',
    },
    {
      title: '2-Second Plug-Back Check',
      rule: 'Drop your solved value right back into the original equation before submitting—sign and arithmetic slips jump out immediately.',
      example: '$x = 9 \\implies 3(9) - 7 = 27 - 7 = 20$',
    },
  ],
  't1-exponents': [
    {
      title: 'The $2^{10} \\approx 10^3$ Anchor',
      rule: 'Memorize $2^{10} = 1{,}024 \\approx 1{,}000$ to estimate huge powers of $2$ in seconds (every $+10$ in exponent adds three zeros).',
      example: '$2^{20} = (2^{10})^2 \\approx 10^6 \\text{ (about 1 million)}$',
    },
    {
      title: 'Split Big Exponents into Known Chunks',
      rule: 'Break an exponent into a sum of small powers you already know and multiply them.',
      example: '$2^{13} = 2^{10} \\cdot 2^3 = 1{,}024 \\times 8 = 8{,}192$',
    },
  ],
  't1-roots-sci': [
    {
      title: 'Quick Linear Square-Root Estimate',
      rule: 'Near a known square $a^2$, approximate $\\sqrt{a^2 + d} \\approx a + \\frac{d}{2a}$—surprisingly accurate to two decimals!',
      example: '$\\sqrt{52} = \\sqrt{49 + 3} \\approx 7 + \\frac{3}{14} \\approx 7.21$',
    },
    {
      title: 'Separate Mantissa & Power of 10',
      rule: 'In scientific notation, multiply or divide the front numbers in one step and add or subtract the exponents of $10$ in another.',
      example: '$(3 \\times 10^5)(2 \\times 10^4) = 6 \\times 10^9$',
    },
  ],
  't1-inequalities': [
    {
      title: 'Test $x = 0$ to Verify Direction',
      rule: 'Plug $x = 0$ into the ORIGINAL inequality—if it makes a true statement, your final interval must include $0$.',
      example: '$-2x + 4 > 0$: at $x=0$, $4 > 0$ is true $\\implies x < 2$',
    },
    {
      title: 'Move $x$ Positive to Dodge Sign Flips',
      rule: 'Instead of dividing by a negative coefficient, add the negative $x$-term to the other side so the inequality sign never needs flipping.',
      example: '$5 - 3x \\le 11 \\xrightarrow{+3x} 5 \\le 11 + 3x \\implies -2 \\le x$',
    },
  ],

  // ── Chapter 4: Functions & Graphs ────────────────────────────────────────
  't2-slopes': [
    {
      title: 'Thumb-Cover Intercepts',
      rule: 'In $ax + by = c$, cover the $x$-term to read the $y$-intercept instantly, and cover the $y$-term to read the $x$-intercept.',
      example: '$3x + 4y = 12 \\implies (0, 3)\\text{ and }(4, 0)$',
    },
    {
      title: 'Perpendicular = Flip & Negate',
      rule: 'Get the $90^\\circ$ perpendicular slope in one beat by taking the reciprocal and reversing the sign.',
      example: '$m = \\frac{2}{3} \\implies m_{\\perp} = -\\frac{3}{2}$',
    },
  ],
  't2-systems': [
    {
      title: 'Sum & Difference Instant Solve',
      rule: 'Whenever $x + y = S$ and $x - y = D$, the larger number is $\\frac{S + D}{2}$ and the smaller is $\\frac{S - D}{2}$.',
      example: '$x + y = 14,\\; x - y = 4 \\implies x = \\frac{18}{2} = 9,\\; y = \\frac{10}{2} = 5$',
    },
    {
      title: 'Scan for Ready-Made Opposites',
      rule: 'Check for $+by$ and $-by$ before substituting—adding the two equations eliminates a variable in one mental step.',
      example: '$(2x + y = 11) + (x - y = 4) \\implies 3x = 15 \\implies x = 5$',
    },
  ],
  't2-quadratics': [
    {
      title: 'Vieta’s Sum & Product Shortcut',
      rule: 'For $x^2 + bx + c = 0$, the two roots ALWAYS sum to $-b$ and multiply to $c$—factor mentally in seconds.',
      example: '$x^2 - 7x + 12 = 0$: sum $= 7$, product $= 12 \\implies x = 3, 4$',
    },
    {
      title: 'Vertex Halfway Between Roots',
      rule: 'If you already spot the roots $r_1$ and $r_2$, skip $-\\frac{b}{2a}$—the peak or valley sits at their exact midpoint.',
      example: 'Roots at $t = 0$ and $t = 8 \\implies$ peak at $t = 4$',
    },
  ],
  't2-exp-logs': [
    {
      title: 'Rule of 72 (Mental Doubling Time)',
      rule: 'Divide $72$ by the percentage growth rate $r$ to estimate how many periods it takes to double.',
      example: '$6\\%$ annual compound growth doubles in $\\approx \\frac{72}{6} = 12\\text{ years}$',
    },
    {
      title: 'Read $\\log_b(x)$ as “How Many $b$’s?”',
      rule: 'Turn a logarithm into a quick finger-count of repeated multiplications by the base.',
      example: '$\\log_2(64)$: count $2, 4, 8, 16, 32, 64 \\implies 6$',
    },
  ],
  't2-sequences': [
    {
      title: 'Gauss Average-Times-Count Trick',
      rule: 'For any arithmetic sum, take the average of the first and last terms and multiply by the number of terms.',
      example: '$2 + 4 + \\dots + 20$: average $= 11$, $10$ terms $\\implies 110$',
    },
    {
      title: 'Powers-of-2 Sum = Next Power Minus 1',
      rule: 'Adding $1 + 2 + 4 + \\dots + 2^{n-1}$ always lands exactly $1$ shy of the next power of $2$.',
      example: '$1 + 2 + 4 + 8 + 16 = 32 - 1 = 31$',
    },
  ],

  // ── Chapter 5: Geometry ──────────────────────────────────────────────────
  't3-angles': [
    {
      title: 'Straight-Line Complement Subtraction',
      rule: 'Subtract from $180^\\circ$ left-to-right (hundreds, tens, ones) to snap supplementary angles fast.',
      example: '$180^\\circ - 127^\\circ \\to 180 - 120 - 7 = 53^\\circ$',
    },
    {
      title: 'Exterior Angle Shortcut',
      rule: 'An exterior angle of a triangle equals the sum of the two far interior angles—skip computing the third corner.',
      example: 'Remote interior angles $45^\\circ$ and $65^\\circ \\implies$ exterior $= 110^\\circ$',
    },
  ],
  't3-pythagoras': [
    {
      title: 'Spot Scaled Pythagorean Triples',
      rule: 'Recognize $(3, 4, 5)$, $(5, 12, 13)$, and $(8, 15, 17)$ (and their multiples) to skip squaring and square roots altogether.',
      example: 'Legs $9$ and $12 = 3 \\times (3, 4) \\implies$ hypotenuse $= 3 \\times 5 = 15$',
    },
    {
      title: 'Square Diagonal = Side $\\times 1.414$',
      rule: 'A square’s diagonal is always $\\sqrt{2} \\approx 1.414$ times its side—roughly $41\\%$ longer.',
      example: '$10 \\times 10$ square $\\implies$ diagonal $\\approx 14.14$',
    },
  ],
  't3-circles': [
    {
      title: 'Swap $\\pi \\leftrightarrow 180^\\circ$ for Instant Radians',
      rule: 'Treat $\\pi$ radians as literally $180^\\circ$ to convert standard angles cleanly in your head.',
      example: '$\\frac{2\\pi}{3} = \\frac{2 \\times 180^\\circ}{3} = 120^\\circ$',
    },
    {
      title: 'Quick $\\frac{22}{7}$ Sanity Estimate',
      rule: 'Use $\\pi \\approx 3.14$ (or $\\frac{22}{7}$ when the radius is a multiple of $7$) for fast mental circle measurements.',
      example: '$r = 7 \\implies C = 14\\pi \\approx 14 \\times \\frac{22}{7} = 44$',
    },
  ],
  't3-area-vol': [
    {
      title: 'Square-Cube Scaling Shortcut',
      rule: 'Multiply every length by $k$ and area scales by $k^2$ while volume scales by $k^3$—no need to recompute from scratch.',
      example: 'Double a pizza’s diameter ($k=2$) $\\implies 2^2 = 4\\times$ as much pizza',
    },
    {
      title: 'Cone or Pyramid = One-Third of the Box',
      rule: 'Find the matching cylinder or prism volume first, then divide by $3$.',
      example: 'Cylinder volume $= 90 \\implies$ matching cone $= 30$',
    },
  ],

  // ── Chapter 6: Trigonometry ──────────────────────────────────────────────
  't4-unit-circle': [
    {
      title: 'The $\\frac{\\sqrt{0}}{2}$ to $\\frac{\\sqrt{4}}{2}$ Sine Ladder',
      rule: 'At $0^\\circ, 30^\\circ, 45^\\circ, 60^\\circ, 90^\\circ$, sine climbs $\\frac{\\sqrt{0}}{2}, \\frac{\\sqrt{1}}{2}, \\frac{\\sqrt{2}}{2}, \\frac{\\sqrt{3}}{2}, \\frac{\\sqrt{4}}{2}$—and cosine simply runs in reverse.',
      example: '$\\sin 30^\\circ = \\frac{\\sqrt{1}}{2} = \\frac{1}{2}, \\quad \\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$',
    },
    {
      title: 'ASTC Quadrant Sign Check',
      rule: 'Remember which functions stay positive in Quadrants I–IV: **A**ll (I), **S**ine (II), **T**angent (III), **C**osine (IV).',
      example: '$120^\\circ$ lies in Quadrant II $\\implies \\sin > 0,\\; \\cos < 0$',
    },
  ],
  't4-right-trig': [
    {
      title: '30-60-90 Half-Hypotenuse Rule',
      rule: 'Opposite a $30^\\circ$ angle, the short leg is ALWAYS exactly half the hypotenuse—and the long leg is $\\sqrt{3} \\approx 1.73$ times the short leg.',
      example: 'Ramp at $30^\\circ$ of length $18\\text{ m} \\implies$ height $= 9\\text{ m}$',
    },
    {
      title: 'Tangent = Slope',
      rule: 'Picture $\\tan\\theta$ as rise over run: $45^\\circ$ has slope $1$, shallower angles are $< 1$, steeper angles are $> 1$.',
      example: '$45^\\circ$ sightline at $20\\text{ m}$ away $\\implies$ height $= 20\\text{ m}$',
    },
  ],
  't4-waves': [
    {
      title: 'Instant Peak & Trough Bounds',
      rule: 'Because $\\sin$ and $\\cos$ oscillate strictly inside $[-1, 1]$, read $\\max = \\text{mid} + |A|$ and $\\min = \\text{mid} - |A|$ straight off the formula.',
      example: '$h(t) = 5\\sin(\\omega t) + 12 \\implies \\max = 17,\\; \\min = 7$',
    },
    {
      title: 'Frequency-Period Flip',
      rule: 'Multiplying $x$ by $\\omega$ squeezes the wave horizontally—divide the standard $2\\pi$ cycle by $\\omega$ to get the period.',
      example: '$y = \\sin(4x) \\implies T = \\frac{2\\pi}{4} = \\frac{\\pi}{2}$',
    },
  ],
  't4-identities': [
    {
      title: 'Pythagorean Triple Instant Complement',
      rule: 'When $\\sin\\theta = \\frac{a}{c}$ comes from a known triple ($3$-$4$-$5$, $5$-$12$-$13$, $8$-$15$-$17$), read $\\cos\\theta = \\frac{b}{c}$ directly.',
      example: '$\\sin\\theta = \\frac{5}{13}$ (QI) $\\implies \\cos\\theta = \\frac{12}{13}$',
    },
    {
      title: 'Cos = Horizontal, Sin = Vertical',
      rule: 'In polar coordinates, $x$ always pairs with $\\cos$ and $y$ always pairs with $\\sin$—test $\\theta = 0^\\circ$ if you ever doubt.',
      example: '$(r, \\theta) = (10, 60^\\circ) \\implies x = 10(\\frac{1}{2}) = 5$',
    },
  ],
  't4-complex-euler': [
    {
      title: 'Remainder-Mod-4 Shortcut for $i^n$',
      rule: 'Powers of $i$ repeat every $4$ quarter-turns—keep only $n \\bmod 4$: $0 \\to 1,\\; 1 \\to i,\\; 2 \\to -1,\\; 3 \\to -i$.',
      example: '$i^{23}$: $23 \\bmod 4 = 3 \\implies -i$',
    },
    {
      title: 'Multiply by $i$ = Swap & Flip Sign',
      rule: 'A $90^\\circ$ counterclockwise turn maps $a + bi$ straight to $-b + ai$ with zero FOIL expansion.',
      example: '$i(3 + 4i) = -4 + 3i$',
    },
  ],

  // ── Chapter 7: Linear Algebra ────────────────────────────────────────────
  't5-vectors': [
    {
      title: 'Parallel Slot Mental Math',
      rule: 'Treat $x$-components and $y$-components as two completely separate lanes—never mix them during addition or scaling.',
      example: '$2(3, -1) + (1, 5) = (6 + 1,\\; -2 + 5) = (7, 3)$',
    },
    {
      title: 'Pythagorean Triple Magnitudes',
      rule: 'Ignore negative signs and check whether components match a scaled $(3,4,5)$ or $(5,12,13)$ triple to skip square roots.',
      example: '$\\|(-6, 8)\\| = 2 \\times 5 = 10$',
    },
  ],
  't5-dot-product': [
    {
      title: 'Instant $90^\\circ$ Perpendicular Swap',
      rule: 'To build a 2D vector perpendicular to $(a, b)$, just swap the two coordinates and flip ONE sign: $(-b, a)$ or $(b, -a)$.',
      example: '$(3, 5) \\perp (-5, 3)$ because $-15 + 15 = 0$',
    },
    {
      title: 'Dot Sign = Alignment Compass',
      rule: 'Skip computing angles to check direction: positive dot means acute (same way), zero means $90^\\circ$, negative means obtuse (opposing).',
      example: '$(2, 1) \\cdot (-1, 1) = -1 < 0 \\implies \\text{obtuse}$',
    },
  ],
  't5-matrices': [
    {
      title: 'Columns Are Where $\\hat{\\imath}$ and $\\hat{\\jmath}$ Land',
      rule: 'Read a matrix instantly without rote multiplication: column 1 is where $(1, 0)$ lands, and column 2 is where $(0, 1)$ lands.',
      example: '$\\begin{bmatrix}a & b\\\\ c & d\\end{bmatrix}\\begin{bmatrix}1\\\\0\\end{bmatrix} = \\begin{bmatrix}a\\\\c\\end{bmatrix}$',
    },
    {
      title: 'Weighted-Column View',
      rule: 'Compute $A\\binom{x}{y}$ mentally as $x(\\text{col }1) + y(\\text{col }2)$—scale each column and add.',
      example: '$\\begin{bmatrix}2 & 1\\\\ 0 & 3\\end{bmatrix}\\begin{bmatrix}4\\\\2\\end{bmatrix} = 4\\binom{2}{0} + 2\\binom{1}{3} = \\binom{10}{6}$',
    },
  ],
  't5-det-eigen': [
    {
      title: 'Criss-Cross $2 \\times 2$ Determinant',
      rule: 'Multiply down-right minus down-left ($ad - bc$); if the result is $0$, the matrix squashes area completely flat.',
      example: '$\\det\\begin{bmatrix}3 & 1\\\\ 2 & 4\\end{bmatrix} = 3(4) - 1(2) = 10$',
    },
    {
      title: 'Trace & Det Eigenvalue Shortcut',
      rule: 'For any $2 \\times 2$ matrix, $\\lambda_1 + \\lambda_2 = a + d$ (trace) and $\\lambda_1 \\lambda_2 = ad - bc$ (det)—spot both eigenvalues like factoring a quadratic.',
      example: 'Trace $= 5$, Det $= 6 \\implies \\lambda = 2\\text{ and }3$',
    },
  ],

  // ── Chapter 8: Calculus ──────────────────────────────────────────────────
  't6-limits': [
    {
      title: 'Plug In First, Factor Only on $0/0$',
      rule: 'Always try direct substitution first—if you get a normal number, stop! Only factor and cancel when you hit $0/0$.',
      example: '$\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3} = \\lim_{x \\to 3} (x + 3) = 6$',
    },
    {
      title: 'Leading-Term Domination at $\\infty$',
      rule: 'As $x \\to \\infty$, ignore every smaller power and take ONLY the ratio of the highest-degree terms.',
      example: '$\\lim_{x \\to \\infty} \\frac{6x^2 - 5x + 1}{2x^2 + 9} = \\frac{6}{2} = 3$',
    },
  ],
  't6-derivatives': [
    {
      title: '“Drop & Dock” Power Rule',
      rule: 'Drop the exponent down in front to multiply, then dock $1$ off the exponent—plain constants vanish to $0$.',
      example: '$\\frac{d}{dx}(4x^3 - 5x + 9) = 12x^2 - 5$',
    },
    {
      title: 'Zero-Slope Vertex Shortcut',
      rule: 'Find the peak or valley of any parabola in one line by setting $f\'(x) = 0$ instead of completing the square.',
      example: '$f(x) = -2x^2 + 12x \\implies -4x + 12 = 0 \\implies x = 3$',
    },
  ],
  't6-chain-rules': [
    {
      title: '“Peel the Onion” Outside-In',
      rule: 'Differentiate the outer shell while leaving the inside untouched, then multiply by the derivative of the inside.',
      example: '$\\frac{d}{dx}(3x + 1)^2 = 2(3x + 1) \\cdot 3 = 6(3x + 1)$',
    },
    {
      title: 'Symmetry Shortcut for Optimization',
      rule: 'In fixed-perimeter rectangle or equal-resource optimization problems, symmetry almost always wins—the optimum is a square.',
      example: 'Perimeter $20 \\implies$ max area is $5 \\times 5 = 25$',
    },
  ],
  't6-integrals': [
    {
      title: '“Bump & Divide” Reverse Power Rule',
      rule: 'Bump the exponent up by $1$, then divide by that new exponent—sanity-check by differentiating right back.',
      example: '$\\int 3x^2\\,dx = \\frac{3x^3}{3} = x^3 + C$',
    },
    {
      title: 'Geometry First for Straight Lines',
      rule: 'When integrating a linear function $mx + b$, skip antiderivatives and compute the triangle or trapezoid area directly.',
      example: '$\\int_0^6 2x\\,dx = \\frac{1}{2}(6)(12) = 36$',
    },
  ],

  // ── Chapter 9: Probability & Statistics ──────────────────────────────────
  't7-combinatorics': [
    {
      title: 'Complement Shortcut (“At Least One”)',
      rule: 'Never add up every “at least one” case—flip it to $1 - P(\\text{none})$ for a one-step mental answer.',
      example: '3 fair coin flips: $P(\\ge 1\\text{ head}) = 1 - (\\frac{1}{2})^3 = \\frac{7}{8}$',
    },
    {
      title: 'Combination Symmetry ($\\binom{n}{k} = \\binom{n}{n-k}$)',
      rule: 'Choosing $8$ items out of $10$ is the exact same count as leaving $2$ behind—always pick the smaller number.',
      example: '$\\binom{10}{8} = \\binom{10}{2} = \\frac{10 \\times 9}{2} = 45$',
    },
  ],
  't7-bayes': [
    {
      title: 'The “Out of 100 People” Frequency Trick',
      rule: 'Skip the algebraic Bayes formula—picture $100$ (or $1{,}000$) people, count true alarms vs. false alarms, and divide true by all alarms.',
      example: '$18$ true positives + $8$ false alarms $\\implies \\frac{18}{26} = \\frac{9}{13}$',
    },
    {
      title: 'Base-Rate Sanity Check',
      rule: 'When a condition is rare, false alarms from the huge healthy group can easily outnumber true positives—always weigh both groups.',
    },
  ],
  't7-expected-val': [
    {
      title: 'Symmetry = Instant Mean',
      rule: 'For any symmetric payoff distribution, the expected value sits right at the midpoint—no weighted multiplication needed.',
      example: 'Payoffs $10$ ($50\\%$) and $20$ ($50\\%$) $\\implies E[X] = 15$',
    },
    {
      title: 'Linearity Split ($E[X + Y] = E[X] + E[Y]$)',
      rule: 'The expected value of a sum is ALWAYS the sum of individual expected values—even when events are not independent.',
      example: 'Two fair dice: $E[\\text{sum}] = 3.5 + 3.5 = 7$',
    },
  ],
  't7-distributions': [
    {
      title: 'Read $z$-Score as “$\\sigma$-Steps”',
      rule: 'Don’t treat $z$ as an abstract formula—just ask how many standard deviations above or below the mean the value sits.',
      example: '$\\mu = 100,\\; \\sigma = 15,\\; x = 130 \\implies +2$ steps ($z = 2$)',
    },
    {
      title: 'Square-Root Noise Rule ($\\sigma / \\sqrt{n}$)',
      rule: 'To cut sampling error in **half**, you need **$4\\times$** as many samples—not $2\\times$.',
      example: 'Sample size $n = 100 \\implies$ error shrinks by $\\sqrt{100} = 10\\times$',
    },
  ],
};

export function getMentalTricks(skillId: string): MentalTrick[] {
  return MENTAL_TRICKS[skillId] ?? [];
}
