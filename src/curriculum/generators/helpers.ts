import type { Question, QuestionChoice, QuestionTier } from '../../types/math';
import { formatFraction } from '../../utils/mathEval';

let questionCounter = 0;
let richCounter = 0;

export function makeId(skillId: string, tier: QuestionTier): string {
  questionCounter += 1;
  return `${skillId}-t${tier}-${Date.now().toString(36)}-${questionCounter}`;
}

export function makeRichId(skillId: string, tier: QuestionTier): string {
  richCounter += 1;
  return `${skillId}-rich-t${tier}-${Date.now().toString(36)}-${richCounter}`;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function roundClean(value: number, decimals = 4): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return `${safe}`;
}

export function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

export function fmtLinearTerm(coeff: number, variable = 'x'): string {
  if (coeff === 1) return variable;
  if (coeff === -1) return `-${variable}`;
  return `${coeff}${variable}`;
}

export function fmtLinearExpr(m: number, b: number, variable = 'x'): string {
  if (m === 0) return `${b}`;
  const lead = fmtLinearTerm(m, variable);
  if (b === 0) return lead;
  return `${lead} ${fmtSigned(b)}`;
}

export function fmtLinear(m: number, b: number, v = 'x'): string {
  return fmtLinearExpr(m, b, v);
}

export function fracLatex(num: number, den: number): string {
  const f = formatFraction(num, den);
  if (!f.includes('/')) return f;
  const [nStr, dStr] = f.split('/');
  const n = Number(nStr);
  const d = Number(dStr);
  return n < 0 ? `-\\frac{${Math.abs(n)}}{${d}}` : `\\frac{${n}}{${d}}`;
}

export function buildChoices(
  correct: QuestionChoice,
  distractors: QuestionChoice[]
): QuestionChoice[] {
  const seenValues = new Set<string>([correct.value.trim().toLowerCase()]);
  const seenLabels = new Set<string>([correct.label.trim().toLowerCase()]);
  const unique: QuestionChoice[] = [correct];

  for (const d of distractors) {
    const valKey = d.value.trim().toLowerCase();
    const lblKey = d.label.trim().toLowerCase();
    if (!seenValues.has(valKey) && !seenLabels.has(lblKey)) {
      seenValues.add(valKey);
      seenLabels.add(lblKey);
      unique.push(d);
    }
    if (unique.length >= 4) break;
  }

  return shuffle(unique);
}

export function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(factorial(n) / (factorial(r) * factorial(n - r)));
}

export function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return Math.round(factorial(n) / factorial(n - r));
}

export const PYTHAGOREAN_TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
];

export const ENCOURAGEMENTS = [
  'Beautifully reasoned — your intuition is clicking into place.',
  'Spot on! Notice how calm that feels when you picture the idea.',
  'Clean and confident. Every repetition wires this deeper.',
  'Yes! You saw right through the symbols to the structure underneath.',
  'Nailed it — steady progress builds real mastery.',
] as const;

export function enc(): string {
  return pick(ENCOURAGEMENTS);
}

export type SkillGenerator = (tier: QuestionTier) => Question;
export type RichGen = (tier: QuestionTier, interactiveAllowed: boolean) => Question;
