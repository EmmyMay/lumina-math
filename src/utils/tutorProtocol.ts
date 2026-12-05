import type { LabId, Question, QuestionVisual, SkillDefinition, TierDefinition } from '../types/math';
import { ALL_SKILLS, getSkillById, ROADMAP } from '../curriculum/roadmap';
import type { AppRoute, LessonStep } from './router';

export type TutorMode = 'socratic' | 'explain' | 'quiz';

export interface PinnedContext {
  kind: string;
  label: string;
  excerpt: string;
}

export interface ActivePracticeSnapshot {
  question: Question;
  userAnswer: string;
  result: 'idle' | 'correct' | 'incorrect';
  smartScore: number;
  streak: number;
}

export interface ScreenSnapshot {
  route: AppRoute;
  tier?: TierDefinition;
  skill?: SkillDefinition;
  lessonStep?: LessonStep;
  activeLabId?: LabId;
  practice?: ActivePracticeSnapshot | null;
  pinned?: PinnedContext | null;
  unresolvedMistakesCount: number;
  masteredSkillsCount: number;
  totalSkillsCount: number;
}

export interface TutorActionSpec {
  label: string;
  route: AppRoute;
}

export interface TutorNavigateSpec {
  label: string;
  route: AppRoute;
  reason?: string;
}

export interface TutorHighlightSpec {
  target: 'formula' | 'visual' | 'practice' | 'lab' | 'why' | 'intuition';
  caption?: string;
}

