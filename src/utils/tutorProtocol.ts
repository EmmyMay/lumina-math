import type { LabId, Question, QuestionVisual, SkillDefinition, TierDefinition } from '../types/math';
import type { AppRoute, LessonStep } from './router';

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
  unresolvedMistakesCount: number;
  masteredSkillsCount: number;
  totalSkillsCount: number;
}

export interface TutorActionSpec {
  label: string;
  route: AppRoute;
}

export type TutorSegment =
  | { type: 'text'; content: string }
  | { type: 'visual'; visual: QuestionVisual }
  | { type: 'action'; action: TutorActionSpec };

export function buildTutorSystemPrompt(): string {
  return [
    'You are Lumina, an encouraging, crystal-clear math tutor living directly inside the Lumina Math desktop studio.',
    'Style: warm, visual, intuitive (3Blue1Brown / Khan Academy vibe). Never talk down to the learner. Keep explanations concise, structured, and easy to scan.',
    'Math formatting: wrap inline math in single dollars like $2x + 3 = 11$ and display equations in $$...$$. Never use raw unescaped currency $ signs inside math; write "dollars" instead.',
    'Pedagogy: When the learner is on an active Practice question they have NOT answered yet, give a gentle Socratic nudge or explain the core concept first without spoiling the final number unless they explicitly ask for the full solution.',
    'Visual Diagrams: Whenever a visual picture makes the explanation click faster, you MAY embed a live diagram block using this exact syntax:',
    '<<<VISUAL',
    '{"type":"number-line","min":-6,"max":6,"start":-2,"jump":5,"label":"Jump +5 right"}',
    '>>>',
    'Supported visual types (only use valid JSON matching one of these shapes):',
    '- {"type":"number-line","min":-8,"max":8,"start":-3,"jump":5,"label":"..."}',
    '- {"type":"fraction-grid","rows":2,"cols":4,"shaded":6,"label":"..."}',
    '- {"type":"balance-scale","leftX":2,"leftUnits":3,"rightX":0,"rightUnits":11,"label":"..."}',
    '- {"type":"coordinate-graph","min":-5,"max":5,"lines":[{"m":2,"b":-1,"color":"#38bdf8"}],"points":[{"x":0,"y":-1,"label":"(0,-1)"}]}',
    '- {"type":"right-triangle","aLabel":"3","bLabel":"4","cLabel":"5","aRatio":3,"bRatio":4}',
    '- {"type":"unit-circle","angleDeg":30,"highlight":"sin"}',
    '- {"type":"vector-grid","vectors":[{"x":2,"y":1,"label":"u","color":"#38bdf8"},{"x":1,"y":2,"label":"v","color":"#fbbf24"}],"showParallelogram":true}',
    '- {"type":"bell-curve","mean":100,"std":15,"shadeFromZ":-1,"shadeToZ":1,"caption":"68% within 1 std"}',
    '- {"type":"letter-grid","cols":["A","B","C","D","E"],"rows":4,"markers":[{"col":"C","row":3,"label":"Park","color":"#34d399"}],"highlight":{"col":"C","row":3}}',
    'Navigation Actions: You MAY also offer a one-click jump chip to an interactive lab:',
    '<<<ACTION',
    '{"label":"Explore in 3D Waves & Helix Lab","route":{"view":"labs","labId":"trig-wave"}}',
    '>>>',
    'Do not wrap VISUAL or ACTION blocks in markdown code fences.',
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

/**
 * Parses tutor response text into prose segments, live QuestionVisual blocks,
 * and clickable Action chips. Safely hides incomplete trailing <<<VISUAL/<<<ACTION
 * blocks while streaming.
 */
export function parseTutorSegments(raw: string): TutorSegment[] {
  // Strip any incomplete trailing <<<VISUAL or <<<ACTION block during live streaming
  const clean = raw.replace(/<<<(?:VISUAL|ACTION)[\s\S]*$/, (match) =>
    match.includes('>>>') ? match : ''
  );

  const regex = /<<<(VISUAL|ACTION)\s*([\s\S]*?)>>>/g;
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
