import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle,
  Copy,
  Crosshair,
  Eye,
  Sparkle,
  Stop,
  Target,
  Trash,
  X,
} from '@phosphor-icons/react';
import type { AppRoute } from '../utils/router';
import {
  detectAvailableSouls,
  streamTutorAsk,
  type AgentSoulId,
  type SoulInfo,
} from '../utils/tutorClient';
import {
  buildTutorSystemPrompt,
  parseTutorSegments,
  serializeScreenContext,
  type ActivePracticeSnapshot,
  type PinnedContext,
  type ScreenSnapshot,
  type TutorHighlightSpec,
  type TutorMiniQuizSpec,
  type TutorMode,
} from '../utils/tutorProtocol';
import { MathFormula, MathText } from './MathText';
import { ProviderIcon } from './ProviderIcon';
import { QuestionVisual } from './QuestionVisual';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  soul?: AgentSoulId;
  pinned?: PinnedContext | null;
  error?: string;
}

interface TutorAgentProps {
  snapshot: ScreenSnapshot;
  getLivePractice?: () => ActivePracticeSnapshot | null;
  practiceStatus?: 'idle' | 'correct' | 'incorrect' | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pointMode: boolean;
  onTogglePointMode: () => void;
  pinned: PinnedContext | null;
  onClearPinned: () => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onNavigate: (route: AppRoute) => void;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
}

const SOUL_STORAGE_KEY = 'lumina_tutor_soul_v1';

