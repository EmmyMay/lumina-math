export type TierId =
  | 'tier-0'
  | 'tier-1'
  | 'tier-2'
  | 'tier-3'
  | 'tier-4'
  | 'tier-5'
  | 'tier-6'
  | 'tier-7';

export type LabId =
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

export interface Question {
  id: string;
  skillId: string;
  tier: QuestionTier;
  prompt: string;
  promptLatex?: string;
  kind: 'number' | 'choice' | 'fraction';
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
