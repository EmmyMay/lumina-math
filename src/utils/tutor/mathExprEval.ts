const KNOWN_FUNCS = [
  'asin',
  'acos',
  'atan',
  'sqrt',
  'ceil',
  'floor',
  'log10',
  'log2',
  'sin',
  'cos',
  'tan',
  'abs',
  'exp',
  'log',
  'ln',
  'min',
  'max',
];

interface VarToken {
  key: string;
  value: number;
}

/**
 * Safe recursive-descent math expression evaluator for f(x) plotting and live parameter sliders on AgentCanvas.
 * Zero eval() / Function() — CSP-safe in Electron and browsers.
 * Supports scientific notation (1e-3), implicit multiplication (2pix, 2ax, xsin(x), 2(x+1)),
 * unary minus (-x^2 = -(x^2)), standard functions, and arbitrary named parameter variables via extraVars.
 */
export function evaluateMathExpr(
  rawExpr: string,
  xVal: number,
  extraVars?: Record<string, number>
): number {
  if (typeof rawExpr !== 'string') return Number.NaN;
  const src = rawExpr
    .replace(/\*\*/g, '^')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/θ/g, 'theta')
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/φ/g, 'phi')
    .replace(/ω/g, 'omega')
    .replace(/λ/g, 'lambda')
    .replace(/\s+/g, '');

  if (!src) return Number.NaN;

  // Build sorted variable/constant table longest-first so e.g. "theta" matches before "t", "pi" before "p"
  let varTokens: VarToken[] | null = null;
  if (extraVars) {
    const entries: VarToken[] = [];
    const seen = new Set<string>();
    for (const [rawKey, val] of Object.entries(extraVars)) {
      const k = rawKey.trim().toLowerCase();
      if (!k || !Number.isFinite(val)) continue;
      if (!seen.has(k)) {
        seen.add(k);
        entries.push({ key: k, value: val });
      }
    }
    if (!seen.has('pi')) entries.push({ key: 'pi', value: Math.PI });
    if (!seen.has('x')) entries.push({ key: 'x', value: xVal });
    if (!seen.has('t')) entries.push({ key: 't', value: xVal });
    if (!seen.has('e')) entries.push({ key: 'e', value: Math.E });
    entries.sort((a, b) => b.key.length - a.key.length);
    varTokens = entries;
  }

  let pos = 0;

  const peek = () => src[pos] ?? '';
  const consume = () => src[pos++] ?? '';

  const parseExpression = (): number => {
    let left = parseTerm();
    while (pos < src.length) {
      const ch = peek();
      if (ch === '+') {
        consume();
        left += parseTerm();
      } else if (ch === '-') {
        consume();
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const isImplicitMulStart = (ch: string) =>
    ch === '(' ||
    (ch >= 'a' && ch <= 'z') ||
    (ch >= 'A' && ch <= 'Z');

  const parseTerm = (): number => {
    let left = parseUnary();
    while (pos < src.length) {
      if (Number.isNaN(left)) return Number.NaN;
      const ch = peek();
      const before = pos;
      if (ch === '*') {
        consume();
        left *= parseUnary();
      } else if (ch === '/') {
        consume();
        const right = parseUnary();
        left = Math.abs(right) < 1e-12 ? Number.NaN : left / right;
      } else if (isImplicitMulStart(ch)) {
        left *= parseUnary();
        if (pos === before) return Number.NaN;
      } else {
        break;
      }
      if (pos === before) return Number.NaN;
    }
    return left;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    if (peek() === '^') {
      consume();
      const exp = parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parsePrimary = (): number => {
    const ch = peek();

    if (ch === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') return Number.NaN;
      consume();
      return val;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const start = pos;
      while ((peek() >= '0' && peek() <= '9') || peek() === '.') consume();
      // Scientific notation: only consume e/E when followed by digits or +/-digits (preserving 2e^x)
      if ((peek() === 'e' || peek() === 'E') && src[pos + 1] !== '^') {
        const rest = src.slice(pos + 1);
        const expMatch = rest.match(/^[+-]?\d+/);
        if (expMatch) {
          pos += 1 + expMatch[0].length;
        }
      }
      return Number(src.slice(start, pos));
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const lowerRest = src.slice(pos).toLowerCase();

      // Match known function call longest-first (handles xsin(x), log2(x), exp(x), etc.)
      for (const fn of KNOWN_FUNCS) {
        if (lowerRest.startsWith(`${fn}(`)) {
          pos += fn.length + 1;
          const args: number[] = [parseExpression()];
          while (peek() === ',') {
            consume();
            args.push(parseExpression());
          }
          if (peek() !== ')') return Number.NaN;
          consume();
          const a = args[0] ?? Number.NaN;
          const b = args[1] ?? Number.NaN;
          switch (fn) {
            case 'sin':
              return Math.sin(a);
            case 'cos':
              return Math.cos(a);
            case 'tan':
              return Math.tan(a);
            case 'asin':
              return Math.asin(a);
            case 'acos':
              return Math.acos(a);
            case 'atan':
              return Math.atan(a);
            case 'sqrt':
              return a < 0 ? Number.NaN : Math.sqrt(a);
            case 'abs':
              return Math.abs(a);
            case 'ln':
              return a <= 0 ? Number.NaN : Math.log(a);
            case 'log':
            case 'log10':
              return a <= 0 ? Number.NaN : Math.log10(a);
            case 'log2':
              return a <= 0 ? Number.NaN : Math.log2(a);
            case 'exp':
              return Math.exp(a);
            case 'floor':
              return Math.floor(a);
            case 'ceil':
              return Math.ceil(a);
            case 'min':
              return Math.min(a, b);
            case 'max':
              return Math.max(a, b);
            default:
              return Number.NaN;
          }
        }
      }

      if (varTokens) {
        for (const tok of varTokens) {
          if (lowerRest.startsWith(tok.key)) {
            pos += tok.key.length;
            return tok.value;
          }
        }
        return Number.NaN;
      }

      // Fast path when no extraVars are provided: match constants/variables longest-first
      if (lowerRest.startsWith('pi')) {
        pos += 2;
        return Math.PI;
      }
      if (lowerRest.startsWith('x') || lowerRest.startsWith('t')) {
        pos += 1;
        return xVal;
      }
      if (lowerRest.startsWith('e')) {
        pos += 1;
        return Math.E;
      }

      return Number.NaN;
    }

    return Number.NaN;
  };

  try {
    const out = parseExpression();
    if (pos !== src.length) return Number.NaN;
    return Number.isFinite(out) ? out : Number.NaN;
  } catch {
    return Number.NaN;
  }
}
