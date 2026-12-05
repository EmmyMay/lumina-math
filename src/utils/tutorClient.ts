export type AgentSoulId = 'antigravity' | 'claude' | 'codex';

export interface SoulInfo {
  id: AgentSoulId;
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
  soul: AgentSoulId;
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

export interface DesktopTutorThread {
  id: string;
  title: string;
  skillId: string | null;
  soul: string;
  mode: string;
  createdAt: number;
  updatedAt: number;
  messageCount?: number;
}

export interface DesktopTutorMessage {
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

export interface DesktopSavedWhiteboard {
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

export interface DesktopPracticeAttempt {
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

export interface DesktopStudyDay {
  dateKey: string;
  minutes: number;
  answered: number;
  correct: number;
}

export interface DesktopDbApi {
  loadProgress: () => Promise<Record<string, unknown> | null>;
  saveProgress: (snap: unknown) => Promise<void>;
  deleteMistake: (mistakeId: string) => Promise<void>;
  resetProgress: () => Promise<void>;
  recordAttempt: (attempt: DesktopPracticeAttempt, dateKey: string) => Promise<void>;
  recordStudyMinute: (dateKey: string) => Promise<void>;
  listStudyDays: (limit?: number) => Promise<DesktopStudyDay[]>;
  listAttempts: (skillId?: string, limit?: number) => Promise<DesktopPracticeAttempt[]>;
  listThreads: (limit?: number) => Promise<DesktopTutorThread[]>;
  upsertThread: (thread: DesktopTutorThread) => Promise<void>;
  deleteThread: (threadId: string) => Promise<void>;
  getMessages: (threadId: string) => Promise<DesktopTutorMessage[]>;
  upsertMessage: (msg: DesktopTutorMessage) => Promise<void>;
  listWhiteboards: (limit?: number) => Promise<DesktopSavedWhiteboard[]>;
  saveWhiteboard: (wb: DesktopSavedWhiteboard) => Promise<void>;
  deleteWhiteboard: (id: string) => Promise<void>;
  stats: () => Promise<{
    dbPath: string;
    totalAttempts: number;
    totalThreads: number;
    totalWhiteboards: number;
    studyDaysCount: number;
  }>;
}

interface LuminaDesktopBridge {
  isElectron: true;
  platform: string;
  detectSouls: () => Promise<SoulInfo[]>;
  askTutor: (payload: TutorAskPayload) => Promise<void>;
  cancelTutor: (requestId: string) => Promise<boolean>;
  onTutorEvent: (listener: (event: TutorStreamEvent) => void) => () => void;
  readStateKey?: (key: string) => Promise<string | null>;
  writeStateKey?: (key: string, value: string) => Promise<void>;
  db?: DesktopDbApi;
}

declare global {
  interface Window {
    luminaDesktop?: LuminaDesktopBridge;
  }
}

export function isElectronDesktop(): boolean {
  return Boolean(typeof window !== 'undefined' && window.luminaDesktop?.isElectron);
}

export async function detectAvailableSouls(): Promise<{
  souls: SoulInfo[];
  transport: 'electron' | 'dev-bridge' | 'offline';
}> {
  if (window.luminaDesktop?.detectSouls) {
    const souls = await window.luminaDesktop.detectSouls();
    return { souls, transport: 'electron' };
  }

  try {
    const res = await fetch('/api/tutor/souls');
    if (res.ok) {
      const data = (await res.json()) as { souls?: SoulInfo[] };
      if (Array.isArray(data.souls)) {
        return { souls: data.souls, transport: 'dev-bridge' };
      }
    }
  } catch {
    // Running as static build outside Electron / Vite dev
  }

  return {
    transport: 'offline',
    souls: [
      { id: 'antigravity', name: 'Antigravity', tagline: 'Local agy CLI', binary: 'agy', resolvedPath: null, available: false },
      { id: 'claude', name: 'Claude', tagline: 'Local Claude Code CLI', binary: 'claude', resolvedPath: null, available: false },
      { id: 'codex', name: 'Codex', tagline: 'Local OpenAI Codex CLI', binary: 'codex', resolvedPath: null, available: false },
    ],
  };
}

export function streamTutorAsk(
  payload: TutorAskPayload,
  onEvent: (event: TutorStreamEvent) => void
): () => void {
  // Path A: Native Electron IPC
  if (window.luminaDesktop) {
    const desktop = window.luminaDesktop;
    const unsub = desktop.onTutorEvent((ev) => {
      if (ev.requestId !== payload.requestId) return;
      onEvent(ev);
      if (ev.type === 'done' || ev.type === 'error') {
        unsub();
      }
    });

    desktop.askTutor(payload).catch((err: unknown) => {
      unsub();
      onEvent({
        requestId: payload.requestId,
        type: 'error',
        error: err instanceof Error ? err.message : 'Electron IPC error',
      });
    });

    return () => {
      unsub();
      desktop.cancelTutor(payload.requestId).catch(() => {});
    };
  }

  // Path B: Vite dev-server SSE bridge (same local CLI runner!)
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch('/api/tutor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        onEvent({
          requestId: payload.requestId,
          type: 'error',
          error: 'Local AI soul bridge is only available in Lumina Math Desktop (`npm run desktop`) or local dev mode.',
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let receivedTerminal = false;

      const processFrame = (frame: string) => {
        const dataLine = frame
          .split('\n')
          .find((l) => l.startsWith('data: '));
        if (!dataLine) return;
        try {
          const ev = JSON.parse(dataLine.slice(6)) as TutorStreamEvent;
          if (ev.type === 'done' || ev.type === 'error') {
            receivedTerminal = true;
          }
          onEvent(ev);
        } catch {
          // ignore malformed frame
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const frames = buf.split('\n\n');
        buf = frames.pop() ?? '';
        for (const frame of frames) {
          processFrame(frame);
        }
      }

      // Flush remaining UTF-8 bytes and trailing SSE frame
      buf += decoder.decode();
      if (buf.trim()) {
        processFrame(buf);
      }

      if (!receivedTerminal && !controller.signal.aborted) {
        onEvent({
          requestId: payload.requestId,
          type: 'error',
          error: 'Connection to local tutor bridge ended unexpectedly. Please try again.',
        });
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      onEvent({
        requestId: payload.requestId,
        type: 'error',
        error: err instanceof Error ? err.message : 'Failed to connect to local tutor bridge',
      });
    }
  })();

  return () => {
    controller.abort();
    fetch('/api/tutor/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: payload.requestId }),
    }).catch(() => {});
  };
}
