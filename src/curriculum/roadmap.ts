import type { SkillDefinition, TierDefinition, TierId } from '../types/math';

export const ROADMAP: TierDefinition[] = [
  {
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
    ],
  },
  {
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
  },
  {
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
    ],
  },
  {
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
    ],
  },
  {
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
  },
  {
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
    ],
  },
  {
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
  },
  {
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
  },
  {
    id: 'tier-7',
    index: 8,
    title: 'Probability & Statistics',
    subtitle: 'Chapter 9 · Reasoning with Uncertainty',
    tagline: "Counting, Bayes' rule, expected value, and bell curves.",
    accent: '#fbbf24',
    labId: 'probability-lab',
    labTitle: 'Probability & Bayes Lab',
    whyItChangesLife:
      'Every medical test result, financial investment, A/B experiment, weather forecast, and AI prediction is probabilistic. Mastering uncertainty protects you from cognitive illusions and turns noisy data into clear judgment.',
    skills: [
      {
        id: 't7-combinatorics',
        tierId: 'tier-7',
        order: 29,
        title: 'Counting & Combinatorics',
        shortDesc: 'Count permutations and combinations based on whether order matters.',
        labId: 'probability-lab',
        labPreset: { mode: 0, mu: 0, sigma: 1, z1: -1, z2: 1 },
        discoveryChallenges: [
          {
            id: 1,
            prompt: 'Explore choosing $2$ items out of $5$ when order matters (podium finishes) vs. when order does not matter (a team).',
            hint: 'Every team of $2$ can be ordered in $2! = 2$ ways, so combinations divide permutations by $k!$.',
          },
          {
            id: 2,
            prompt: 'Check the symmetry of Pascal\'s triangle: compare $\\binom{6}{2}$ with $\\binom{6}{4}$.',
            hint: 'Choosing $2$ people to join the squad is identical to choosing $4$ people to sit out!',
          },
          {
            id: 3,
            prompt: 'Watch how quickly $n!$ explodes as $n$ increases from $3$ to $8$.',
            hint: 'A single deck of $52$ cards has $52!$ shuffles — more than the number of atoms on Earth!',
          },
        ],
        story: {
          whyItFeelsWeird:
            'Symbols like $P(n, k)$, $\\binom{n}{k}$, and $n!$ look intimidating, and it is easy to guess the wrong formula on a counting problem.',
          intuition:
            'Always start with the slot method: if you pick $3$ runners for Gold, Silver, Bronze out of $6$, there are $6 \\times 5 \\times 4 = 120$ ordered outcomes (permutations). Now ask: "Wait — what if all $3$ just form an equal committee where order does not matter?" Since each group of $3$ was counted $3! = 6$ different ways, simply divide by $6$ to get $20$ combinations! Never memorize blindly — just count ordered slots, then divide out duplicate orderings.',
          realWorld:
            'Password strength and cybersecurity, lottery odds, clinical trial group assignments, poker hand probabilities, and genetic combinations.',
          commonTrap:
            'Using permutations when order does not matter (overcounting committees by $k!$) or forgetting that $0! = 1$ (there is exactly $1$ way to arrange nothing!).',
          keyIdeaLatex: 'P(n,k) = \\frac{n!}{(n-k)!}, \\qquad \\binom{n}{k} = \\frac{n!}{k!(n-k)!}',
          keyIdeaCaption: 'Permutations count ordered lineups; combinations divide out the $k!$ rearrangements of each group.',
        },
      },
      {
        id: 't7-bayes',
        tierId: 'tier-7',
        order: 30,
        title: "Bayes' Theorem",
        shortDesc: 'Update probabilities accurately when new evidence arrives.',
        labId: 'probability-lab',
        labPreset: { mode: 1, prior: 0.05, sens: 0.9, fpr: 0.1 },
        discoveryChallenges: [
          {
            id: 1,
            prompt: 'Set a rare condition ($1\\%$ prevalence) with a $90\\%$ accurate test ($10\\%$ false positives) and watch how many positive tests are actually false alarms!',
            hint: 'Even a tiny false-positive slice of the $99\\%$ healthy crowd can outnumber the true positives from the $1\\%$ sick group.',
          },
          {
            id: 2,
            prompt: 'Raise the prior probability from $1\\%$ to $30\\%$ with the same test accuracy and watch the posterior soar.',
            hint: 'Evidence does not live in a vacuum — what you knew BEFORE the test (the base rate) dramatically shapes what a positive result means.',
          },
          {
            id: 3,
            prompt: 'Use the glowing area rectangle to see $P(A \\mid B)$ as simply zooming your universe into the $B$ box.',
            hint: 'Conditional probability just throws away every outcome where $B$ did not happen and re-measures inside $B$.',
          },
        ],
        story: {
          whyItFeelsWeird:
            'Even experienced doctors get tripped up by medical test probabilities! When a test is "$95\\%$ accurate," our brains scream "so a positive result means a $95\\%$ chance I have the condition!"',
          intuition:
            'Bayes\' Theorem is easiest when you picture $1{,}000$ real people instead of abstract formulas. Suppose $10$ have a rare bug and $990$ do not. A $90\\%$ sensitive test catches $9$ of the $10$ sick people — great! But if it falsely flags $10\\%$ of the $990$ healthy people, that is $99$ false alarms. Out of $9 + 99 = 108$ positive tests, only $9/108 \\approx 8.3\\%$ are truly sick! Conditioning simply shrinks the denominator to the people who tested positive.',
          realWorld:
            'Interpreting medical screenings, spam email filters, self-driving car sensor fusion, forensic evidence in courtrooms, and Bayesian A/B testing.',
          commonTrap:
            'Confusing $P(A \\mid B)$ with $P(B \\mid A)$ (the prosecutor\'s fallacy)! The chance you are wet given you jumped in a pool ($100\\%$) is very different from the chance you jumped in a pool given you are wet (maybe it rained!).',
          keyIdeaLatex: 'P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}',
          keyIdeaCaption: 'Bayes updates your prior belief by zooming into the outcomes consistent with the new evidence $B$.',
        },
      },
      {
        id: 't7-expected-val',
        tierId: 'tier-7',
        order: 31,
        title: 'Expected Value & Variance',
        shortDesc: 'Balance average long-run outcomes against spread and risk.',
        labId: 'probability-lab',
        labPreset: { mode: 0, mu: 0, sigma: 1.5, z1: -1, z2: 1 },
        discoveryChallenges: [
          {
            id: 1,
            prompt: 'Run $10$ simulated trials vs. $500$ trials and watch the running average wobble wildly at first, then lock onto the expected value.',
            hint: 'That convergence is the Law of Large Numbers — expected value describes the long-run balance point, not a single roll.',
          },
          {
            id: 2,
            prompt: 'Compare two games with the exact same expected value ($0$), one narrow and one extreme. Watch how variance measures the risk!',
            hint: 'Two investments can share the same average return while having completely different rollercoaster rides.',
          },
          {
            id: 3,
            prompt: 'Notice that the expected value of a die ($3.5$) does not even have to be an outcome you can actually roll!',
            hint: 'Expected value is the physical center of mass (balance point) of the probability distribution.',
          },
        ],
        story: {
          whyItFeelsWeird:
            'Calling $3.5$ the "expected value" of a six-sided die sounds hilarious — nobody ever expects to roll a $3.5$!',
          intuition:
            'Think of expected value $E[X]$ as the balance point of a weighted seesaw: multiply each outcome by its probability and add them up. Over thousands of repeats, your average per play settles right on that balance point. Variance $\\operatorname{Var}(X)$ measures how far outcomes typically stray from that center (squared, so positives and negatives do not cancel), and standard deviation $\\sigma = \\sqrt{\\operatorname{Var}(X)}$ brings the spread back to the original units.',
          realWorld:
            'Pricing insurance policies, deciding whether an extended warranty is worth buying, portfolio risk management in finance, and poker/game strategy.',
          commonTrap:
            'Assuming a positive expected value is always safe on a single bet (if you risk everything on a $50\\%$ chance to triple your money, $E$ is positive, yet half the time you go broke!) or forgetting to take the square root to get $\\sigma$ from variance.',
          keyIdeaLatex: 'E[X] = \\sum x_i P(x_i), \\qquad \\operatorname{Var}(X) = E[(X - \\mu)^2], \\qquad \\sigma = \\sqrt{\\operatorname{Var}(X)}',
          keyIdeaCaption: 'Expected value locates the long-run center; standard deviation $\\sigma$ measures typical spread.',
        },
      },
      {
        id: 't7-distributions',
        tierId: 'tier-7',
        order: 32,
        title: 'Normal Distributions & CLT',
        shortDesc: 'See why sums of independent random events form a bell curve.',
        labId: 'probability-lab',
        labPreset: { mode: 0, mu: 0, sigma: 1, z1: -2, z2: 2 },
        discoveryChallenges: [
          {
            id: 1,
            prompt: 'Increase the number of summed random steps in the simulator and watch a flat or skewed distribution magically sculpt itself into a glowing bell curve!',
            hint: 'That is the Central Limit Theorem — averages of many independent random things almost always look normal.',
          },
          {
            id: 2,
            prompt: 'Inspect the $68$-$95$-$99.7$ bands at $\\pm 1\\sigma$, $\\pm 2\\sigma$, and $\\pm 3\\sigma$ from the mean.',
            hint: 'About $68\\%$ of data falls within $1$ standard deviation, $95\\%$ within $2$, and $99.7\\%$ within $3$.',
          },
          {
            id: 3,
            prompt: 'Slide $\\sigma$ smaller while keeping total area equal to $1$. Watch the peak shoot upward as the bell narrows!',
            hint: 'Because total probability must always stay $100\\%$ (area $= 1$), squeezing the bell makes it taller.',
          },
        ],
        story: {
          whyItFeelsWeird:
            'Why on earth does the exact same bell-shaped curve describe human heights, manufacturing tolerances, measurement errors, and election polling margins?',
          intuition:
            'Whenever an outcome is the sum of dozens of small independent nudges (like genes + nutrition for height, or $30$ coin flips, or polling $1{,}000$ voters), there is only ONE way for every nudge to push extreme high or extreme low — but astronomically many ways for nudges to mostly cancel near the middle! That universal pile-up in the center is the Central Limit Theorem. And converting any value to a $z$-score ($z = \\frac{x - \\mu}{\\sigma}$) simply asks: "How many standard deviations from average is this?"',
          realWorld:
            'Quality control in factories, medical lab reference ranges, political polling margins of error, standardized test percentiles, and A/B test confidence intervals.',
          commonTrap:
            'Assuming EVERYTHING is normal! Wealth, social media virality, and earthquakes follow heavy-tailed distributions where extreme outliers happen far more often than a bell curve predicts.',
          keyIdeaLatex: 'z = \\frac{x - \\mu}{\\sigma} \\qquad \\text{Empirical Rule: } 68\\% \\; / \\; 95\\% \\; / \\; 99.7\\%',
          keyIdeaCaption: 'The $z$-score standardizes any bell curve to units of $\\sigma$, where $68$-$95$-$99.7\\%$ guides your intuition.',
        },
      },
    ],
  },
];

export const ALL_SKILLS: SkillDefinition[] = ROADMAP.flatMap((tier) => tier.skills);

const SKILL_MAP: Record<string, SkillDefinition> = Object.fromEntries(
  ALL_SKILLS.map((skill) => [skill.id, skill])
);

const TIER_MAP: Record<TierId, TierDefinition> = Object.fromEntries(
  ROADMAP.map((tier) => [tier.id, tier])
) as Record<TierId, TierDefinition>;

export function getSkillById(id: string): SkillDefinition | undefined {
  return SKILL_MAP[id];
}

export function getTierById(id: TierId): TierDefinition | undefined {
  return TIER_MAP[id];
}
