import type { Question } from '../types/math';
import { checkAnswer, parseMathAnswer } from './mathEval';

export interface MisconceptionResult {
  label: string;
  insight: string;
}

function approx(a: number, b: number, relTol = 1e-3, absTol = 1e-4): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= Math.max(absTol, relTol * Math.max(Math.abs(a), Math.abs(b)));
}

/**
 * Pure diagnostic detector that identifies common mathematical misconceptions in a
 * learner's incorrect answer so feedback can address the exact slip directly.
 */
export function detectMisconception(
  question: Question,
  userAnswer: string
): MisconceptionResult | null {
  const trimmed = userAnswer.trim();
  if (!trimmed) return null;

  // Never flag a correct answer as a misconception
  if (checkAnswer(trimmed, question.correctAnswer, question.kind, question.numericTolerance)) {
    return null;
  }

  if (question.kind === 'choice' || question.kind === 'plot-letter-grid') {
    return null;
  }

  const parsedUser = parseMathAnswer(trimmed);
  const parsedCorrect = parseMathAnswer(question.correctAnswer);
  if (parsedUser === null || parsedCorrect === null) {
    return null;
  }

  const combinedText = `${question.prompt} ${question.promptLatex ?? ''}`;

  // 1. Added denominators directly on fraction addition: a/b + c/d -> (a+c)/(b+d)
  const latexFracAdd = combinedText.match(
    /\\frac\{\s*(-?\d+)\s*\}\{\s*(-?\d+)\s*\}\s*\+\s*\\frac\{\s*(-?\d+)\s*\}\{\s*(-?\d+)\s*\}/
  );
  const plainFracAdd = combinedText.match(
    /(?<!\d)(-?\d+)\s*\/\s*(-?\d+)\s*\+\s*(-?\d+)\s*\/\s*(-?\d+)(?!\d)/
  );
  const fracMatch = latexFracAdd ?? plainFracAdd;
  if (fracMatch) {
    const a = Number(fracMatch[1]);
    const b = Number(fracMatch[2]);
    const c = Number(fracMatch[3]);
    const d = Number(fracMatch[4]);
    if (b !== 0 && d !== 0 && b + d !== 0) {
      const naiveSum = (a + c) / (b + d);
      if (approx(parsedUser, naiveSum, 1e-3, 1e-4) && !approx(naiveSum, parsedCorrect, 1e-4, 1e-5)) {
        return {
          label: 'Added Denominators Directly',
          insight: `It looks like you added top-to-top and bottom-to-bottom to get (${a}+${c})/(${b}+${d}). To add fractions, first rewrite them with a common denominator so the slice sizes match, then add only the numerators.`,
        };
      }
    }
  }

  // 2. Forgot negative sign in 2x2 determinant: ad + bc instead of ad - bc
  if (question.skillId === 't5-det-eigen' || /determinant|\\det/i.test(combinedText)) {
    const matLatex = combinedText.match(
      /\\begin\{[bpv]?matrix\}\s*(-?\d+)\s*&\s*(-?\d+)\s*\\\\\s*(-?\d+)\s*&\s*(-?\d+)\s*\\end\{[bpv]?matrix\}/
    );
    const matBracket = combinedText.match(
      /\[\s*\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]\s*,\s*\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]\s*\]/
    );
    const mat = matLatex ?? matBracket;
    if (mat) {
      const a = Number(mat[1]);
      const b = Number(mat[2]);
      const c = Number(mat[3]);
      const d = Number(mat[4]);
      const det = a * d - b * c;
      const added = a * d + b * c;
      if (
        b * c !== 0 &&
        approx(det, parsedCorrect, 1e-3, 1e-4) &&
        approx(parsedUser, added, 1e-3, 1e-4)
      ) {
        return {
          label: 'Determinant Sign Error (ad + bc)',
          insight: `You computed ad + bc (${a}·${d} + ${b}·${c} = ${added}) instead of subtracting the off-diagonal product. Remember: det = ad − bc.`,
        };
      }
    }
  }

  // 3. Missing inner derivative factor on chain rule prompts
  if (
    question.skillId === 't6-chain-rules' ||
    /chain rule|composite|inner derivative/i.test(combinedText)
  ) {
    const polyInner = combinedText.match(/\(\s*(-?\d+)\s*x\s*[+-]\s*\d+\s*\)\s*\^/);
    const trigOrExpInner = combinedText.match(
      /(?:sin|cos|tan|exp)\s*\(\s*(-?\d+)\s*x|e\^\{\s*(-?\d+)\s*x/
    );
    const rawK = polyInner?.[1] ?? trigOrExpInner?.[1] ?? trigOrExpInner?.[2];
    if (rawK) {
      const k = Number(rawK);
      if (Number.isFinite(k) && Math.abs(k) > 1 && Math.abs(parsedCorrect) > 1e-9) {
        if (
          approx(parsedUser, parsedCorrect / k, 1e-3, 1e-4) ||
          approx(parsedUser, parsedCorrect / Math.abs(k), 1e-3, 1e-4)
        ) {
          return {
            label: 'Missing Chain Rule Factor',
            insight: `You differentiated the outer layer cleanly, but left out the inner derivative factor (${k}). By the chain rule, multiply the outer derivative by the derivative of the inside expression.`,
          };
        }
      }
    }
  }

  // 4. Circumference vs. Area slip on circle prompts (`2*pi*r` vs `pi*r^2`)
  if (
    question.skillId === 't3-circles' ||
    /circle|circumference|radius|2\\pi\s*r|\\pi\s*r\^2/i.test(combinedText)
  ) {
    const rMatch =
      combinedText.match(/r\s*=\s*(\d+(?:\.\d+)?)/i) ??
      combinedText.match(/radius\s*(?:of\s*)?\$?(\d+(?:\.\d+)?)/i);
    const rFromText = rMatch ? Number(rMatch[1]) : null;
    const r =
      rFromText && rFromText > 0
        ? rFromText
        : Math.abs(parsedCorrect) > 1e-9
          ? parsedCorrect / (2 * Math.PI)
          : null;

    if (r && r > 0) {
      const circ = 2 * Math.PI * r;
      const area = Math.PI * r * r;
      const targetIsCirc = approx(parsedCorrect, circ, 2e-3, 1e-3);
      const targetIsArea = approx(parsedCorrect, area, 2e-3, 1e-3);

      if (targetIsCirc && approx(parsedUser, area, 2e-3, 1e-3) && !approx(circ, area, 1e-3)) {
        return {
          label: 'Circumference vs. Area Formula',
          insight: `That looks like the circle's area (πr²) rather than its circumference (2πr). Circumference measures the 1D distance around the rim: C = 2πr.`,
        };
      }
      if (targetIsArea && approx(parsedUser, circ, 2e-3, 1e-3) && !approx(circ, area, 1e-3)) {
        return {
          label: 'Circumference vs. Area Formula',
          insight: `That looks like the circle's circumference (2πr) rather than its area (πr²). Area squares the radius: A = πr².`,
        };
      }
    }
  }

  // 5. Order-of-operations slip: e.g. `a + b * c` computed left-to-right as `(a + b) * c`,
  //    or `a * x + b` computed as `a * (x + b)`
  const addMulMatch = combinedText.match(
    /(?<!\d)(-?\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)\s*(?:\\times|\\cdot|\*|×)\s*(-?\d+(?:\.\d+)?)(?!\d)/
  );
  if (addMulMatch) {
    const a = Number(addMulMatch[1]);
    const op = addMulMatch[2];
    const b = Number(addMulMatch[3]);
    const c = Number(addMulMatch[4]);
    const pemdas = op === '+' ? a + b * c : a - b * c;
    const leftToRight = (op === '+' ? a + b : a - b) * c;
    if (
      approx(pemdas, parsedCorrect, 1e-4, 1e-5) &&
      approx(parsedUser, leftToRight, 1e-4, 1e-5) &&
      !approx(pemdas, leftToRight, 1e-4, 1e-5)
    ) {
      return {
        label: 'Order of Operations',
        insight: `It looks like you added/subtracted before multiplying. Remember PEMDAS: evaluate multiplication before addition or subtraction.`,
      };
    }
  }

  // Linear evaluation order-of-operations slip: `ax + b` at `x = v` computed as `a * (v + b)`
  const linEvalMatch = combinedText.match(
    /(-?\d+)\s*x\s*([+-])\s*(\d+)[\s\S]*?x\s*=\s*(-?\d+)/i
  );
  if (linEvalMatch) {
    const a = Number(linEvalMatch[1]);
    const b = linEvalMatch[2] === '+' ? Number(linEvalMatch[3]) : -Number(linEvalMatch[3]);
    const xVal = Number(linEvalMatch[4]);
    const exact = a * xVal + b;
    const wrongOrder = a * (xVal + b);
    if (
      Math.abs(a) > 1 &&
      approx(exact, parsedCorrect, 1e-4, 1e-5) &&
      approx(parsedUser, wrongOrder, 1e-4, 1e-5) &&
      !approx(exact, wrongOrder, 1e-4, 1e-5)
    ) {
      return {
        label: 'Order of Operations',
        insight: `It looks like you added ${b} to x before multiplying by ${a}. Multiply ${a}·(${xVal}) first, then apply the shift.`,
      };
    }
  }

  // 6. Sign flip: user === -correct for nonzero numeric answers
  if (Math.abs(parsedCorrect) > 1e-9 && approx(parsedUser, -parsedCorrect, 1e-4, 1e-5)) {
    return {
      label: 'Sign Flip',
      insight: `Your magnitude matches the right answer, but the sign is flipped (+ vs. −). Double-check your negative signs and subtraction order.`,
    };
  }

  // 7. Percentage / decimal shift: user === correct * 100 or correct / 100
  if (
    Math.abs(parsedCorrect) > 1e-9 &&
    (approx(parsedUser, parsedCorrect * 100, 1e-3, 1e-5) ||
      approx(parsedUser, parsedCorrect / 100, 1e-3, 1e-5))
  ) {
    const shiftedUp = approx(parsedUser, parsedCorrect * 100, 1e-3, 1e-5);
    return {
      label: 'Percent / Decimal Shift',
      insight: shiftedUp
        ? `Your answer is 100× larger than the target—check whether the decimal or percentage point was shifted two places to the right.`
        : `Your answer is 100× smaller than the target—check whether you converted between decimal and percentage form (×100 vs. ÷100).`,
    };
  }

  // 8. Reciprocal / inverted fraction: user ≈ 1 / correct
  if (
    Math.abs(parsedCorrect) > 1e-9 &&
    Math.abs(Math.abs(parsedCorrect) - 1) > 1e-4 &&
    approx(parsedUser, 1 / parsedCorrect, 1e-3, 1e-4)
  ) {
    return {
      label: 'Inverted Fraction (Reciprocal)',
      insight: `Your answer is the exact reciprocal (1 divided by the target). Check whether the numerator and denominator—or rise and run—got swapped.`,
    };
  }

  // 9. Off-by-factor-of-2: user === 2 * correct or correct / 2
  if (
    Math.abs(parsedCorrect) > 1e-9 &&
    (approx(parsedUser, parsedCorrect * 2, 1e-3, 1e-4) ||
      approx(parsedUser, parsedCorrect / 2, 1e-3, 1e-4))
  ) {
    const doubled = approx(parsedUser, parsedCorrect * 2, 1e-3, 1e-4);
    return {
      label: 'Off by a Factor of 2',
      insight: doubled
        ? `Your answer is exactly double the target—check for a missing factor of 1/2 (such as triangle area ½bh, radius vs. diameter, or dividing by 2).`
        : `Your answer is exactly half of the target—check for a missing factor of 2 (such as diameter vs. radius, or forgetting to multiply by 2).`,
    };
  }

  return null;
}
