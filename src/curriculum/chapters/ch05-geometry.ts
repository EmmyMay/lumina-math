import type { TierDefinition } from '../../types/math';

export const CH05_GEOMETRY: TierDefinition = {
  id: 'tier-3',
  index: 4,
  title: 'Geometry',
  subtitle: 'Chapter 5 · Space, Distance & Shape',
  tagline: 'Angles, distance, circles, and scaling in space.',
  accent: '#34d399',
  labId: 'geometry-sdf',
  labTitle: 'Geometry & Distance Lab',
  whyItChangesLife:
    'Spatial reasoning powers architecture, UI layout, 3D graphics, navigation, carpentry, and physical intuition — helping you estimate distances, areas, and scaling effects at a glance.',
  skills: [
    {
      id: 't3-angles',
      tierId: 'tier-3',
      order: 13,
      title: 'Angles, Symmetry & Parallel Lines',
      shortDesc: 'Trace how turns add up across straight lines, triangles, and parallel tracks.',
      labId: 'geometry-sdf',
      labPreset: { mode: 1, radius: 1, angle: 0.96 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Tilt the intersecting line across two parallel rails and notice how only TWO angle values ever appear across all $8$ corners.',
          hint: 'Every corner is either $\\theta$ or its supplement $180^\\circ - \\theta$!',
        },
        {
          id: 2,
          prompt: 'Deform the triangle corners wildly and watch the sum of its three interior angles.',
          hint: 'Walk around the outside of any triangle and you make one full $360^\\circ$ spin — which forces the inside angles to always sum to $180^\\circ$.',
        },
        {
          id: 3,
          prompt: 'Set two rays to form a right angle ($90^\\circ$) and split it into complementary angles.',
          hint: 'Complementary angles complete a crisp corner ($90^\\circ$); supplementary angles complete a straight line ($180^\\circ$).',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Geometry textbooks often dump twenty Latin-sounding angle names (alternate interior, corresponding, vertical) in one chapter, making simple visual facts feel like a vocabulary exam.',
        intuition:
          'An angle is simply an amount of turning. Half a full turn is a straight line ($180^\\circ$), and a quarter turn is a square corner ($90^\\circ$). When a single straight road cuts across two parallel train tracks, the crossing looks identical at both tracks — so all the acute corners match each other, all the obtuse corners match each other, and any acute + obtuse pair forms a straight line ($180^\\circ$).',
        realWorld:
          'Billiards bank shots, roof truss engineering, sunlight shadows and solar panel tilt, and mirror reflections in optics.',
        commonTrap:
          'Mixing up complementary ($90^\\circ$) and supplementary ($180^\\circ$). Memory hook: **C** comes before **S** in the alphabet, and **$90$** comes before **$180$**!',
        keyIdeaLatex: '\\alpha + \\beta + \\gamma = 180^\\circ \\qquad \\text{Exterior turn sum} = 360^\\circ',
        keyIdeaCaption: 'Angles measure turning — parallel crossings clone angles, and triangles always hold half a full turn.',
      },
    },
    {
      id: 't3-pythagoras',
      tierId: 'tier-3',
      order: 14,
      title: 'Pythagorean Theorem & Distance',
      shortDesc: 'Measure straight-line distance in any coordinate grid using right triangles.',
      labId: 'geometry-sdf',
      labPreset: { mode: 0, a: 3, b: 4, contours: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Set the legs to $3$ and $4$ and watch the glowing squares on the legs combine into the exact area of the hypotenuse square ($9 + 16 = 25$).',
          hint: 'The theorem is literally an area equation about three squares glued to a right triangle!',
        },
        {
          id: 2,
          prompt: 'Try another classic integer triple: set the legs to $5$ and $12$ and check the diagonal.',
          hint: '$5^2 + 12^2 = 25 + 144 = 169 = 13^2$.',
        },
        {
          id: 3,
          prompt: 'Drag the angle slightly away from $90^\\circ$ and observe how $a^2 + b^2$ stops matching $c^2$.',
          hint: 'Pythagoras is a special privilege of right angles — it is the bridge between grid coordinates and true Euclidean distance.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Everyone has heard "$a^2 + b^2 = c^2$," yet almost nobody is shown why SQUARES show up when we are only measuring lengths.',
        intuition:
          'Build an actual square on each side of a right triangle. If you tilt and rearrange four copies of the triangle inside a big box, the empty area left over is $a^2 + b^2$ in one arrangement and $c^2$ in the other! Because coordinates $(x, y)$ are built from perpendicular horizontal and vertical steps, the coordinate distance formula is just Pythagoras wearing a coordinate suit.',
        realWorld:
          'GPS "as the crow flies" distance, collision detection in video games (checking if two circles overlap), framing square walls in carpentry ($3$-$4$-$5$ rule), and measuring vector similarity in AI.',
        commonTrap:
          'Plugging the hypotenuse into $a$ or $b$ instead of $c$, or forgetting to take the final square root at the end (writing $c = 25$ instead of $c = 5$).',
        keyIdeaLatex: 'a^2 + b^2 = c^2 \\qquad d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}',
        keyIdeaCaption: 'Straight-line distance combines horizontal and vertical steps through a right triangle.',
      },
    },
    {
      id: 't3-circles',
      tierId: 'tier-3',
      order: 15,
      title: 'Circles, $\\pi$ & Radians',
      shortDesc: 'Measure circular arcs with $\\pi$ and natural radian angles.',
      labId: 'geometry-sdf',
      labPreset: { mode: 1, radius: 1, angle: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Scale the circle radius up and down and watch the ratio $\\text{Circumference} / \\text{Diameter}$ stay frozen at $\\pi \\approx 3.14159$.',
          hint: 'Every circle in the universe is just a zoomed copy of every other circle, so that ratio never budges.',
        },
        {
          id: 2,
          prompt: 'Unroll exactly one radius of string along the curved rim. Notice the angle it sweeps — that is $1$ radian (about $57.3^\\circ$)!',
          hint: 'Since the whole rim is $2\\pi$ radii long, a full circle is $2\\pi$ radians and a half-turn is $\\pi$ radians.',
        },
        {
          id: 3,
          prompt: 'Double the radius from $2$ to $4$ and watch the area jump by a factor of $4$, not $2$.',
          hint: 'Because area depends on $r^2$, doubling a pizza diameter gives you FOUR times as much pizza!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Radians feel like someone broke perfectly fine degrees ($360^\\circ$) by replacing them with weird fractions of $\\pi$ like $\\frac{\\pi}{3}$.',
        intuition:
          '$360$ was chosen by ancient astronomers because it divides nicely and is close to days in a year — it is a human convention. A radian is nature\'s own angle unit: take the radius of your circle, bend it onto the rim, and the angle it covers is $1$ radian. Now arc length is effortlessly $s = r\\theta$, and later in calculus, sine and cosine derivatives stay razor-clean without ugly conversion factors!',
        realWorld:
          'Comparing pizza value (a $16$-inch pizza has nearly twice the area of a $12$-inch pizza!), spinning wheels and RPM to road speed, planetary orbits, and every physics or shader engine.',
        commonTrap:
          'Confusing radius $r$ with diameter $d = 2r$, or mixing up circumference ($2\\pi r$, a 1D length) with area ($\\pi r^2$, a 2D surface).',
        keyIdeaLatex: 'C = 2\\pi r, \\quad A = \\pi r^2, \\quad \\pi\\text{ rad} = 180^\\circ, \\quad s = r\\theta',
        keyIdeaCaption: 'One radian wraps one radius along the rim, making half a circle equal to $\\pi$ radians.',
      },
    },
    {
      id: 't3-area-vol',
      tierId: 'tier-3',
      order: 16,
      title: 'Area, Scaling & Volume',
      shortDesc: 'See why area scales by $k^2$ and volume scales by $k^3$.',
      labId: 'geometry-sdf',
      labPreset: { mode: 0, a: 4, b: 3, contours: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Scale a 2D shape by $k = 2$, then $k = 3$. Watch the shaded area multiply by $4$, then $9$.',
          hint: 'Scaling stretches BOTH width and height by $k$, so area scales by $k \\times k = k^2$.',
        },
        {
          id: 2,
          prompt: 'Switch to 3D scaling and double a cube\'s edge from $1$ to $2$. Count how many unit cubes fit inside!',
          hint: 'Length, width, and height all double, giving $2 \\times 2 \\times 2 = 8$ times the volume.',
        },
        {
          id: 3,
          prompt: 'Shear a parallelogram horizontally without changing its base or height. Notice its area never changes.',
          hint: 'Like a tilted stack of playing cards (Cavalieri\'s principle), sliding slices sideways preserves area and volume.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Formula sheets list twenty separate equations for triangles, trapezoids, prisms, cylinders, and cones as if they were unrelated facts to cram before a test.',
        intuition:
          'Almost every formula flows from two big ideas. First, any uniform prism or cylinder is just a 2D floor extruded upward: $\\text{Volume} = (\\text{Base Area}) \\times \\text{Height}$ — and tapering to a point (pyramid or cone) takes exactly $\\frac{1}{3}$ of that box! Second, the Square-Cube Law: if you scale any object by $k$, lengths grow by $k$, surfaces grow by $k^2$, and volumes grow by $k^3$.',
        realWorld:
          'Why ants can carry $20$ times their body weight while elephants need thick pillar legs, why small cups of coffee cool faster than big thermoses, and estimating paint vs. concrete needed for home projects.',
        commonTrap:
          'Assuming that doubling all dimensions doubles the volume or weight. In reality, doubling every side multiplies volume by $2^3 = 8$!',
        keyIdeaLatex: 'L\' = kL, \\quad A\' = k^2 A, \\quad V\' = k^3 V, \\quad V_{\\text{cone}} = \\frac{1}{3}\\pi r^2 h',
        keyIdeaCaption: 'Scaling by $k$ multiplies lengths by $k$, areas by $k^2$, and volumes by $k^3$.',
      },
    },
  ],
};
