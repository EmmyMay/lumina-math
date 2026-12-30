export type TierId =
  | 'tier-foundations'
  | 'tier-0'
  | 'tier-1'
  | 'tier-2'
  | 'tier-3'
  | 'tier-4'
  | 'tier-5'
  | 'tier-6'
  | 'tier-7';

export type LabId =
  | 'arithmetic-studio'
  | 'number-sense'
  | 'balance-scale'
  | 'algebra-field'
  | 'geometry-sdf'
  | 'trig-wave'
  | 'linear-warp'
  | 'calculus-zoom'
  | 'probability-lab';

export type QuestionTier = 1 | 2 | 3;

export interface SkillStory {
  whyItFeelsWeird: string;
  intuition: string;
  realWorld: string;
  commonTrap: string;
  keyIdeaLatex: string;
  keyIdeaCaption: string;
}

export interface DiscoveryChallenge {
  id: number;
  prompt: string;
  hint: string;
}

export interface MentalTrick {
  title: string;
  rule: string;
  example?: string;
}

export interface SkillDefinition {
  id: string;
  tierId: TierId;
  order: number;
  title: string;
  shortDesc: string;
  labId: LabId;
  labPreset?: Record<string, number>;
  discoveryChallenges: DiscoveryChallenge[];
  story: SkillStory;
}

export interface TierDefinition {
  id: TierId;
  index: number;
  title: string;
  subtitle: string;
  tagline: string;
  accent: string;
  labId: LabId;
  labTitle: string;
  whyItChangesLife: string;
  skills: SkillDefinition[];
}

export interface QuestionChoice {
  label: string;
  value: string;
  latex?: string;
}

export type QuestionKind =
  | 'number'
  | 'choice'
  | 'fraction'
  | 'plot-number-line'
  | 'shade-grid'
  | 'plot-point'
  | 'plot-letter-grid';

export type QuestionVisual =
  | {
      type: 'number-line';
      min: number;
      max: number;
      start?: number;
      jump?: number;
      highlight?: number;
      label?: string;
    }
  | {
      type: 'fraction-grid';
      rows: number;
      cols: number;
      shaded?: number;
      secondaryShaded?: number;
      label?: string;
    }
  | {
      type: 'area-model';
      rowParts: number[];
      colParts: number[];
      totalLabel?: string;
      hideColLabels?: boolean;
      label?: string;
    }
  | {
      type: 'balance-scale';
      leftX: number;
      leftUnits: number;
      rightX: number;
      rightUnits: number;
      rightLabel?: string;
      label?: string;
    }
  | {
      type: 'coordinate-graph';
      min: number;
      max: number;
      lines?: { m: number; b: number; color?: string; label?: string }[];
      parabola?: { a: number; b: number; c: number; color?: string };
      expCurve?: { base: number; scale?: number; color?: string };
      points?: { x: number; y: number; label?: string; color?: string }[];
      riseRun?: { x1: number; y1: number; x2: number; y2: number };
      shadeArea?: { fn: 'line' | 'parabola'; m?: number; b?: number; a?: number; from: number; to: number };
      caption?: string;
    }
  | {
      type: 'right-triangle';
      aLabel: string;
      bLabel: string;
      cLabel: string;
      angleLabel?: string;
      aRatio?: number;
      bRatio?: number;
      hideRightAngle?: boolean;
    }
  | {
      type: 'unit-circle';
      angleDeg: number;
      highlight?: 'sin' | 'cos' | 'both' | 'radian';
      radiusLabel?: string;
    }
  | {
      type: 'vector-grid';
      vectors: { x: number; y: number; label: string; color: string }[];
      showParallelogram?: boolean;
    }
  | {
      type: 'bell-curve';
      mean: number;
      std: number;
      shadeFromZ: number;
      shadeToZ: number;
      caption?: string;
    }
  | {
      type: 'bayes-area';
      baseRate: number;
      sensitivity: number;
      falsePositiveRate: number;
      caption?: string;
    }
  | {
      type: 'letter-grid';
      cols: string[];
      rows: number;
      markers?: { col: string; row: number; label: string; color?: string }[];
      highlight?: { col: string; row: number };
      caption?: string;
    };

export interface Question {
  id: string;
  skillId: string;
  tier: QuestionTier;
  prompt: string;
  promptLatex?: string;
  visual?: QuestionVisual;
  kind: QuestionKind;
  placeholder?: string;
  choices?: QuestionChoice[];
  correctAnswer: string;
  displayAnswerLatex?: string;
  numericTolerance?: number;
  visualHint: string;
  walkthroughSteps: string[];
  encouragement?: string;
}

export interface SkillProgress {
  skillId: string;
  smartScore: number; // 0..100
  attempts: number;
  correct: number;
  streak: number;
  bestStreak: number;
  lastPracticedAt: number | null;
  nextReviewAt: number | null;
  srsStage: number;
  completedChallenges: number[];
  ahaNote: string;
}

export interface MistakeEntry {
  id: string;
  skillId: string;
  prompt: string;
  promptLatex?: string;
  userAnswer: string;
  correctAnswer: string;
  walkthroughSteps: string[];
  timestamp: number;
  resolved: boolean;
}

export interface UserProgressState {
  version: number;
  skills: Record<string, SkillProgress>;
  mistakes: MistakeEntry[];
  dailyStreak: number;
  lastActiveDate: string | null;
  totalMinutes: number;
  totalAnswered: number;
  placementCompleted: boolean;
  recommendedTierId: TierId;
}

export interface LabProps {
  preset?: Record<string, number>;
  skillId?: string;
  onMilestone?: (challengeIndex: number) => void;
}
