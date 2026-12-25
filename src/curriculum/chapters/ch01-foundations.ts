import type { TierDefinition } from '../../types/math';

export const CH01_FOUNDATIONS: TierDefinition = {
  id: 'tier-foundations',
  index: 0,
  title: 'Arithmetic Foundations',
  subtitle: 'Chapter 1 · Ground-Zero Math Sense',
  tagline: 'Rounding estimation, multiplication arrays, unit fractions, and map grids.',
  accent: '#2dd4bf',
  labId: 'arithmetic-studio',
  labTitle: 'Arithmetic Foundations Lab',
  whyItChangesLife:
    'Quick mental estimation, visual grouping, equal sharing, and reading map coordinates are the everyday bedrock of all mathematics—once these feel physical, everything higher clicks naturally.',
  skills: [
    {
      id: 'tf-place-rounding',
      tierId: 'tier-foundations',
      order: 1,
      title: 'Place Value & Rounding Estimation',
      shortDesc: 'Round numbers cleanly to the nearest ten or hundred and estimate sums and differences fast.',
      labId: 'arithmetic-studio',
      labPreset: { mode: 1, value: 67, place: 10 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Slide a number right past the halfway mark (ending in 5) and watch which ten pulls it closer.',
          hint: 'Open Rounding & Estimation and slide across 44, 45, and 46 to feel the midpoint tipping point.',
        },
        {
          id: 2,
          prompt: 'Switch to Nearest 100 and test a number like 349 versus 350.',
          hint: 'Just like 5 is halfway to 10, 50 is the exact halfway beacon between hundreds.',
        },
        {
          id: 3,
          prompt: 'Estimate a difference in your head by rounding both numbers first, then compare with the exact answer.',
          hint: 'Rounding turns messy numbers like $492 - 208$ into a calm mental $500 - 200 = 300$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'People often memorize "5 or more, raise the score" like a magic chant without seeing why. It feels arbitrary until you look at a number line and see that rounding is literally just asking which clean landmark is physically closer.',
        intuition:
          'Every number sits between two friendly landmarks—like $67$ sitting between $60$ and $70$. Because $67$ is only $3$ steps from $70$ and $7$ steps from $60$, $70$ is much closer. Rounding before you add or subtract lets you sanity-check any calculation in two seconds.',
        realWorld:
          'When you check whether $49$ dollars in your wallet covers three grocery items ($18$, $14$, and $12$ dollars), you never do long column addition in the aisle—you round to $20 + 10 + 10$ to know instantly.',
        commonTrap:
          'Do not round too aggressively in one direction only—round each number to its own nearest ten or hundred before subtracting or comparing.',
        keyIdeaLatex: '67 \\approx 70, \\qquad 482 - 196 \\approx 500 - 200 = 300',
        keyIdeaCaption:
          'Rounding snaps a number to the nearest friendly ten or hundred so sums and differences become effortless to estimate.',
      },
    },
    {
      id: 'tf-mult-arrays',
      tierId: 'tier-foundations',
      order: 2,
      title: 'Multiplication & Division Arrays',
      shortDesc: 'See multiplication and division as two ways of reading the exact same rectangle of rows and columns.',
      labId: 'arithmetic-studio',
      labPreset: { mode: 0, rows: 3, cols: 4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Build a $3 \\times 4$ array and swap the sliders to $4 \\times 3$. Notice the total tile count never changes.',
          hint: 'Rotating a rectangle sideways changes rows into columns, which is why $a \\times b = b \\times a$.',
        },
        {
          id: 2,
          prompt: 'Read the same array backwards as a division sentence: total tiles split evenly into rows.',
          hint: 'A $4 \\times 5$ grid of $20$ tiles instantly gives both $20 \\div 4 = 5$ and $20 \\div 5 = 4$.',
        },
        {
          id: 3,
          prompt: 'Find two different rectangular arrays that both contain exactly $12$ tiles.',
          hint: 'Try $3 \\times 4$ and $2 \\times 6$—each rectangle reveals a factor pair of $12$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Times tables and long division are usually taught as two separate stacks of flashcards to memorize. Without seeing them as one shared picture, division feels completely disconnected from multiplication.',
        intuition:
          'Arrange $12$ tiles into $3$ equal rows of $4$. Looking forward, $3$ rows of $4$ gives $3 \\times 4 = 12$. Looking backward, splitting $12$ tiles into $3$ equal rows puts $12 \\div 3 = 4$ in each row. Multiplication and division are simply two descriptions of one rectangle.',
        realWorld:
          'Seating charts, egg cartons, solar panel arrays, app icon grids, and computer pixel screens all organize items into rows and columns—arrays let you count or share them cleanly without counting one by one.',
        commonTrap:
          'In a division sentence like $12 \\div 3 = 4$, the **total** number of tiles in the whole array always comes first—never put a single row or column first.',
        keyIdeaLatex: 'r \\times c = N \\iff N \\div r = c \\quad \\text{and} \\quad N \\div c = r',
        keyIdeaCaption:
          'Every rectangular array of $r$ rows and $c$ columns ties multiplication and division together into one fact family.',
      },
    },
    {
      id: 'tf-intro-fractions',
      tierId: 'tier-foundations',
      order: 3,
      title: 'Parts of a Whole & Unit Fractions',
      shortDesc: 'Build intuitive fraction sense by splitting shapes into equal shares and shading unit parts.',
      labId: 'arithmetic-studio',
      labPreset: { mode: 0, rows: 2, cols: 4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Split a bar into $4$ equal pieces and notice that each single piece is the unit fraction $\\frac{1}{4}$.',
          hint: 'Count how many equal pieces make the full whole—that count is always the denominator (bottom number).',
        },
        {
          id: 2,
          prompt: 'Compare $\\frac{1}{3}$ and $\\frac{1}{6}$: why does a bigger bottom number mean a smaller slice?',
          hint: 'Sharing one pizza among $6$ friends gives everyone a smaller slice than sharing among $3$ friends.',
        },
        {
          id: 3,
          prompt: 'Build $\\frac{3}{4}$ as three copies of $\\frac{1}{4}$ and see how close it sits to $1$ whole.',
          hint: 'You only need $1$ more quarter ($\\frac{1}{4}$) to complete $\\frac{4}{4} = 1$.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'Fractions break our whole-number reflex: $6$ is bigger than $3$, yet $\\frac{1}{6}$ is smaller than $\\frac{1}{3}$! That feels upside-down until you picture slicing one shared bar.',
        intuition:
          'A fraction is two simple instructions: the bottom number (denominator) tells you how many **equal** pieces the whole was cut into, and the top number (numerator) counts how many of those pieces you have. So $\\frac{3}{4}$ is literally three pieces of size $\\frac{1}{4}$.',
        realWorld:
          'Measuring cups in cooking, quarter-hours on a clock, musical beats (quarter and eighth notes), and splitting a bill or pizza fairly all rely on equal parts of a whole.',
        commonTrap:
          'The pieces MUST be equal in size—cutting a square into $3$ uneven strips does not make thirds.',
        keyIdeaLatex: '\\frac{a}{b} = a \\times \\frac{1}{b}',
        keyIdeaCaption:
          'Every fraction $\\frac{a}{b}$ is just $a$ copies of the equal-sized unit slice $\\frac{1}{b}$.',
      },
    },
    {
      id: 'tf-grids',
      tierId: 'tier-foundations',
      order: 4,
      title: 'Letter-Number Grids & Maps',
      shortDesc: 'Locate landmarks on a letter-number map grid—your first bridge into coordinate geometry.',
      labId: 'arithmetic-studio',
      labPreset: { mode: 2 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Click square $(C, 4)$ on the map grid: go across to column C first, then climb up to row 4.',
          hint: 'Think "walk across the hallway first, then take the elevator up"—column letter first, row number second.',
        },
        {
          id: 2,
          prompt: 'Find how many blocks east and north separate $(A, 1)$ from $(D, 4)$.',
          hint: 'Count column steps from A to D ($3$ east) and row steps from 1 to 4 ($3$ north).',
        },
        {
          id: 3,
          prompt: 'Place two landmarks in the same column (like $(B, 1)$ and $(B, 5)$) and notice they line up vertically.',
          hint: 'Sharing a column letter means identical horizontal position; sharing a row number means identical height.',
        },
      ],
      story: {
        whyItFeelsWeird:
          'It is easy to mix up whether to read across first or up first when looking at a grid. Once you lock in one consistent order (across, then up), every location on any map has a unique address.',
        intuition:
          'A letter-number grid pairs a horizontal column letter (A, B, C, …) with a vertical row number (1, 2, 3, …). Finding $(C, 4)$ means moving right to column C and then climbing up to row 4—the exact same habit you will later use for $(x, y)$ graphs!',
        realWorld:
          'Chessboards (`e4`, `Nf3`), spreadsheets (`B12`), city street maps, stadium seats, and Battleships all use letter-number grids to pinpoint exact squares with zero ambiguity.',
        commonTrap:
          'Always read the horizontal column letter first and the vertical row number second—never swap them.',
        keyIdeaLatex: '(\\text{Column},\\; \\text{Row}) = (C,\\; 4)',
        keyIdeaCaption:
          'A grid address pins down any square in 2D space by stepping across first, then up.',
      },
    },
    {
      id: 'tf-order-ops',
      tierId: 'tier-foundations',
      order: 5,
      title: 'Order of Operations (PEMDAS)',
      shortDesc: 'Read math expressions with shared grammar so grouping, powers, scaling, and adding never collide.',
      labId: 'arithmetic-studio',
      labPreset: { mode: 0, rows: 3, cols: 4 },
      discoveryChallenges: [
        {
          id: 1,
          prompt: 'Compare $2 + 3 \\times 4$ against $(2 + 3) \\times 4$ using rectangular arrays: why does grouping change the total from $14$ to $20$?',
          hint: 'Without parentheses, $3 \\times 4$ builds a $3$-by-$4$ block of $12$ tiles first, then adds $2$ loose tiles.',
        },
        {
          id: 2,
          prompt: 'Evaluate $10 - 2 \\times 3$ and explain why you subtract $6$ from $10$ instead of multiplying $8$ by $3$.',
          hint: 'Multiplication binds tighter than subtraction, just like bundles of items are counted before taking them away.',
        },
        {
          id: 3,
          prompt: 'Trace $(2 + 3)^2 \\div 5$ from the innermost parentheses outward and verify every step lands on a whole number.',
          hint: 'Parentheses first ($5$), then exponent ($25$), then division ($5$).',
        },
      ],
      story: {
        whyItFeelsWeird:
          'We read English strictly left-to-right, so seeing $2 + 3 \\times 4$ and jumping to the middle first feels backwards. Without a shared grammar, two people reading the exact same formula would get completely different answers!',
        intuition:
          'Think of operations by how tightly they bundle quantities together. **Parentheses** are an explicit box saying "finish this package first." **Exponents** build rapid scaling blocks, **multiplication and division** pack equal groups, and **addition and subtraction** simply combine the finished piles left-to-right. That hierarchy (PEMDAS) guarantees every scientist, calculator, and computer reads an expression identically.',
        realWorld:
          'Spreadsheet formulas, shopping receipts (buying $3$ items at $4$ dollars each plus a $2$-dollar fee is $2 + 3 \\times 4$, not $5 \\times 4$), recipe scaling, and every programming language parser depend on exact operator precedence.',
        commonTrap:
          'Thinking multiplication always beats division, or addition always beats subtraction! Actually, $\\times$ and $\\div$ tie (work left-to-right), and $+$ and $-$ tie (work left-to-right): $12 \\div 3 \\times 2 = 4 \\times 2 = 8$, not $12 \\div 6 = 2$.',
        keyIdeaLatex: '\\text{Parentheses} \\to \\text{Exponents} \\to (\\times,\\; \\div) \\to (+,\\; -)',
        keyIdeaCaption:
          'Order of operations evaluates tightly bundled groups and powers before combining separate terms.',
      },
    },
  ],
};
