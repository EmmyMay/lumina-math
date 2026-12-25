import type {
  AgentSoulId,
  DbFullBackup,
  DbMistakeEntry,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbSkillProgress,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
  DesktopFileFilter,
  DesktopOpenFileOptions,
  DesktopOpenFileResult,
  DesktopPrintPdfOptions,
  DesktopSaveFileOptions,
  DesktopSaveFileResult,
  LuminaDesktopApi,
  LuminaDesktopBridge,
  LuminaDesktopDbApi,
  MenuAction,
  SoulId,
  SoulInfo,
  ThemeSource,
  TutorAskPayload,
  TutorImageAttachment,
  TutorMessageInput,
  TutorStreamEvent,
  WindowBounds,
} from '../../shared/ipcTypes';

export type {
  AgentSoulId,
  DbFullBackup,
  DbMistakeEntry,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbSkillProgress,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
  DesktopFileFilter,
  DesktopOpenFileOptions,
  DesktopOpenFileResult,
  DesktopPrintPdfOptions,
  DesktopSaveFileOptions,
  DesktopSaveFileResult,
  LuminaDesktopApi,
  LuminaDesktopBridge,
  LuminaDesktopDbApi,
  MenuAction,
  SoulId,
  SoulInfo,
  ThemeSource,
  TutorAskPayload,
  TutorImageAttachment,
  TutorMessageInput,
  TutorStreamEvent,
  WindowBounds,
};

// Backwards-compatible aliases used across renderer components
export type DesktopTutorThread = DbTutorThread;
export type DesktopTutorMessage = DbTutorMessage;
export type DesktopSavedWhiteboard = DbSavedWhiteboard;
export type DesktopPracticeAttempt = DbPracticeAttempt;
export type DesktopStudyDay = DbStudyDay;
export type DesktopDbApi = LuminaDesktopDbApi;

declare global {
  interface Window {
    luminaDesktop?: LuminaDesktopApi;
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
