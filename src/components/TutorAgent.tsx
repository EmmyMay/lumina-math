import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ChalkboardTeacher,
  Check,
  CheckCircle,
  ClockCounterClockwise,
  Copy,
  Crosshair,
  Eye,
  Flask,
  Image as ImageIcon,
  Lightbulb,
  NotePencil,
  PencilSimple,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkle,
  Stop,
  Target,
  Trash,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { AppRoute } from '../utils/router';
import { getSkillById } from '../curriculum/roadmap';
import {
  detectAvailableSouls,
  streamTutorAsk,
  type AgentSoulId,
  type DesktopSavedWhiteboard,
  type DesktopTutorThread,
  type SoulInfo,
  type TutorImageAttachment,
} from '../utils/tutorClient';
import {
  buildTutorSystemPrompt,
  parseTutorSegments,
  serializeScreenContext,
  TUTOR_TOOL_BLOCK_STRIP_REGEX,
  type ActivePracticeSnapshot,
  type AgentCanvasSpec,
  type PinnedContext,
  type ScreenSnapshot,
  type TutorHighlightSpec,
  type TutorLabControlSpec,
  type TutorMiniQuizSpec,
  type TutorMode,
  type TutorPracticeProblemSpec,
  type TutorSaveNoteSpec,
  type TutorWorkspaceAction,
  type TutorWorkspaceSpec,
} from '../utils/tutorProtocol';
import { runMathVerification, type MathVerifySpec } from '../utils/mathVerifier';
import { AgentCanvas } from './AgentCanvas';
import { MathFormula, MathText } from './MathText';
import { ProviderIcon } from './ProviderIcon';
import { QuestionVisual } from './QuestionVisual';
import { hydrateFromDesktopFile, loadLocalJson, savePersistedJson } from '../store/desktopStorage';

interface ChatMessage {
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

async function readImageFileAsAttachment(file: File): Promise<TutorImageAttachment | null> {
  if (!file.type.startsWith('image/')) return null;
  const rawDataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
  if (!rawDataUrl) return null;

  // Downscale very large Retina screenshots to <= 1600px for crisp OCR & fast CLI handoff
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawDataUrl;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    if (scale < 1 || file.size > 1_200_000) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === 'image/png' && file.size < 1_800_000 ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outMime, 0.88);
        return {
          name: file.name || `screenshot.${outMime === 'image/png' ? 'png' : 'jpg'}`,
          mimeType: outMime,
          dataUrl: compressed,
        };
      }
    }
  } catch {
    // fall back to original dataUrl
  }

  return {
    name: file.name || 'screenshot.png',
    mimeType: file.type,
    dataUrl: rawDataUrl,
  };
}

interface TutorAgentProps {
  snapshot: ScreenSnapshot;
  getLivePractice?: () => ActivePracticeSnapshot | null;
  practiceStatus?: 'idle' | 'correct' | 'incorrect' | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  pointMode: boolean;
  onTogglePointMode: () => void;
  pinned: PinnedContext | null;
  onPinTarget: (target: PinnedContext, autoAskPrompt?: string) => void;
  onClearPinned: () => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onNavigate: (route: AppRoute) => void;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
  onLabControl?: (spec: TutorLabControlSpec) => void;
  onSaveNote?: (spec: TutorSaveNoteSpec) => void;
  onResolveMistake?: (mistakeId: string) => void;
  onInjectPractice?: (spec: TutorPracticeProblemSpec) => void;
  onWorkspaceAction?: (action: TutorWorkspaceAction) => void;
  pendingWhiteboard?: { wb: DesktopSavedWhiteboard; seq: number } | null;
}

const SOUL_STORAGE_KEY = 'lumina_tutor_soul_v1';
const TUTOR_SESSION_KEY = 'lumina_tutor_session_v1';

interface PersistedTutorSession {
  threadId?: string;
  mode: TutorMode;
  messages: ChatMessage[];
  activeCanvas: AgentCanvasSpec | null;
}

function cleanPlainMathTitle(raw: string): string {
  return raw
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\$/g, '');
}

const MODE_OPTIONS: { id: TutorMode; label: string }[] = [
  { id: 'socratic', label: 'Socratic' },
  { id: 'explain', label: 'Explain' },
  { id: 'quiz', label: 'Quiz Me' },
];

const MathVerifyCard: React.FC<{ spec: MathVerifySpec }> = ({ spec }) => {
  const result = useMemo(() => runMathVerification(spec), [spec]);

  return (
    <div className={`tutor-verify-card ${result.passed ? 'passed' : 'failed'}`}>
      <div className="tutor-verify-head">
        {result.passed ? (
          <CheckCircle size={14} weight="fill" color="var(--accent-green)" />
        ) : (
          <WarningCircle size={14} weight="fill" color="var(--accent-orange)" />
        )}
        <span className="tutor-verify-badge">
          {result.passed ? 'Verified Locally' : 'Check Mismatch'}
        </span>
        {result.computed !== undefined && (
          <span className="tutor-verify-val tabular">= {result.computed}</span>
        )}
      </div>

      <div className="tutor-verify-headline">{result.headline}</div>

      {result.stepChecks && result.stepChecks.length > 0 && (
        <div className="tutor-verify-steps">
          {result.stepChecks.map((sc, idx) => (
            <div key={idx} className={`tutor-verify-step ${sc.valid ? 'ok' : 'bad'}`}>
              {sc.valid ? (
                <Check size={12} weight="bold" color="var(--accent-green)" />
              ) : (
                <X size={12} weight="bold" color="var(--accent-red)" />
              )}
              <code className="tutor-verify-code">
                {sc.from} → {sc.to}
              </code>
            </div>
          ))}
        </div>
      )}

      {result.details && <div className="tutor-verify-details">{result.details}</div>}
    </div>
  );
};

const InlineMiniQuiz: React.FC<{ quiz: TutorMiniQuizSpec }> = ({ quiz }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const isCorrect = picked === quiz.correctIndex;

  return (
    <div className="tutor-quiz-card">
      <div className="tutor-quiz-eyebrow">
        <Target size={13} weight="duotone" color="var(--accent-primary)" />
        <span>Quick Check</span>
      </div>
      <p className="tutor-quiz-prompt">
        <MathText text={quiz.prompt} />
      </p>
      <div className="tutor-quiz-choices">
        {quiz.choices.map((choice, idx) => {
          const selected = picked === idx;
          const correct = idx === quiz.correctIndex;
          let cls = '';
          if (picked !== null) {
            if (correct) cls = 'correct';
            else if (selected) cls = 'incorrect';
          }
          return (
            <button
              key={idx}
              type="button"
              disabled={picked !== null}
              className={`tutor-quiz-btn ${cls}`}
              onClick={() => setPicked(idx)}
            >
              <MathText text={choice} />
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className={`tutor-quiz-feedback ${isCorrect ? 'correct' : 'incorrect'}`}>
          <strong>{isCorrect ? 'Spot on!' : 'Almost —'}</strong>{' '}
          <MathText text={quiz.explanation} />
        </div>
      )}
    </div>
  );
};

function renderInlineRich(text: string): React.ReactNode {
  // Split inline **bold**, `code`, and *italic* while keeping $math$ spans intact
  const tokenRegex = /(\$[^$]+\$|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);
  return parts.map((tok, i) => {
    if (!tok) return null;
    if (tok.startsWith('$') && tok.endsWith('$')) {
      return <MathText key={i} text={tok} />;
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="tutor-strong">
          <MathText text={tok.slice(2, -2)} />
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code key={i} className="tutor-inline-code">
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i}>
          <MathText text={tok.slice(1, -1)} />
        </em>
      );
    }
    return <MathText key={i} text={tok} />;
  });
}