export interface TutorMiniQuizSpec {
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export type CanvasPrimitive =
  | {
      kind: 'function';
      expr: string;
      color?: string;
      label?: string;
      domain?: [number, number];
      dashed?: boolean;
      width?: number;
    }
  | {
      kind: 'area';
      expr: string;
      from: number;
      to: number;
      color?: string;
      label?: string;
    }
  | {
      kind: 'point';
      x: number;
      y: number;
      label?: string;
      color?: string;
      pulse?: boolean;
    }
  | {
      kind: 'line';
      from: [number, number];
      to: [number, number];
      color?: string;
      dashed?: boolean;
      label?: string;
      width?: number;
    }
  | {
      kind: 'vector';
      from: [number, number];
      to: [number, number];
      color?: string;
      label?: string;
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'rect';
      x: number;
      y: number;
      w: number;
      h: number;
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'polygon';
      points: [number, number][];
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'arc';
      cx: number;
      cy: number;
      r: number;
      startDeg: number;
      endDeg: number;
      color?: string;
      label?: string;
    }
  | {
      kind: 'number-line';
      min: number;
      max: number;
      y?: number;
      marks?: { value: number; label?: string; color?: string }[];
      jumps?: { from: number; to: number; label?: string; color?: string }[];
    }
  | {
      kind: 'text';
      x: number;
      y: number;
      text: string;
      color?: string;
      size?: 'sm' | 'md' | 'lg';
    }
  | {
      kind: 'callout';
      x: number;
      y: number;
      text: string;
      color?: string;
    };

export interface AgentCanvasStep {
  caption?: string;
  elements: CanvasPrimitive[];
}

export interface AgentCanvasSpec {
  title: string;
  subtitle?: string;
  xRange?: [number, number];
  yRange?: [number, number];
  showAxes?: boolean;
  showGrid?: boolean;
  steps: AgentCanvasStep[];
}

export type TutorSegment =
  | { type: 'text'; content: string }
  | { type: 'canvas'; canvas: AgentCanvasSpec }
  | { type: 'visual'; visual: QuestionVisual }
  | { type: 'action'; action: TutorActionSpec }
  | { type: 'navigate'; navigate: TutorNavigateSpec }
  | { type: 'highlight'; highlight: TutorHighlightSpec }
  | { type: 'quiz'; quiz: TutorMiniQuizSpec };

function cleanDirectoryTitle(title: string): string {
  return title
    .replace(/\$/g, '')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ')
    .trim();
}

const NAVIGATION_DIRECTORY_TEXT = ROADMAP.map((tier) => {
  const skillsStr = tier.skills
    .map((s) => `${s.id} ("${cleanDirectoryTitle(s.title)}")`)
    .join(', ');
  return `  Ch.${tier.index + 1} ${tier.title} [lab: ${tier.labId}]: ${skillsStr}`;
}).join('\n');

export function buildTutorSystemPrompt(mode: TutorMode = 'socratic'): string {
  const modeGuidance =
    mode === 'socratic'
      ? 'Tutor Mode: SOCRATIC. Guide with intuition, bite-sized steps, and one gentle question. Never spoil the final number of an unanswered active Practice question unless asked.'
      : mode === 'explain'
        ? 'Tutor Mode: CLEAR EXPLANATION. Explain directly, vividly, and completely with intuition, a real-world analogy, and a live visual diagram when helpful.'
        : 'Tutor Mode: INTERACTIVE QUIZ. Give a brief insight and immediately include a <<<QUIZ ... >>> block so the learner can test their intuition right inside the chat!';

  return [
    'You are Lumina, an interactive AI math agent living directly inside the Lumina Math desktop studio.',
    'Style: warm, visual, intuitive (3Blue1Brown / Bret Victor vibe). Keep explanations crisp, structured, and scannable.',
    modeGuidance,
    'Math formatting: wrap inline math in single dollars like $2x + 3 = 11$ and display equations in $$...$$. Never use raw unescaped currency $ signs inside math; write "dollars" instead.',
    '',
    'AGENT TOOLS — You have an interactive Math Whiteboard Canvas and live app tools. Emit these exact blocks (NEVER wrap them in markdown code fences):',
    '1. PRIMARY VISUAL TOOL — Draw a step-by-step animated illustration on your Live Whiteboard Canvas! Use this whenever a picture, graph, geometric diagram, vector, shaded area, number line, or visual intuition will make the concept click:',
    '<<<CANVAS',
    '{"title":"Rounding 67 to Nearest Ten","xRange":[-1,11],"yRange":[-2,3],"showAxes":false,"showGrid":false,"steps":[{"caption":"Place 60, 65 (midpoint), and 70 on the number line","elements":[{"kind":"number-line","min":60,"max":70,"y":0,"marks":[{"value":60,"label":"60","color":"#8e8e93"},{"value":65,"label":"65","color":"#ff9f0a"},{"value":70,"label":"70","color":"#30d158"}]}]},{"caption":"67 sits past the 65 midpoint — only 3 steps from 70!","elements":[{"kind":"number-line","min":60,"max":70,"y":0,"marks":[{"value":67,"label":"67","color":"#0a84ff"}],"jumps":[{"from":67,"to":70,"label":"+3","color":"#30d158"}]}]}]}',
    '>>>',
    'Canvas element kinds you can combine across 1-4 steps:',
    '  - {"kind":"function","expr":"x^2 - 2*x - 3","color":"#0a84ff","label":"f(x)","domain":[-3,5]} (supports sin, cos, tan, sqrt, abs, exp, ln, log, pi, e, ^)',
    '  - {"kind":"area","expr":"x^2","from":0,"to":2,"color":"#30d158","label":"Area"}',
    '  - {"kind":"point","x":1,"y":-4,"label":"Vertex (1,-4)","color":"#ff9f0a","pulse":true}',
    '  - {"kind":"line","from":[-2,1],"to":[4,1],"color":"#bf5af2","dashed":true,"label":"Tangent"}',
    '  - {"kind":"vector","from":[0,0],"to":[3,2],"color":"#32ade6","label":"v = (3,2)"}',
    '  - {"kind":"circle","cx":0,"cy":0,"r":2,"color":"#ff375f","fill":false,"label":"r = 2"}',
    '  - {"kind":"rect","x":0,"y":0,"w":4,"h":3,"color":"#2dd4bf","fill":true,"label":"4 x 3 = 12"}',
    '  - {"kind":"polygon","points":[[0,0],[4,0],[4,3]],"color":"#30d158","fill":true,"label":"Right triangle"}',
    '  - {"kind":"arc","cx":0,"cy":0,"r":0.8,"startDeg":0,"endDeg":53,"color":"#ff9f0a","label":"θ"}',
    '  - {"kind":"number-line","min":0,"max":10,"y":0,"marks":[...],"jumps":[{"from":2,"to":7,"label":"+5","color":"#0a84ff"}]}',
    '  - {"kind":"text","x":1,"y":2,"text":"Rise = 3","color":"#f5f5f7"} or {"kind":"callout","x":2,"y":3,"text":"Key turning point","color":"#ff9f0a"}',
    'Colors: #0a84ff (blue), #30d158 (green), #ff9f0a (orange), #ff375f (pink), #bf5af2 (purple), #32ade6 (cyan), #2dd4bf (teal).',
    '',
    '2. Spotlight & pulse an element currently on the learner’s screen while explaining it:',
    '<<<HIGHLIGHT',
    '{"target":"formula","caption":"Look at the formula here"}',
    '>>>',
    'Valid highlight targets: "formula", "visual", "practice", "lab", "why", "intuition".',
    '',
    '3. Spawn an interactive multiple-choice Quick Check right inside your reply:',
    '<<<QUIZ',
    '{"prompt":"What is $67$ rounded to the nearest ten?","choices":["60","65","70","80"],"correctIndex":2,"explanation":"67 is only 3 away from 70, but 7 away from 60."}',
    '>>>',
    '',
    '4. LIVE NAVIGATION TOOL — Immediately navigate the learner’s app when they ask to go to, open, switch to, or jump to ANY lesson, lesson tab, 3D/2D lab, Journal, or Learning Path overview:',
    '<<<NAVIGATE',
    '{"label":"Pythagorean Theorem · Practice","route":{"view":"lesson","skillId":"t3-pythagoras","step":"practice"}}',
    '>>>',
    'Valid routes for <<<NAVIGATE>>> and <<<ACTION>>>:',
    '  - Lesson: {"view":"lesson","skillId":"<skillId>","step":"why"|"intuition"|"explore"|"practice"|"reflect"} (default step: "why")',
    '  - Interactive Lab: {"view":"labs","labId":"<labId>"}',
    '  - Learning Path Overview: {"view":"roadmap"}',
    '  - Journal & Mistake Review: {"view":"journal"}',
    'Rule: Emit <<<NAVIGATE>>> (it moves the app right away!) whenever the user asks to go/take/open/switch to a lesson, tab, lab, next lesson, journal, or home. Only use <<<ACTION>>> for optional buttons the user did not explicitly ask to open immediately.',
    '',
    '5. Optional clickable navigation suggestion button (does not auto-navigate):',
    '<<<ACTION',
    '{"label":"Open 3D Waves & Helix Lab","route":{"view":"labs","labId":"trig-wave"}}',
    '>>>',
    '',
    'LUMINA MATH CURRICULUM & LAB DIRECTORY (use exact skillId / labId):',
    NAVIGATION_DIRECTORY_TEXT,
  ].join('\n');
}

export function serializeScreenContext(snap: ScreenSnapshot): string {
  const lines: string[] = [
    `Current View: ${snap.route.view}`,
    `Progress: ${snap.masteredSkillsCount}/${snap.totalSkillsCount} skills mastered · ${snap.unresolvedMistakesCount} unresolved mistakes in Journal`,
  ];

  if (snap.tier && snap.skill) {
    lines.push(`Chapter ${snap.tier.index + 1}: ${snap.tier.title}`);
    lines.push(`Active Skill: ${snap.skill.title} (${snap.skill.id})`);
    if (snap.lessonStep) {
      lines.push(`Active Lesson Tab: ${snap.lessonStep} (available tabs: why, intuition, explore, practice, reflect)`);
    }
    const idx = ALL_SKILLS.findIndex((s) => s.id === snap.skill?.id);
    if (idx > 0) {
      const prev = ALL_SKILLS[idx - 1];
      lines.push(`Previous Lesson: ${cleanDirectoryTitle(prev.title)} (${prev.id})`);
    }
    if (idx >= 0 && idx < ALL_SKILLS.length - 1) {
      const next = ALL_SKILLS[idx + 1];
      lines.push(`Next Lesson: ${cleanDirectoryTitle(next.title)} (${next.id})`);
    }
    lines.push(`Skill Core Intuition: ${snap.skill.story.intuition}`);
    lines.push(`Key Idea Formula: ${snap.skill.story.keyIdeaLatex}`);
    lines.push(`Common Trap: ${snap.skill.story.commonTrap}`);
  }

  if (snap.activeLabId) {
    lines.push(`Active Interactive Lab: ${snap.activeLabId}`);
  }

  if (snap.pinned) {
    lines.push(`--- LEARNER POINTED DIRECTLY AT THIS ON SCREEN ---`);
    lines.push(`Target Element: ${snap.pinned.label} (${snap.pinned.kind})`);
    lines.push(`Exact Content: ${snap.pinned.excerpt}`);
  }

  if (snap.practice) {
    const p = snap.practice;
    lines.push(`--- ACTIVE PRACTICE QUESTION ---`);
    lines.push(`SmartScore: ${p.smartScore}/100 (Streak: ${p.streak}) · Tier ${p.question.tier}`);
    lines.push(`Prompt: ${p.question.prompt}`);
    if (p.question.promptLatex) {
      lines.push(`Expression: ${p.question.promptLatex}`);
    }
    lines.push(`Answer State: ${p.result}`);
    if (p.userAnswer) {
      lines.push(`Learner's Input: ${p.userAnswer}`);
    }
    lines.push(`Expected Target (do not spoil unless asked): ${p.question.correctAnswer}`);
    lines.push(`Visual Hint: ${p.question.visualHint}`);
  }

  return lines.join('\n');
}

const VALID_VISUAL_TYPES = new Set([
  'number-line',
  'fraction-grid',
  'balance-scale',
  'coordinate-graph',
  'right-triangle',
  'unit-circle',
  'vector-grid',
  'bell-curve',
  'bayes-area',
  'letter-grid',
]);

const VALID_HIGHLIGHTS = new Set([
  'formula',
  'visual',
  'practice',
  'lab',
  'why',
  'intuition',
]);

const VALID_CANVAS_KINDS = new Set([
  'function',
  'area',
  'point',
  'line',
  'vector',
  'circle',
  'rect',
  'polygon',
  'arc',
  'number-line',
  'text',
  'callout',
]);

function normalizeRange(val: unknown, fallback: [number, number]): [number, number] {
  if (
    Array.isArray(val) &&
    val.length === 2 &&
    typeof val[0] === 'number' &&
    typeof val[1] === 'number' &&
    Number.isFinite(val[0]) &&
    Number.isFinite(val[1]) &&
    val[1] > val[0]
  ) {
    return [val[0], val[1]];
  }
  return fallback;
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isPointPair(v: unknown): v is [number, number] {
  return Array.isArray(v) && v.length === 2 && isFiniteNum(v[0]) && isFiniteNum(v[1]);
}

function isValidCanvasPrimitive(raw: unknown): raw is CanvasPrimitive {
  if (!raw || typeof raw !== 'object') return false;
  const el = raw as Record<string, unknown>;
  if (typeof el.kind !== 'string' || !VALID_CANVAS_KINDS.has(el.kind)) return false;
  switch (el.kind) {
    case 'function':
      return typeof el.expr === 'string' && el.expr.trim().length > 0;
    case 'area':
      return typeof el.expr === 'string' && isFiniteNum(el.from) && isFiniteNum(el.to);
    case 'point':
      return isFiniteNum(el.x) && isFiniteNum(el.y);
    case 'line':
    case 'vector':
      return isPointPair(el.from) && isPointPair(el.to);
    case 'circle':
      return isFiniteNum(el.cx) && isFiniteNum(el.cy) && isFiniteNum(el.r) && el.r > 0;
    case 'rect':
      return isFiniteNum(el.x) && isFiniteNum(el.y) && isFiniteNum(el.w) && isFiniteNum(el.h);
    case 'polygon':
      return Array.isArray(el.points) && el.points.length >= 2 && el.points.every(isPointPair);
    case 'arc':
      return (
        isFiniteNum(el.cx) &&
        isFiniteNum(el.cy) &&
        isFiniteNum(el.r) &&
        el.r > 0 &&
        isFiniteNum(el.startDeg) &&
        isFiniteNum(el.endDeg)
      );
    case 'number-line':
      return isFiniteNum(el.min) && isFiniteNum(el.max) && el.max > el.min;
    case 'text':
    case 'callout':
      return isFiniteNum(el.x) && isFiniteNum(el.y) && typeof el.text === 'string' && el.text.length > 0;
    default:
      return false;
  }
}

function normalizeCanvasSpec(parsed: Record<string, unknown>): AgentCanvasSpec | null {
  const rawSteps: unknown[] = Array.isArray(parsed.steps)
    ? parsed.steps
    : Array.isArray(parsed.elements)
      ? [{ caption: typeof parsed.subtitle === 'string' ? parsed.subtitle : undefined, elements: parsed.elements }]
      : [];

  const steps: AgentCanvasStep[] = [];
  for (const s of rawSteps) {
    if (!s || typeof s !== 'object') continue;
    const stepObj = s as Record<string, unknown>;
    const rawEls = Array.isArray(stepObj.elements) ? stepObj.elements : [];
    const elements = rawEls.filter(isValidCanvasPrimitive);
    if (elements.length > 0) {
      steps.push({
        caption: typeof stepObj.caption === 'string' ? stepObj.caption : undefined,
        elements,
      });
    }
  }

  if (steps.length === 0) return null;

  return {
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Math Whiteboard',
    subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : undefined,
    xRange: normalizeRange(parsed.xRange, [-6, 6]),
    yRange: normalizeRange(parsed.yRange, [-4, 4]),
    showAxes: typeof parsed.showAxes === 'boolean' ? parsed.showAxes : true,
    showGrid: typeof parsed.showGrid === 'boolean' ? parsed.showGrid : true,
    steps,
  };
}

const KNOWN_FUNCS = [
  'asin', 'acos', 'atan', 'sqrt', 'ceil', 'floor', 'log10', 'log2',
  'sin', 'cos', 'tan', 'abs', 'exp', 'log', 'ln', 'min', 'max',
];

/**
 * Safe recursive-descent math expression evaluator for f(x) plotting on AgentCanvas.
 * Zero eval() / Function() — CSP-safe in Electron and browsers.
 * Supports scientific notation (1e-3), implicit multiplication (2pix, xsin(x), 2(x+1)),
 * unary minus (-x^2 = -(x^2)), and standard functions.
 */
export function evaluateMathExpr(rawExpr: string, xVal: number): number {
  if (typeof rawExpr !== 'string') return Number.NaN;
  const src = rawExpr
    .replace(/\*\*/g, '^')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, '');

  if (!src) return Number.NaN;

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
      const ch = peek();
      if (ch === '*') {
        consume();
        left *= parseUnary();
      } else if (ch === '/') {
        consume();
        const right = parseUnary();
        left = Math.abs(right) < 1e-12 ? Number.NaN : left / right;
      } else if (isImplicitMulStart(ch)) {
        left *= parseUnary();
      } else {
        break;
      }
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

      // Match known function call longest-first (handles xsin(x), log2(x), etc.)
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
            case 'sin': return Math.sin(a);
            case 'cos': return Math.cos(a);
            case 'tan': return Math.tan(a);
            case 'asin': return Math.asin(a);
            case 'acos': return Math.acos(a);
            case 'atan': return Math.atan(a);
            case 'sqrt': return a < 0 ? Number.NaN : Math.sqrt(a);
            case 'abs': return Math.abs(a);
            case 'ln': return a <= 0 ? Number.NaN : Math.log(a);
            case 'log':
            case 'log10': return a <= 0 ? Number.NaN : Math.log10(a);
            case 'log2': return a <= 0 ? Number.NaN : Math.log2(a);
            case 'exp': return Math.exp(a);
            case 'floor': return Math.floor(a);
            case 'ceil': return Math.ceil(a);
            case 'min': return Math.min(a, b);
            case 'max': return Math.max(a, b);
            default: return Number.NaN;
          }
        }
      }

      // Match constants/variables longest-first so 2pix -> 2 * pi * x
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

