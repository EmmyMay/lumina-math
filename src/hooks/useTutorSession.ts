import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  detectAvailableSouls,
  type AgentSoulId,
  type DesktopSavedWhiteboard,
  type DesktopTutorMessage,
  type DesktopTutorThread,
  type SoulInfo,
} from '../utils/tutorClient';
import {
  parseTutorSegments,
  type AgentCanvasSpec,
  type ChatMessage,
  type TutorMode,
  type UserStroke,
} from '../utils/tutorProtocol';
import { hydrateFromDesktopFile, loadLocalJson, savePersistedJson } from '../store/desktopStorage';

const SOUL_STORAGE_KEY = 'lumina_tutor_soul_v1';
const TUTOR_SESSION_KEY = 'lumina_tutor_session_v1';

interface PersistedTutorSession {
  threadId?: string;
  mode: TutorMode;
  messages: ChatMessage[];
  activeCanvas: AgentCanvasSpec | null;
}

function parseStrokesJson(raw: string | null | undefined): UserStroke[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is UserStroke =>
        Boolean(s) &&
        typeof s === 'object' &&
        typeof (s as UserStroke).color === 'string' &&
        Array.isArray((s as UserStroke).points)
    );
  } catch {
    return [];
  }
}

function computeMessagesSignature(threadId: string, messages: ChatMessage[]): string {
  const parts = messages.map(
    (m) => `${m.id}:${m.role}:${m.content.length}:${m.displayContent?.length ?? 0}:${m.error ?? ''}`
  );
  return `${threadId}|${messages.length}|${parts.join(',')}`;
}

function extractLatestCanvasFromMessages(
  messages: ChatMessage[],
  savedBoards: DesktopSavedWhiteboard[],
  threadId: string
): {
  canvas: AgentCanvasSpec | null;
  canvasKey: string;
  strokesMap: Record<string, UserStroke[]>;
  wbIdMap: Record<string, string>;
} {
  const strokesMap: Record<string, UserStroke[]> = {};
  const wbIdMap: Record<string, string> = {};
  let latestCanvas: AgentCanvasSpec | null = null;
  let latestKey = `thread-${threadId}`;

  // Index saved whiteboards by id and by threadId
  const boardById = new Map<string, DesktopSavedWhiteboard>();
  for (const wb of savedBoards) {
    boardById.set(wb.id, wb);
  }

  for (const msg of messages) {
    if (msg.role !== 'assistant' || !msg.content) continue;
    const segs = parseTutorSegments(msg.content);
    segs.forEach((seg, idx) => {
      if (seg.type !== 'canvas') return;
      const canvasKey = `${msg.id}-${idx}-${seg.canvas.title}`;
      const wbId = `wb-${msg.id}-${idx}`;
      wbIdMap[canvasKey] = wbId;
      const saved = boardById.get(wbId);
      if (saved?.strokesJson) {
        const parsedStrokes = parseStrokesJson(saved.strokesJson);
        if (parsedStrokes.length > 0) {
          strokesMap[canvasKey] = parsedStrokes;
        }
      }
      latestCanvas = seg.canvas;
      latestKey = canvasKey;
    });
  }

  // Fallback: if no canvas in message text, check savedBoards linked to this threadId
  if (!latestCanvas) {
    const threadBoard = savedBoards.find((b) => b.threadId === threadId);
    if (threadBoard) {
      try {
        latestCanvas = JSON.parse(threadBoard.specJson) as AgentCanvasSpec;
        latestKey = `saved-${threadBoard.id}`;
        wbIdMap[latestKey] = threadBoard.id;
        const parsedStrokes = parseStrokesJson(threadBoard.strokesJson);
        if (parsedStrokes.length > 0) {
          strokesMap[latestKey] = parsedStrokes;
        }
      } catch {
        // ignore invalid saved spec
      }
    }
  }

  return { canvas: latestCanvas, canvasKey: latestKey, strokesMap, wbIdMap };
}

export interface UseTutorSessionOptions {
  activeSkillId: string | null;
  totalAnswered?: number;
  streaming: boolean;
  onCancelStream: () => void;
  onSeedHistoricalSideEffects: (msgs: ChatMessage[], threadId: string) => void;
  onCloseSplitBoard: () => void;
  onOpenSplitBoard: (spec?: AgentCanvasSpec | null) => void;
}

