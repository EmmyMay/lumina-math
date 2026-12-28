import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  MessageSquare,
  RefreshCw,
  Send,
  Square,
} from 'lucide-react';
import type { SkillDefinition, SkillProgress, TierDefinition } from '../../types/math';
import {
  detectAvailableSouls,
  streamTutorAsk,
  type AgentSoulId,
  type SoulInfo,
} from '../../utils/tutorClient';
import { TUTOR_TOOL_BLOCK_STRIP_REGEX } from '../../utils/tutorProtocol';
import { MathText } from '../MathText';
import { ProviderIcon } from '../ProviderIcon';
import { TutorProse } from '../tutor/TutorProse';

const SOUL_STORAGE_KEY = 'lumina_tutor_soul_v1';
const REFLECT_REVIEWS_KEY = 'lumina_reflect_reviews_v1';

const SOUL_LABEL: Record<AgentSoulId, string> = {
  antigravity: 'Antigravity',
  claude: 'Claude',
  codex: 'Codex',
};

interface StoredReflectReview {
  soul: AgentSoulId;
  noteSnapshot: string;
  feedback: string;
  updatedAt: number;
}

function loadSavedReviews(): Record<string, StoredReflectReview> {
  try {
    const raw = localStorage.getItem(REFLECT_REVIEWS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredReflectReview>) : {};
  } catch {
    return {};
  }
}

