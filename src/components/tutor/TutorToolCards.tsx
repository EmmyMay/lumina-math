import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  FlaskConical,
  NotebookPen,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import type { AppRoute } from '../../utils/router';
import { getSkillById } from '../../curriculum/roadmap';
import { runMathVerification, type MathVerifySpec } from '../../utils/mathVerifier';
import {
  cleanDirectoryTitle,
  type TutorHighlightSpec,
  type TutorLabControlSpec,
  type TutorMiniQuizSpec,
  type TutorPracticeProblemSpec,
  type TutorSegment,
  type TutorWorkspaceSpec,
} from '../../utils/tutorProtocol';
import { MathText } from '../MathText';
import { QuestionVisual } from '../QuestionVisual';

export const MathVerifyCard: React.FC<{ spec: MathVerifySpec }> = ({ spec }) => {
  const result = useMemo(() => runMathVerification(spec), [spec]);

  return (
    <div className={`tutor-verify-card ${result.passed ? 'passed' : 'failed'}`}>
      <div className="tutor-verify-head">
        {result.passed ? (
          <CheckCircle2 size={14} strokeWidth={1.8} color="var(--accent-green)" />
        ) : (
          <AlertCircle size={14} strokeWidth={1.8} color="var(--accent-orange)" />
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
                <Check size={12} strokeWidth={2} color="var(--accent-green)" />
              ) : (
                <X size={12} strokeWidth={2} color="var(--accent-red)" />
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

export const InlineMiniQuiz: React.FC<{ quiz: TutorMiniQuizSpec }> = ({ quiz }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const isCorrect = picked === quiz.correctIndex;

  return (
    <div className="tutor-quiz-card">
      <div className="tutor-quiz-eyebrow">
        <Target size={13} strokeWidth={1.7} />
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

export interface TutorToolCardProps {
  seg: Exclude<TutorSegment, { type: 'text' } | { type: 'canvas' }>;
  activeSkillId: string | null;
  onNavigate: (route: AppRoute) => void;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
  onLabControl?: (spec: TutorLabControlSpec) => void;
  onInjectPractice?: (spec: TutorPracticeProblemSpec) => void;
  onExecuteWorkspace: (spec: TutorWorkspaceSpec) => void;
}

export const TutorToolCard: React.FC<TutorToolCardProps> = ({
  seg,
  activeSkillId,
  onNavigate,
  onHighlightOnScreen,
  onLabControl,
  onInjectPractice,
  onExecuteWorkspace,
}) => {
  if (seg.type === 'visual') {
    return (
      <div className="tutor-inline-visual">
        <QuestionVisual visual={seg.visual} />
      </div>
    );
  }
  if (seg.type === 'highlight') {
    return (
      <button
        type="button"
        className="tutor-tool-pill"
        onClick={() => onHighlightOnScreen(seg.highlight)}
      >
        <CheckCircle2 size={13} strokeWidth={1.8} color="var(--accent-green)" />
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
        type="button"
        className="tutor-tool-pill"
        onClick={() => onNavigate(seg.navigate.route)}
        title="Click to jump back to this destination"
      >
        <CheckCircle2 size={13} strokeWidth={1.8} color="var(--accent-green)" />
        <span>
          Navigated to <strong>{seg.navigate.label}</strong>
        </span>
        <ArrowRight size={12} strokeWidth={1.85} style={{ marginLeft: 'auto', opacity: 0.7 }} />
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
        type="button"
        className="tutor-tool-pill"
        onClick={() => onLabControl?.(lc)}
        title="Click to re-apply this lab view"
      >
        <FlaskConical size={13} strokeWidth={1.7} />
        <span>
          Lab updated: <strong>{summary}</strong>
        </span>
      </button>
    );
  }
  if (seg.type === 'save_note') {
    const targetId = seg.saveNote.skillId || activeSkillId || '';
    const targetSkill = targetId ? getSkillById(targetId) : undefined;
    const skillTitle = targetSkill ? cleanDirectoryTitle(targetSkill.title) : 'lesson notes';
    return (
      <button
        type="button"
        className="tutor-tool-pill"
        onClick={() => {
          if (targetSkill) {
            onNavigate({ view: 'lesson', skillId: targetSkill.id, step: 'reflect' });
          }
        }}
        title="Click to open this skill's Aha Note"
      >
        <NotebookPen size={13} strokeWidth={1.7} />
        <span>
          Saved note to <strong>{skillTitle}</strong>
        </span>
      </button>
    );
  }
  if (seg.type === 'resolve_mistake') {
    return (
      <button
        type="button"
        className="tutor-tool-pill"
        onClick={() => onNavigate({ view: 'journal' })}
        title="Open Mistake Notebook"
      >
        <CheckCircle2 size={13} strokeWidth={1.8} color="var(--accent-green)" />
        <span>
          Marked mistake <strong>resolved</strong>
          {seg.resolveMistake.summary ? ` · ${seg.resolveMistake.summary}` : ''}
        </span>
      </button>
    );
  }
  if (seg.type === 'practice_set') {
    const pSkill = seg.practice.skillId ? getSkillById(seg.practice.skillId) : undefined;
    const label = pSkill ? cleanDirectoryTitle(pSkill.title) : 'Active Skill';
    return (
      <button
        type="button"
        className="tutor-tool-pill"
        onClick={() => onInjectPractice?.(seg.practice)}
        title="Click to load this custom practice drill again"
      >
        <Target size={13} strokeWidth={1.7} />
        <span>
          Loaded custom drill · <strong>{label}</strong>
        </span>
        <ArrowRight size={12} strokeWidth={1.85} style={{ marginLeft: 'auto', opacity: 0.7 }} />
      </button>
    );
  }
  if (seg.type === 'verify_math') {
    return <MathVerifyCard spec={seg.verify} />;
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
        type="button"
        className="tutor-tool-pill"
        onClick={() => onExecuteWorkspace(ws)}
      >
        <SlidersHorizontal size={13} strokeWidth={1.7} />
        <span>
          <strong>{wsLabel}</strong>
        </span>
      </button>
    );
  }
  if (seg.type === 'quiz') {
    return <InlineMiniQuiz quiz={seg.quiz} />;
  }
  return (
    <button
      type="button"
      className="tutor-action-btn"
      onClick={() => onNavigate(seg.action.route)}
    >
      <span>{seg.action.label}</span>
      <ArrowRight size={14} strokeWidth={1.85} />
    </button>
  );
};
