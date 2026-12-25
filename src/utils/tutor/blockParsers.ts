import type { LabId, QuestionChoice, QuestionVisual } from '../../types/math';
import { ALL_SKILLS, getSkillById, ROADMAP } from '../../curriculum/roadmap';
import type { AppRoute, LessonStep } from '../router';
import { parseMathAnswer } from '../mathEval';
import type { MathVerifySpec } from '../mathVerifier';
import { evaluateMathExpr } from './mathExprEval';
import type {
  AgentCanvasParam,
  AgentCanvasSpec,
  AgentCanvasStep,
  CanvasCoordExpr,
  CanvasPrimitive,
  TutorHighlightSpec,
  TutorLabControlSpec,
  TutorPracticeProblemSpec,
  TutorSegment,
  TutorWorkspaceAction,
} from './types';

export function cleanDirectoryTitle(title: string): string {
  return title
    .replace(/\$/g, '')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ')
    .trim();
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

const VALID_LESSON_STEPS = new Set<LessonStep>([
  'why',
  'intuition',
  'explore',
  'practice',
  'reflect',
]);

const VALID_LAB_IDS = new Set<LabId>(ROADMAP.map((t) => t.labId));

const VALID_WORKSPACE_ACTIONS = new Set<TutorWorkspaceAction>([
  'open_placement',
  'open_split_board',
  'close_split_board',
  'toggle_sidebar',
  'hide_sidebar',
  'show_sidebar',
  'open_whiteboard',
  'open_settings',
]);

const VALID_PARAM_NAME = /^[a-zA-Z][a-zA-Z0-9_]*$/;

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

function isValidCoordExpr(v: unknown, paramDefaults?: Record<string, number>): v is CanvasCoordExpr {
  if (isFiniteNum(v)) return true;
  if (typeof v === 'string' && v.trim().length > 0) {
    const val = evaluateMathExpr(v, 0, paramDefaults);
    return Number.isFinite(val);
  }
  return false;
}

function isValidPointPair(
  v: unknown,
  paramDefaults?: Record<string, number>
): v is [CanvasCoordExpr, CanvasCoordExpr] {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    isValidCoordExpr(v[0], paramDefaults) &&
    isValidCoordExpr(v[1], paramDefaults)
  );
}

function evalPositiveCoord(v: unknown, paramDefaults?: Record<string, number>): boolean {
  if (isFiniteNum(v)) return v > 0;
  if (typeof v === 'string' && v.trim().length > 0) {
    const val = evaluateMathExpr(v, 0, paramDefaults);
    return Number.isFinite(val) && val > 0;
  }
  return false;
}

function normalizeCanvasParams(raw: unknown): AgentCanvasParam[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: AgentCanvasParam[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (out.length >= 8) break;
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name || !VALID_PARAM_NAME.test(name)) continue;
    const lower = name.toLowerCase();
    if (seen.has(lower) || lower === 'x' || lower === 't') continue;
    if (!isFiniteNum(obj.min) || !isFiniteNum(obj.max) || obj.max <= obj.min) continue;
    const rawDef = isFiniteNum(obj.default) ? obj.default : (obj.min + obj.max) / 2;
    const clampedDef = Math.min(obj.max, Math.max(obj.min, rawDef));
    const step = isFiniteNum(obj.step) && obj.step > 0 ? obj.step : undefined;
    const label = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : undefined;
    seen.add(lower);
    out.push({
      name,
      label,
      min: obj.min,
      max: obj.max,
      step,
      default: clampedDef,
    });
  }
  return out.length > 0 ? out : undefined;
}