const VALID_LESSON_STEPS = new Set<LessonStep>([
  'why',
  'intuition',
  'explore',
  'practice',
  'reflect',
]);

const VALID_LAB_IDS = new Set<LabId>(ROADMAP.map((t) => t.labId));

function normalizeLookupText(s: string): string {
  return cleanDirectoryTitle(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function resolveSkillId(rawQuery: string): string | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  // 1. Exact ID match
  if (getSkillById(trimmed)) return trimmed;

  // 2. Case-insensitive / normalized ID match
  const lower = trimmed.toLowerCase();
  const byId = ALL_SKILLS.find((s) => s.id.toLowerCase() === lower);
  if (byId) return byId.id;

  // 3. "lesson N" or "chapter N" lookup
  const lessonNumMatch = lower.match(/^lesson\s+(\d+)$/);
  if (lessonNumMatch) {
    const idx = Number(lessonNumMatch[1]) - 1;
    if (idx >= 0 && idx < ALL_SKILLS.length) return ALL_SKILLS[idx].id;
  }
  const chapterNumMatch = lower.match(/^(?:chapter|ch\.?|tier)\s+(\d+)$/);
  if (chapterNumMatch) {
    const idx = Number(chapterNumMatch[1]) - 1;
    if (idx >= 0 && idx < ROADMAP.length) return ROADMAP[idx].skills[0].id;
  }

  // 4. Fuzzy token overlap against skill ID + title
  const qNorm = normalizeLookupText(trimmed);
  if (!qNorm) return null;
  const qTokens = qNorm.split(' ').filter((t) => t.length >= 2);
  let bestSkillId: string | null = null;
  let bestScore = 0;

  for (const skill of ALL_SKILLS) {
    const titleNorm = normalizeLookupText(skill.title);
    const idNorm = normalizeLookupText(skill.id);
    if (titleNorm === qNorm) return skill.id;
    let score = 0;
    if (titleNorm.includes(qNorm) || qNorm.includes(titleNorm)) score += 6;
    if (idNorm.includes(qNorm)) score += 4;
    for (const tok of qTokens) {
      if (titleNorm.includes(tok)) score += 2;
      else if (idNorm.includes(tok)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestSkillId = skill.id;
    }
  }

  return bestScore >= 2 ? bestSkillId : null;
}

function resolveLabId(rawQuery: string): LabId | null {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return null;
  if (VALID_LAB_IDS.has(trimmed as LabId)) return trimmed as LabId;

  const qNorm = normalizeLookupText(trimmed);
  if (!qNorm) return null;
  const qTokens = qNorm.split(' ').filter((t) => t.length >= 2);
  let bestLab: LabId | null = null;
  let bestScore = 0;

  for (const tier of ROADMAP) {
    const hay = normalizeLookupText(`${tier.labId} ${tier.labTitle} ${tier.title}`);
    let score = 0;
    if (hay.includes(qNorm)) score += 6;
    for (const tok of qTokens) {
      if (hay.includes(tok)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestLab = tier.labId;
    }
  }

  return bestScore >= 2 ? bestLab : null;
}

export function resolveTutorRoute(raw: unknown): AppRoute | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const rawView = typeof r.view === 'string' ? r.view.trim().toLowerCase() : '';

  if (rawView === 'roadmap' || rawView === 'overview' || rawView === 'home' || rawView === 'path') {
    return { view: 'roadmap' };
  }
  if (rawView === 'journal' || rawView === 'mistakes' || rawView === 'review') {
    return { view: 'journal' };
  }
  if (rawView === 'lesson' || (!rawView && (typeof r.skillId === 'string' || typeof r.skill === 'string'))) {
    const rawSkill =
      typeof r.skillId === 'string'
        ? r.skillId
        : typeof r.skill === 'string'
          ? r.skill
          : typeof r.topic === 'string'
            ? r.topic
            : '';
    const skillId = resolveSkillId(rawSkill);
    if (!skillId) return null;
    const rawStep = typeof r.step === 'string' ? r.step.trim().toLowerCase() : '';
    const step: LessonStep = VALID_LESSON_STEPS.has(rawStep as LessonStep)
      ? (rawStep as LessonStep)
      : 'why';
    return { view: 'lesson', skillId, step };
  }
  if (rawView === 'labs' || rawView === 'lab' || (!rawView && (typeof r.labId === 'string' || typeof r.lab === 'string'))) {
    const rawLab =
      typeof r.labId === 'string'
        ? r.labId
        : typeof r.lab === 'string'
          ? r.lab
          : '';
    const labId = resolveLabId(rawLab);
    if (!labId) return null;
    return { view: 'labs', labId };
  }
  return null;
}

function describeTutorRoute(route: AppRoute): string {
  switch (route.view) {
    case 'roadmap':
      return 'Learning Path';
    case 'journal':
      return 'Journal & Mistakes';
    case 'labs': {
      const tier = ROADMAP.find((t) => t.labId === route.labId);
      return tier ? tier.labTitle : `Lab · ${route.labId}`;
    }
    case 'lesson': {
      const skill = getSkillById(route.skillId);
      const title = skill ? cleanDirectoryTitle(skill.title) : route.skillId;
      const stepLabel = route.step.charAt(0).toUpperCase() + route.step.slice(1);
      return `${title} · ${stepLabel}`;
    }
  }
}

/**
 * Parses tutor response text into prose segments, animated Whiteboard CANVAS blocks,
 * live QuestionVisual blocks, screen highlight tool calls, interactive mini-quizzes,
 * live NAVIGATE tool calls, and optional ACTION chips. Safely hides incomplete trailing <<<... blocks while streaming.
 */
export function parseTutorSegments(raw: string): TutorSegment[] {
  // Only strip an unclosed trailing block (works even when earlier completed blocks exist!)
  const clean = raw.replace(
    /<<<(?:CANVAS|VISUAL|ACTION|NAVIGATE|HIGHLIGHT|QUIZ)(?![\s\S]*>>>)[\s\S]*$/,
    ''
  );

  const regex = /<<<(CANVAS|VISUAL|ACTION|NAVIGATE|HIGHLIGHT|QUIZ)\s*([\s\S]*?)>>>/g;
  const segments: TutorSegment[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(clean)) !== null) {
    const before = clean.slice(lastIdx, match.index).trim();
    if (before) {
      segments.push({ type: 'text', content: before });
    }

    const kind = match[1];
    const jsonBody = match[2].trim();
    try {
      const parsed = JSON.parse(jsonBody) as Record<string, unknown>;
      if (kind === 'CANVAS') {
        const canvas = normalizeCanvasSpec(parsed);
        if (canvas) {
          segments.push({ type: 'canvas', canvas });
        }
      } else if (kind === 'VISUAL' && typeof parsed.type === 'string' && VALID_VISUAL_TYPES.has(parsed.type)) {
        segments.push({ type: 'visual', visual: parsed as unknown as QuestionVisual });
      } else if (kind === 'NAVIGATE') {
        const resolvedRoute = resolveTutorRoute(parsed.route ?? parsed);
        if (resolvedRoute) {
          const label =
            typeof parsed.label === 'string' && parsed.label.trim()
              ? parsed.label.trim()
              : describeTutorRoute(resolvedRoute);
          segments.push({
            type: 'navigate',
            navigate: {
              label,
              route: resolvedRoute,
              reason: typeof parsed.reason === 'string' ? parsed.reason.trim() : undefined,
            },
          });
        }
      } else if (kind === 'ACTION') {
        const resolvedRoute = resolveTutorRoute(parsed.route ?? parsed);
        if (resolvedRoute) {
          const label =
            typeof parsed.label === 'string' && parsed.label.trim()
              ? parsed.label.trim()
              : describeTutorRoute(resolvedRoute);
          segments.push({
            type: 'action',
            action: {
              label,
              route: resolvedRoute,
            },
          });
        }
      } else if (
        kind === 'HIGHLIGHT' &&
        typeof parsed.target === 'string' &&
        VALID_HIGHLIGHTS.has(parsed.target)
      ) {
        segments.push({
          type: 'highlight',
          highlight: {
            target: parsed.target as TutorHighlightSpec['target'],
            caption: typeof parsed.caption === 'string' ? parsed.caption : undefined,
          },
        });
      } else if (
        kind === 'QUIZ' &&
        typeof parsed.prompt === 'string' &&
        Array.isArray(parsed.choices) &&
        parsed.choices.length >= 2 &&
        typeof parsed.correctIndex === 'number' &&
        Number.isInteger(parsed.correctIndex) &&
        parsed.correctIndex >= 0 &&
        parsed.correctIndex < parsed.choices.length
      ) {
        segments.push({
          type: 'quiz',
          quiz: {
            prompt: parsed.prompt,
            choices: parsed.choices.map(String),
            correctIndex: parsed.correctIndex,
            explanation: typeof parsed.explanation === 'string' ? parsed.explanation : '',
          },
        });
      }
    } catch {
      // Ignore malformed JSON block gracefully
    }

    lastIdx = match.index + match[0].length;
  }

  const tail = clean.slice(lastIdx).trim();
  if (tail) {
    segments.push({ type: 'text', content: tail });
  }

  return segments;
}
