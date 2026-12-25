import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import type { Question } from '../../types/math';
import { detectMisconception } from '../../utils/misconceptionDetector';
import { MathFormula, MathText } from '../MathText';

export interface FeedbackBannerProps {
  result: 'idle' | 'correct' | 'incorrect';
  showHint: boolean;
  question: Question;
  submittedAnswer: string;
  praise: string;
  onNext: () => void;
  onAskTutor?: (prompt: string) => void;
}

export function FeedbackBanner({
  result,
  showHint,
  question,
  submittedAnswer,
  praise,
  onNext,
  onAskTutor,
}: FeedbackBannerProps) {
  const misconception = useMemo(() => {
    if (result !== 'incorrect' || !submittedAnswer.trim()) return null;
    return detectMisconception(question, submittedAnswer);
  }, [result, question, submittedAnswer]);

  return (
    <div aria-live="polite" aria-atomic="true">
      {showHint && result === 'idle' && (
        <div className="feedback-panel hint">
          <div
            className="type-footnote"
            style={{
              color: 'var(--accent-orange)',
              fontWeight: 600,
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Lightbulb size={15} strokeWidth={1.65} /> Intuition nudge
          </div>
          <div style={{ fontSize: '15px', lineHeight: 1.55 }}>
            <MathText text={question.visualHint} />
          </div>
        </div>
      )}

      {result === 'correct' && (
        <div className="feedback-panel correct">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
              <CheckCircle2
                size={18}
                strokeWidth={1.75}
                color="var(--accent-green)"
                className="check-pop"
              />
              <span>{praise}</span>
            </div>
            <button type="button" className="btn-primary" onClick={onNext}>
              Next problem <ArrowRight size={15} strokeWidth={1.85} />
            </button>
          </div>
          <ol className="walkthrough-list">
            {question.walkthroughSteps.map((step, i) => (
              <li key={i}>
                <MathText text={step} />
              </li>
            ))}
          </ol>
        </div>
      )}

      {result === 'incorrect' && (
        <div className="feedback-panel incorrect">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '6px',
            }}
          >
            <div>
              <strong style={{ display: 'block', fontSize: '15px' }}>
                Let&apos;s walk through it together.
              </strong>
              <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
                Target:{' '}
                {question.displayAnswerLatex ? (
                  <MathFormula latex={question.displayAnswerLatex} />
                ) : (
                  <code>{question.correctAnswer}</code>
                )}{' '}
                · saved to Journal
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {onAskTutor && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    onAskTutor(
                      'Why did my answer miss on this question? Walk me through it visually step by step.'
                    )
                  }
                >
                  Ask Tutor why
                </button>
              )}
              <button type="button" className="btn-primary" onClick={onNext}>
                Try another <ArrowRight size={15} strokeWidth={1.85} />
              </button>
            </div>
          </div>

          {misconception && (
            <div
              className="misconception-callout"
              style={{
                marginTop: '10px',
                marginBottom: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--accent-orange-soft)',
                border: '1px solid var(--separator)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--accent-orange)',
                  }}
                >
                  <AlertCircle size={14} strokeWidth={1.85} />
                  Likely slip: {misconception.label}
                </span>

                {onAskTutor && (
                  <button
                    type="button"
                    className="btn-link"
                    style={{ fontSize: '12.5px', padding: '0 2px' }}
                    onClick={() =>
                      onAskTutor(
                        `I answered "${submittedAnswer}" on this problem and got flagged for "${misconception.label}". Help me see why that slip happened and how to avoid it next time!`
                      )
                    }
                  >
                    <Sparkles size={13} strokeWidth={1.75} />
                    Ask Lumina about this slip
                  </button>
                )}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '13.5px',
                  lineHeight: 1.5,
                  color: 'var(--text-primary)',
                }}
              >
                <MathText text={misconception.insight} />
              </p>
            </div>
          )}

          <ol className="walkthrough-list">
            {question.walkthroughSteps.map((step, i) => (
              <li key={i}>
                <MathText text={step} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