const MODE_OPTIONS: { id: TutorMode; label: string }[] = [
  { id: 'socratic', label: 'Socratic' },
  { id: 'explain', label: 'Explain' },
  { id: 'quiz', label: 'Quiz Me' },
];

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
          if (!trimmed) return <div key={li} style={{ height: '5px' }} />;
          const isBullet = /^[-*•]\s+/.test(trimmed);
          const body = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed;
          return (
            <p key={li} className={isBullet ? 'tutor-bullet-line' : 'tutor-line'}>
              {isBullet && <span className="tutor-bullet-dot">•</span>}
              <span>
                <MathText text={body} />
              </span>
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
  pointMode,
  onTogglePointMode,
  pinned,
  onClearPinned,
  pendingPrompt,
  onConsumePendingPrompt,
  onNavigate,
  onHighlightOnScreen,
}) => {
  const [souls, setSouls] = useState<SoulInfo[]>([]);
  const [transport, setTransport] = useState<'electron' | 'dev-bridge' | 'offline'>('offline');
  const [mode, setMode] = useState<TutorMode>('socratic');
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

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cancelRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const firedHighlightsRef = useRef<Set<string>>(new Set());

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

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, statusText]);

  // Auto-execute agentic HIGHLIGHT tool calls once per assistant message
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
      }
    });
  }, [messages, onHighlightOnScreen]);

  const sendMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      const attachedPin = pinned;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        pinned: attachedPin,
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
      onClearPinned();
      setStreaming(true);
      setStatusText(
        attachedPin
          ? `Inspecting "${attachedPin.label}" with ${activeSoul}...`
          : `Reading screen with ${activeSoul}...`
      );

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
          }),
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.pinned
              ? `[Pointed at ${m.pinned.label}: "${m.pinned.excerpt}"]\n${m.content}`
              : m.content,
          })),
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
    [activeSoul, getLivePractice, messages, mode, onClearPinned, pinned, snapshot, streaming]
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
    setStreaming(false);
    setStatusText('');
  };

  const copyMessage = async (id: string, rawContent: string) => {
    const clean = rawContent.replace(/<<<(?:VISUAL|ACTION|HIGHLIGHT|QUIZ)[\s\S]*?>>>/g, '').trim();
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
      const cleanTitle = snapshot.skill.title.replace(/\$/g, '');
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

  return (
    <>
      {/* Floating reopen pill only when docked pane is collapsed */}
      {!open && (
        <button
          type="button"
          className="tutor-fab"
          onClick={() => onOpenChange(true)}
          aria-label="Open Lumina AI Agent (Command K)"
        >
          <ProviderIcon soul={activeSoul} size={16} />
          <span>Ask Agent</span>
          <span className="tutor-kbd">⌘K</span>
        </button>
      )}

      {/* Docked Desktop Split-Pane (Slide-over on mobile/tablet) */}
      <aside
        className={`tutor-pane ${open ? 'open' : ''}`}
        aria-label="Lumina AI Tutor Agent"
        aria-hidden={!open}
      >
        <div className="tutor-drawer-head">
          <div className="tutor-title-row">
            <ProviderIcon soul={activeSoul} size={22} />
            <div style={{ minWidth: 0 }}>
              <h2 className="tutor-title">Lumina Agent</h2>
              <div className="tutor-context-pill">
                <Eye size={12} weight="duotone" />
                <span className="tutor-context-text">{screenLabel}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              className={`tutor-point-btn ${pointMode ? 'active' : ''}`}
              title="Point at anything on screen to ask about it"
              onClick={onTogglePointMode}
            >
              <Crosshair size={14} weight="bold" />
              <span>{pointMode ? 'Pointing…' : 'Point'}</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                title="New conversation"
                aria-label="New conversation"
                onClick={() => {
                  handleStop();
                  setMessages([]);
                }}
              >
                <Trash size={15} weight="duotone" />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              title="Collapse Agent (⌘K)"
              aria-label="Collapse Agent"
              onClick={() => onOpenChange(false)}
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </div>

        {/* Provider Soul Selector with real brand icons */}
        <div className="tutor-soul-bar" role="radiogroup" aria-label="Choose AI provider soul">
          <div className="tutor-soul-pills">
            {(['antigravity', 'claude', 'codex'] as AgentSoulId[]).map((id) => {
              const info = souls.find((s) => s.id === id);
              const avail = info?.available ?? false;
              const isSelected = activeSoul === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`tutor-soul-chip ${isSelected ? 'active' : ''} ${!avail ? 'unavailable' : ''}`}
                  title={
                    avail
                      ? `${info?.name} ready (${info?.resolvedPath})`
                      : `${info?.name || id} CLI not found on PATH`
                  }
                  onClick={() => setActiveSoul(id)}
                >
                  <ProviderIcon soul={id} size={14} />
                  <span>{info?.name ?? id}</span>
                  <span
                    className={`tutor-ready-dot ${avail ? 'ready' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Agent Behavior Mode Bar */}
        <div className="tutor-mode-bar" role="tablist" aria-label="Agent tutoring mode">
          {MODE_OPTIONS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              className={`tutor-mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Conversation Feed */}
        <div ref={scrollRef} className="tutor-feed">
          {messages.length === 0 ? (
            <div className="tutor-empty">
              <div className="tutor-empty-hero">
                <Sparkle size={16} weight="duotone" color="var(--accent-primary)" />
                <span>Highlight any text, click <strong>Point</strong> to target a formula or diagram, or ask directly.</span>
              </div>

              <div className="tutor-quick-list">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    className="tutor-quick-chip"
                    onClick={() => sendMessage(qp)}
                  >
                    <span>{qp}</span>
                    <ArrowRight size={13} weight="bold" />
                  </button>
                ))}
              </div>

              <p className="type-footnote" style={{ margin: '4px 0 0', color: 'var(--text-tertiary)' }}>
                {transport === 'electron'
                  ? 'Native Electron desktop bridge active.'
                  : transport === 'dev-bridge'
                    ? 'Local multi-soul CLI bridge active.'
                    : 'Launch via `npm run desktop` to connect local CLI souls.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="tutor-msg tutor-msg--user">
                    {msg.pinned && (
                      <div className="tutor-user-pin">
                        <Crosshair size={11} weight="bold" />
                        <span>{msg.pinned.label}: &ldquo;{msg.pinned.excerpt.slice(0, 72)}{msg.pinned.excerpt.length > 72 ? '…' : ''}&rdquo;</span>
                      </div>
                    )}
                    <MathText text={msg.content} />
                  </div>
                );
              }

              const segments = parseTutorSegments(msg.content);
              const isCopied = copiedId === msg.id;

              return (
                <div key={msg.id} className="tutor-msg tutor-msg--assistant">
                  <div className="tutor-msg-top">
                    <div className="tutor-msg-meta">
                      {msg.soul && <ProviderIcon soul={msg.soul} size={14} />}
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
                  ) : segments.length === 0 && streaming ? (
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
                </div>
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

        {/* Composer */}
        <form
          className="tutor-composer"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(draft);
          }}
        >
          <textarea
            ref={inputRef}
            rows={2}
            value={draft}
            disabled={streaming}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(draft);
              }
            }}
            placeholder={
              pinned
                ? `Ask about this ${pinned.label.toLowerCase()}...`
                : 'Ask anything, or click Point to target on screen...'
            }
            aria-label="Ask Lumina Agent"
            className="tutor-input"
          />

          {streaming ? (
            <button
              type="button"
              className="tutor-send-btn tutor-send-btn--stop"
              onClick={handleStop}
              aria-label="Stop response"
              title="Stop response"
            >
              <Stop size={15} weight="fill" />
            </button>
          ) : (
            <button
              type="submit"
              className="tutor-send-btn"
              disabled={!draft.trim()}
              aria-label="Send message"
              title="Send (Enter)"
            >
              <ArrowUp size={15} weight="bold" />
            </button>
          )}
        </form>
      </aside>
    </>
  );
});
