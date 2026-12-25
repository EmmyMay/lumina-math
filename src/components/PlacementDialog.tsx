import { useEffect, useRef, useState } from 'react';
import { ArrowRight, SkipForward, X } from 'lucide-react';
import type { TierId } from '../types/math';
import { PLACEMENT_QUESTIONS } from '../curriculum/questionEngine';
import { ROADMAP } from '../curriculum/roadmap';
import { checkAnswer } from '../utils/mathEval';
import { ChapterIcon } from './ChapterIcon';
import { MathFormula, MathText } from './MathText';
import { QuestionVisual } from './QuestionVisual';

interface PlacementDialogProps {
  open: boolean;
  onClose: () => void;
  onComplete: (recommendedTierId: TierId, masteredSkillIds: string[]) => void;
}

export function PlacementDialog({
  open,
  onClose,
  onComplete,
}: PlacementDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStep(0);
      setInput('');
      setResults([]);
      setFinished(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const currentItem = PLACEMENT_QUESTIONS[step];

  const advance = (passed: boolean) => {
    const nextResults = [...results, passed];
    setResults(nextResults);
    setInput('');
    if (step + 1 >= PLACEMENT_QUESTIONS.length) {
      setFinished(true);
    } else {
      setStep(step + 1);
    }
  };

  const computeRecommendation = () => {
    const firstMissedIdx = results.findIndex((r) => !r);
    const recIdx = firstMissedIdx === -1 ? ROADMAP.length - 1 : firstMissedIdx;
    const recommendedTier = ROADMAP[recIdx] ?? ROADMAP[0];
    const masteredSkills = ROADMAP.slice(0, recIdx).flatMap((t) =>
      t.skills.map((s) => s.id)
    );
    return { recommendedTier, masteredSkills };
  };

  const { recommendedTier, masteredSkills } = computeRecommendation();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="placement-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onClose}
    >
      <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 id="placement-title" className="type-title-3">
            Find Your Starting Point
          </h1>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        </div>

        {!finished && currentItem ? (
          <>
            <p className="type-subheadline" style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Skip anything unfamiliar—this just helps pick a comfortable first chapter.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                className="type-footnote tabular"
                style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}
              >
                <span>
                  Question {step + 1} of {PLACEMENT_QUESTIONS.length} · {currentItem.title}
                </span>
                <span>{Math.round(((step + 1) / PLACEMENT_QUESTIONS.length) * 100)}%</span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    transform: `scaleX(${(step + 1) / PLACEMENT_QUESTIONS.length})`,
                    background: 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>

            <div className="question-area">
              <p className="question-prompt">
                <MathText text={currentItem.question.prompt} />
              </p>
              {currentItem.question.promptLatex && (
                <div className="question-latex">
                  <MathFormula latex={currentItem.question.promptLatex} display />
                </div>
              )}
              {currentItem.question.visual && (
                <QuestionVisual
                  visual={currentItem.question.visual}
                  kind={currentItem.question.kind}
                  value={input}
                  onChangeValue={setInput}
                />
              )}
            </div>

            {currentItem.question.kind === 'choice' && currentItem.question.choices ? (
              <div className="choices-grid">
                {currentItem.question.choices.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className="choice-btn"
                    onClick={() =>
                      advance(
                        checkAnswer(c.value, currentItem.question.correctAnswer, 'choice')
                      )
                    }
                  >
                    {c.latex ? <MathFormula latex={c.latex} /> : <MathText text={c.label} />}
                  </button>
                ))}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!input.trim()) return;
                  advance(
                    checkAnswer(
                      input,
                      currentItem.question.correctAnswer,
                      currentItem.question.kind,
                      currentItem.question.numericTolerance
                    )
                  );
                }}
                className="answer-input-row"
              >
                <input
                  id="placement-answer-input"
                  name="placement-answer"
                  type="text"
                  autoFocus
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your answer..."
                  className="answer-input"
                  aria-label="Check-in answer"
                />
                <button type="submit" className="btn-primary">
                  Next <ArrowRight size={15} strokeWidth={2} />
                </button>
              </form>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => advance(false)}
              >
                <SkipForward size={14} strokeWidth={1.85} /> Not yet — skip
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                padding: '16px 18px',
                borderRadius: '12px',
                background: 'var(--bg-surface-secondary)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
              }}
            >
              <ChapterIcon tierId={recommendedTier.id} size="md" />
              <div>
                <div className="type-footnote" style={{ color: 'var(--text-tertiary)' }}>
                  Recommended starting chapter
                </div>
                <div className="type-title-3" style={{ margin: '2px 0 6px' }}>
                  Chapter {recommendedTier.index + 1}: {recommendedTier.title}
                </div>
                <p className="type-subheadline" style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  {recommendedTier.whyItChangesLife}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  onComplete('tier-foundations', []);
                  dialogRef.current?.close();
                }}
              >
                Start at Chapter 1
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onComplete(recommendedTier.id, masteredSkills);
                  dialogRef.current?.close();
                }}
              >
                Begin Chapter {recommendedTier.index + 1} <ArrowRight size={15} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