function isValidCanvasPrimitive(
  raw: unknown,
  paramDefaults?: Record<string, number>
): raw is CanvasPrimitive {
  if (!raw || typeof raw !== 'object') return false;
  const el = raw as Record<string, unknown>;
  if (typeof el.kind !== 'string' || !VALID_CANVAS_KINDS.has(el.kind)) return false;
  switch (el.kind) {
    case 'function':
      return typeof el.expr === 'string' && el.expr.trim().length > 0;
    case 'area':
      return (
        typeof el.expr === 'string' &&
        el.expr.trim().length > 0 &&
        isValidCoordExpr(el.from, paramDefaults) &&
        isValidCoordExpr(el.to, paramDefaults)
      );
    case 'point':
      return isValidCoordExpr(el.x, paramDefaults) && isValidCoordExpr(el.y, paramDefaults);
    case 'line':
    case 'vector':
      return isValidPointPair(el.from, paramDefaults) && isValidPointPair(el.to, paramDefaults);
    case 'circle':
      return (
        isValidCoordExpr(el.cx, paramDefaults) &&
        isValidCoordExpr(el.cy, paramDefaults) &&
        evalPositiveCoord(el.r, paramDefaults)
      );
    case 'rect':
      return (
        isValidCoordExpr(el.x, paramDefaults) &&
        isValidCoordExpr(el.y, paramDefaults) &&
        isValidCoordExpr(el.w, paramDefaults) &&
        isValidCoordExpr(el.h, paramDefaults)
      );
    case 'polygon':
      return (
        Array.isArray(el.points) &&
        el.points.length >= 2 &&
        el.points.every((pt) => isValidPointPair(pt, paramDefaults))
      );
    case 'arc':
      return (
        isValidCoordExpr(el.cx, paramDefaults) &&
        isValidCoordExpr(el.cy, paramDefaults) &&
        evalPositiveCoord(el.r, paramDefaults) &&
        isValidCoordExpr(el.startDeg, paramDefaults) &&
        isValidCoordExpr(el.endDeg, paramDefaults)
      );
    case 'number-line':
      return isFiniteNum(el.min) && isFiniteNum(el.max) && el.max > el.min;
    case 'text':
    case 'callout':
      return (
        isValidCoordExpr(el.x, paramDefaults) &&
        isValidCoordExpr(el.y, paramDefaults) &&
        typeof el.text === 'string' &&
        el.text.length > 0
      );
    default:
      return false;
  }
}

function normalizeCanvasSpec(parsed: Record<string, unknown>): AgentCanvasSpec | null {
  const params = normalizeCanvasParams(parsed.params);
  const paramDefaults = params
    ? Object.fromEntries(params.map((p) => [p.name, p.default]))
    : undefined;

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
    const elements = rawEls.filter((el) => isValidCanvasPrimitive(el, paramDefaults));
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
    params,
    steps,
  };
}

