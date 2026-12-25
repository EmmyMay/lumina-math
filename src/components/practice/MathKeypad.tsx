import { Delete } from 'lucide-react';

const KEYPAD_KEYS = [
  '-',
  '/',
  '.',
  'pi',
  'sqrt(',
  ')',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '0',
  '^',
  '%',
];

export interface MathKeypadProps {
  onInsert: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

export function MathKeypad({ onInsert, onBackspace, onClear }: MathKeypadProps) {
  return (
    <div className="keypad-grid" aria-label="Math symbol keypad">
      {KEYPAD_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          className="keypad-key"
          onClick={() => onInsert(key)}
        >
          {key}
        </button>
      ))}
      <button
        type="button"
        className="keypad-key"
        style={{ gridColumn: 'span 3' }}
        onClick={onBackspace}
        aria-label="Backspace"
      >
        <Delete size={14} strokeWidth={1.7} style={{ verticalAlign: 'middle' }} /> Back
      </button>
      <button
        type="button"
        className="keypad-key"
        style={{ gridColumn: 'span 3' }}
        onClick={onClear}
      >
        Clear
      </button>
    </div>
  );
}

const NON_TRIVIAL_MATH_RE =
  /[/*^()]|\b(?:sqrt|pi|theta|inf|infinity|sin|cos|tan|log|ln)\b|<=|>=|!=|\+-|√|π/i;

/**
 * Returns true when learner input contains non-trivial math syntax worth previewing with KaTeX.
 */
export function shouldShowMathPreview(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160) return false;
  return NON_TRIVIAL_MATH_RE.test(trimmed);
}

function replaceSimpleFractions(input: string): string {
  // Match numerator / denominator atoms (supports \sqrt{...}, braced exponents, numbers, variables, or parenthesized groups)
  const atom = String.raw`(?:\([^()]+\)|\\sqrt\{[^{}]+\}|[a-zA-Z0-9._]+(?:\^\{[^{}]+\})?)`;
  const fracRe = new RegExp(`(${atom})\\s*\\/\\s*(${atom})`);
  let out = input;
  for (let i = 0; i < 8; i++) {
    const match = fracRe.exec(out);
    if (!match) break;
    let num = match[1];
    let den = match[2];
    if (num.startsWith('(') && num.endsWith(')')) num = num.slice(1, -1);
    if (den.startsWith('(') && den.endsWith(')')) den = den.slice(1, -1);
    out = `${out.slice(0, match.index)}\\frac{${num}}{${den}}${out.slice(match.index + match[0].length)}`;
  }
  return out;
}

/**
 * Converts casual learner math notation (e.g. `sqrt(2)/2`, `x^2 + 3/4`, `2*pi`) into KaTeX LaTeX.
 */
export function toPreviewLatex(raw: string): string {
  let s = raw
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/√/g, 'sqrt')
    .replace(/π/gi, 'pi')
    .replace(/\*\*/g, '^')
    .replace(/%/g, '\\%');

  if (!s) return '';

  // Convert sqrt(...) iteratively from innermost parentheses outward
  for (let i = 0; i < 6; i++) {
    const next = s.replace(/\bsqrt\s*\(([^()]*)\)/gi, (_, inner: string) => `\\sqrt{${inner || '\\;'}}`);
    if (next === s) break;
    s = next;
  }
  // Unclosed sqrt( while still typing
  s = s.replace(/\bsqrt\s*\(([^()]*)$/i, (_, inner: string) => `\\sqrt{${inner || '\\;'}}`);
  // Bare sqrt2 or sqrt x
  s = s.replace(/\bsqrt\s*([a-zA-Z0-9.]+)/gi, '\\sqrt{$1}');

  // Convert exponents: ^(expr) then ^atom
  for (let i = 0; i < 6; i++) {
    const next = s.replace(/\^\(([^()]+)\)/g, '^{$1}');
    if (next === s) break;
    s = next;
  }
  s = s.replace(/\^([+-]?\d+(?:\.\d+)?|[a-zA-Z])/g, '^{$1}');

  // Convert fractions into \frac{a}{b}
  s = replaceSimpleFractions(s);

  // Symbols, comparisons, trig/log functions, multiplication dot
  s = s
    .replace(/<=/g, ' \\le ')
    .replace(/>=/g, ' \\ge ')
    .replace(/!=/g, ' \\neq ')
    .replace(/\+-/g, ' \\pm ')
    .replace(/\bpi\b/gi, '\\pi')
    .replace(/\btheta\b/gi, '\\theta')
    .replace(/\b(?:infinity|inf)\b/gi, '\\infty')
    .replace(/\b(sin|cos|tan|log|ln)\b/gi, '\\$1')
    .replace(/\*/g, ' \\cdot ');

  return s;
}