function renderTutorProse(content: string): React.ReactNode {
  const parts = content.split(/(\$\$[\s\S]*?\$\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      return (
        <div key={idx} className="tutor-display-math">
          <MathFormula latex={part.slice(2, -2).trim()} display />
        </div>
      );
    }

    const lines = part.split('\n');
    return (
      <div key={idx} className="tutor-text-block">
        {lines.map((line, li) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={li} className="tutor-para-gap" />;

          const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
          if (headingMatch) {
            return (
              <h4 key={li} className="tutor-heading">
                {renderInlineRich(headingMatch[2])}
              </h4>
            );
          }

          if (trimmed.startsWith('> ')) {
            return (
              <blockquote key={li} className="tutor-blockquote">
                {renderInlineRich(trimmed.slice(2))}
              </blockquote>
            );
          }

          const numMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
          if (numMatch) {
            return (
              <p key={li} className="tutor-numbered-line">
                <span className="tutor-num-badge">{numMatch[1]}</span>
                <span>{renderInlineRich(numMatch[2])}</span>
              </p>
            );
          }

          const isBullet = /^[-*•]\s+/.test(trimmed);
          if (isBullet) {
            return (
              <p key={li} className="tutor-bullet-line">
                <span className="tutor-bullet-dot" aria-hidden="true" />
                <span>{renderInlineRich(trimmed.replace(/^[-*•]\s+/, ''))}</span>
              </p>
            );
          }

          return (
            <p key={li} className="tutor-line">
              {renderInlineRich(trimmed)}
            </p>
          );
        })}
      </div>
    );
  });
}

