/**
 * Single shared IPC contract for Electron main/preload and React renderer.
 * Pure type-only module so CommonJS Electron builds erase it with zero runtime imports.
 */

export type SoulId = 'antigravity' | 'claude' | 'codex';

/** Backwards-compatible alias for SoulId. */
export type AgentSoulId = SoulId;

export interface SoulInfo {
  id: SoulId;
  name: string;
  tagline: string;
  binary: string;
  resolvedPath: string | null;
  available: boolean;
}

export interface TutorMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorImageAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface TutorAskPayload {
  requestId: string;
  soul: SoulId;
  systemPrompt: string;
  screenContext: string;
  messages: TutorMessageInput[];
  attachments?: TutorImageAttachment[];
}

export type TutorStreamEvent =
  | { requestId: string; type: 'status'; message: string }
  | { requestId: string; type: 'delta'; text: string }
  | { requestId: string; type: 'done'; fullText: string }
  | { requestId: string; type: 'error'; error: string };

export interface DbSkillProgress {
  skillId: string;
  smartScore: number;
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

export interface DbMistakeEntry {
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

export interface DbPracticeAttempt {
  id: string;
  skillId: string;
  tier: number;
  kind: string;
  prompt: string;
  promptLatex?: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  createdAt: number;
}

export interface DbStudyDay {
  dateKey: string;
  minutes: number;
  answered: number;
  correct: number;
}

export interface DbProgressSnapshot {
  version: number;
  skills: Record<string, DbSkillProgress>;
  mistakes: DbMistakeEntry[];
  dailyStreak: number;
  lastActiveDate: string | null;
  totalMinutes: number;
  totalAnswered: number;
  placementCompleted: boolean;
  recommendedTierId: string;
}

export interface DbTutorThread {
  id: string;
  title: string;
  skillId: string | null;
  soul: string;
  mode: string;
  createdAt: number;
  updatedAt: number;
  messageCount?: number;
}

export interface DbTutorMessage {
  id: string;
  threadId: string;
  role: 'user' | 'assistant';
  content: string;
  displayContent?: string | null;
  soul?: string | null;
  pinned?: { kind: string; label: string; excerpt: string } | null;
  error?: string | null;
  createdAt: number;
}

export interface DbSavedWhiteboard {
  id: string;
  title: string;
  subtitle?: string | null;
  skillId?: string | null;
  threadId?: string | null;
  specJson: string;
  strokesJson?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface DbStatsSummary {
  dbPath: string;
  totalAttempts: number;
  totalThreads: number;
  totalWhiteboards: number;
  studyDaysCount: number;
}

export interface DbFullBackup {
  format: 'lumina-full-backup-v1';
  exportedAt: number;
  progress: DbProgressSnapshot;
  attempts: DbPracticeAttempt[];
  studyDays: DbStudyDay[];
  threads: DbTutorThread[];
  messages: DbTutorMessage[];
  whiteboards: DbSavedWhiteboard[];
  kvSettings: Record<string, string>;
}

export interface WindowBounds {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

export type ThemeSource = 'system' | 'light' | 'dark';

export type MenuAction =
  | 'open-settings'
  | 'toggle-sidebar'
  | 'toggle-agent'
  | 'command-palette'
  | 'formula-sheet'
  | 'open-roadmap'
  | 'open-labs'
  | 'open-journal'
  | 'export-backup'
  | 'import-backup'
  | 'print-pdf';

export interface DesktopFileFilter {
  name: string;
  extensions: string[];
}

export interface DesktopSaveFileOptions {
  defaultPath?: string;
  title?: string;
  filters?: DesktopFileFilter[];
  content: string;
  encoding?: 'utf8' | 'base64';
}

export interface DesktopSaveFileResult {
  canceled: boolean;
  filePath?: string;
}

export interface DesktopOpenFileOptions {
  title?: string;
  filters?: DesktopFileFilter[];
}

export interface DesktopOpenFileResult {
  canceled: boolean;
  filePath?: string;
  content?: string;
}

export interface DesktopPrintPdfOptions {
  defaultPath?: string;
  landscape?: boolean;
}

export interface TutorPopoutAction {
  type:
    | 'navigate'
    | 'highlight'
    | 'labControl'
    | 'saveNote'
    | 'resolveMistake'
    | 'injectPractice'
    | 'workspace'
    | 'togglePointMode'
    | 'clearPinned'
    | 'consumePendingPrompt'
    | 'dockBack';
  payload?: unknown;
}

export interface LuminaDesktopDbApi {
  loadProgress: () => Promise<DbProgressSnapshot | null>;
  saveProgress: (snap: DbProgressSnapshot, replaceAll?: boolean) => Promise<void>;
  deleteMistake: (mistakeId: string) => Promise<void>;
  resetProgress: () => Promise<void>;
  recordAttempt: (attempt: DbPracticeAttempt, dateKey: string) => Promise<void>;
  recordStudyMinute: (dateKey: string) => Promise<void>;
  listStudyDays: (limit?: number) => Promise<DbStudyDay[]>;
  listAttempts: (skillId?: string, limit?: number) => Promise<DbPracticeAttempt[]>;
  listThreads: (limit?: number) => Promise<DbTutorThread[]>;
  upsertThread: (thread: DbTutorThread) => Promise<void>;
  deleteThread: (threadId: string) => Promise<void>;
  getMessages: (threadId: string) => Promise<DbTutorMessage[]>;
  upsertMessage: (msg: DbTutorMessage) => Promise<void>;
  saveThreadMessages: (thread: DbTutorThread, messages: DbTutorMessage[]) => Promise<void>;
  listWhiteboards: (limit?: number) => Promise<DbSavedWhiteboard[]>;
  saveWhiteboard: (wb: DbSavedWhiteboard) => Promise<void>;
  deleteWhiteboard: (id: string) => Promise<void>;
  exportFullBackup: () => Promise<DbFullBackup>;
  importFullBackup: (backup: DbFullBackup) => Promise<void>;
  stats: () => Promise<DbStatsSummary>;
}

export interface LuminaDesktopApi {
  isElectron: true;
  platform: string;
  detectSouls: () => Promise<SoulInfo[]>;
  askTutor: (payload: TutorAskPayload) => Promise<void>;
  cancelTutor: (requestId: string) => Promise<boolean>;
  onTutorEvent: (listener: (event: TutorStreamEvent) => void) => () => void;
  onMenuAction: (listener: (action: MenuAction) => void) => () => void;
  setThemeSource: (source: ThemeSource) => Promise<void>;
  readStateKey: (key: string) => Promise<string | null>;
  writeStateKey: (key: string, value: string) => Promise<void>;
  saveFile: (options: DesktopSaveFileOptions) => Promise<DesktopSaveFileResult>;
  openFile: (options?: DesktopOpenFileOptions) => Promise<DesktopOpenFileResult>;
  revealDb: () => Promise<boolean>;
  printToPdf: (options?: DesktopPrintPdfOptions) => Promise<DesktopSaveFileResult>;
  getSystemIdleTime: () => Promise<number>;
  openTutorPopout: () => Promise<boolean>;
  closeTutorPopout: () => Promise<void>;
  isTutorPopoutOpen: () => Promise<boolean>;
  onTutorPopoutState: (listener: (open: boolean) => void) => () => void;
  syncTutorState: (payload: unknown) => Promise<void>;
  onTutorStateSync: (listener: (payload: unknown) => void) => () => void;
  requestTutorStateSync: () => Promise<void>;
  onTutorStateRequest: (listener: () => void) => () => void;
  dispatchTutorAction: (action: TutorPopoutAction) => Promise<void>;
  onTutorActionDispatch: (listener: (action: TutorPopoutAction) => void) => () => void;
  db: LuminaDesktopDbApi;
}

/** Backwards-compatible alias for LuminaDesktopApi. */
export type LuminaDesktopBridge = LuminaDesktopApi;