export function useTutorSession({
  activeSkillId,
  totalAnswered,
  streaming,
  onCancelStream,
  onSeedHistoricalSideEffects,
  onCloseSplitBoard,
  onOpenSplitBoard,
}: UseTutorSessionOptions) {
  const hasElectronDb = Boolean(typeof window !== 'undefined' && window.luminaDesktop?.db);

  const initialLocalSession = useMemo(
    () =>
      loadLocalJson<PersistedTutorSession>(TUTOR_SESSION_KEY, {
        mode: 'socratic',
        messages: [],
        activeCanvas: null,
      }),
    []
  );

  const [souls, setSouls] = useState<SoulInfo[]>([]);
  const [transport, setTransport] = useState<'electron' | 'dev-bridge' | 'offline'>('offline');
  const [threads, setThreads] = useState<DesktopTutorThread[]>([]);
  const [savedBoards, setSavedBoards] = useState<DesktopSavedWhiteboard[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => initialLocalSession.threadId || `thread-${Date.now()}`
  );
  const [mode, setMode] = useState<TutorMode>(initialLocalSession.mode);
  // On Electron, wait for SQLite hydration so deleted threads in SQLite are never resurrected from localStorage
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    hasElectronDb ? [] : initialLocalSession.messages
  );
  const [activeCanvas, setActiveCanvas] = useState<AgentCanvasSpec | null>(() =>
    hasElectronDb ? null : initialLocalSession.activeCanvas
  );
  const [activeCanvasKey, setActiveCanvasKey] = useState<string>('initial');
  const [strokesByCanvasKey, setStrokesByCanvasKey] = useState<Record<string, UserStroke[]>>({});
  const [activeSoul, setActiveSoul] = useState<AgentSoulId>(() => {
    try {
      const saved = localStorage.getItem(SOUL_STORAGE_KEY);
      if (saved === 'antigravity' || saved === 'claude' || saved === 'codex') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'antigravity';
  });

  const recentAttemptsSummaryRef = useRef<string>('');
  const hydratedRef = useRef<boolean>(!hasElectronDb);
  const lastSavedSignatureRef = useRef<string>('');
  const loadSeqRef = useRef<number>(0);
  const activeSkillIdRef = useRef<string | null>(activeSkillId);
  activeSkillIdRef.current = activeSkillId;
  const wbIdByCanvasKeyRef = useRef<Record<string, string>>({});
  const strokeSaveTimersRef = useRef<Record<string, number>>({});
  const seedRef = useRef(onSeedHistoricalSideEffects);
  seedRef.current = onSeedHistoricalSideEffects;

  // Seed web/non-Electron initial messages on mount
  useEffect(() => {
    if (!hasElectronDb && initialLocalSession.messages.length > 0) {
      seedRef.current(initialLocalSession.messages, activeThreadId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup pending stroke debounce timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of Object.values(strokeSaveTimersRef.current)) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const refreshLibrary = useCallback(async () => {
    const db = window.luminaDesktop?.db;
    if (!db) return;
    try {
      const [ts, bs, attempts] = await Promise.all([
        db.listThreads(40),
        db.listWhiteboards(50),
        db.listAttempts(undefined, 15),
      ]);
      setThreads(ts);
      setSavedBoards(bs);
      if (attempts.length > 0) {
        const right = attempts.filter((a) => a.isCorrect).length;
        const pct = Math.round((right / attempts.length) * 100);
        const bySkill = new Map<string, { ok: number; total: number }>();
        for (const a of attempts) {
          const cur = bySkill.get(a.skillId) ?? { ok: 0, total: 0 };
          cur.total += 1;
          if (a.isCorrect) cur.ok += 1;
          bySkill.set(a.skillId, cur);
        }
        const breakdown = Array.from(bySkill.entries())
          .slice(0, 4)
          .map(([sid, s]) => `${sid} (${s.ok}/${s.total})`)
          .join(', ');
        recentAttemptsSummaryRef.current = `Last ${attempts.length} attempts: ${right}/${attempts.length} (${pct}%) — ${breakdown}`;
      } else {
        recentAttemptsSummaryRef.current = '';
      }
    } catch {
      // ignore sqlite refresh errors
    }
  }, []);

  // Keep SQLite recent attempts summary fresh whenever learner answers a question
  useEffect(() => {
    void refreshLibrary();
  }, [totalAnswered, refreshLibrary]);

  // Hydrate persisted threads & whiteboards: SQLite is source of truth on Electron!
  useEffect(() => {
    let active = true;
    const db = window.luminaDesktop?.db;
    if (db) {
      Promise.all([db.listThreads(40), db.listWhiteboards(50)])
        .then(async ([ts, bs]) => {
          if (!active) return;
          setThreads(ts);
          setSavedBoards(bs);

          if (ts.length === 0) {
            // SQLite has no threads -> never resurrect stale localStorage messages
            const freshId = `thread-${Date.now()}`;
            setActiveThreadId(freshId);
            setMessages([]);
            setActiveCanvas(null);
            setActiveCanvasKey('blank');
            lastSavedSignatureRef.current = computeMessagesSignature(freshId, []);
            savePersistedJson<PersistedTutorSession>(TUTOR_SESSION_KEY, {
              threadId: freshId,
              mode,
              messages: [],
              activeCanvas: null,
            });
            hydratedRef.current = true;
            return;
          }

          // Prefer previously active threadId ONLY if it still exists in SQLite; otherwise load most recent
          const preferred = initialLocalSession.threadId
            ? ts.find((t) => t.id === initialLocalSession.threadId)
            : undefined;
          const targetThread = preferred ?? ts[0];
          const dbMsgs = await db.getMessages(targetThread.id);
          if (!active) return;

          const mapped: ChatMessage[] = dbMsgs.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            displayContent: m.displayContent ?? undefined,
            soul: (m.soul as AgentSoulId | undefined) ?? undefined,
            pinned: m.pinned ?? null,
            error: m.error ?? undefined,
          }));

          seedRef.current(mapped, targetThread.id);
          const restored = extractLatestCanvasFromMessages(mapped, bs, targetThread.id);
          wbIdByCanvasKeyRef.current = {
            ...wbIdByCanvasKeyRef.current,
            ...restored.wbIdMap,
          };

          lastSavedSignatureRef.current = computeMessagesSignature(targetThread.id, mapped);
          setActiveThreadId(targetThread.id);
          if (
            targetThread.mode === 'socratic' ||
            targetThread.mode === 'explain' ||
            targetThread.mode === 'quiz'
          ) {
            setMode(targetThread.mode);
          }
          setMessages(mapped);
          setActiveCanvas(restored.canvas);
          setActiveCanvasKey(restored.canvasKey);
          if (Object.keys(restored.strokesMap).length > 0) {
            setStrokesByCanvasKey((prev) => ({ ...prev, ...restored.strokesMap }));
          }
          hydratedRef.current = true;
        })
        .catch(() => {
          if (active) hydratedRef.current = true;
        });

      return () => {
        active = false;
      };
    }

    // Non-Electron fallback
    hydrateFromDesktopFile<PersistedTutorSession>(TUTOR_SESSION_KEY, (saved) => {
      if (!active) return;
      const tid = saved.threadId || activeThreadId;
      if (saved.threadId) setActiveThreadId(saved.threadId);
      if (saved.mode) setMode(saved.mode);
      if (Array.isArray(saved.messages)) {
        seedRef.current(saved.messages, tid);
        lastSavedSignatureRef.current = computeMessagesSignature(tid, saved.messages);
        setMessages(saved.messages);
      }
      if (saved.activeCanvas) setActiveCanvas(saved.activeCanvas);
    }).finally(() => {
      if (active) hydratedRef.current = true;
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist lightweight UI session snapshot to localStorage (mode, activeCanvas, threadId)
  useEffect(() => {
    if (streaming || !hydratedRef.current) return;
    const persistableMsgs = messages.slice(-40).map(({ imageThumbs: _thumbs, ...rest }) => rest);
    savePersistedJson<PersistedTutorSession>(TUTOR_SESSION_KEY, {
      threadId: activeThreadId,
      mode,
      messages: persistableMsgs,
      activeCanvas,
    });
  }, [activeThreadId, mode, messages, activeCanvas, streaming]);

  // Persist thread + messages to SQLite using batched saveThreadMessages ONLY when message content/count changes
  useEffect(() => {
    if (streaming || !hydratedRef.current) return;
    const db = window.luminaDesktop?.db;
    if (!db || messages.length === 0) return;

    const sig = computeMessagesSignature(activeThreadId, messages);
    if (sig === lastSavedSignatureRef.current) return;
    lastSavedSignatureRef.current = sig;

    const now = Date.now();
    const firstUser = messages.find((m) => m.role === 'user');
    const title = (firstUser?.displayContent || firstUser?.content || 'Math Session')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64);

    const threadRecord: DesktopTutorThread = {
      id: activeThreadId,
      title: title || 'Math Session',
      skillId: activeSkillIdRef.current,
      soul: activeSoul,
      mode,
      createdAt: now,
      updatedAt: now,
    };

    const msgRecords: DesktopTutorMessage[] = messages.map((m, idx) => ({
      id: m.id,
      threadId: activeThreadId,
      role: m.role,
      content: m.content,
      displayContent: m.displayContent ?? null,
      soul: m.soul ?? null,
      pinned: m.pinned ?? null,
      error: m.error ?? null,
      createdAt: now + idx,
    }));

    db.saveThreadMessages(threadRecord, msgRecords)
      .then(() => refreshLibrary())
      .catch(() => {
        // allow retry on next change if save failed
        lastSavedSignatureRef.current = '';
      });
    // Intentionally excludes `mode` and `activeSoul` so toggling mode/soul doesn't trigger redundant SQLite writes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, streaming, activeThreadId, refreshLibrary]);

  // Detect installed local AI CLI souls
  useEffect(() => {
    let active = true;
    detectAvailableSouls().then(({ souls: found, transport: trans }) => {
      if (!active) return;
      setSouls(found);
      setTransport(trans);
      const currentOk = found.some((s) => s.id === activeSoul && s.available);
      if (!currentOk) {
        const firstAvail = found.find((s) => s.available);
        if (firstAvail) setActiveSoul(firstAvail.id);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      const prev = localStorage.getItem(SOUL_STORAGE_KEY);
      if (prev !== activeSoul) {
        localStorage.setItem(SOUL_STORAGE_KEY, activeSoul);
        window.dispatchEvent(new CustomEvent('lumina-soul-changed', { detail: activeSoul }));
      }
    } catch {
      // ignore
    }
  }, [activeSoul]);

  useEffect(() => {
    const syncSoul = (candidate: unknown) => {
      if (candidate === 'antigravity' || candidate === 'claude' || candidate === 'codex') {
        setActiveSoul((cur) => (cur === candidate ? cur : candidate));
      }
    };
    const onCustom = (e: Event) => syncSoul((e as CustomEvent).detail);
    const onStorage = (e: StorageEvent) => {
      if (e.key === SOUL_STORAGE_KEY) syncSoul(e.newValue);
    };
    window.addEventListener('lumina-soul-changed', onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lumina-soul-changed', onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const saveCanvasToDb = useCallback(
    (wbId: string, canvasKey: string, spec: AgentCanvasSpec, strokes?: UserStroke[]) => {
      wbIdByCanvasKeyRef.current[canvasKey] = wbId;
      const db = window.luminaDesktop?.db;
      if (!db) return;
      const now = Date.now();
      db.saveWhiteboard({
        id: wbId,
        title: spec.title,
        subtitle: spec.subtitle ?? null,
        skillId: activeSkillIdRef.current,
        threadId: activeThreadId,
        specJson: JSON.stringify(spec),
        strokesJson: strokes && strokes.length > 0 ? JSON.stringify(strokes) : null,
        createdAt: now,
        updatedAt: now,
      })
        .then(() => refreshLibrary())
        .catch(() => {});
    },
    [activeThreadId, refreshLibrary]
  );

  // Persist student sketch strokes across inline <-> split transitions and into SQLite strokes_json
  const handleCanvasStrokesChange = useCallback(
    (canvasKey: string, spec: AgentCanvasSpec | null, strokes: UserStroke[]) => {
      setStrokesByCanvasKey((prev) => ({ ...prev, [canvasKey]: strokes }));

      const db = window.luminaDesktop?.db;
      if (!db || !spec) return;

      const existingTimer = strokeSaveTimersRef.current[canvasKey];
      if (existingTimer) window.clearTimeout(existingTimer);

      strokeSaveTimersRef.current[canvasKey] = window.setTimeout(() => {
        delete strokeSaveTimersRef.current[canvasKey];
        const wbId =
          wbIdByCanvasKeyRef.current[canvasKey] ||
          (canvasKey.startsWith('saved-')
            ? canvasKey.slice('saved-'.length)
            : `wb-${canvasKey.slice(0, 48)}`);
        wbIdByCanvasKeyRef.current[canvasKey] = wbId;
        const now = Date.now();
        db.saveWhiteboard({
          id: wbId,
          title: spec.title,
          subtitle: spec.subtitle ?? null,
          skillId: activeSkillIdRef.current,
          threadId: activeThreadId,
          specJson: JSON.stringify(spec),
          strokesJson: strokes.length > 0 ? JSON.stringify(strokes) : null,
          createdAt: now,
          updatedAt: now,
        })
          .then(() => refreshLibrary())
          .catch(() => {});
      }, 350);
    },
    [activeThreadId, refreshLibrary]
  );

  const startNewThread = useCallback(() => {
    onCancelStream();
    const freshId = `thread-${Date.now()}`;
    lastSavedSignatureRef.current = computeMessagesSignature(freshId, []);
    setActiveThreadId(freshId);
    setMessages([]);
    setActiveCanvas(null);
    setActiveCanvasKey('blank');
    onCloseSplitBoard();
  }, [onCancelStream, onCloseSplitBoard]);

  const handleLoadThread = useCallback(
    async (thread: DesktopTutorThread) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      const mySeq = ++loadSeqRef.current;
      onCancelStream();

      const [dbMsgs, latestBoards] = await Promise.all([
        db.getMessages(thread.id),
        db.listWhiteboards(50),
      ]);
      if (loadSeqRef.current !== mySeq) return;

      setSavedBoards(latestBoards);

      const mapped: ChatMessage[] = dbMsgs.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        displayContent: m.displayContent ?? undefined,
        soul: (m.soul as AgentSoulId | undefined) ?? undefined,
        pinned: m.pinned ?? null,
        error: m.error ?? undefined,
      }));

      seedRef.current(mapped, thread.id);
      lastSavedSignatureRef.current = computeMessagesSignature(thread.id, mapped);

      const restored = extractLatestCanvasFromMessages(mapped, latestBoards, thread.id);
      wbIdByCanvasKeyRef.current = {
        ...wbIdByCanvasKeyRef.current,
        ...restored.wbIdMap,
      };

      setActiveThreadId(thread.id);
      if (thread.mode === 'socratic' || thread.mode === 'explain' || thread.mode === 'quiz') {
        setMode(thread.mode);
      }
      setMessages(mapped);
      setActiveCanvas(restored.canvas);
      setActiveCanvasKey(restored.canvasKey);
      if (Object.keys(restored.strokesMap).length > 0) {
        setStrokesByCanvasKey((prev) => ({ ...prev, ...restored.strokesMap }));
      }
    },
    [onCancelStream]
  );

  const handleDeleteThread = useCallback(
    async (threadId: string) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      if (threadId === activeThreadId) {
        onCancelStream();
      }
      await db.deleteThread(threadId);
      if (threadId === activeThreadId) {
        const freshId = `thread-${Date.now()}`;
        lastSavedSignatureRef.current = computeMessagesSignature(freshId, []);
        setActiveThreadId(freshId);
        setMessages([]);
        setActiveCanvas(null);
        setActiveCanvasKey('blank');
      }
      void refreshLibrary();
    },
    [activeThreadId, onCancelStream, refreshLibrary]
  );

  const handleOpenSavedBoard = useCallback(
    (wb: DesktopSavedWhiteboard) => {
      try {
        const spec = JSON.parse(wb.specJson) as AgentCanvasSpec;
        const canvasKey = `saved-${wb.id}`;
        wbIdByCanvasKeyRef.current[canvasKey] = wb.id;
        const restoredStrokes = parseStrokesJson(wb.strokesJson);
        setStrokesByCanvasKey((prev) => ({ ...prev, [canvasKey]: restoredStrokes }));
        setActiveCanvasKey(canvasKey);
        onOpenSplitBoard(spec);
      } catch {
        // ignore invalid saved spec
      }
    },
    [onOpenSplitBoard]
  );

  const handleDeleteSavedBoard = useCallback(
    async (id: string) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      await db.deleteWhiteboard(id);
      void refreshLibrary();
    },
    [refreshLibrary]
  );

  return {
    souls,
    transport,
    activeSoul,
    setActiveSoul,
    mode,
    setMode,
    threads,
    savedBoards,
    activeThreadId,
    messages,
    setMessages,
    activeCanvas,
    setActiveCanvas,
    activeCanvasKey,
    setActiveCanvasKey,
    strokesByCanvasKey,
    recentAttemptsSummaryRef,
    refreshLibrary,
    saveCanvasToDb,
    handleCanvasStrokesChange,
    startNewThread,
    handleLoadThread,
    handleDeleteThread,
    handleOpenSavedBoard,
    handleDeleteSavedBoard,
  };
}
