import type { TierDefinition } from '../../types/math';

export const CH08_CALCULUS: TierDefinition = {
  id: 'tier-6',
  index: 7,
  title: 'Calculus',
  subtitle: 'Chapter 8 · Rates & Accumulation',
  tagline: 'Limits, instantaneous slope, optimization, and area.',
  accent: '#c084fc',
  labId: 'calculus-zoom',
  labTitle: 'Calculus Zoom & Area Lab',
  whyItChangesLife:
    'Calculus is how humanity models anything that moves, grows, cools, orbits, or optimizes — from rocket trajectories and medical drug dosing to training AI models with gradient descent.',
  skills: [
    {
      id: 't6-limits',
      tierId: 'tier-6',
      order: 25,
      title: 'Limits & Local Linearity',
      shortDesc: 'Zoom close into a smooth curve until it behaves like a straight line.',
      labId: 'calculus-zoom',
      labPreset: { mode: 0, zoom: 1, x0: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Crank the microscope zoom slider all the way up on $f(x) = x^2$ around $x = 1$. Watch the curved parabola straighten out!',
          hint: 'Zoomed in far enough, every smooth curve is indistinguishable from its tangent line — that is local linearity.',
        },
        {
          id: 2,
          prompt: 'Slide the secant point $x + h$ closer and closer to $x$ as $h \\to 0$ and watch the secant line settle onto the tangent.',
          hint: 'Even though $h = 0$ gives $0/0$, the slope approaches a crystal-clear limit as $h$ shrinks.',
        },
        {
          id: 3,
          prompt: 'Inspect a removable hole like $\\frac{x^2 - 4}{x - 2}$ near $x = 2$: the curve still aims right at a specific height!',
          hint: 'A limit only cares where the road is heading from both sides, not whether there is a pothole right at the pixel.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Limits talk about getting "infinitely close without touching," which can sound like a philosophical riddle about dividing zero by zero.',
        intuition:
          'Forget mystical infinities — think of a camera microscope! If a bridge has a single tiny missing bolt at $x = 2$, you can still tell with $100\\%$ certainty what height the bridge deck is aiming for by looking just to the left and right of $x = 2$. Limits let us ask "what value does this expression settle toward?" even when plugging in directly hits $0/0$.',
        realWorld:
          'How a car speedometer knows your speed at a single frozen instant, smooth curve rendering in fonts and CAD software, and analyzing long-run stability of systems as $t \\to \\infty$.',
        commonTrap:
          'Stopping immediately when substitution yields $0/0$ and saying "undefined!" In limits, $0/0$ is a friendly signpost saying: "There is a common factor hiding here — simplify and look closer!"',
        keyIdeaLatex: '\\lim_{x \\to a} f(x) = L \\qquad \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}',
        keyIdeaCaption: 'Limits capture the exact destination a curve approaches as you zoom in arbitrarily close.',
      },
    },
    {
      id: 't6-derivatives',
      tierId: 'tier-6',
      order: 26,
      title: 'Derivatives & Instantaneous Slope',
      shortDesc: 'Find the exact slope of a curve at any point using derivative rules.',
      labId: 'calculus-zoom',
      labPreset: { mode: 0, fn: 0, x0: 1.5, zoom: 2 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Drag the glowing tangent bead along $y = x^2$ and read off its slope at $x = -2, 0, 1, 2$.',
          hint: 'Notice the pattern! At every single $x$, the slope of $x^2$ is literally $2x$.',
        },
        {
          id: 2,
          prompt: 'Park the bead at the bottom valley (or top peak) of a curve. What is the slope of the tangent line there?',
          hint: 'At every smooth hill peak or valley floor, the tangent line goes completely flat: $f\'(x) = 0$!',
        },
        {
          id: 3,
          prompt: 'Switch to $y = x^3$ and compare its slope at $x = 2$ ($12$) with $y = x^2$ at $x = 2$ ($4$).',
          hint: 'By the power rule, $\\frac{d}{dx}(x^n) = nx^{n-1}$ — bring the exponent down and drop the power by $1$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'How can something have a "speed" at a single frozen photograph where zero time has passed and zero distance was covered?',
        intuition:
          'Imagine nudging $x$ by a tiny speck $dx$. For a square of side $x$ (area $x^2$), growing the side by $dx$ adds two thin strips of length $x$ along the top and right edges — area $2x\\,dx$ (plus a microscopic corner $dx^2$ that vanishes when zoomed in). Divide added area by $dx$, and the rate of change is $2x$! The derivative $f\'(x)$ is just a brand-new function that reports the exact slope of $f(x)$ at every $x$.',
        realWorld:
          'Velocity from position (and acceleration from velocity), marginal cost and revenue in economics, and gradient descent — the exact algorithm that adjusts weights to train modern AI.',
        commonTrap:
          'Forgetting that the derivative of a constant is $0$ (a flat line has zero slope!) or trying to differentiate $x^3$ as $3x^3$ instead of reducing the exponent to $3x^2$.',
        keyIdeaLatex: '\\frac{d}{dx}\\left(c x^n\\right) = c \\cdot n x^{n-1}',
        keyIdeaCaption: 'The derivative measures instantaneous sensitivity: how fast the output moves per tiny nudge of input.',
      },
    },
    {
      id: 't6-chain-rules',
      tierId: 'tier-6',
      order: 27,
      title: 'Chain Rule & Optimization',
      shortDesc: 'Differentiate composite functions and locate exact peaks and valleys.',
      labId: 'calculus-zoom',
      labPreset: { mode: 2, x0: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Slide along a cubic curve to locate both its local maximum and local minimum where $f\'(x) = 0$.',
          hint: 'Where the slope flips from positive to negative is a peak; from negative to positive is a valley.',
        },
        {
          id: 2,
          prompt: 'Watch how a steep inner function like $3x$ multiplies the outer slope by $3$ in $(3x + 1)^2$.',
          hint: 'Chain rule is just gear ratios multiplying: if Gear B spins $2\\times$ faster than A, and C spins $3\\times$ faster than B, C spins $6\\times$ faster than A!',
        },
        {
          id: 3,
          prompt: 'Compare the sign of $f\'(x)$ with whether the curve is climbing or falling across the screen.',
          hint: 'Positive derivative = climbing; negative derivative = falling; zero = a flat turning point.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'The product rule $(fg)\' = f\'g + fg\'$ and chain rule $\\frac{d}{dx}f(g(x)) = f\'(g(x))\\cdot g\'(x)$ look intimidating until you picture physical rectangles and bicycle gears.',
        intuition:
          'For the **product rule**, picture a rectangle with width $f$ and height $g$: nudge both slightly, and the extra area is one strip on the right ($f\'g$) plus one strip on top ($fg\'$). For the **chain rule**, picture linked gears: if $u$ moves $3$ times as fast as $x$, and $y$ moves $4$ times as fast as $u$, then $y$ moves $4 \\times 3 = 12$ times as fast as $x$! And **optimization** simply sets the derivative to $0$ to catch peaks and valleys.',
        realWorld:
          'Backpropagation in deep learning (literally the chain rule applied through network layers!), designing packaging that uses the least cardboard for a fixed volume, and finding optimal flight fuel speeds.',
        commonTrap:
          'Differentiating a product as $f\' \\cdot g\'$ (wrong!) or forgetting to multiply by the inner derivative in the chain rule (writing $\\frac{d}{dx}(2x+1)^3 = 3(2x+1)^2$ instead of multiplying by $2$ to get $6(2x+1)^2$).',
        keyIdeaLatex: '(fg)\' = f\'g + fg\' \\qquad \\frac{d}{dx}f(g(x)) = f\'(g(x)) \\cdot g\'(x)',
        keyIdeaCaption: 'Product rule sums two growing edges; chain rule multiplies linked rates of change like gears.',
      },
    },
    {
      id: 't6-integrals',
      tierId: 'tier-6',
      order: 28,
      title: 'Integrals & Area',
      shortDesc: 'Sum thin slices into exact area and connect integration to derivatives.',
      labId: 'calculus-zoom',
      labPreset: { mode: 1, fn: 0, a: 0, b: 3, n: 12 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Start with $4$ blocky Riemann rectangles under $y = x^2$, then crank the slice count up to $64$ and watch the jagged staircase melt into smooth area.',
          hint: 'The integral sign $\\int$ is literally a stretched-out letter "S" for Sum!',
        },
        {
          id: 2,
          prompt: 'Slide the right boundary $b$ smoothly forward and notice how fast the shaded area grows at that instant.',
          hint: 'Adding a hair-thin slice of width $dx$ adds area $f(b)\\,dx$ — so the derivative of the area function IS the curve\'s height $f(b)$!',
        },
        {
          id: 3,
          prompt: 'Let the curve dip below the $x$-axis and observe how area underneath counts as negative (net displacement).',
          hint: 'Walking backward at $-3$ m/s subtracts from your net distance traveled.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Summing infinitely many infinitely thin rectangles sounds exhausting — so it feels like pure magic when someone says "just find an antiderivative and plug in the two endpoints!"',
        intuition:
          'Imagine your car\'s speedometer tracing a curve over time. Each thin rectangle ($\\text{speed} \\times \\text{tiny time}$) is a tiny piece of distance traveled, so the total area under the speed curve is total distance! Because speed is the derivative of position, reversing the derivative recovers the position function — and total distance is simply $\\text{end position} - \\text{start position}$. That miracle is the Fundamental Theorem of Calculus!',
        realWorld:
          'Total distance from GPS speed logs, energy consumed from a power meter (kilowatt-hours), total medication absorbed into the bloodstream, and probabilities under continuous bell curves.',
        commonTrap:
          'Forgetting to add $1$ to the exponent AND divide by the new exponent when integrating $x^n$ (remember $\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$), or subtracting $F(a) - F(b)$ backwards instead of $F(b) - F(a)$.',
        keyIdeaLatex: '\\int_a^b f(x)\\,dx = F(b) - F(a) \\qquad \\text{where } F\'(x) = f(x)',
        keyIdeaCaption: 'The Fundamental Theorem links slope and area: accumulating a rate of change simply measures total net change.',
      },
    },
  ],
};
