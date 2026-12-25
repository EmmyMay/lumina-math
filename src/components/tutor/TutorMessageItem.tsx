import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crosshair,
  NotebookPen,
  Pencil,
  Play,
  Presentation,
  RefreshCw,
  X,
} from 'lucide-react';
import type { AppRoute } from '../../utils/router';
import type { AgentSoulId, SoulInfo, TutorImageAttachment } from '../../utils/tutorClient';
import {
  parseTutorSegments,
  TUTOR_TOOL_BLOCK_STRIP_REGEX,
  type AgentCanvasSpec,
  type ChatMessage,
  type TutorHighlightSpec,
  type TutorLabControlSpec,
  type TutorPracticeProblemSpec,
  type TutorSaveNoteSpec,
  type TutorWorkspaceSpec,
  type UserStroke,
} from '../../utils/tutorProtocol';
import { AgentCanvas } from '../AgentCanvas';
import { MathText } from '../MathText';
import { ProviderIcon } from '../ProviderIcon';
import { TutorProse } from './TutorProse';
import { TutorToolCard } from './TutorToolCards';

export interface TutorMessageItemProps {
  msg: ChatMessage;
  isLastMessage: boolean;
  streaming: boolean;
  statusText: string;
  souls: SoulInfo[];
  splitBoardOpen: boolean;
  activeCanvasKey: string;
  activeSkillId: string | null;
  strokesByCanvasKey: Record<string, UserStroke[]>;
  onCanvasStrokesChange: (canvasKey: string, spec: AgentCanvasSpec | null, strokes: UserStroke[]) => void;
  onSelectSplitCanvas: (canvasKey: string, spec: AgentCanvasSpec) => void;
  onExpandInlineCanvas: (canvasKey: string, spec: AgentCanvasSpec) => void;
  onAskAboutSketch: (prompt: string, snapshot?: TutorImageAttachment) => void;
  onNavigate: (route: AppRoute) => void;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
  onLabControl?: (spec: TutorLabControlSpec) => void;
  onSaveNote?: (spec: TutorSaveNoteSpec) => void;
  onInjectPractice?: (spec: TutorPracticeProblemSpec) => void;
  onExecuteWorkspace: (spec: TutorWorkspaceSpec) => void;
  onRetry: (assistantMsgId: string, overrideSoul?: AgentSoulId) => void;
  onRegenerate: (assistantMsgId: string, overrideSoul?: AgentSoulId) => void;
  onEditAndResend: (userMsgId: string, newText: string) => void;
}

const SOUL_LABEL: Record<AgentSoulId, string> = {
  antigravity: 'Antigravity',
  claude: 'Claude',
  codex: 'Codex',
};

