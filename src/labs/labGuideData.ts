import type { LabId } from '../types/math';

export interface LabWalkthroughStep {
  id: string;
  title: string;
  summary: string;
  formula?: string;
  preset3D?: string;
  preset2D?: Record<string, number>;
}

export interface LabGuideMeta {
  labId: LabId;
  shortName: string;
  has3D: boolean;
  default3D: boolean;
  studioTag: string;
  walkthrough: LabWalkthroughStep[];
}

export const LAB_GUIDES: Record<LabId, LabGuideMeta> = {
  'arithmetic-studio': {
    labId: 'arithmetic-studio',
    shortName: 'Arithmetic',
    has3D: false,
    default3D: false,
    studioTag: 'Interactive Studio',
    walkthrough: [
      {
        id: 'arrays',
        title: 'One rectangle shows × and ÷ together',
        summary:
          '3 rows of 4 tiles equals 12. Reading that exact same rectangle backward splits 12 tiles into 3 equal rows of 4.',
        formula: '3 \\times 4 = 12 \\iff 12 \\div 3 = 4',
        preset2D: { mode: 0, rows: 3, cols: 4 },
      },
      {
        id: 'rounding',
        title: 'Rounding snaps to the closer landmark',
        summary:
          'Slide across the midpoint (5 or 50) to see why rounding is simply picking the nearest friendly ten or hundred before estimating.',
        formula: '67 \\approx 70, \\quad 67 - 24 \\approx 70 - 20 = 50',
        preset2D: { mode: 1, value: 67, place: 10 },
      },
      {
        id: 'letter-grid',
        title: 'Walk across, then climb up',
        summary:
          'Letter-number grids like (C, 2) work just like city maps and chessboards—preparing you directly for (x, y) coordinate planes.',
        formula: '(\\text{Column},\\; \\text{Row}) = (C,\\; 2)',
        preset2D: { mode: 2 },
      },
    ],
  },
  'number-sense': {
    labId: 'number-sense',
    shortName: 'Number Sense',
    has3D: false,
    default3D: false,
    studioTag: '2D WebGL2',
    walkthrough: [
      {
        id: 'signed',
        title: 'Numbers are positions & moves',
        summary:
          'Think of zero as home base. Adding a positive steps east; subtracting a negative undoes a westward step, sending you east.',
        formula: 'a - (-b) = a + b',
        preset2D: { mode: 3, start: -3, step: 5 },
      },
      {
        id: 'fractions',
        title: 'Multiplying fractions shrinks areas',
        summary:
          'When you take 2/3 of 3/4, you are carving out a smaller rectangle inside the unit square—overlap area is literally the product.',
        formula: '\\frac{a}{b} \\times \\frac{c}{d} = \\frac{ac}{bd}',
        preset2D: { mode: 0, num: 2, den: 3, num2: 3, den2: 4, multiply: 1 },
      },
      {
        id: 'modular',
        title: 'Clock arithmetic weaves symmetry',
        summary:
          'Multiplying numbers around a circle and wrapping by a modulus turns simple multiplication tables into luminous cardioid webs.',
        formula: 'a \\equiv b \\pmod{m}',
        preset2D: { mode: 1, modulus: 48, multiplier: 2 },
      },
      {
        id: 'primes',
        title: 'Primes hide diagonal patterns',
        summary:
          'Spiral the integers outward and highlight primes: despite seeming random, primes cluster along surprising quadratic diagonals.',
        preset2D: { mode: 2 },
      },
    ],
  },
  'balance-scale': {
    labId: 'balance-scale',
    shortName: 'Equation Balance',
    has3D: false,
    default3D: false,
    studioTag: '2D WebGL2',
    walkthrough: [
      {
        id: 'balance',
        title: 'An equation is a live scale',
        summary:
          'The equals sign is a fulcrum, not an answer button. Any weight you remove from the left must leave the right to keep it level.',
        formula: '2x + 3 = 11 \\implies x = 4',
        preset2D: { mode: 0, a: 2, b: 3, c: 0, d: 11 },
      },
      {
        id: 'both-sides',
        title: 'Variables on both pans',
        summary:
          'When x sits on both sides, lift whole x-blocks off both pans together until every unknown lives on one side alone.',
        formula: '3x + 2 = x + 10 \\implies 2x = 8',
        preset2D: { mode: 0, a: 3, b: 2, c: 1, d: 10 },
      },
      {
        id: 'logs',
        title: 'Exponents & logs mirror each other',
        summary:
          'Flip across the diagonal line y = x and exponential growth becomes its exact inverse—the logarithm asking “what power?”.',
        formula: 'b^x = y \\iff \\log_b(y) = x',
        preset2D: { mode: 1, base: 2 },
      },
    ],
  },
  'algebra-field': {
    labId: 'algebra-field',
    shortName: 'Functions & Curves',
    has3D: false,
    default3D: false,
    studioTag: '2D WebGL2',
    walkthrough: [
      {
        id: 'line',
        title: 'Slope tilts, intercept lifts',
        summary:
          'Every linear rule y = mx + b is a straight ramp: m controls how steeply you climb per step, and b slides the whole ramp up or down.',
        formula: 'y = mx + b',
        preset2D: { mode: 0, m: 1.5, b: -1 },
      },
      {
        id: 'parabola',
        title: 'Where parabolas cross zero',
        summary:
          'Drag the constant c up and down: when the vertex lifts above the x-axis, real roots vanish because the curve never touches y = 0.',
        formula: 'y = ax^2 + bx + c',
        preset2D: { mode: 1, a: 1, h: 1, k: -2 },
      },
      {
        id: 'systems',
        title: 'Simultaneous equations are crossings',
        summary:
          'Solving two equations at once simply asks: at which single point (x, y) do both geometric paths physically intersect?',
        preset2D: { mode: 2 },
      },
    ],
  },
  'geometry-sdf': {
    labId: 'geometry-sdf',
    shortName: 'Geometry',
    has3D: true,
    default3D: true,
    studioTag: '3D Three.js',
    walkthrough: [
      {
        id: 'ellipse',
        title: 'Tilting a slice creates an ellipse',
        summary:
          'Slice a 3D cone flat (0°) for a circle, then tilt the laser plane gently—the closed loop stretches into the exact orbit of planets.',
        formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1',
        preset3D: 'ellipse',
      },
      {
        id: 'parabola',
        title: 'Match the cone slope for a parabola',
        summary:
          'Tilt the plane to exactly 45°—parallel to the cone’s wall. One end can never close, carving out an infinite parabolic mirror.',
        formula: 'y = ax^2',
        preset3D: 'parabola',
      },
      {
        id: 'hyperbola',
        title: 'Steeper than 45° cuts both cones',
        summary:
          'Go steeper than the cone itself and the plane pierces both the upper and lower nappes, creating the two twin branches of a hyperbola.',
        formula: '\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1',
        preset3D: 'hyperbola',
      },
      {
        id: 'pythagoras3d',
        title: 'Pythagoras in 3D space',
        summary:
          'Distance across a 3D room is just Pythagoras twice: first across the floor, then straight up the wall to the opposite corner.',
        formula: 'd = \\sqrt{a^2 + b^2 + c^2}',
        preset3D: 'pythagoras3d',
      },
    ],
  },
  'trig-wave': {
    labId: 'trig-wave',
    shortName: 'Waves & Helix',
    has3D: true,
    default3D: true,
    studioTag: '3D Three.js',
    walkthrough: [
      {
        id: 'helix',
        title: 'One 3D helix unifies all of trig',
        summary:
          'Spin a point around a circle while gliding forward in time. That single corkscrew e^(iωt) casts both sine and cosine as shadows.',
        formula: 'e^{i\\omega t} = \\cos(\\omega t) + i\\sin(\\omega t)',
        preset3D: 'helix',
      },
      {
        id: 'circle',
        title: 'Head-on: the pure Unit Circle',
        summary:
          'Look straight down the time axis and the corkscrew collapses into a spinning radius arm—pure rotation on the plane.',
        formula: '\\cos^2\\theta + \\sin^2\\theta = 1',
        preset3D: 'circle',
      },
      {
        id: 'sine',
        title: 'Side shadow: the Sine wave',
        summary:
          'Rotate to the side wall and only vertical height remains visible. Sine is literally the up-and-down shadow of circular motion.',
        formula: 'y(t) = A\\sin(\\omega t + \\phi)',
        preset3D: 'sine',
      },
      {
        id: 'cosine',
        title: 'Floor shadow: the Cosine wave',
        summary:
          'Look straight down from above: the horizontal shadow is Cosine—the exact same wave as Sine, just a quarter-turn ahead.',
        formula: 'x(t) = A\\cos(\\omega t + \\phi)',
        preset3D: 'cosine',
      },
    ],
  },
  'linear-warp': {
    labId: 'linear-warp',
    shortName: 'Linear Algebra',
    has3D: true,
    default3D: true,
    studioTag: '3D Three.js',
    walkthrough: [
      {
        id: 'shear',
        title: 'Shear tilts space, preserves volume',
        summary:
          'Slide the top of the unit cube sideways: every face turns into a parallelogram, yet base × height—and the determinant—stays exactly 1.',
        formula: '\\det(A) = 1.00',
        preset3D: 'shear',
      },
      {
        id: 'stretch',
        title: 'Eigenvectors refuse to turn',
        summary:
          'Under anisotropic scaling, points along the x, y, and z axes only stretch or shrink without rotating off their own lines.',
        formula: 'A\\mathbf{v} = \\lambda\\mathbf{v}',
        preset3D: 'stretch',
      },
      {
        id: 'flatten',
        title: 'det = 0 squashes 3D into a flat plane',
        summary:
          'When all three basis vectors land in the same plane, the unit cube has zero volume. Information is lost and A has no inverse.',
        formula: '\\det(A) = 0',
        preset3D: 'flatten',
      },
      {
        id: 'mirror',
        title: 'Negative determinant turns space inside-out',
        summary:
          'Reflecting î across zero swaps left-handedness into right-handedness—space flips like turning a glove inside out.',
        formula: '\\det(A) < 0',
        preset3D: 'mirror',
      },
    ],
  },
  'calculus-zoom': {
    labId: 'calculus-zoom',
    shortName: 'Calculus',
    has3D: true,
    default3D: true,
    studioTag: '3D Three.js',
    walkthrough: [
      {
        id: 'gradient',
        title: 'The tangent plane & steepest uphill',
        summary:
          'Just as a 2D curve flattens into a tangent line up close, a 3D surface flattens into a tangent plane. The gradient ∇f points straight uphill.',
        formula: '\\nabla f = \\left(\\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y}\\right)',
        preset3D: 'gradient',
      },
      {
        id: 'saddle',
        title: 'Flat slope doesn’t always mean peak',
        summary:
          'Right at the origin of a saddle, the tangent plane is perfectly horizontal (∇f = 0), yet one direction curves up while the other drops away.',
        formula: 'z = x^2 - y^2',
        preset3D: 'saddle',
      },
      {
        id: 'riemann',
        title: 'Volume as a sum of tiny pillars',
        summary:
          'Integration slices curved 3D volume into rectangular towers. Raise N × N and watch jagged blocks converge smoothly to the exact double integral.',
        formula: 'V = \\iint_R f(x, y)\\,dA',
        preset3D: 'riemann',
      },
    ],
  },
  'probability-lab': {
    labId: 'probability-lab',
    shortName: 'Probability',
    has3D: true,
    default3D: true,
    studioTag: '3D Three.js',
    walkthrough: [
      {
        id: 'independent',
        title: 'Zero correlation = symmetric hill',
        summary:
          'When ρ = 0, knowing X tells you nothing about Y. Slide the glass wall X = x₀ and the conditional curve stays centered at 0.',
        formula: '\\rho = 0 \\implies E[Y \\mid X] = 0',
        preset3D: 'independent',
      },
      {
        id: 'correlated',
        title: 'Positive correlation tilts the ridge',
        summary:
          'With ρ = +0.8, the bell mountain stretches along the diagonal. Observing a larger X pulls the conditional distribution of Y upward and makes it sharper.',
        formula: 'E[Y \\mid X=x_0] = \\rho\\, x_0',
        preset3D: 'correlated',
      },
      {
        id: 'negative',
        title: 'Negative correlation slopes the opposite way',
        summary:
          'When ρ = −0.75, high values of X make lower values of Y far more likely—watch the glowing blue slice drop as x₀ moves right.',
        formula: '\\sigma_{Y\\mid X} = \\sigma\\sqrt{1-\\rho^2}',
        preset3D: 'negative',
      },
    ],
  },
};
