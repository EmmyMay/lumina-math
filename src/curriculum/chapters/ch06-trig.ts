import type { TierDefinition } from '../../types/math';

export const CH06_TRIG: TierDefinition = {
  id: 'tier-4',
  index: 5,
  title: 'Trigonometry',
  subtitle: 'Chapter 6 · Rotation & Waves',
  tagline: 'The unit circle, right triangles, waves, and polar curves.',
  accent: '#fb7185',
  labId: 'trig-wave',
  labTitle: 'Unit Circle & Wave Lab',
  whyItChangesLife:
    'Sound, Wi-Fi signals, AC electricity, seasons, music synthesis, computer graphics lighting, and medical MRI scans are all built from spinning circles and waves.',
  skills: [
    {
      id: 't4-unit-circle',
      tierId: 'tier-4',
      order: 17,
      title: 'The Unit Circle',
      shortDesc: 'Track cosine as horizontal position and sine as vertical height on a circle.',
      labId: 'trig-wave',
      labPreset: { mode: 0, theta: 0.5236 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Spin the glowing beacon to $0^\\circ, 90^\\circ, 180^\\circ, 270^\\circ$ and watch $(\\cos\\theta, \\sin\\theta)$ hit the four compass points.',
          hint: 'At $0^\\circ$ you are at $(1, 0)$; at $90^\\circ$ you are at $(0, 1)$; at $180^\\circ$ you are at $(-1, 0)$.',
        },
        {
          id: 2,
          prompt: 'Stop at $30^\\circ$, $45^\\circ$, and $60^\\circ$ and watch how the sine and cosine lengths trade places between $30^\\circ$ and $60^\\circ$.',
          hint: '$\\sin(30^\\circ) = \\frac{1}{2}$ and $\\cos(60^\\circ) = \\frac{1}{2}$ — complementary angles swap shadows!',
        },
        {
          id: 3,
          prompt: 'Rotate into the second and third quadrants and notice which shadow turns negative.',
          hint: 'Left of the $y$-axis means $\\cos\\theta < 0$; below the $x$-axis means $\\sin\\theta < 0$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Most learners meet sine and cosine as cryptic acronyms ("SOH-CAH-TOA") tied only to tiny right triangles, so negative values like $\\cos(120^\\circ) = -0.5$ seem impossible.',
        intuition:
          'Picture a Ferris wheel of radius $1$ centered at $(0, 0)$. You board on the far right at $(1, 0)$ and ride counterclockwise through an angle $\\theta$. At every instant, $\\cos\\theta$ is simply your horizontal shadow ($x$-coordinate) and $\\sin\\theta$ is your height above the axle ($y$-coordinate). Because the wheel goes left and below the center, negative values become completely natural!',
        realWorld:
          'Rotating 3D characters in games, robotic arm joint positions, tracking sunrise/sunset hours through the year, and circular radar sweeps.',
        commonTrap:
          'Swapping sine and cosine! Easy memory hook: in alphabetical order, **$c$** comes before **$s$**, just like **$x$** comes before **$y$**, so $(\\cos\\theta, \\sin\\theta) = (x, y)$.',
        keyIdeaLatex: '(x, y) = (\\cos\\theta, \\sin\\theta) \\qquad \\cos^2\\theta + \\sin^2\\theta = 1',
        keyIdeaCaption: 'Every point on the unit circle has coordinates $(\\cos\\theta, \\sin\\theta)$.',
      },
    },
    {
      id: 't4-right-trig',
      tierId: 'tier-4',
      order: 18,
      title: 'Right-Triangle Trigonometry',
      shortDesc: 'Scale the unit circle to any right triangle and read tangent as slope.',
      labId: 'trig-wave',
      labPreset: { mode: 0, theta: 0.7854, amp: 1 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Set the angle to $45^\\circ$ and notice why $\\tan(45^\\circ) = 1$ no matter how big the hypotenuse gets.',
          hint: 'At $45^\\circ$, rise and run are equal, so the slope $\\text{opposite} / \\text{adjacent}$ is always $1$.',
        },
        {
          id: 2,
          prompt: 'Approach $90^\\circ$ slowly and watch the tangent value soar toward infinity.',
          hint: 'Since $\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$, dividing by $\\cos(90^\\circ) = 0$ is a vertical line with undefined slope!',
        },
        {
          id: 3,
          prompt: 'Keep the angle at $30^\\circ$ and double the hypotenuse. Watch the opposite side always stay exactly half the hypotenuse.',
          hint: 'Trig ratios depend ONLY on the angle because similar triangles scale all sides together.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Opposite, adjacent, and hypotenuse feel easy to mix up as soon as a triangle is rotated sideways on the page.',
        intuition:
          'Any right triangle with hypotenuse $H$ is just the unit circle zoomed by a factor of $H$! So the side across from $\\theta$ is $H\\sin\\theta$ and the side tucked beside $\\theta$ is $H\\cos\\theta$. And what is $\\tan\\theta$? Divide rise ($\\sin\\theta$) by run ($\\cos\\theta$) — tangent is literally the SLOPE of the hypotenuse!',
        realWorld:
          'Measuring the height of a tree or building using only its shadow and sun angle, aviation glide paths, bridge cable tension, and surveying land.',
        commonTrap:
          'Picking the wrong "opposite" side when the reference angle switches corners — always point an arrow straight across the triangle from the angle you are standing at.',
        keyIdeaLatex: '\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}}, \\quad \\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}}, \\quad \\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta} = \\frac{\\text{opp}}{\\text{adj}}',
        keyIdeaCaption: 'Right-triangle trig scales the unit circle; tangent is simply the slope of the angle.',
      },
    },
    {
      id: 't4-waves',
      tierId: 'tier-4',
      order: 19,
      title: 'Amplitude, Frequency & Phase',
      shortDesc: 'Shape sine and cosine waves by height, speed, and horizontal shift.',
      labId: 'trig-wave',
      labPreset: { mode: 1, amp: 1.5, freq: 2, phase: 0 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Boost the amplitude $A$ from $1$ to $2.5$ and watch the wave grow taller without changing how fast it wiggles.',
          hint: 'Amplitude controls loudness or wave height — peaks reach $+A$ and troughs dip to $-A$.',
        },
        {
          id: 2,
          prompt: 'Double the angular frequency $\\omega$ from $1$ to $2$ and measure how the period shrinks in half.',
          hint: 'Spinning twice as fast completes a full wave cycle in half the time: $T = \\frac{2\\pi}{\\omega}$.',
        },
        {
          id: 3,
          prompt: 'Slide the phase shift $\\phi$ to $\\pi/2$ and watch a sine wave transform cleanly into a cosine wave!',
          hint: 'Cosine is literally just a sine wave that got a quarter-turn head start.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'An expression like $y = 3\\sin(2x - \\pi/4) + 1$ looks packed with knobs, and it is easy to forget which number stretches the wave horizontally vs. vertically.',
        intuition:
          'Imagine dipping a paintbrush into the Ferris wheel cabin and pulling a long scroll of paper underneath as the wheel spins. The wave you paint is $y = A\\sin(\\omega x + \\phi) + D$. Wheel size is amplitude $A$; spin speed is frequency $\\omega$; starting seat on the wheel is phase $\\phi$; and wheel axle height is midline $D$.',
        realWorld:
          'Audio synthesis and musical chords (higher frequency = higher pitch, higher amplitude = louder volume), noise-canceling headphones (adding a wave shifted by $\\pi$ cancels sound to silence!), and ocean tides.',
        commonTrap:
          'Thinking a bigger $\\omega$ makes the period LONGER. Actually, higher frequency means faster wiggles, so each wave cycle takes LESS time: $T = \\frac{2\\pi}{\\omega}$.',
        keyIdeaLatex: 'y = A\\sin(\\omega x + \\phi) + D \\qquad \\text{Period } T = \\frac{2\\pi}{|\\omega|}',
        keyIdeaCaption: 'Four intuitive knobs — height ($A$), speed ($\\omega$), head start ($\\phi$), and baseline ($D$) — sculpt every pure wave.',
      },
    },
    {
      id: 't4-identities',
      tierId: 'tier-4',
      order: 20,
      title: 'Core Identities & Polar Coordinates',
      shortDesc: 'Use Pythagoras on the circle to simplify waves and navigate by radius and angle.',
      labId: 'trig-wave',
      labPreset: { mode: 2, subMode: 0, freq: 3, phase: 0 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Move around the unit circle and watch $\\cos^2\\theta + \\sin^2\\theta$ stay locked at $1.000$ at every single angle.',
          hint: 'It is just Pythagoras ($x^2 + y^2 = r^2$) with radius $r = 1$!',
        },
        {
          id: 2,
          prompt: 'Switch to polar coordinates $(r, \\theta)$ and land on the Cartesian point $(0, 5)$, then on $(-3, 0)$.',
          hint: 'Distance from origin gives $r = \\sqrt{x^2 + y^2}$, and compass direction gives $\\theta$.',
        },
        {
          id: 3,
          prompt: 'Test the double-angle formula at $\\theta = 30^\\circ$: compare $2\\sin(30^\\circ)\\cos(30^\\circ)$ with $\\sin(60^\\circ)$.',
          hint: 'Both evaluate to $\\frac{\\sqrt{3}}{2}$ — double-angle identities come straight from rotating twice!',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Trig identity sheets can look like a giant wall of unrelated formulas, when almost all of them grow out of just two geometric pictures.',
        intuition:
          'Picture 1: the unit circle has radius $1$, so $\\cos^2\\theta + \\sin^2\\theta = 1$ forever. Picture 2: instead of giving directions as "walk $x$ east, then $y$ north," polar coordinates say "face angle $\\theta$ and walk straight out distance $r$." Converting between them is just $(x, y) = (r\\cos\\theta, r\\sin\\theta)$ — and rotating twice yields the double-angle formulas!',
        realWorld:
          'Radar and sonar screens, robot navigation, complex numbers in electrical engineering, and procedural flower/spiral shaders in computer graphics.',
        commonTrap:
          'Forgetting the negative sign when taking a square root in $\\sin\\theta = \\pm\\sqrt{1 - \\cos^2\\theta}$ — always check which quadrant your angle lives in!',
        keyIdeaLatex: '\\cos^2\\theta + \\sin^2\\theta = 1, \\quad x = r\\cos\\theta, \\quad y = r\\sin\\theta',
        keyIdeaCaption: 'Pythagoras on the circle and polar-to-grid conversion unlock nearly every trig identity.',
      },
    },
    {
      id: 't4-complex-euler',
      tierId: 'tier-4',
      order: 21,
      title: "Complex Numbers & Euler's Rotation",
      shortDesc: 'See $i$ as a $90^\\circ$ quarter-turn, measure complex distance $|a+bi|$, and unlock $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$.',
      labId: 'trig-wave',
      labPreset: { mode: 0, theta: 1.5708, amp: 1, freq: 1, phase: 0 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Spin the unit-circle pointer by $90^\\circ$ four times in a row ($0^\\circ \\to 90^\\circ \\to 180^\\circ \\to 270^\\circ \\to 360^\\circ$) and match each landing spot to $1, i, -1, -i$.',
          hint: 'Multiplying by $i$ rotates $90^\\circ$ counterclockwise — doing it twice turns $1$ into $-1$, which is why $i^2 = -1$!',
        },
        {
          id: 2,
          prompt: 'Stop the pointer at $\\theta = \\pi$ ($180^\\circ$) on the unit circle and read off the point $(-1, 0)$ to see why $e^{i\\pi} = -1$.',
          hint: 'Euler’s formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ lands at $\\cos\\pi + i\\sin\\pi = -1 + 0i$, so $e^{i\\pi} + 1 = 0$!',
        },
        {
          id: 3,
          prompt: 'Place $z = 3 + 4i$ on the 2D plane and compute its distance from the origin $|z| = \\sqrt{3^2 + 4^2}$.',
          hint: 'The modulus $|a + bi|$ is literally the Pythagorean hypotenuse from $(0, 0)$ to $(a, b)$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Calling $i = \\sqrt{-1}$ an "imaginary" number is one of the worst PR names in history — it makes people think complex numbers are fake, when they are actually the cleanest language ever invented for 2D rotations!',
        intuition:
          'On a 1D line, multiplying by $-1$ flips you $180^\\circ$. So what operation done **twice** equals a $180^\\circ$ flip? A $90^\\circ$ quarter-turn off the line into a second dimension! That quarter-turn IS multiplying by $i$. Every complex number $a + bi$ is just a point $(a, b)$ in the 2D plane, its length is $|a+bi| = \\sqrt{a^2+b^2}$, and Euler’s formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ reveals that rotating by angle $\\theta$ is simply multiplying by $e^{i\\theta}$.',
        realWorld:
          'AC electrical circuits and impedance, Wi-Fi/5G signal processing and Fourier transforms, 2D/3D game rotations (complex numbers & quaternions), and quantum probability amplitudes.',
        commonTrap:
          'Computing the modulus $|3 + 4i|$ as $\\sqrt{3^2 + (4i)^2} = \\sqrt{9 - 16}$! The modulus uses the real coordinates $a$ and $b$ directly: $|a + bi| = \\sqrt{a^2 + b^2} = 5$.',
        keyIdeaLatex: 'i^2 = -1, \\quad |a + bi| = \\sqrt{a^2 + b^2}, \\quad e^{i\\theta} = \\cos\\theta + i\\sin\\theta',
        keyIdeaCaption: 'Complex multiplication scales and rotates in 2D, crowned by Euler’s identity $e^{i\\pi} + 1 = 0$.',
      },
    },
  ],
};