export const TutorAgent: React.FC<TutorAgentProps> = React.memo(({
  snapshot,
  getLivePractice,
  practiceStatus,
  open,
  onOpenChange,
  expanded,
  onToggleExpand,
  pointMode,
  onTogglePointMode,
  pinned,
  onPinTarget,
  onClearPinned,
  pendingPrompt,
  onConsumePendingPrompt,
  onNavigate,
  onHighlightOnScreen,
  onLabControl,
  onSaveNote,
  onResolveMistake,
  onInjectPractice,
  onWorkspaceAction,
  pendingWhiteboard,
}) => {
  const initialSession = useMemo(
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
  const [splitBoardOpen, setSplitBoardOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState<'threads' | 'boards'>('threads');
  const [threads, setThreads] = useState<DesktopTutorThread[]>([]);
  const [savedBoards, setSavedBoards] = useState<DesktopSavedWhiteboard[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => initialSession.threadId || `thread-${Date.now()}`
  );
  const [mode, setMode] = useState<TutorMode>(initialSession.mode);
  const [activeCanvas, setActiveCanvas] = useState<AgentCanvasSpec | null>(
    initialSession.activeCanvas
  );
  const [activeCanvasKey, setActiveCanvasKey] = useState<string>('initial');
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

  const [messages, setMessages] = useState<ChatMessage[]>(initialSession.messages);
  const [draft, setDraft] = useState('');
  const [pendingImages, setPendingImages] = useState<TutorImageAttachment[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cancelRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastPendingWbSeqRef = useRef<number>(0);
  const firedHighlightsRef = useRef<Set<string>>(new Set());
  const firedCanvasRef = useRef<Set<string>>(new Set());
  const firedNavigationsRef = useRef<Set<string>>(new Set());
  const firedToolsRef = useRef<Set<string>>(new Set());
  const recentAttemptsSummaryRef = useRef<string>('');
  const hydratedRef = useRef<boolean>(!window.luminaDesktop);
  const skipPersistRef = useRef<boolean>(false);
  const loadSeqRef = useRef<number>(0);
  const activeSkillIdRef = useRef<string | null>(snapshot.skill?.id ?? null);
  activeSkillIdRef.current = snapshot.skill?.id ?? null;

  const seedHistoricalSideEffects = useCallback((msgs: ChatMessage[]) => {
    for (const msg of msgs) {
      if (msg.role !== 'assistant' || !msg.content) continue;
      const segs = parseTutorSegments(msg.content);
      segs.forEach((seg, idx) => {
        if (seg.type === 'highlight') {
          firedHighlightsRef.current.add(`${msg.id}-${idx}-${seg.highlight.target}`);
        } else if (seg.type === 'canvas') {
          firedCanvasRef.current.add(`${msg.id}-${idx}-${seg.canvas.title}`);
        } else if (seg.type === 'navigate') {
          firedNavigationsRef.current.add(`${msg.id}-${idx}-${JSON.stringify(seg.navigate.route)}`);
        } else if (
          seg.type === 'lab_control' ||
          seg.type === 'save_note' ||
          seg.type === 'resolve_mistake' ||
          seg.type === 'practice_set' ||
          seg.type === 'workspace'
        ) {
          firedToolsRef.current.add(`${msg.id}-${idx}-${seg.type}`);
        }
      });
    }
  }, []);

  // Pre-seed already-loaded messages on initial mount so old highlights/whiteboards don't re-fire
  useEffect(() => {
    seedHistoricalSideEffects(initialSession.messages);
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, [initialSession.messages, seedHistoricalSideEffects]);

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
  }, [snapshot.studyMemory?.totalAnswered, refreshLibrary]);

  // Hydrate persisted threads & whiteboards from SQLite on Electron startup (gated before writes!)
  useEffect(() => {
    let active = true;
    const db = window.luminaDesktop?.db;
    if (db) {
      Promise.all([db.listThreads(40), db.listWhiteboards(50)])
        .then(async ([ts, bs]) => {
          if (!active) return;
          setThreads(ts);
          setSavedBoards(bs);
          if (ts.length > 0 && initialSession.messages.length === 0) {
            const latest = ts[0];
            const dbMsgs = await db.getMessages(latest.id);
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
            seedHistoricalSideEffects(mapped);
            skipPersistRef.current = true;
            setActiveThreadId(latest.id);
            setMessages(mapped);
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

    hydrateFromDesktopFile<PersistedTutorSession>(TUTOR_SESSION_KEY, (saved) => {
      if (!active) return;
      skipPersistRef.current = true;
      if (saved.threadId) setActiveThreadId(saved.threadId);
      if (saved.mode) setMode(saved.mode);
      if (Array.isArray(saved.messages)) {
        seedHistoricalSideEffects(saved.messages);
        setMessages(saved.messages);
      }
      if (saved.activeCanvas) setActiveCanvas(saved.activeCanvas);
    }).finally(() => {
      if (active) hydratedRef.current = true;
    });

    return () => {
      active = false;
    };
  }, [initialSession.messages.length, seedHistoricalSideEffects]);

  // Persist current session to localStorage + SQLite tutor_threads / tutor_messages
  useEffect(() => {
    if (streaming || !hydratedRef.current) return;
    const persistableMsgs = messages.slice(-40).map(({ imageThumbs: _thumbs, ...rest }) => rest);

    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      savePersistedJson<PersistedTutorSession>(TUTOR_SESSION_KEY, {
        threadId: activeThreadId,
        mode,
        messages: persistableMsgs,
        activeCanvas,
      });
      return;
    }

    savePersistedJson<PersistedTutorSession>(TUTOR_SESSION_KEY, {
      threadId: activeThreadId,
      mode,
      messages: persistableMsgs,
      activeCanvas,
    });

    const db = window.luminaDesktop?.db;
    if (!db || messages.length === 0) return;

    const now = Date.now();
    const firstUser = messages.find((m) => m.role === 'user');
    const title = (firstUser?.displayContent || firstUser?.content || 'Math Session')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64);

    db.upsertThread({
      id: activeThreadId,
      title: title || 'Math Session',
      skillId: activeSkillIdRef.current,
      soul: activeSoul,
      mode,
      createdAt: now,
      updatedAt: now,
    })
      .then(() =>
        Promise.all(
          messages.map((m, idx) =>
            db.upsertMessage({
              id: m.id,
              threadId: activeThreadId,
              role: m.role,
              content: m.content,
              displayContent: m.displayContent ?? null,
              soul: m.soul ?? null,
              pinned: m.pinned ?? null,
              error: m.error ?? null,
              createdAt: now + idx,
            })
          )
        )
      )
      .then(() => refreshLibrary())
      .catch(() => {});
  }, [mode, messages, activeCanvas, streaming, activeThreadId, activeSoul, refreshLibrary]);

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
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SOUL_STORAGE_KEY, activeSoul);
    } catch {
      // ignore
    }
  }, [activeSoul]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Focus composer when user pins something from screen
  useEffect(() => {
    if (open && pinned) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, pinned]);

  // Keep side-by-side split width synced with splitBoardOpen
  const openSplitBoard = useCallback(
    (spec?: AgentCanvasSpec | null) => {
      if (spec !== undefined) setActiveCanvas(spec);
      setSplitBoardOpen(true);
      if (!expanded) onToggleExpand();
    },
    [expanded, onToggleExpand]
  );

  const closeSplitBoard = useCallback(() => {
    setSplitBoardOpen(false);
    if (expanded) onToggleExpand();
  }, [expanded, onToggleExpand]);

  const toggleSplitBoard = useCallback(() => {
    if (splitBoardOpen) closeSplitBoard();
    else openSplitBoard();
  }, [splitBoardOpen, closeSplitBoard, openSplitBoard]);

  // Only auto-scroll if user is already near the bottom so reading earlier text never fights the user
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 140) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, statusText]);

  const executeWorkspaceSpec = useCallback(
    (spec: TutorWorkspaceSpec) => {
      if (spec.action === 'open_split_board') {
        openSplitBoard();
      } else if (spec.action === 'close_split_board') {
        closeSplitBoard();
      } else if (spec.action === 'open_whiteboard') {
        let target = spec.whiteboardId
          ? savedBoards.find((b) => b.id === spec.whiteboardId)
          : undefined;
        if (!target && spec.whiteboardQuery) {
          const q = spec.whiteboardQuery.toLowerCase();
          target = savedBoards.find(
            (b) =>
              b.title.toLowerCase().includes(q) ||
              (b.subtitle ?? '').toLowerCase().includes(q)
          );
        }
        if (!target && savedBoards.length > 0) {
          target = savedBoards[0];
        }
        if (target) {
          try {
            const parsed = JSON.parse(target.specJson) as AgentCanvasSpec;
            setActiveCanvasKey(`saved-${target.id}`);
            openSplitBoard(parsed);
          } catch {
            openSplitBoard();
          }
        } else {
          openSplitBoard();
        }
      } else {
        onWorkspaceAction?.(spec.action);
      }
    },
    [closeSplitBoard, onWorkspaceAction, openSplitBoard, savedBoards]
  );

  // Auto-execute agentic tools (HIGHLIGHT, NAVIGATE, LAB_CONTROL, SAVE_NOTE, RESOLVE_MISTAKE, PRACTICE_SET, WORKSPACE, CANVAS)
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant' || !last.content) return;
    const segs = parseTutorSegments(last.content);
    segs.forEach((seg, idx) => {
      if (seg.type === 'highlight') {
        const key = `${last.id}-${idx}-${seg.highlight.target}`;
        if (!firedHighlightsRef.current.has(key)) {
          firedHighlightsRef.current.add(key);
          onHighlightOnScreen(seg.highlight);
        }
      } else if (seg.type === 'navigate') {
        const key = `${last.id}-${idx}-${JSON.stringify(seg.navigate.route)}`;
        if (!firedNavigationsRef.current.has(key)) {
          firedNavigationsRef.current.add(key);
          onNavigate(seg.navigate.route);
        }
      } else if (seg.type === 'lab_control') {
        const key = `${last.id}-${idx}-lab_control`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onLabControl?.(seg.labControl);
        }
      } else if (seg.type === 'save_note') {
        const key = `${last.id}-${idx}-save_note`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onSaveNote?.(seg.saveNote);
        }
      } else if (seg.type === 'resolve_mistake') {
        const key = `${last.id}-${idx}-resolve_mistake`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onResolveMistake?.(seg.resolveMistake.mistakeId);
        }
      } else if (seg.type === 'practice_set') {
        const key = `${last.id}-${idx}-practice_set`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onInjectPractice?.(seg.practice);
        }
      } else if (seg.type === 'workspace') {
        const key = `${last.id}-${idx}-workspace`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          executeWorkspaceSpec(seg.workspace);
        }
      } else if (seg.type === 'canvas') {
        const key = `${last.id}-${idx}-${seg.canvas.title}`;
        if (!firedCanvasRef.current.has(key)) {
          firedCanvasRef.current.add(key);
          setActiveCanvas(seg.canvas);
          setActiveCanvasKey(key);
          // Archive whiteboard durably in SQLite saved_whiteboards
          const db = window.luminaDesktop?.db;
          if (db) {
            const now = Date.now();
            db.saveWhiteboard({
              id: `wb-${last.id}-${idx}`,
              title: seg.canvas.title,
              subtitle: seg.canvas.subtitle ?? null,
              skillId: activeSkillIdRef.current,
              threadId: activeThreadId,
              specJson: JSON.stringify(seg.canvas),
              strokesJson: null,
              createdAt: now,
              updatedAt: now,
            })
              .then(() => refreshLibrary())
              .catch(() => {});
          }
        }
      }
    });
  }, [
    messages,
    onHighlightOnScreen,
    onNavigate,
    onLabControl,
    onSaveNote,
    onResolveMistake,
    onInjectPractice,
    executeWorkspaceSpec,
    activeThreadId,
    refreshLibrary,
  ]);

  const startNewThread = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    onConsumePendingPrompt?.();
    setStreaming(false);
    setStatusText('');
    setActiveThreadId(`thread-${Date.now()}`);
    setMessages([]);
    setActiveCanvas(null);
    setActiveCanvasKey('blank');
    setLibraryOpen(false);
    closeSplitBoard();
  }, [closeSplitBoard, onConsumePendingPrompt]);

  const handleLoadThread = useCallback(
    async (thread: DesktopTutorThread) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      const mySeq = ++loadSeqRef.current;
      cancelRef.current?.();
      cancelRef.current = null;
      onConsumePendingPrompt?.();
      setStreaming(false);
      setStatusText('');

      const dbMsgs = await db.getMessages(thread.id);
      if (loadSeqRef.current !== mySeq) return;

      const mapped: ChatMessage[] = dbMsgs.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        displayContent: m.displayContent ?? undefined,
        soul: (m.soul as AgentSoulId | undefined) ?? undefined,
        pinned: m.pinned ?? null,
        error: m.error ?? undefined,
      }));
      seedHistoricalSideEffects(mapped);
      skipPersistRef.current = true;
      setActiveThreadId(thread.id);
      if (thread.mode === 'socratic' || thread.mode === 'explain' || thread.mode === 'quiz') {
        setMode(thread.mode);
      }
      setMessages(mapped);
      setActiveCanvas(null);
      setActiveCanvasKey(`thread-${thread.id}`);
      setLibraryOpen(false);
    },
    [onConsumePendingPrompt, seedHistoricalSideEffects]
  );

  const handleDeleteThread = useCallback(
    async (threadId: string) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      if (threadId === activeThreadId) {
        cancelRef.current?.();
        cancelRef.current = null;
        onConsumePendingPrompt?.();
        setStreaming(false);
        setStatusText('');
      }
      await db.deleteThread(threadId);
      if (threadId === activeThreadId) {
        setActiveThreadId(`thread-${Date.now()}`);
        setMessages([]);
        setActiveCanvas(null);
      }
      refreshLibrary();
    },
    [activeThreadId, onConsumePendingPrompt, refreshLibrary]
  );

  const handleOpenSavedBoard = useCallback(
    (wb: DesktopSavedWhiteboard) => {
      try {
        const spec = JSON.parse(wb.specJson) as AgentCanvasSpec;
        setActiveCanvasKey(`saved-${wb.id}`);
        setLibraryOpen(false);
        openSplitBoard(spec);
      } catch {
        // ignore invalid saved spec
      }
    },
    [openSplitBoard]
  );

  // Open a saved whiteboard requested from Spotlight Command Palette (⌘P)
  useEffect(() => {
    if (!pendingWhiteboard || pendingWhiteboard.seq === lastPendingWbSeqRef.current) return;
    lastPendingWbSeqRef.current = pendingWhiteboard.seq;
    handleOpenSavedBoard(pendingWhiteboard.wb);
  }, [pendingWhiteboard, handleOpenSavedBoard]);

  const attachImageFiles = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 3);
    if (arr.length === 0) return;
    const loaded = (await Promise.all(arr.map(readImageFileAsAttachment))).filter(
      (a): a is TutorImageAttachment => a !== null
    );
    if (loaded.length > 0) {
      setPendingImages((prev) => [...prev, ...loaded].slice(0, 3));
    }
  }, []);

  const handleDeleteSavedBoard = useCallback(
    async (id: string) => {
      const db = window.luminaDesktop?.db;
      if (!db) return;
      await db.deleteWhiteboard(id);
      refreshLibrary();
    },
    [refreshLibrary]
  );

  const sendMessage = useCallback(
    (rawText: string, displayLabel?: string) => {
      const attachedImgs = pendingImages;
      const trimmed = rawText.trim();
      if ((!trimmed && attachedImgs.length === 0) || streaming) return;

      const text =
        trimmed ||
        'Read the math problem in the attached screenshot(s), transcribe it into clean KaTeX, explain the intuition step by step (use <<<CANVAS>>> if helpful), verify the calculation with <<<VERIFY_MATH>>>, and offer a similar custom drill.';
      const effectiveDisplay =
        displayLabel ||
        (trimmed ? undefined : `Solve & explain ${attachedImgs.length === 1 ? 'this screenshot' : `${attachedImgs.length} screenshots`}`);

      const attachedPin = pinned;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content:
          attachedImgs.length > 0
            ? `[Attached ${attachedImgs.length} image${attachedImgs.length > 1 ? 's' : ''}: ${attachedImgs.map((a) => a.name).join(', ')}]\n${text}`
            : text,
        displayContent: effectiveDisplay ?? (attachedImgs.length > 0 ? trimmed : undefined),
        pinned: attachedPin,
        imageThumbs: attachedImgs.length > 0 ? attachedImgs.map((a) => a.dataUrl) : undefined,
      };
      const assistantId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        soul: activeSoul,
      };

      const nextHistory = [...messages, userMsg];
      setMessages([...nextHistory, assistantPlaceholder]);
      setDraft('');
      setPendingImages([]);
      if (inputRef.current) {
        inputRef.current.style.height = 'auto';
      }
      onClearPinned();
      setStreaming(true);
      setStatusText(
        attachedImgs.length > 0
          ? `Reading screenshot with ${activeSoul}...`
          : attachedPin
            ? `Inspecting "${attachedPin.label}" with ${activeSoul}...`
            : `Thinking with ${activeSoul}...`
      );
      window.requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      });

      const livePractice =
        snapshot.route.view === 'lesson' && snapshot.route.step === 'practice'
          ? (getLivePractice ? getLivePractice() : snapshot.practice)
          : null;

      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const stop = streamTutorAsk(
        {
          requestId,
          soul: activeSoul,
          systemPrompt: buildTutorSystemPrompt(mode),
          screenContext: serializeScreenContext({
            ...snapshot,
            practice: livePractice,
            pinned: attachedPin,
            studyMemory: snapshot.studyMemory
              ? {
                  ...snapshot.studyMemory,
                  recentAttemptsSummary: recentAttemptsSummaryRef.current || undefined,
                  savedWhiteboards: savedBoards.slice(0, 8).map((w) => ({
                    id: w.id,
                    title: w.title,
                    subtitle: w.subtitle,
                  })),
                }
              : undefined,
          }),
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.pinned
              ? `[Pointed at ${m.pinned.label}: "${m.pinned.excerpt}"]\n${m.content}`
              : m.content,
          })),
          attachments: attachedImgs.length > 0 ? attachedImgs : undefined,
        },
        (ev) => {
          if (ev.type === 'status') {
            setStatusText(ev.message);
          } else if (ev.type === 'delta') {
            setStatusText('');
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + ev.text } : m
              )
            );
          } else if (ev.type === 'done') {
            setStreaming(false);
            setStatusText('');
            cancelRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: ev.fullText || m.content } : m
              )
            );
          } else if (ev.type === 'error') {
            setStreaming(false);
            setStatusText('');
            cancelRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, error: ev.error } : m
              )
            );
          }
        }
      );

      cancelRef.current = stop;
    },
    [activeSoul, getLivePractice, messages, mode, onClearPinned, pendingImages, pinned, savedBoards, snapshot, streaming]
  );

  useEffect(() => {
    if (open && pendingPrompt && !streaming) {
      sendMessage(pendingPrompt);
      onConsumePendingPrompt?.();
    }
  }, [open, pendingPrompt, streaming, sendMessage, onConsumePendingPrompt]);

  const handleStop = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    onConsumePendingPrompt?.();
    setStreaming(false);
    setStatusText('');
    // Drop empty placeholder assistant turn if stopped before first token arrived
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'assistant' && !last.content && !last.error) {
        return prev.slice(0, -1);
      }
      return prev;
    });
  };

  const copyMessage = async (id: string, rawContent: string) => {
    const clean = rawContent.replace(TUTOR_TOOL_BLOCK_STRIP_REGEX, '').trim();
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400);
    } catch {
      // ignore
    }
  };

  const screenLabel = useMemo(() => {
    if (snapshot.route.view === 'lesson' && snapshot.skill) {
      const cleanTitle = cleanPlainMathTitle(snapshot.skill.title);
      const stepLabel = snapshot.lessonStep
        ? snapshot.lessonStep.charAt(0).toUpperCase() + snapshot.lessonStep.slice(1)
        : 'Lesson';
      return `${cleanTitle} · ${stepLabel}`;
    }
    if (snapshot.route.view === 'labs' && snapshot.activeLabId) {
      return `Lab · ${snapshot.activeLabId}`;
    }
    if (snapshot.route.view === 'journal') {
      return 'Mistake Notebook & Journal';
    }
    return 'Learning Path';
  }, [snapshot]);

  const quickPrompts = useMemo(() => {
    const activePracticeStatus = practiceStatus ?? (snapshot.practice ? snapshot.practice.result : null);
    if (activePracticeStatus !== null) {
      if (activePracticeStatus === 'incorrect') {
        return [
          'Why did my answer miss? Highlight where to look and walk me through.',
          'Draw a visual diagram to make this click',
          'Give me a quick check quiz to test if I got it',
        ];
      }
      return [
        'Give me a gentle hint without spoiling the answer',
        'Draw a visual diagram of this problem',
        'Explain the idea behind this like I am 10',
      ];
    }
    if (snapshot.route.view === 'labs') {
      return [
        'Walk me through what I am looking at in this lab',
        'Give me a concrete real-world example of this',
        'Quiz me with a quick check right here',
      ];
    }
    return [
      'Explain this screen in plain English with a diagram',
      'Quiz me with a quick interactive check',
      'Why does this concept actually matter?',
    ];
  }, [practiceStatus, snapshot.practice, snapshot.route.view]);

  const SOUL_IDS: AgentSoulId[] = ['antigravity', 'claude', 'codex'];
  const soulIdx = Math.max(0, SOUL_IDS.indexOf(activeSoul));
  const modeIdx = Math.max(0, MODE_OPTIONS.findIndex((m) => m.id === mode));
  const activeSoulInfo = souls.find((s) => s.id === activeSoul);
  const bridgeLabel =
    transport === 'electron'
      ? 'Desktop CLI'
      : transport === 'dev-bridge'
        ? 'Local CLI'
        : 'Offline';

  return (
    <>
      {/* Floating reopen pill only when docked pane is collapsed (mobile/narrow windows) */}
      <button
        type="button"
        className={`tutor-fab ${open ? 'hidden' : ''}`}
        onClick={() => onOpenChange(true)}
        aria-label="Open Lumina AI Studio (Command K)"
        aria-hidden={open}
        tabIndex={open ? -1 : 0}
      >
        <ProviderIcon soul={activeSoul} size={16} />
        <span>Lumina Studio</span>
        <span className="tutor-kbd">⌘K</span>
      </button>

      {/* Docked Desktop Split-Pane Studio (Side-by-Side Whiteboard + Full-Height Reading when splitBoardOpen) */}
      <aside
        className={`tutor-pane ${open ? 'open' : ''} ${splitBoardOpen ? 'is-split-board' : ''} ${streaming ? 'is-streaming' : ''} ${dragActive ? 'is-drag-over' : ''}`}
        aria-label="Lumina AI Tutor Studio"
        aria-hidden={!open}
        inert={!open}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            setDragActive(true);
          }
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragActive(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void attachImageFiles(e.dataTransfer.files);
          }
        }}
      >
        {dragActive && (
          <div className="tutor-drop-overlay" aria-hidden="true">
            <ImageIcon size={28} weight="duotone" color="var(--accent-primary)" />
            <strong>Drop a math screenshot</strong>
            <span>I’ll transcribe it, explain it visually, and verify every step.</span>
          </div>
        )}
        <div className="tutor-drawer-head">
          <div className="tutor-title-row">
            <div className={`tutor-avatar-ring ${streaming ? 'active' : ''}`}>
              <ProviderIcon soul={activeSoul} size={20} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="tutor-title-line">
                <h2 className="tutor-title">Lumina Agent</h2>
                <span
                  className={`tutor-bridge-dot-badge ${transport !== 'offline' ? 'live' : ''}`}
                  title={
                    activeSoulInfo?.resolvedPath
                      ? `${bridgeLabel} ready (${activeSoulInfo.resolvedPath})`
                      : 'Launch via npm run desktop to connect local CLIs'
                  }
                />
              </div>
              <div className="tutor-context-pill">
                <Eye size={11} weight="duotone" style={{ flexShrink: 0 }} />
                <span className="tutor-context-text">{screenLabel}</span>
              </div>
            </div>
          </div>

          <div className="tutor-head-actions">
            <button
              type="button"
              className={`tutor-chip-btn ${splitBoardOpen ? 'active' : ''}`}
              title="Open side-by-side interactive Math Whiteboard"
              onClick={toggleSplitBoard}
            >
              <ChalkboardTeacher size={14} weight={splitBoardOpen ? 'fill' : 'duotone'} />
              <span>Board</span>
              {activeCanvas && !splitBoardOpen && <span className="tutor-dot-ping" aria-hidden="true" />}
            </button>
            <button
              type="button"
              className={`tutor-chip-btn ${pointMode ? 'active' : ''}`}
              title="Point at anything on screen to ask about it"
              onClick={onTogglePointMode}
            >
              <Crosshair size={14} weight="bold" />
              <span>{pointMode ? 'Pointing' : 'Point'}</span>
            </button>
            <button
              type="button"
              className={`icon-btn ${libraryOpen ? 'active' : ''}`}
              title="Saved Threads & Whiteboards (SQLite)"
              aria-label="Saved Threads & Whiteboards"
              onClick={() => {
                setLibraryOpen((v) => {
                  if (!v) refreshLibrary();
                  return !v;
                });
              }}
            >
              <ClockCounterClockwise size={15} weight="duotone" />
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                title="New thread (previous thread stays saved)"
                aria-label="New thread"
                onClick={startNewThread}
              >
                <Plus size={15} weight="bold" />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              title="Collapse Studio (⌘K)"
              aria-label="Collapse Studio"
              onClick={() => onOpenChange(false)}
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </div>

        {/* Sleek Single-Row Soul + Mode Toolbar (reclaims 48px of vertical reading space) */}
        <div className="tutor-controls-bar">
          <div className="tutor-segmented tutor-segmented--souls" role="radiogroup" aria-label="Choose AI provider soul">
            <span
              className="tutor-seg-thumb"
              aria-hidden="true"
              style={{ transform: `translateX(${soulIdx * 100}%)` }}
            />
            {SOUL_IDS.map((id) => {
              const info = souls.find((s) => s.id === id);
              const avail = info?.available ?? false;
              const isSelected = activeSoul === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`tutor-seg-btn ${isSelected ? 'active' : ''} ${!avail ? 'unavailable' : ''}`}
                  title={
                    avail
                      ? `${info?.name} ready (${info?.resolvedPath})`
                      : `${info?.name || id} CLI not found on PATH`
                  }
                  onClick={() => setActiveSoul(id)}
                >
                  <ProviderIcon soul={id} size={13} />
                  <span className="tutor-soul-short">
                    {id === 'antigravity' ? 'AGY' : id === 'claude' ? 'Claude' : 'Codex'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="tutor-segmented tutor-segmented--modes" role="tablist" aria-label="Agent tutoring mode">
            <span
              className="tutor-seg-thumb tutor-seg-thumb--accent"
              aria-hidden="true"
              style={{ transform: `translateX(${modeIdx * 100}%)` }}
            />
            {MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={`tutor-seg-btn tutor-seg-btn--mode ${mode === m.id ? 'active' : ''}`}
                onClick={() => setMode(m.id)}
              >
                {m.id === 'quiz' ? 'Quiz' : m.label}
              </button>
            ))}
          </div>
        </div>

        {/* SQLite Library Drawer: Saved Threads & Saved Whiteboards */}
        {libraryOpen && (
          <div className="tutor-library-panel" role="region" aria-label="Saved threads and whiteboards">
            <div className="tutor-library-head">
              <div className="tutor-library-tabs">
                <button
                  type="button"
                  className={`tutor-lib-tab ${libraryTab === 'threads' ? 'active' : ''}`}
                  onClick={() => setLibraryTab('threads')}
                >
                  Threads ({threads.length})
                </button>
                <button
                  type="button"
                  className={`tutor-lib-tab ${libraryTab === 'boards' ? 'active' : ''}`}
                  onClick={() => setLibraryTab('boards')}
                >
                  Whiteboards ({savedBoards.length})
                </button>
              </div>
              <button
                type="button"
                className="tutor-lib-new"
                onClick={startNewThread}
              >
                <Plus size={12} weight="bold" /> New
              </button>
            </div>

            <div className="tutor-library-list">
              {libraryTab === 'threads' ? (
                threads.length === 0 ? (
                  <p className="tutor-lib-empty">
                    Your conversations are saved automatically in SQLite (`lumina.db`). Start asking to create your first thread.
                  </p>
                ) : (
                  threads.map((t) => (
                    <div
                      key={t.id}
                      className={`tutor-lib-row ${t.id === activeThreadId ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className="tutor-lib-item-btn"
                        onClick={() => handleLoadThread(t)}
                      >
                        <ProviderIcon
                          soul={(t.soul === 'claude' || t.soul === 'codex' ? t.soul : 'antigravity')}
                          size={14}
                        />
                        <span className="tutor-lib-item-meta">
                          <strong>{t.title}</strong>
                          <span>
                            {t.messageCount ?? 0} msgs · {new Date(t.updatedAt).toLocaleDateString()}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete thread"
                        title="Delete thread"
                        onClick={() => handleDeleteThread(t.id)}
                      >
                        <Trash size={13} weight="duotone" />
                      </button>
                    </div>
                  ))
                )
              ) : savedBoards.length === 0 ? (
                <p className="tutor-lib-empty">
                  Every whiteboard the Agent draws is archived here automatically for 1-click replay.
                </p>
              ) : (
                savedBoards.map((wb) => (
                  <div key={wb.id} className="tutor-lib-row">
                    <button
                      type="button"
                      className="tutor-lib-item-btn"
                      onClick={() => handleOpenSavedBoard(wb)}
                    >
                      <ChalkboardTeacher size={15} weight="duotone" color="var(--accent-primary)" />
                      <span className="tutor-lib-item-meta">
                        <strong>{wb.title}</strong>
                        <span>
                          {wb.subtitle || new Date(wb.updatedAt).toLocaleDateString()}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Delete saved whiteboard"
                      title="Delete saved whiteboard"
                      onClick={() => handleDeleteSavedBoard(wb.id)}
                    >
                      <Trash size={13} weight="duotone" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Spacious Studio Body: Full-height reading stream, OR side-by-side Split Board + Reading */}
        <div className={`tutor-studio-body ${splitBoardOpen ? 'is-split' : ''}`}>
          {splitBoardOpen && (
            <div className="tutor-split-canvas-col">
              <AgentCanvas
                spec={activeCanvas}
                specKey={activeCanvasKey}
                variant="split"
                expanded={true}
                onToggleExpand={closeSplitBoard}
                onClose={closeSplitBoard}
                onRequestIllustration={() =>
                  sendMessage(
                    'Illustrate this concept step-by-step on the whiteboard canvas using <<<CANVAS>>> so I can watch it visually!',
                    'Illustrate this step-by-step on the whiteboard'
                  )
                }
                onAskAboutSketch={(pin, autoPrompt) => onPinTarget(pin, autoPrompt)}
              />
            </div>
          )}

          <div className="tutor-reading-col">
            {/* Uninterrupted Full-Height Editorial Reading Feed */}
            <div ref={scrollRef} className="tutor-feed">
              {messages.length === 0 ? (
                <div className="tutor-studio-empty">
                  <div className="tutor-studio-hero">
                    <div className="tutor-studio-hero-icon">
                      <ProviderIcon soul={activeSoul} size={26} />
                    </div>
                    <h3 className="tutor-studio-hero-title">
                      {snapshot.skill
                        ? `Let’s explore ${cleanPlainMathTitle(snapshot.skill.title)}`
                        : 'Your visual math studio'}
                    </h3>
                    <p className="tutor-studio-hero-sub">
                      Ask anything in plain English — I can draw animated diagrams inline, quiz you live, or take you straight to any lesson or 3D lab.
                    </p>
                  </div>

                  <div className="tutor-studio-grid">
                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() =>
                        sendMessage(
                          'Illustrate what is on my screen step-by-step on the whiteboard canvas using <<<CANVAS>>> with clear, uncluttered visual steps and a concise explanation!',
                          'Illustrate this step-by-step on the whiteboard'
                        )
                      }
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--blue">
                        <ChalkboardTeacher size={16} weight="duotone" />
                      </span>
                      <span className="tutor-studio-card-title">Illustrate on Canvas</span>
                      <span className="tutor-studio-card-desc">Animated visual walkthrough</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() =>
                        sendMessage(
                          'Quiz me right now on this topic with an interactive <<<QUIZ>>> check and a brief visual hint.',
                          'Give me a quick interactive check'
                        )
                      }
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--green">
                        <Target size={16} weight="duotone" />
                      </span>
                      <span className="tutor-studio-card-title">Quick Check</span>
                      <span className="tutor-studio-card-desc">Interactive 1-question pulse</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={onTogglePointMode}
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--orange">
                        <Crosshair size={16} weight="bold" />
                      </span>
                      <span className="tutor-studio-card-title">Point at Screen</span>
                      <span className="tutor-studio-card-desc">Click any equation or lab</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() => openSplitBoard()}
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--purple">
                        <PencilSimple size={16} weight="duotone" />
                      </span>
                      <span className="tutor-studio-card-title">Side-by-Side Board</span>
                      <span className="tutor-studio-card-desc">Sketch together on a grid</span>
                    </button>
                  </div>

                  <div className="tutor-quick-section">
                    <span className="tutor-quick-heading">
                      <Lightbulb size={12} weight="duotone" /> Suggested prompts
                    </span>
                    <div className="tutor-quick-list">
                      {quickPrompts.map((qp) => (
                        <button
                          key={qp}
                          type="button"
                          className="tutor-quick-chip"
                          onClick={() => sendMessage(qp)}
                        >
                          <span>{qp}</span>
                          <ArrowRight size={13} weight="bold" className="tutor-quick-arrow" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg, msgIdx) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="tutor-msg tutor-msg--user">
                        {msg.imageThumbs && msg.imageThumbs.length > 0 && (
                          <div className="tutor-user-images">
                            {msg.imageThumbs.map((src, ti) => (
                              <img
                                key={ti}
                                src={src}
                                alt={`Attached math problem ${ti + 1}`}
                                className="tutor-user-thumb"
                              />
                            ))}
                          </div>
                        )}
                        {msg.pinned && (
                          <div className="tutor-user-pin">
                            <Crosshair size={11} weight="bold" />
                            <span>
                              {msg.pinned.label}: &ldquo;{msg.pinned.excerpt.slice(0, 72)}
                              {msg.pinned.excerpt.length > 72 ? '…' : ''}&rdquo;
                            </span>
                          </div>
                        )}
                        <MathText text={msg.displayContent ?? msg.content} />
                      </div>
                    );
                  }

                  const segments = parseTutorSegments(msg.content);
                  const isCopied = copiedId === msg.id;
                  const isLastMessage = msgIdx === messages.length - 1;

                  return (
                    <article key={msg.id} className="tutor-msg tutor-msg--editorial">
                      <div className="tutor-msg-top">
                        <div className="tutor-msg-meta">
                          {msg.soul && <ProviderIcon soul={msg.soul} size={15} />}
                          <span>
                            {msg.soul === 'antigravity'
                              ? 'Antigravity'
                              : msg.soul === 'claude'
                                ? 'Claude'
                                : 'Codex'}
                          </span>
                        </div>

                        {msg.content && !msg.error && (
                          <button
                            type="button"
                            className="tutor-copy-btn"
                            onClick={() => copyMessage(msg.id, msg.content)}
                            title="Copy explanation"
                          >
                            {isCopied ? (
                              <>
                                <Check size={12} weight="bold" color="var(--accent-green)" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} weight="duotone" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {msg.error ? (
                        <div className="tutor-error-box">
                          <strong>Could not reach {msg.soul}:</strong> {msg.error}
                        </div>
                      ) : segments.length === 0 && streaming && isLastMessage ? (
                        <div className="tutor-thinking">
                          <span className="tutor-pulse" />
                          <span>{statusText || 'Thinking...'}</span>
                        </div>
                      ) : (
                        <div className="tutor-msg-body">
                          {segments.map((seg, i) => {
                            if (seg.type === 'text') {
                              return <div key={i}>{renderTutorProse(seg.content)}</div>;
                            }
                            if (seg.type === 'canvas') {
                              const canvasIdKey = `${msg.id}-${i}-${seg.canvas.title}`;
                              // In side-by-side Split Board mode, show a sleek replay chip; in standard reading flow, render the LIVE interactive animated canvas right inline!
                              if (splitBoardOpen) {
                                const isLoaded = activeCanvasKey === canvasIdKey;
                                return (
                                  <button
                                    key={i}
                                    type="button"
                                    className={`tutor-canvas-card ${isLoaded ? 'active' : ''}`}
                                    onClick={() => {
                                      setActiveCanvasKey(canvasIdKey);
                                      setActiveCanvas({ ...seg.canvas });
                                    }}
                                  >
                                    <span className="tutor-canvas-card-icon">
                                      <ChalkboardTeacher size={16} weight="duotone" />
                                    </span>
                                    <span className="tutor-canvas-card-meta">
                                      <strong>{seg.canvas.title}</strong>
                                      <span>
                                        {seg.canvas.steps.length} animated step{seg.canvas.steps.length === 1 ? '' : 's'} · Show on whiteboard
                                      </span>
                                    </span>
                                    <span className="tutor-canvas-card-play">
                                      <Play size={12} weight="fill" />
                                    </span>
                                  </button>
                                );
                              }
                              return (
                                <div key={i} className="tutor-inline-canvas-wrap">
                                  <AgentCanvas
                                    spec={seg.canvas}
                                    specKey={canvasIdKey}
                                    variant="inline"
                                    expanded={false}
                                    onToggleExpand={() => {
                                      setActiveCanvasKey(canvasIdKey);
                                      openSplitBoard({ ...seg.canvas });
                                    }}
                                    onAskAboutSketch={(pin, autoPrompt) => onPinTarget(pin, autoPrompt)}
                                  />
                                </div>
                              );
                            }
                            if (seg.type === 'visual') {
                              return (
                                <div key={i} className="tutor-inline-visual">
                                  <QuestionVisual visual={seg.visual} />
                                </div>
                              );
                            }
                            if (seg.type === 'highlight') {
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => onHighlightOnScreen(seg.highlight)}
                                >
                                  <CheckCircle size={13} weight="fill" color="var(--accent-green)" />
                                  <span>
                                    Spotlighted <strong>{seg.highlight.target}</strong>
                                    {seg.highlight.caption ? ` · ${seg.highlight.caption}` : ''}
                                  </span>
                                </button>
                              );
                            }
                            if (seg.type === 'navigate') {
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => onNavigate(seg.navigate.route)}
                                  title="Click to jump back to this destination"
                                >
                                  <CheckCircle size={13} weight="fill" color="var(--accent-green)" />
                                  <span>
                                    Navigated to <strong>{seg.navigate.label}</strong>
                                  </span>
                                  <ArrowRight size={12} weight="bold" style={{ marginLeft: 'auto', opacity: 0.7 }} />
                                </button>
                              );
                            }
                            if (seg.type === 'lab_control') {
                              const lc = seg.labControl;
                              const summary =
                                lc.label ||
                                [lc.labId, lc.dimension?.toUpperCase(), lc.preset3D, lc.cameraPreset]
                                  .filter(Boolean)
                                  .join(' · ') ||
                                'Lab settings';
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => onLabControl?.(lc)}
                                  title="Click to re-apply this lab view"
                                >
                                  <Flask size={13} weight="duotone" color="var(--accent-primary)" />
                                  <span>
                                    Lab updated: <strong>{summary}</strong>
                                  </span>
                                </button>
                              );
                            }
                            if (seg.type === 'save_note') {
                              const targetId = seg.saveNote.skillId || activeSkillIdRef.current || '';
                              const targetSkill = targetId ? getSkillById(targetId) : undefined;
                              const skillTitle = targetSkill
                                ? cleanPlainMathTitle(targetSkill.title)
                                : 'lesson notes';
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => {
                                    if (targetSkill) {
                                      onNavigate({ view: 'lesson', skillId: targetSkill.id, step: 'reflect' });
                                    }
                                  }}
                                  title="Click to open this skill's Aha Note"
                                >
                                  <NotePencil size={13} weight="duotone" color="var(--accent-green)" />
                                  <span>
                                    Saved note to <strong>{skillTitle}</strong>
                                  </span>
                                </button>
                              );
                            }
                            if (seg.type === 'resolve_mistake') {
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => onNavigate({ view: 'journal' })}
                                  title="Open Mistake Notebook"
                                >
                                  <CheckCircle size={13} weight="fill" color="var(--accent-green)" />
                                  <span>
                                    Marked mistake <strong>resolved</strong>
                                    {seg.resolveMistake.summary ? ` · ${seg.resolveMistake.summary}` : ''}
                                  </span>
                                </button>
                              );
                            }
                            if (seg.type === 'practice_set') {
                              const pSkill = seg.practice.skillId
                                ? getSkillById(seg.practice.skillId)
                                : undefined;
                              const label = pSkill
                                ? cleanPlainMathTitle(pSkill.title)
                                : 'Active Skill';
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => onInjectPractice?.(seg.practice)}
                                  title="Click to load this custom practice drill again"
                                >
                                  <Target size={13} weight="duotone" color="var(--accent-primary)" />
                                  <span>
                                    Loaded custom drill · <strong>{label}</strong>
                                  </span>
                                  <ArrowRight size={12} weight="bold" style={{ marginLeft: 'auto', opacity: 0.7 }} />
                                </button>
                              );
                            }
                            if (seg.type === 'verify_math') {
                              return <MathVerifyCard key={i} spec={seg.verify} />;
                            }
                            if (seg.type === 'workspace') {
                              const ws = seg.workspace;
                              const wsLabel =
                                ws.label ||
                                ({
                                  open_placement: 'Opened Placement Diagnostic',
                                  open_split_board: 'Opened Split Whiteboard',
                                  close_split_board: 'Closed Split Whiteboard',
                                  toggle_sidebar: 'Toggled Curriculum Sidebar',
                                  hide_sidebar: 'Enabled Focus Mode (Sidebar Hidden)',
                                  show_sidebar: 'Opened Curriculum Sidebar',
                                  open_whiteboard: `Opened Whiteboard${ws.whiteboardQuery ? ` · ${ws.whiteboardQuery}` : ''}`,
                                  open_settings: 'Opened Settings',
                                }[ws.action]);
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className="tutor-tool-pill"
                                  onClick={() => executeWorkspaceSpec(ws)}
                                >
                                  <SlidersHorizontal size={13} weight="duotone" color="var(--accent-primary)" />
                                  <span>
                                    <strong>{wsLabel}</strong>
                                  </span>
                                </button>
                              );
                            }
                            if (seg.type === 'quiz') {
                              return <InlineMiniQuiz key={i} quiz={seg.quiz} />;
                            }
                            return (
                              <button
                                key={i}
                                type="button"
                                className="tutor-action-btn"
                                onClick={() => onNavigate(seg.action.route)}
                              >
                                <span>{seg.action.label}</span>
                                <ArrowRight size={14} weight="bold" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>

            {/* Pinned Screen Target Chip */}
            {pinned && (
              <div className="tutor-pinned-bar">
                <div className="tutor-pinned-info">
                  <Crosshair size={13} weight="bold" color="var(--accent-primary)" />
                  <div style={{ minWidth: 0 }}>
                    <span className="tutor-pinned-label">{pinned.label}</span>
                    <span className="tutor-pinned-excerpt">{pinned.excerpt}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={onClearPinned}
                  aria-label="Remove pinned context"
                  title="Remove pinned target"
                >
                  <X size={13} weight="bold" />
                </button>
              </div>
            )}

            {/* Pending Screenshot Attachments Preview Strip */}
            {pendingImages.length > 0 && (
              <div className="tutor-attach-strip" aria-label="Attached problem screenshots">
                {pendingImages.map((img, idx) => (
                  <div key={`${img.name}-${idx}`} className="tutor-attach-chip">
                    <img src={img.dataUrl} alt={img.name} className="tutor-attach-thumb" />
                    <button
                      type="button"
                      className="tutor-attach-remove"
                      aria-label={`Remove ${img.name}`}
                      onClick={() =>
                        setPendingImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X size={10} weight="bold" />
                    </button>
                  </div>
                ))}
                <span className="tutor-attach-hint">Ready to transcribe & solve</span>
              </div>
            )}

            {/* Compact Single-Line Auto-Growing Composer Dock */}
            <div className="tutor-composer-dock">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void attachImageFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
              <form
                className="tutor-composer-box"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(draft);
                }}
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  disabled={streaming}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                  }}
                  onPaste={(e) => {
                    const items = Array.from(e.clipboardData?.items ?? []);
                    const imgFiles = items
                      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
                      .map((it) => it.getAsFile())
                      .filter((f): f is File => f !== null);
                    if (imgFiles.length > 0) {
                      e.preventDefault();
                      void attachImageFiles(imgFiles);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(draft);
                    }
                  }}
                  placeholder={
                    pendingImages.length > 0
                      ? 'Add a question about this screenshot, or press Enter to solve...'
                      : pinned
                        ? `Ask about this ${pinned.label.toLowerCase()}...`
                        : 'Ask anything, paste a screenshot (⌘V), or say "take me to..."'
                  }
                  aria-label="Ask Lumina Agent"
                  className="tutor-input"
                />

                <div className="tutor-composer-bar">
                  <div className="tutor-composer-tools">
                    <button
                      type="button"
                      className={`tutor-mini-tool ${pendingImages.length > 0 ? 'active' : ''}`}
                      disabled={streaming}
                      onClick={() => fileInputRef.current?.click()}
                      title="Attach or paste (⌘V) a math problem screenshot"
                    >
                      <ImageIcon size={13} weight="duotone" />
                      <span>Image</span>
                    </button>
                    <button
                      type="button"
                      className={`tutor-mini-tool ${pointMode ? 'active' : ''}`}
                      onClick={onTogglePointMode}
                      title="Point at an element on screen"
                    >
                      <Crosshair size={13} weight="bold" />
                      <span>Point</span>
                    </button>
                    <button
                      type="button"
                      className={`tutor-mini-tool ${splitBoardOpen ? 'active' : ''}`}
                      onClick={toggleSplitBoard}
                      title="Open side-by-side math whiteboard"
                    >
                      <ChalkboardTeacher size={13} weight="duotone" />
                      <span>Board</span>
                    </button>
                    <button
                      type="button"
                      className="tutor-mini-tool"
                      disabled={streaming}
                      onClick={() =>
                        sendMessage(
                          'Draw a clean, uncluttered step-by-step visual illustration on the whiteboard canvas (<<<CANVAS>>>) for what I am looking at, followed by a clear explanation.',
                          'Illustrate this on the whiteboard'
                        )
                      }
                      title="Ask agent to draw an illustration right now"
                    >
                      <Sparkle size={13} weight="fill" color="var(--accent-primary)" />
                      <span>Illustrate</span>
                    </button>
                  </div>

                  {streaming ? (
                    <button
                      type="button"
                      className="tutor-send-btn tutor-send-btn--stop"
                      onClick={handleStop}
                      aria-label="Stop response"
                      title="Stop response"
                    >
                      <Stop size={14} weight="fill" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="tutor-send-btn"
                      disabled={!draft.trim() && pendingImages.length === 0}
                      aria-label="Send message"
                      title="Send (Enter)"
                    >
                      <ArrowUp size={15} weight="bold" />
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
});