export const TutorMessageItem: React.FC<TutorMessageItemProps> = React.memo(({
  msg,
  isLastMessage,
  streaming,
  statusText,
  souls,
  splitBoardOpen,
  activeCanvasKey,
  activeSkillId,
  strokesByCanvasKey,
  onCanvasStrokesChange,
  onSelectSplitCanvas,
  onExpandInlineCanvas,
  onAskAboutSketch,
  onNavigate,
  onHighlightOnScreen,
  onLabControl,
  onSaveNote,
  onInjectPractice,
  onExecuteWorkspace,
  onRetry,
  onRegenerate,
  onEditAndResend,
}) => {
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  const segments = useMemo(
    () => (msg.role === 'assistant' ? parseTutorSegments(msg.content) : []),
    [msg.content, msg.role]
  );

  const alternateSouls = useMemo(
    () => souls.filter((s) => s.available && s.id !== msg.soul),
    [souls, msg.soul]
  );

  const handleCopy = async () => {
    const clean = (msg.role === 'user' ? msg.displayContent ?? msg.content : msg.content)
      .replace(TUTOR_TOOL_BLOCK_STRIP_REGEX, '')
      .trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };

  const handleSaveToNote = () => {
    if (!onSaveNote || !msg.content) return;
    const clean = msg.content
      .replace(TUTOR_TOOL_BLOCK_STRIP_REGEX, '')
      .replace(/\s+\n/g, '\n')
      .trim();
    if (!clean) return;
    const excerpt = clean.length > 420 ? `${clean.slice(0, 417).trim()}...` : clean;
    onSaveNote({
      skillId: activeSkillId ?? undefined,
      note: excerpt,
      mode: 'append',
    });
    setSavedNote(true);
    window.setTimeout(() => setSavedNote(false), 1800);
  };

  if (msg.role === 'user') {
    const visibleText = msg.displayContent ?? msg.content;
    return (
      <div className="tutor-msg tutor-msg--user" style={{ position: 'relative' }}>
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
            <Crosshair size={11} strokeWidth={1.8} />
            <span>
              {msg.pinned.label}: &ldquo;{msg.pinned.excerpt.slice(0, 72)}
              {msg.pinned.excerpt.length > 72 ? '…' : ''}&rdquo;
            </span>
          </div>
        )}

        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editDraft.trim()) return;
              setEditing(false);
              onEditAndResend(msg.id, editDraft);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '210px' }}
          >
            <textarea
              rows={2}
              value={editDraft}
              autoFocus
              onChange={(e) => setEditDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setEditing(false);
                } else if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (editDraft.trim()) {
                    setEditing(false);
                    onEditAndResend(msg.id, editDraft);
                  }
                }
              }}
              aria-label="Edit message"
              style={{
                width: '100%',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.35)',
                background: 'rgba(0,0,0,0.22)',
                color: '#ffffff',
                padding: '6px 8px',
                fontSize: '13px',
                lineHeight: 1.45,
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setEditing(false)}
                style={{
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.3)',
                  background: 'transparent',
                  color: '#ffffff',
                  fontSize: '11px',
                  padding: '3px 9px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                <X size={11} /> Cancel
              </button>
              <button
                type="submit"
                disabled={!editDraft.trim() || streaming}
                style={{
                  borderRadius: '999px',
                  border: 'none',
                  background: '#ffffff',
                  color: 'var(--accent-primary)',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '3px 10px',
                  cursor: 'pointer',
                }}
              >
                Send
              </button>
            </div>
          </form>
        ) : (
          <>
            <MathText text={visibleText} />
            {!streaming && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '6px',
                  marginTop: '3px',
                  opacity: 0.78,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditDraft(visibleText);
                    setEditing(true);
                  }}
                  title="Edit and resend"
                  aria-label="Edit and resend message"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    border: 'none',
                    borderRadius: '999px',
                    color: '#ffffff',
                    fontSize: '10.5px',
                    padding: '2px 7px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  <Pencil size={10} strokeWidth={1.9} /> Edit
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy message"
                  aria-label="Copy message"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    border: 'none',
                    borderRadius: '999px',
                    color: '#ffffff',
                    fontSize: '10.5px',
                    padding: '2px 7px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  {copied ? <Check size={10} strokeWidth={2.2} /> : <Copy size={10} strokeWidth={1.8} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  const isCompletedAssistant = Boolean(msg.content) && !msg.error && !(streaming && isLastMessage);

  return (
    <article className="tutor-msg tutor-msg--editorial">
      <div className="tutor-msg-top">
        <div className="tutor-msg-meta">
          {msg.soul && <ProviderIcon soul={msg.soul} size={15} />}
          <span>{msg.soul ? SOUL_LABEL[msg.soul] : 'Lumina'}</span>
        </div>

        {isCompletedAssistant && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="tutor-copy-btn"
              onClick={handleCopy}
              title="Copy explanation"
            >
              {copied ? (
                <>
                  <Check size={12} strokeWidth={2} color="var(--accent-green)" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={12} strokeWidth={1.75} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {msg.error ? (
        <div className="tutor-error-box" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <strong>Could not reach {msg.soul}:</strong> {msg.error}
          </div>
          {!streaming && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                className="tutor-copy-btn"
                onClick={() => onRetry(msg.id)}
                title="Retry with same AI soul"
              >
                <RefreshCw size={11} strokeWidth={1.85} />
                <span>Retry</span>
              </button>
              {alternateSouls.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  className="tutor-copy-btn"
                  onClick={() => onRetry(msg.id, alt.id)}
                  title={`Switch to ${alt.name} and retry`}
                >
                  <ProviderIcon soul={alt.id} size={11} />
                  <span>Try {alt.id === 'antigravity' ? 'AGY' : alt.name}</span>
                </button>
              ))}
            </div>
          )}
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
              return <TutorProse key={i} content={seg.content} />;
            }
            if (seg.type === 'canvas') {
              const canvasIdKey = `${msg.id}-${i}-${seg.canvas.title}`;
              if (splitBoardOpen) {
                const isLoaded = activeCanvasKey === canvasIdKey;
                return (
                  <button
                    key={i}
                    type="button"
                    className={`tutor-canvas-card ${isLoaded ? 'active' : ''}`}
                    onClick={() => onSelectSplitCanvas(canvasIdKey, { ...seg.canvas })}
                  >
                    <span className="tutor-canvas-card-icon">
                      <Presentation size={16} strokeWidth={1.65} />
                    </span>
                    <span className="tutor-canvas-card-meta">
                      <strong>{seg.canvas.title}</strong>
                      <span>
                        {seg.canvas.steps.length} animated step{seg.canvas.steps.length === 1 ? '' : 's'} · Show on whiteboard
                      </span>
                    </span>
                    <span className="tutor-canvas-card-play">
                      <Play size={12} strokeWidth={1.8} />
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
                    initialStrokes={strokesByCanvasKey[canvasIdKey]}
                    onStrokesChange={(next) => onCanvasStrokesChange(canvasIdKey, seg.canvas, next)}
                    onToggleExpand={() => onExpandInlineCanvas(canvasIdKey, { ...seg.canvas })}
                    onAskAboutSketch={onAskAboutSketch}
                  />
                </div>
              );
            }
            return (
              <TutorToolCard
                key={i}
                seg={seg}
                activeSkillId={activeSkillId}
                onNavigate={onNavigate}
                onHighlightOnScreen={onHighlightOnScreen}
                onLabControl={onLabControl}
                onInjectPractice={onInjectPractice}
                onExecuteWorkspace={onExecuteWorkspace}
              />
            );
          })}

          {/* Subtle Assistant Footer Action Bar */}
          {isCompletedAssistant && (
            <div
              className="tutor-msg-actions-footer"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '5px',
                paddingTop: '4px',
              }}
            >
              {onSaveNote && (
                <button
                  type="button"
                  className="tutor-copy-btn"
                  onClick={handleSaveToNote}
                  title="Save this explanation to your Aha Note for the current skill"
                >
                  {savedNote ? (
                    <>
                      <Check size={11} strokeWidth={2} color="var(--accent-green)" />
                      <span>Saved to Note</span>
                    </>
                  ) : (
                    <>
                      <NotebookPen size={11} strokeWidth={1.75} />
                      <span>Save to Note</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                className="tutor-copy-btn"
                disabled={streaming}
                onClick={() => onRegenerate(msg.id)}
                title="Regenerate this response"
              >
                <RefreshCw size={11} strokeWidth={1.75} />
                <span>Regenerate</span>
              </button>
              {alternateSouls.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  className="tutor-copy-btn"
                  disabled={streaming}
                  onClick={() => onRegenerate(msg.id, alt.id)}
                  title={`Regenerate with ${alt.name}`}
                >
                  <ProviderIcon soul={alt.id} size={11} />
                  <span>{alt.id === 'antigravity' ? 'AGY' : alt.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
});
