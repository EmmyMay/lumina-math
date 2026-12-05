import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Cpu,
  Eye,
  Sparkle,
  Stop,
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
  type ScreenSnapshot,
} from '../utils/tutorProtocol';
import { MathFormula, MathText } from './MathText';
import { QuestionVisual } from './QuestionVisual';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  soul?: AgentSoulId;
  error?: string;
}

interface TutorAgentProps {
  snapshot: ScreenSnapshot;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onNavigate: (route: AppRoute) => void;
}

const SOUL_STORAGE_KEY = 'lumina_tutor_soul_v1';

const SOUL_COLORS: Record<AgentSoulId, string> = {
  antigravity: '#38bdf8',
  claude: '#f59e0b',
  codex: '#34d399',
};

function renderTutorProse(content: string): React.ReactNode {
  // Split display math $$...$$ first, then render paragraphs / lines cleanly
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
          if (!trimmed) return <div key={li} style={{ height: '6px' }} />;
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

export const TutorAgent: React.FC<TutorAgentProps> = ({
  snapshot,
  open,
  onOpenChange,
  pendingPrompt,
  onConsumePendingPrompt,
  onNavigate,
}) => {
  const [souls, setSouls] = useState<SoulInfo[]>([]);
  const [transport, setTransport] = useState<'electron' | 'dev-bridge' | 'offline'>('offline');
  const [activeSoul, setActiveSoul] = useState<AgentSoulId>(() => {
    try {
      const saved = localStorage.getItem(SOUL_STORAGE_KEY);
      if (saved === 'antigravity' || saved === 'claude' || saved === 'codex') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'antigravity';
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState('');

  const cancelRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Detect installed local CLI souls (Antigravity, Claude, Codex)
  useEffect(() => {
    let active = true;
    detectAvailableSouls().then(({ souls: found, transport: mode }) => {
      if (!active) return;
      setSouls(found);
      setTransport(mode);
      // If stored soul isn't installed, automatically pick the first available one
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

  // Persist chosen soul
  useEffect(() => {
    try {
      localStorage.setItem(SOUL_STORAGE_KEY, activeSoul);
    } catch {
      // ignore
    }
  }, [activeSoul]);

  // Global Cmd+K / Ctrl+K shortcut to toggle the on-screen tutor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Focus input when drawer opens
  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  // Auto-scroll chat feed
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, statusText]);

  const sendMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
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
      setStreaming(true);
      setStatusText(`Connecting to ${activeSoul}...`);

      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const stop = streamTutorAsk(
        {
          requestId,
          soul: activeSoul,
          systemPrompt: buildTutorSystemPrompt(),
          screenContext: serializeScreenContext(snapshot),
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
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
                m.id === assistantId
                  ? { ...m, content: ev.fullText || m.content }
                  : m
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
    [activeSoul, messages, snapshot, streaming]
  );

  // Trigger quick prompt passed from Practice / Lesson buttons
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

  const screenLabel = useMemo(() => {
    if (snapshot.route.view === 'lesson' && snapshot.skill) {
      const cleanTitle = snapshot.skill.title.replace(/\$/g, '');
      const stepLabel = snapshot.lessonStep
        ? snapshot.lessonStep.charAt(0).toUpperCase() + snapshot.lessonStep.slice(1)
        : 'Lesson';
      return `${cleanTitle} · ${stepLabel}`;
    }
    if (snapshot.route.view === 'labs' && snapshot.activeLabId) {
      return `Interactive Lab · ${snapshot.activeLabId}`;
    }
    if (snapshot.route.view === 'journal') {
      return 'Mistake Notebook & Journal';
    }
    return 'Learning Path';
  }, [snapshot]);

  const quickPrompts = useMemo(() => {
    if (snapshot.practice) {
      if (snapshot.practice.result === 'incorrect') {
        return [
          'Why did my answer miss? Walk me through gently.',
          'Draw a visual diagram to make this click',
          'Explain this like I am 10 years old',
        ];
      }
      return [
        'Give me a gentle hint without spoiling the answer',
        'Draw a visual diagram of this problem',
        'Explain the idea behind this step by step',
      ];
    }
    if (snapshot.route.view === 'labs') {
      return [
        'Explain what I am looking at in this lab',
        'Give me a concrete real-world example of this',
        'What should I try moving first to have an aha moment?',
      ];
    }
    return [
      'Explain this concept in plain English with an analogy',
      'Draw a simple visual diagram of this idea',
      'Why does this matter and where is it used?',
    ];
  }, [snapshot]);

  const activeSoulInfo = souls.find((s) => s.id === activeSoul);

  return (
    <>
      {/* Floating On-Screen Tutor Trigger */}
      {!open && (
        <button
          type="button"
          className="tutor-fab"
          onClick={() => onOpenChange(true)}
          aria-label="Open on-screen AI Tutor (Command K)"
        >
          <span
            className="tutor-fab-dot"
            style={{ background: SOUL_COLORS[activeSoul] }}
            aria-hidden="true"
          />
          <Sparkle size={16} weight="duotone" />
          <span>Ask Tutor</span>
          <span className="tutor-kbd">⌘K</span>
        </button>
      )}

      {/* Interactive On-Screen Slide-Over Tutor Drawer */}
      <aside
        className={`tutor-drawer ${open ? 'open' : ''}`}
        aria-label="Lumina AI Tutor"
        aria-hidden={!open}
      >
        <div className="tutor-drawer-head">
          <div className="tutor-title-row">
            <span className="tutor-avatar" style={{ color: SOUL_COLORS[activeSoul] }}>
              <Sparkle size={16} weight="fill" />
            </span>
            <div>
              <h2 className="tutor-title">Lumina Tutor</h2>
              <div className="tutor-context-pill">
                <Eye size={12} weight="duotone" />
                <span>Looking at: {screenLabel}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {messages.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                title="Clear conversation"
                aria-label="Clear conversation"
                onClick={() => {
                  handleStop();
                  setMessages([]);
                }}
              >
                <Trash size={16} weight="duotone" />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              title="Close Tutor (Esc)"
              aria-label="Close Tutor"
              onClick={() => onOpenChange(false)}
            >
              <X size={16} weight="bold" />
            </button>
          </div>
        </div>

        {/* Multi-Soul Switcher (Antigravity / Claude / Codex) */}
        <div className="tutor-soul-bar" role="radiogroup" aria-label="Choose AI agent soul">
          <span className="tutor-soul-label">
            <Cpu size={13} weight="duotone" /> Soul
          </span>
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
                      ? `${info?.name} (${info?.resolvedPath})`
                      : `${info?.name || id} CLI not detected on PATH`
                  }
                  onClick={() => setActiveSoul(id)}
                >
                  <span
                    className="tutor-soul-dot"
                    style={{
                      background: avail ? SOUL_COLORS[id] : 'var(--text-tertiary)',
                      opacity: avail ? 1 : 0.45,
                    }}
                  />
                  <span>{info?.name ?? id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation Feed */}
        <div ref={scrollRef} className="tutor-feed">
          {messages.length === 0 ? (
            <div className="tutor-empty">
              <p className="tutor-empty-lead">
                Ask anything about what&apos;s on screen right now—powered locally by{' '}
                <strong>{activeSoulInfo?.name ?? activeSoul}</strong>.
              </p>
              <p className="type-footnote" style={{ margin: 0, color: 'var(--text-tertiary)' }}>
                {transport === 'electron'
                  ? 'Connected via native Electron desktop bridge.'
                  : transport === 'dev-bridge'
                    ? 'Connected via local multi-soul CLI bridge.'
                    : 'Run `npm run desktop` to connect your local Antigravity, Claude, or Codex CLI.'}
              </p>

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
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="tutor-msg tutor-msg--user">
                    <MathText text={msg.content} />
                  </div>
                );
              }

              const segments = parseTutorSegments(msg.content);
              return (
                <div key={msg.id} className="tutor-msg tutor-msg--assistant">
                  {msg.soul && (
                    <div className="tutor-msg-meta">
                      <span
                        className="tutor-soul-dot"
                        style={{ background: SOUL_COLORS[msg.soul] }}
                      />
                      <span>{msg.soul === 'antigravity' ? 'Antigravity' : msg.soul === 'claude' ? 'Claude' : 'Codex'}</span>
                    </div>
                  )}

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
                        return (
                          <button
                            key={i}
                            type="button"
                            className="tutor-action-btn"
                            onClick={() => {
                              onNavigate(seg.action.route);
                              onOpenChange(false);
                            }}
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
            placeholder="Ask about this step, equation, or diagram..."
            aria-label="Ask Lumina Tutor"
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
              aria-label="Send question"
              title="Send (Enter)"
            >
              <ArrowUp size={15} weight="bold" />
            </button>
          )}
        </form>
      </aside>
    </>
  );
};
