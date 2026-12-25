import type { LabId, Question, QuestionChoice, QuestionVisual, SkillDefinition, TierDefinition } from '../../types/math';
import type { AppRoute, LessonStep } from '../router';
import type { MathVerifySpec } from '../mathVerifier';
import type { AgentSoulId } from '../tutorClient';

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

export interface StudyMemorySnapshot {
  dailyStreak: number;
  totalMinutes: number;
  totalAnswered: number;
  dueReviewSkills: { id: string; title: string; smartScore: number }[];
  weakestSkills: { id: string; title: string; smartScore: number; attempts: number }[];
  unresolvedMistakes: {
    id: string;
    skillId: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
  }[];
  recentAttemptsSummary?: string;
  currentAhaNote?: string;
  savedWhiteboards?: { id: string; title: string; subtitle?: string | null }[];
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
  studyMemory?: StudyMemorySnapshot;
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

export interface TutorLabControlSpec {
  labId?: LabId;
  dimension?: '2d' | '3d';
  preset3D?: string;
  preset2D?: Record<string, number>;
  cameraPreset?: string;
  label?: string;
}

export interface TutorSaveNoteSpec {
  skillId?: string;
  note: string;
  mode?: 'append' | 'replace';
}

export interface TutorResolveMistakeSpec {
  mistakeId: string;
  summary?: string;
}

export interface TutorPracticeProblemSpec {
  skillId?: string;
  prompt: string;
  promptLatex?: string;
  kind: 'number' | 'fraction' | 'choice';
  correctAnswer: string;
  displayAnswerLatex?: string;
  choices?: QuestionChoice[];
  visual?: QuestionVisual;
  visualHint: string;
  walkthroughSteps: string[];
  tier?: 1 | 2 | 3;
  numericTolerance?: number;
}

export type TutorWorkspaceAction =
  | 'open_placement'
  | 'open_split_board'
  | 'close_split_board'
  | 'toggle_sidebar'
  | 'hide_sidebar'
  | 'show_sidebar'
  | 'open_whiteboard'
  | 'open_settings';

export interface TutorWorkspaceSpec {
  action: TutorWorkspaceAction;
  whiteboardId?: string;
  whiteboardQuery?: string;
  label?: string;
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

/**
 * Interactive parameter slider definition for an AgentCanvas diagram.
 */
export interface AgentCanvasParam {
  name: string;
  label?: string;
  min: number;
  max: number;
  step?: number;
  default: number;
}

/**
 * A numeric coordinate or expression string evaluated against live parameter slider values.
 */
export type CanvasCoordExpr = number | string;

export interface UserStroke {
  color: string;
  points: [number, number][]; // in math coordinates
}

export type CanvasPrimitive =
  | {
      kind: 'function';
      expr: string;
      color?: string;
      label?: string;
      domain?: [CanvasCoordExpr, CanvasCoordExpr];
      dashed?: boolean;
      width?: number;
    }
  | {
      kind: 'area';
      expr: string;
      from: CanvasCoordExpr;
      to: CanvasCoordExpr;
      color?: string;
      label?: string;
    }
  | {
      kind: 'point';
      x: CanvasCoordExpr;
      y: CanvasCoordExpr;
      label?: string;
      color?: string;
      pulse?: boolean;
    }
  | {
      kind: 'line';
      from: [CanvasCoordExpr, CanvasCoordExpr];
      to: [CanvasCoordExpr, CanvasCoordExpr];
      color?: string;
      dashed?: boolean;
      label?: string;
      width?: number;
    }
  | {
      kind: 'vector';
      from: [CanvasCoordExpr, CanvasCoordExpr];
      to: [CanvasCoordExpr, CanvasCoordExpr];
      color?: string;
      label?: string;
    }
  | {
      kind: 'circle';
      cx: CanvasCoordExpr;
      cy: CanvasCoordExpr;
      r: CanvasCoordExpr;
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'rect';
      x: CanvasCoordExpr;
      y: CanvasCoordExpr;
      w: CanvasCoordExpr;
      h: CanvasCoordExpr;
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'polygon';
      points: [CanvasCoordExpr, CanvasCoordExpr][];
      color?: string;
      fill?: boolean;
      label?: string;
    }
  | {
      kind: 'arc';
      cx: CanvasCoordExpr;
      cy: CanvasCoordExpr;
      r: CanvasCoordExpr;
      startDeg: CanvasCoordExpr;
      endDeg: CanvasCoordExpr;
      color?: string;
      label?: string;
    }
  | {
      kind: 'number-line';
      min: number;
      max: number;
      y?: number;
      marks?: { value: CanvasCoordExpr; label?: string; color?: string }[];
      jumps?: { from: CanvasCoordExpr; to: CanvasCoordExpr; label?: string; color?: string }[];
    }
  | {
      kind: 'text';
      x: CanvasCoordExpr;
      y: CanvasCoordExpr;
      text: string;
      color?: string;
      size?: 'sm' | 'md' | 'lg';
    }
  | {
      kind: 'callout';
      x: CanvasCoordExpr;
      y: CanvasCoordExpr;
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
  params?: AgentCanvasParam[];
  steps: AgentCanvasStep[];
}

export type TutorSegment =
  | { type: 'text'; content: string }
  | { type: 'canvas'; canvas: AgentCanvasSpec }
  | { type: 'visual'; visual: QuestionVisual }
  | { type: 'action'; action: TutorActionSpec }
  | { type: 'navigate'; navigate: TutorNavigateSpec }
  | { type: 'lab_control'; labControl: TutorLabControlSpec }
  | { type: 'save_note'; saveNote: TutorSaveNoteSpec }
  | { type: 'resolve_mistake'; resolveMistake: TutorResolveMistakeSpec }
  | { type: 'practice_set'; practice: TutorPracticeProblemSpec }
  | { type: 'verify_math'; verify: MathVerifySpec }
  | { type: 'workspace'; workspace: TutorWorkspaceSpec }
  | { type: 'highlight'; highlight: TutorHighlightSpec }
  | { type: 'quiz'; quiz: TutorMiniQuizSpec };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** Optional cleaner label shown in the UI when a starter button sends a detailed tool prompt */
  displayContent?: string;
  soul?: AgentSoulId;
  pinned?: PinnedContext | null;
  imageThumbs?: string[];
  error?: string;
}