function normalizeLookupText(s: string): string {
  return cleanDirectoryTitle(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function resolveSkillId(rawQuery: string): string | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  if (getSkillById(trimmed)) return trimmed;

  const lower = trimmed.toLowerCase();
  const byId = ALL_SKILLS.find((s) => s.id.toLowerCase() === lower);
  if (byId) return byId.id;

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

export function resolveLabId(rawQuery: string): LabId | null {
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

function normalizeLabControl(parsed: Record<string, unknown>): TutorLabControlSpec | null {
  const rawLab =
    typeof parsed.labId === 'string'
      ? parsed.labId
      : typeof parsed.lab === 'string'
        ? parsed.lab
        : '';
  const labId = rawLab ? resolveLabId(rawLab) ?? undefined : undefined;
  const dimension =
    parsed.dimension === '2d' || parsed.dimension === '3d' ? parsed.dimension : undefined;
  const preset3D =
    typeof parsed.preset3D === 'string' && parsed.preset3D.trim()
      ? parsed.preset3D.trim()
      : typeof parsed.preset === 'string' && parsed.preset.trim()
        ? parsed.preset.trim()
        : undefined;
  const cameraPreset =
    typeof parsed.cameraPreset === 'string' && parsed.cameraPreset.trim()
      ? parsed.cameraPreset.trim()
      : typeof parsed.camera === 'string' && parsed.camera.trim()
        ? parsed.camera.trim()
        : undefined;

  let preset2D: Record<string, number> | undefined;
  if (parsed.preset2D && typeof parsed.preset2D === 'object' && !Array.isArray(parsed.preset2D)) {
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed.preset2D as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v;
    }
    if (Object.keys(clean).length > 0) preset2D = clean;
  }

  if (!labId && !dimension && !preset3D && !preset2D && !cameraPreset) return null;

  return {
    labId,
    dimension,
    preset3D,
    preset2D,
    cameraPreset,
    label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label.trim() : undefined,
  };
}

function normalizePracticeProblem(parsed: Record<string, unknown>): TutorPracticeProblemSpec | null {
  const prompt = typeof parsed.prompt === 'string' ? parsed.prompt.trim() : '';
  const correctAnswer =
    typeof parsed.correctAnswer === 'string'
      ? parsed.correctAnswer.trim()
      : typeof parsed.correctAnswer === 'number' && Number.isFinite(parsed.correctAnswer)
        ? String(parsed.correctAnswer)
        : '';
  const kind =
    parsed.kind === 'number' || parsed.kind === 'fraction' || parsed.kind === 'choice'
      ? parsed.kind
      : null;

  if (!prompt || !correctAnswer || !kind) return null;

  if (kind === 'number' || kind === 'fraction') {
    if (parseMathAnswer(correctAnswer) === null) return null;
  }

  let choices: QuestionChoice[] | undefined;
  if (kind === 'choice') {
    if (!Array.isArray(parsed.choices) || parsed.choices.length < 2) return null;
    choices = parsed.choices
      .map((c) => {
        if (typeof c === 'string') return { label: c, value: c };
        if (c && typeof c === 'object') {
          const obj = c as Record<string, unknown>;
          const label = typeof obj.label === 'string' ? obj.label : String(obj.value ?? '');
          const value = typeof obj.value === 'string' ? obj.value : label;
          const latex = typeof obj.latex === 'string' ? obj.latex : undefined;
          if (!label || !value) return null;
          return { label, value, latex };
        }
        return null;
      })
      .filter((c): c is QuestionChoice => c !== null);
    if (choices.length < 2) return null;
    const hasMatch = choices.some(
      (c) => c.value.trim().toLowerCase() === correctAnswer.toLowerCase()
    );
    if (!hasMatch) return null;
  }

  const rawSkill =
    typeof parsed.skillId === 'string'
      ? parsed.skillId
      : typeof parsed.skill === 'string'
        ? parsed.skill
        : '';
  const skillId = rawSkill ? resolveSkillId(rawSkill) ?? undefined : undefined;

  let visual: QuestionVisual | undefined;
  if (
    parsed.visual &&
    typeof parsed.visual === 'object' &&
    typeof (parsed.visual as Record<string, unknown>).type === 'string' &&
    VALID_VISUAL_TYPES.has((parsed.visual as Record<string, unknown>).type as string)
  ) {
    visual = parsed.visual as unknown as QuestionVisual;
  }

  const walkthroughSteps = Array.isArray(parsed.walkthroughSteps)
    ? parsed.walkthroughSteps.map(String).filter((s) => s.trim().length > 0)
    : [];

  const tier =
    parsed.tier === 1 || parsed.tier === 2 || parsed.tier === 3 ? parsed.tier : 2;

  return {
    skillId,
    prompt,
    promptLatex: typeof parsed.promptLatex === 'string' ? parsed.promptLatex : undefined,
    kind,
    correctAnswer,
    displayAnswerLatex:
      typeof parsed.displayAnswerLatex === 'string' ? parsed.displayAnswerLatex : correctAnswer,
    choices,
    visual,
    visualHint:
      typeof parsed.visualHint === 'string' && parsed.visualHint.trim()
        ? parsed.visualHint.trim()
        : 'Break the expression into smaller steps and check your signs.',
    walkthroughSteps:
      walkthroughSteps.length > 0
        ? walkthroughSteps
        : [`Verify the result step by step to arrive at $${correctAnswer}$.`],
    tier,
    numericTolerance:
      typeof parsed.numericTolerance === 'number' && parsed.numericTolerance > 0
        ? parsed.numericTolerance
        : undefined,
  };
}

function normalizeMathVerify(parsed: Record<string, unknown>): MathVerifySpec | null {
  const mode = typeof parsed.mode === 'string' ? parsed.mode.trim().toLowerCase() : '';
  const label = typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label.trim() : undefined;

  if (mode === 'eval' && typeof parsed.expr === 'string' && parsed.expr.trim()) {
    return {
      mode: 'eval',
      expr: parsed.expr.trim(),
      expected:
        parsed.expected !== undefined && parsed.expected !== null
          ? String(parsed.expected)
          : undefined,
      label,
    };
  }
  if (
    mode === 'equiv' &&
    typeof parsed.lhs === 'string' &&
    parsed.lhs.trim() &&
    typeof parsed.rhs === 'string' &&
    parsed.rhs.trim()
  ) {
    return {
      mode: 'equiv',
      lhs: parsed.lhs.trim(),
      rhs: parsed.rhs.trim(),
      label,
    };
  }
  if (mode === 'steps' && Array.isArray(parsed.steps)) {
    const steps = parsed.steps.map(String).map((s) => s.trim()).filter(Boolean);
    if (steps.length >= 2) {
      return { mode: 'steps', steps, label };
    }
  }
  if (
    mode === 'calculus' &&
    (parsed.op === 'derivative' || parsed.op === 'integral') &&
    typeof parsed.expr === 'string' &&
    parsed.expr.trim()
  ) {
    if (parsed.op === 'derivative' && isFiniteNum(parsed.at)) {
      return {
        mode: 'calculus',
        op: 'derivative',
        expr: parsed.expr.trim(),
        at: parsed.at,
        expected:
          parsed.expected !== undefined && parsed.expected !== null
            ? String(parsed.expected)
            : undefined,
        label,
      };
    }
    if (parsed.op === 'integral' && isFiniteNum(parsed.from) && isFiniteNum(parsed.to)) {
      return {
        mode: 'calculus',
        op: 'integral',
        expr: parsed.expr.trim(),
        from: parsed.from,
        to: parsed.to,
        expected:
          parsed.expected !== undefined && parsed.expected !== null
            ? String(parsed.expected)
            : undefined,
        label,
      };
    }
  }
  return null;
}

const ALL_TOOL_TAGS =
  'CANVAS|VISUAL|ACTION|NAVIGATE|LAB_CONTROL|SAVE_NOTE|RESOLVE_MISTAKE|PRACTICE_SET|VERIFY_MATH|WORKSPACE|HIGHLIGHT|QUIZ';

export const TUTOR_TOOL_BLOCK_STRIP_REGEX = new RegExp(
  `(?:\`\`\`[a-zA-Z0-9_-]*\\s*\\n?)?<<<(?:${ALL_TOOL_TAGS})[\\s\\S]*?>>>(?:\\s*\\n?\`\`\`)?`,
  'g'
);

/**
 * Unwraps accidental markdown code fences surrounding <<<TOOL ... >>> blocks
 * while preserving legitimate code fences elsewhere in the prose.
 */
function stripAccidentalToolFences(raw: string): string {
  // Unwrap completed fenced tool blocks: ```json\n<<<CANVAS ... >>>\n```
  let out = raw.replace(
    new RegExp(
      `\`\`\`[a-zA-Z0-9_-]*[ \\t]*\\r?\\n?(<<<(?:${ALL_TOOL_TAGS})[\\s\\S]*?>>>)[ \\t]*\\r?\\n?\`\`\``,
      'g'
    ),
    '$1'
  );
  // Hide a trailing unclosed fence that starts a <<<TOOL block while streaming
  out = out.replace(
    new RegExp(
      `\`\`\`[a-zA-Z0-9_-]*[ \\t]*\\r?\\n?<<<(?:${ALL_TOOL_TAGS})(?![\\s\\S]*>>>)[\\s\\S]*$`
    ),
    ''
  );
  return out;
}

/**
 * Parses tutor response text into prose segments and structured agent tool calls.
 * Safely hides incomplete trailing <<<... blocks while streaming and strips accidental code fences.
 */
export function parseTutorSegments(raw: string): TutorSegment[] {
  const unfenced = stripAccidentalToolFences(raw);
  // Only strip an unclosed trailing block (works even when earlier completed blocks exist!)
  const clean = unfenced.replace(
    new RegExp(`<<<(?:${ALL_TOOL_TAGS})(?![\\s\\S]*>>>)[\\s\\S]*$`),
    ''
  );

  const regex = new RegExp(`<<<(${ALL_TOOL_TAGS})\\s*([\\s\\S]*?)>>>`, 'g');
  const segments: TutorSegment[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(clean)) !== null) {
    const before = clean.slice(lastIdx, match.index).trim();
    if (before) {
      segments.push({ type: 'text', content: before });
    }

    const kind = match[1];
    const jsonBody = match[2]
      .trim()
      .replace(/^```[a-zA-Z0-9_-]*\s*\r?\n?/, '')
      .replace(/\r?\n?```\s*$/, '')
      .trim();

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
      } else if (kind === 'LAB_CONTROL') {
        const labControl = normalizeLabControl(parsed);
        if (labControl) {
          segments.push({ type: 'lab_control', labControl });
        }
      } else if (kind === 'SAVE_NOTE') {
        const note = typeof parsed.note === 'string' ? parsed.note.trim() : '';
        if (note) {
          const rawSkill =
            typeof parsed.skillId === 'string'
              ? parsed.skillId
              : typeof parsed.skill === 'string'
                ? parsed.skill
                : '';
          const skillId = rawSkill ? resolveSkillId(rawSkill) ?? undefined : undefined;
          segments.push({
            type: 'save_note',
            saveNote: {
              skillId,
              note,
              mode: parsed.mode === 'replace' ? 'replace' : 'append',
            },
          });
        }
      } else if (kind === 'RESOLVE_MISTAKE') {
        const mistakeId =
          typeof parsed.mistakeId === 'string'
            ? parsed.mistakeId.trim()
            : typeof parsed.id === 'string'
              ? parsed.id.trim()
              : '';
        if (mistakeId) {
          segments.push({
            type: 'resolve_mistake',
            resolveMistake: {
              mistakeId,
              summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : undefined,
            },
          });
        }
      } else if (kind === 'PRACTICE_SET') {
        const practice = normalizePracticeProblem(parsed);
        if (practice) {
          segments.push({ type: 'practice_set', practice });
        }
      } else if (kind === 'VERIFY_MATH') {
        const verify = normalizeMathVerify(parsed);
        if (verify) {
          segments.push({ type: 'verify_math', verify });
        }
      } else if (kind === 'WORKSPACE') {
        const action = typeof parsed.action === 'string' ? parsed.action.trim() : '';
        if (VALID_WORKSPACE_ACTIONS.has(action as TutorWorkspaceAction)) {
          segments.push({
            type: 'workspace',
            workspace: {
              action: action as TutorWorkspaceAction,
              whiteboardId:
                typeof parsed.whiteboardId === 'string' ? parsed.whiteboardId.trim() : undefined,
              whiteboardQuery:
                typeof parsed.whiteboardQuery === 'string'
                  ? parsed.whiteboardQuery.trim()
                  : typeof parsed.query === 'string'
                    ? parsed.query.trim()
                    : undefined,
              label:
                typeof parsed.label === 'string' && parsed.label.trim()
                  ? parsed.label.trim()
                  : undefined,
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