function persistSkillReview(skillId: string, review: StoredReflectReview): void {
  try {
    const all = loadSavedReviews();
    all[skillId] = review;
    localStorage.setItem(REFLECT_REVIEWS_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
}

function readStoredSoul(): AgentSoulId {
  try {
    const saved = localStorage.getItem(SOUL_STORAGE_KEY);
    if (saved === 'antigravity' || saved === 'claude' || saved === 'codex') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'antigravity';
}

function buildReflectSystemPrompt(): string {
  return [
    'You are Lumina Math’s concise Feynman-technique math coach reviewing a learner’s one-sentence explanation of a concept.',
    'Give honest, sharp, warm feedback in 3–5 concise sentences (or 2–3 tight bullet points):',
    '1. Name specifically what their intuition gets right.',
    '2. Point out any subtle gap, conflation, or missing precision (for example, mixing up place value vs. rounding, or omitting a key boundary/condition). Never flatter an incomplete explanation.',
    '3. If helpful, offer one crisp optional phrasing they could adopt—while keeping their voice.',
    'Use standard KaTeX math ($...$) where helpful. Do NOT emit any [[...]] directives, canvas specs, navigation commands, or tool blocks.',
  ].join('\n');
}

function buildReflectContext(
  tier: TierDefinition,
  skill: SkillDefinition,
  progress: SkillProgress
): string {
  return [
    `Chapter ${tier.index + 1}: ${tier.title}`,
    `Lesson: ${skill.title}`,
    `Summary: ${skill.shortDesc}`,
    `Core intuition: ${skill.story.intuition}`,
    `Key formula / idea: ${skill.story.keyIdeaLatex} (${skill.story.keyIdeaCaption})`,
    `Common misconception trap: ${skill.story.commonTrap}`,
    `Learner SmartScore: ${progress.smartScore}/100 (${progress.attempts} attempts)`,
  ].join('\n');
}

export interface ReflectStepProps {
  tier: TierDefinition;
  skill: SkillDefinition;
  progress: SkillProgress;
  nextSkill: SkillDefinition | null;
  stepDir: 'next' | 'prev';
  onSaveAhaNote: (skillId: string, note: string) => void;
  onAskTutor?: (prompt: string) => void;
  onBack: () => void;
  onSelectSkill: (skillId: string) => void;
}

export function ReflectStep({
  tier,
  skill,
  progress,
  nextSkill,
  stepDir,
  onSaveAhaNote,
  onAskTutor,
  onBack,
  onSelectSkill,
}: ReflectStepProps) {
  const [souls, setSouls] = useState<SoulInfo[]>([]);
  const [activeSoul, setActiveSoul] = useState<AgentSoulId>(readStoredSoul);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const [review, setReview] = useState<StoredReflectReview | null>(
    () => loadSavedReviews()[skill.id] ?? null
  );
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamingSoul, setStreamingSoul] = useState<AgentSoulId>(activeSoul);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const cancelRef = useRef<(() => void) | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);

  // Sync saved review when switching lessons
  useEffect(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStreaming(false);
    setStreamingText('');
    setStatusText('');
    setErrorText(null);
    setReview(loadSavedReviews()[skill.id] ?? null);
  }, [skill.id]);

  // Cleanup any in-flight stream on unmount
  useEffect(() => {
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, []);

  // Detect installed local AI souls
  useEffect(() => {
    let mounted = true;
    detectAvailableSouls().then(({ souls: found }) => {
      if (!mounted) return;
      setSouls(found);
      setActiveSoul((cur) => {
        if (found.some((s) => s.id === cur && s.available)) return cur;
        const firstAvail = found.find((s) => s.available);
        return firstAvail ? firstAvail.id : cur;
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Stay in sync when the user switches model in the Agent pane or Pop-Out window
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

  // Close model menu on outside click or Escape
  useEffect(() => {
    if (!modelMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setModelMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [modelMenuOpen]);

  const handleSelectSoul = useCallback((soulId: AgentSoulId) => {
    setActiveSoul(soulId);
    setModelMenuOpen(false);
    try {
      localStorage.setItem(SOUL_STORAGE_KEY, soulId);
      window.dispatchEvent(new CustomEvent('lumina-soul-changed', { detail: soulId }));
    } catch {
      // ignore
    }
  }, []);

  const handleStop = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStreaming(false);
    setStatusText('');
  }, []);

  const handleSubmitForReview = useCallback(
    (overrideSoul?: AgentSoulId) => {
      const trimmed = progress.ahaNote.trim();
      if (!trimmed || streaming) return;

      const soulToUse = overrideSoul ?? activeSoul;
      if (overrideSoul) {
        handleSelectSoul(overrideSoul);
      }

      cancelRef.current?.();
      setStreaming(true);
      setStreamingText('');
      setStreamingSoul(soulToUse);
      setStatusText(`Reviewing with ${SOUL_LABEL[soulToUse]}...`);
      setErrorText(null);

      const skillIdAtStart = skill.id;
      const requestId = `reflect-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let accumulated = '';

      const stop = streamTutorAsk(
        {
          requestId,
          soul: soulToUse,
          systemPrompt: buildReflectSystemPrompt(),
          screenContext: buildReflectContext(tier, skill, progress),
          messages: [
            {
              role: 'user',
              content: `Here is my one-sentence explanation of "${skill.title}":\n\n"${trimmed}"\n\nWhat do you think? Did I capture the real idea accurately, or did I miss or mix up anything?`,
            },
          ],
        },
        (ev) => {
          if (ev.type === 'status') {
            setStatusText(ev.message);
          } else if (ev.type === 'delta') {
            accumulated += ev.text;
            setStreamingText(accumulated);
          } else if (ev.type === 'done') {
            const finalRaw = (ev.fullText || accumulated).trim();
            const cleaned = finalRaw.replace(TUTOR_TOOL_BLOCK_STRIP_REGEX, '').trim();
            cancelRef.current = null;
            setStreaming(false);
            setStatusText('');
            if (cleaned) {
              const nextReview: StoredReflectReview = {
                soul: soulToUse,
                noteSnapshot: trimmed,
                feedback: cleaned,
                updatedAt: Date.now(),
              };
              persistSkillReview(skillIdAtStart, nextReview);
              setReview(nextReview);
              setStreamingText('');
            } else {
              setErrorText(`${SOUL_LABEL[soulToUse]} returned an empty response. Try again.`);
            }
          } else if (ev.type === 'error') {
            cancelRef.current = null;
            setStreaming(false);
            setStatusText('');
            setErrorText(ev.error || `Failed to get feedback from ${SOUL_LABEL[soulToUse]}.`);
          }
        }
      );

      cancelRef.current = stop;
    },
    [activeSoul, handleSelectSoul, progress, skill, streaming, tier]
  );

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmitForReview();
    }
  };

  const handleDiscussInAgent = () => {
    if (!onAskTutor) return;
    const trimmed = progress.ahaNote.trim();
    if (!trimmed) return;
    const prompt = review?.feedback
      ? `Here is my reflection on "${skill.title}":\n"${trimmed}"\n\nLet's discuss it further—help me sharpen any gaps in my understanding.`
      : `Please review my one-sentence explanation of "${skill.title}":\n"${trimmed}"\n\nWhat did I get right and what could be sharper?`;
    onAskTutor(prompt);
  };

  const trimmedNote = progress.ahaNote.trim();
  const noteChangedSinceReview = Boolean(
    review && trimmedNote && review.noteSnapshot.trim() !== trimmedNote
  );
  const availableSouls = useMemo(() => souls.filter((s) => s.available), [souls]);
  const alternateSouls = useMemo(
    () => availableSouls.filter((s) => s.id !== activeSoul),
    [availableSouls, activeSoul]
  );
  const activeFeedbackText = streaming
    ? streamingText.replace(TUTOR_TOOL_BLOCK_STRIP_REGEX, '')
    : review?.feedback ?? '';
  const shownSoul = streaming ? streamingSoul : review?.soul ?? activeSoul;
  const hasFeedbackPanel = streaming || Boolean(review) || Boolean(errorText);

  return (
    <div
      id="lesson-panel-reflect"
      role="tabpanel"
      aria-labelledby="lesson-tab-reflect"
      className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
    >
      <div className="surface-card beat-card">
        <span className="type-footnote" style={{ color: 'var(--text-tertiary)' }}>
          Make it permanent
        </span>
        <h2 className="type-title-2">
          How would you explain this in one sentence?
        </h2>
        <p className="type-subheadline" style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Putting an idea into your own casual words locks it in—and saves automatically to your Journal. Submit it to get honest feedback on what you nailed or missed.
        </p>

        <textarea
          id="aha-note-input"
          name="aha-note"
          rows={4}
          value={progress.ahaNote}
          onChange={(e) => onSaveAhaNote(skill.id, e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          placeholder="Write whatever clicked for you—plain, informal, just for yourself..."
          className="reflect-textarea"
        />

        {/* Submit / Model Bar */}
        <div className="reflect-toolbar">
          <div className="reflect-toolbar-left" ref={menuWrapRef}>
            <button
              type="button"
              className="reflect-model-btn"
              onClick={() => setModelMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={modelMenuOpen}
              disabled={streaming}
              title="Choose which AI model reviews your reflection"
            >
              <ProviderIcon soul={activeSoul} size={14} />
              <span>{SOUL_LABEL[activeSoul]}</span>
              <ChevronDown size={13} strokeWidth={1.8} />
            </button>

            {modelMenuOpen && (
              <div className="reflect-model-menu" role="menu" aria-label="Choose AI model">
                {(['antigravity', 'claude', 'codex'] as AgentSoulId[]).map((id) => {
                  const info = souls.find((s) => s.id === id);
                  const isAvail = info ? info.available : id === activeSoul;
                  const isSelected = id === activeSoul;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      disabled={!isAvail}
                      className={`reflect-model-item ${isSelected ? 'active' : ''}`}
                      onClick={() => handleSelectSoul(id)}
                    >
                      <ProviderIcon soul={id} size={14} />
                      <span>{SOUL_LABEL[id]}</span>
                      {!isAvail && <span className="reflect-model-tag">Not found</span>}
                    </button>
                  );
                })}
              </div>
            )}

            <span className="reflect-shortcut-hint">⌘↵ to submit</span>
          </div>

          <div className="reflect-toolbar-right">
            {streaming ? (
              <button type="button" className="btn-secondary reflect-submit-btn" onClick={handleStop}>
                <Square size={12} fill="currentColor" strokeWidth={0} />
                Stop
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary reflect-submit-btn"
                disabled={!trimmedNote}
                onClick={() => handleSubmitForReview()}
              >
                {review && !noteChangedSinceReview ? (
                  <>
                    <RefreshCw size={13} strokeWidth={1.85} />
                    Re-check
                  </>
                ) : (
                  <>
                    <Send size={13} strokeWidth={1.85} />
                    {noteChangedSinceReview ? 'Re-check explanation' : 'Get feedback'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Inline AI Critique Panel */}
        {hasFeedbackPanel && (
          <div className="reflect-feedback-card" aria-live="polite">
            <div className="reflect-feedback-head">
              <div className="reflect-feedback-author">
                <ProviderIcon soul={shownSoul} size={14} />
                <span>{SOUL_LABEL[shownSoul]}</span>
                {streaming && (
                  <span className="reflect-status-pill">
                    {statusText || 'Reviewing...'}
                  </span>
                )}
                {!streaming && noteChangedSinceReview && (
                  <span className="reflect-stale-pill">Note edited</span>
                )}
              </div>

              {!streaming && onAskTutor && trimmedNote && (
                <button
                  type="button"
                  className="reflect-discuss-btn"
                  onClick={handleDiscussInAgent}
                  title="Continue discussing your reflection in the AI Agent panel"
                >
                  <MessageSquare size={13} strokeWidth={1.75} />
                  Discuss in Agent
                </button>
              )}
            </div>

            {errorText ? (
              <div className="reflect-error">
                <p style={{ margin: 0 }}>{errorText}</p>
                <div className="reflect-error-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ height: '30px', padding: '0 11px', fontSize: '12.5px' }}
                    onClick={() => handleSubmitForReview()}
                  >
                    <RefreshCw size={12} strokeWidth={1.85} /> Try again
                  </button>
                  {alternateSouls.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      className="btn-secondary"
                      style={{ height: '30px', padding: '0 11px', fontSize: '12.5px' }}
                      onClick={() => handleSubmitForReview(alt.id)}
                    >
                      <ProviderIcon soul={alt.id} size={13} /> Try {SOUL_LABEL[alt.id]}
                    </button>
                  ))}
                </div>
              </div>
            ) : activeFeedbackText ? (
              <div className="reflect-feedback-body">
                <TutorProse content={activeFeedbackText} />
              </div>
            ) : (
              <div className="reflect-loading-line">
                <span>Reading your explanation...</span>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            paddingTop: '14px',
            borderTop: '1px solid var(--separator)',
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={onBack}
          >
            Back to Path
          </button>

          {nextSkill && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onSelectSkill(nextSkill.id)}
            >
              Next: <MathText text={nextSkill.title} />{' '}
              <ArrowRight size={15} strokeWidth={1.85} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
