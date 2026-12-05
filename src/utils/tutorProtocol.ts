import type { LabId, Question, QuestionVisual, SkillDefinition, TierDefinition } from '../types/math';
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

export type TutorSegment =
  | { type: 'text'; content: string }
  | { type: 'visual'; visual: QuestionVisual }
  | { type: 'action'; action: TutorActionSpec }
  | { type: 'highlight'; highlight: TutorHighlightSpec }
  | { type: 'quiz'; quiz: TutorMiniQuizSpec };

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
    'AGENT TOOLS — You can actively control the app and render interactive components using these exact blocks (do NOT wrap them in markdown code fences):',
    '1. Draw a live interactive diagram inside your reply:',
    '<<<VISUAL',
    '{"type":"number-line","min":-6,"max":6,"start":-2,"jump":5,"label":"Jump +5 right"}',
    '>>>',
    'Supported visual types: number-line, fraction-grid, balance-scale, coordinate-graph, right-triangle, unit-circle, vector-grid, bell-curve, bayes-area, letter-grid.',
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
    '4. Offer a one-click navigation jump to any 3D/2D Lab or Lesson:',
    '<<<ACTION',
    '{"label":"Open 3D Waves & Helix Lab","route":{"view":"labs","labId":"trig-wave"}}',
    '>>>',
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
      lines.push(`Active Lesson Tab: ${snap.lessonStep}`);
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

/**
 * Parses tutor response text into prose segments, live QuestionVisual blocks,
 * screen highlight tool calls, interactive mini-quizzes, and navigation actions.
 * Safely hides incomplete trailing <<<... blocks while streaming.
 */
export function parseTutorSegments(raw: string): TutorSegment[] {
  const clean = raw.replace(/<<<(?:VISUAL|ACTION|HIGHLIGHT|QUIZ)[\s\S]*$/, (match) =>
    match.includes('>>>') ? match : ''
  );

  const regex = /<<<(VISUAL|ACTION|HIGHLIGHT|QUIZ)\s*([\s\S]*?)>>>/g;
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
      if (kind === 'VISUAL' && typeof parsed.type === 'string' && VALID_VISUAL_TYPES.has(parsed.type)) {
        segments.push({ type: 'visual', visual: parsed as unknown as QuestionVisual });
      } else if (
        kind === 'ACTION' &&
        typeof parsed.label === 'string' &&
        parsed.route &&
        typeof parsed.route === 'object'
      ) {
        segments.push({
          type: 'action',
          action: {
            label: parsed.label,
            route: parsed.route as AppRoute,
          },
        });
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
        typeof parsed.correctIndex === 'number'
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
