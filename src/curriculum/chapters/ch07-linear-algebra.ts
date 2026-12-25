import type { TierDefinition } from '../../types/math';

export const CH07_LINEAR_ALGEBRA: TierDefinition = {
  id: 'tier-5',
  index: 6,
  title: 'Linear Algebra',
  subtitle: 'Chapter 7 · Vectors & Transformations',
  tagline: 'Vectors, dot products, matrices, and eigenvalues.',
  accent: '#22d3ee',
  labId: 'linear-warp',
  labTitle: 'Matrix Transform Lab',
  whyItChangesLife:
    'Linear algebra is the hidden backbone of modern AI, neural networks, 3D video games, quantum mechanics, computer vision, and data science. Seeing matrices geometrically gives you instant x-ray vision into all of them.',
  skills: [
    {
      id: 't5-vectors',
      tierId: 'tier-5',
      order: 21,
      title: 'Vectors & Linear Combinations',
      shortDesc: 'Add directional arrows tip-to-tail and scale them across the plane.',
      labId: 'linear-warp',
      labPreset: { a: 3, b: 1, c: 1, d: 2 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Add two vectors tip-to-tail and notice you reach the exact same destination regardless of which arrow you walk first.',
          hint: '$\\vec{v} + \\vec{w} = \\vec{w} + \\vec{v}$ forms a glowing parallelogram!',
        },
        {
          id: 2,
          prompt: 'Scale a vector by $-1$ and by $0.5$ to see how scalar multiplication stretches, shrinks, or reverses an arrow.',
          hint: 'The word "scalar" literally comes from "scaling" an arrow along its own line.',
        },
        {
          id: 3,
          prompt: 'Aim two basis vectors to lie on the same line (parallel). Notice what happens to all points you can reach!',
          hint: 'When two arrows point along the same line, their combinations collapse from a full 2D plane down to a 1D line.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Physicists call a vector "an arrow with magnitude and direction," programmers call it "a list of numbers," and mathematicians call it "anything you can add and scale." Hearing three definitions at once is confusing!',
        intuition:
          'All three views are the exact same creature! Picture an arrow starting at the origin: its coordinates $(v_x, v_y)$ simply tell you how far right and up the arrowhead lands. Adding vectors walks one arrow after the other (add components separately). Scaling a vector by $c$ multiplies every component by $c$, stretching the arrow cleanly without changing its line.',
        realWorld:
          'Wind + airplane velocity in navigation, forces acting on a bridge, RGB color blending, and word/image embeddings in large language models.',
        commonTrap:
          'Adding the lengths of two vectors instead of their components! Walking $3$ steps east then $4$ steps north puts you $5$ steps from home — not $7$.',
        keyIdeaLatex: '\\vec{u} + \\vec{v} = \\begin{bmatrix} u_x + v_x \\\\ u_y + v_y \\end{bmatrix}, \\qquad \\|\\vec{v}\\| = \\sqrt{v_x^2 + v_y^2}',
        keyIdeaCaption: 'Vectors add component-by-component (tip-to-tail) and measure length via Pythagoras.',
      },
    },
    {
      id: 't5-dot-product',
      tierId: 'tier-5',
      order: 22,
      title: 'Dot Product & Projections',
      shortDesc: 'Measure how closely two vectors align using a single scalar product.',
      labId: 'linear-warp',
      labPreset: { a: 3, b: 1, c: 1, d: 3 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Rotate one vector until the dot product hits exactly $0$. Look at the angle between the two glowing arrows!',
          hint: 'Zero dot product is the universal detector for perpendicularity ($90^\\circ$) in ANY dimension!',
        },
        {
          id: 2,
          prompt: 'Point the two arrows roughly opposite each other and watch the dot product turn negative.',
          hint: 'Positive means "same general direction," zero means "perpendicular," negative means "working against each other."',
        },
        {
          id: 3,
          prompt: 'Line up both arrows in the same direction and verify that $\\vec{u} \\cdot \\vec{v}$ equals $\\|\\vec{u}\\| \\cdot \\|\\vec{v}\\|$.',
          hint: 'When $\\theta = 0^\\circ$, $\\cos(0^\\circ) = 1$, so alignment is at $100\\%$ maximum.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Multiplying matching entries and adding them up ($u_x v_x + u_y v_y$) looks like an arbitrary arithmetic recipe — why would that simple sum know anything about angles?',
        intuition:
          'Drop a shadow from vector $\\vec{u}$ straight onto vector $\\vec{v}$ and multiply the shadow\'s length by the length of $\\vec{v}$. That geometric "alignment score" turns out to equal $u_x v_x + u_y v_y$! If the arrows align, the score is big and positive; if they meet at a right angle, the shadow shrinks to a point ($0$); if they oppose each other, the score goes negative.',
        realWorld:
          '3D lighting shaders (how brightly a surface catches sunlight depends on the dot product of surface normal and light direction!), cosine similarity in AI search engines, and mechanical work ($W = \\vec{F} \\cdot \\vec{d}$).',
        commonTrap:
          'Expecting the dot product to return a vector. Remember: two vectors go IN, and one single SCALAR number (their alignment score) comes OUT!',
        keyIdeaLatex: '\\vec{u} \\cdot \\vec{v} = u_x v_x + u_y v_y = \\|\\vec{u}\\|\\|\\vec{v}\\|\\cos\\theta',
        keyIdeaCaption: 'The dot product bridges simple coordinate multiplication with geometric angle and shadow length.',
      },
    },
    {
      id: 't5-matrices',
      tierId: 'tier-5',
      order: 23,
      title: '2×2 Matrix Transformations',
      shortDesc: 'Read any matrix by seeing where it moves the two unit basis vectors.',
      labId: 'linear-warp',
      labPreset: { a: 1, b: 1, c: 0, d: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Build a horizontal shear matrix $\\begin{bmatrix}1 & 1 \\\\ 0 & 1\\end{bmatrix}$ and watch the entire coordinate grid lean smoothly.',
          hint: 'Column 1 stays $(1, 0)$ while Column 2 tilts to $(1, 1)$ — every grid line stays straight and parallel!',
        },
        {
          id: 2,
          prompt: 'Create a $90^\\circ$ counterclockwise rotation by sending $\\hat{i} \\to (0, 1)$ and $\\hat{j} \\to (-1, 0)$.',
          hint: 'Just write those two destination vectors as the two columns of your matrix!',
        },
        {
          id: 3,
          prompt: 'Reflect space across the $y$-axis by flipping Column 1 to $(-1, 0)$ while keeping Column 2 at $(0, 1)$.',
          hint: 'Notice how the grid flips inside-out like turning a page over!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Matrix multiplication is usually taught as a finger-dance ("across the row, down the column") with zero explanation of why anyone invented it.',
        intuition:
          'Here is the single biggest aha moment in linear algebra: a $2 \\times 2$ matrix is simply a record of where the two unit grid arrows $\\hat{i} = (1, 0)$ and $\\hat{j} = (0, 1)$ land after you warp space! Column 1 is the new $\\hat{i}$; Column 2 is the new $\\hat{j}$. Every other point $(x, y)$ just rides along as $x(\\text{Col } 1) + y(\\text{Col } 2)$!',
        realWorld:
          'Every single frame of a 3D video game or movie, image rotation and CSS `transform: matrix(...)`, robotics kinematics, and every linear layer inside a neural network.',
        commonTrap:
          'Assuming $AB = BA$! Try rotating $90^\\circ$ and then shearing vs. shearing first and then rotating — order matters when applying transformations!',
        keyIdeaLatex: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\begin{bmatrix} x \\\\ y \\end{bmatrix} = x\\begin{bmatrix} a \\\\ c \\end{bmatrix} + y\\begin{bmatrix} b \\\\ d \\end{bmatrix}',
        keyIdeaCaption: 'A matrix moves a vector by blending its two columns using $x$ and $y$ as weights.',
      },
    },
    {
      id: 't5-det-eigen',
      tierId: 'tier-5',
      order: 24,
      title: 'Determinants & Eigenvectors',
      shortDesc: 'Measure area scaling with determinants and find invariant directions.',
      labId: 'linear-warp',
      labPreset: { a: 2, b: 1, c: 0, d: 3 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Stretch the grid and watch the glowing unit square\'s area match $ad - bc$ to the decimal.',
          hint: 'That is literally what the determinant IS: how much a matrix scales every area in the plane!',
        },
        {
          id: 2,
          prompt: 'Drag the two columns until they lie on top of each other so the area collapses to $0$.',
          hint: 'When $\\det(A) = 0$, 2D space gets squished flat onto a line — so you can never un-squish (invert) it.',
        },
        {
          id: 3,
          prompt: 'Spot the special arrows that ONLY stretch or shrink during the warp without ever spinning off their line.',
          hint: 'Those calm, un-rotated directions are the eigenvectors, and their stretch factors are the eigenvalues!',
        },
      ],
      story: {
        whyItFeelsWeird:
          '"Determinant" and "eigenvector" sound like the scariest boss monsters in college math, yet both have drop-dead gorgeous visual meanings.',
        intuition:
          'First, the determinant $\\det(A) = ad - bc$ is simply the area multiplier of the transformation: if $\\det = 3$, every shape triples in area; if $\\det < 0$, space flips like a mirror; if $\\det = 0$, space flattens completely and loses a dimension. Second, while a matrix spins almost every arrow off its span, eigenvectors are the stubborn VIP directions that stay on their own line — merely getting stretched by their eigenvalue $\\lambda$.',
        realWorld:
          'Google\'s original PageRank algorithm (finding the top eigenvector of the web!), Principal Component Analysis (PCA) in data science, bridge vibration modes, and quantum energy levels.',
        commonTrap:
          'Computing $ac - bd$ instead of $ad - bc$ (multiply the main diagonal minus the off-diagonal), or forgetting that $\\det = 0$ means "no inverse exists."',
        keyIdeaLatex: '\\det\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} = ad - bc \\qquad A\\vec{v} = \\lambda\\vec{v}',
        keyIdeaCaption: 'Determinants measure area scaling; eigenvectors are the special directions that only stretch by $\\lambda$.',
      },
    },
  ],
};
