import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { MistakeEntry, Question, SkillProgress } from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';
import { generateQuestion } from '../curriculum/questionEngine';
import { useDialogBackdropClose } from '../hooks/useDialogBackdropClose';
import { getQuestionTierForScore } from '../store/useProgressStore';
import { checkAnswer } from '../utils/mathEval';
import { MathFormula, MathText } from './MathText';
import { QuestionVisual } from './QuestionVisual';

interface DailyReviewDialogProps {
  open: boolean;
  onClose: () => void;
  skillsProgress: Record<string, SkillProgress>;
  mistakes: MistakeEntry[];
  dueReviewSkillIds: string[];
  onRecordAnswer: (
    skillId: string,
    question: Question,
    userAnswer: string,
    isCorrect: boolean
  ) => void;
  onOpenSkill: (skillId: string) => void;
  onAskTutor?: (prompt: string) => void;
}

interface ReviewCard {
  skillId: string;
  skillTitle: string;
  sourceLabel: 'Mistake Recall' | 'Due Review' | 'Weak Spot' | 'Warm-Up';
  question: Question;
}

function buildDailyDeck(
  skillsProgress: Record<string, SkillProgress>,
  mistakes: MistakeEntry[],
  dueReviewSkillIds: string[]
): ReviewCard[] {
  const deck: ReviewCard[] = [];
  const pickedSkills = new Set<string>();

  const pushSkill = (
    skillId: string,
    sourceLabel: ReviewCard['sourceLabel'],
    allowDuplicate = false
  ) => {
    if (deck.length >= 6) return;
    if (!allowDuplicate && pickedSkills.has(skillId)) return;
    const skill = getSkillById(skillId);
    if (!skill) return;
    pickedSkills.add(skillId);
    const score = skillsProgress[skillId]?.smartScore ?? 0;
    const tier = getQuestionTierForScore(score);
    deck.push({
      skillId,
      skillTitle: skill.title,
      sourceLabel,
      question: generateQuestion(skillId, tier),
    });
  };

  // 1. Prioritize unresolved mistakes first
  for (const m of mistakes) {
    if (!m.resolved) pushSkill(m.skillId, 'Mistake Recall');
  }
  // 2. Pull due spaced-repetition skills
  for (const sid of dueReviewSkillIds) {
    pushSkill(sid, 'Due Review');
  }
  // 3. Pull weakest practiced skills
  const weakest = ALL_SKILLS.map((s) => ({
    id: s.id,
    prog: skillsProgress[s.id],
  }))
    .filter((x) => (x.prog?.attempts ?? 0) > 0 && (x.prog?.smartScore ?? 0) < 90)
    .sort((a, b) => (a.prog?.smartScore ?? 0) - (b.prog?.smartScore ?? 0));
  for (const w of weakest) {
    pushSkill(w.id, 'Weak Spot');
  }
  // 4. Fill remaining slots with approachable warm-ups
  for (const s of ALL_SKILLS) {
    if (deck.length >= 6) break;
    pushSkill(s.id, 'Warm-Up');
  }

  return deck;
}

export function DailyReviewDialog({
  open,
  onClose,
  skillsProgress,
  mistakes,
  dueReviewSkillIds,
  onRecordAnswer,
  onOpenSkill,
  onAskTutor,
}: DailyReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [deck, setDeck] = useState<ReviewCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [outcomes, setOutcomes] = useState<('correct' | 'incorrect')[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [resumedSession, setResumedSession] = useState(false);

  const backdropHandlers = useDialogBackdropClose(dialogRef, onClose);

  const startFreshMix = useCallback(() => {
    setDeck(buildDailyDeck(skillsProgress, mistakes, dueReviewSkillIds));
    setIdx(0);
    setAnswer('');
    setResult('idle');
    setOutcomes([]);
    setCorrectCount(0);
    setFinished(false);
    setResumedSession(false);
  }, [skillsProgress, mistakes, dueReviewSkillIds]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      // Preserve unfinished review progress; only reset if empty or already finished
      if (deck.length === 0 || finished) {
        startFreshMix();
      } else if (idx > 0 || result !== 'idle' || outcomes.length > 0) {
        setResumedSession(true);
      }
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open, deck.length, finished, idx, result, outcomes.length, startFreshMix]);

  const card = deck[idx];
  const isInteractive = useMemo(
    () =>
      card &&
      (card.question.kind === 'plot-number-line' ||
        card.question.kind === 'shade-grid' ||
        card.question.kind === 'plot-point' ||
        card.question.kind === 'plot-letter-grid'),
    [card]
  );

  const handleCheck = (overrideChoice?: string) => {
    if (!card || result !== 'idle') return;
    const raw = (overrideChoice ?? answer).trim();
    if (!raw) return;
    const normalized =
      card.question.displayAnswerLatex?.trim().endsWith('\\%') &&
      raw.endsWith('%') &&
      !card.question.correctAnswer.trim().endsWith('%')
        ? raw.slice(0, -1)
        : raw;
    const ok = checkAnswer(
      normalized,
      card.question.correctAnswer,
      card.question.kind,
      card.question.numericTolerance
    );
    setResult(ok ? 'correct' : 'incorrect');
    setOutcomes((prev) => [...prev, ok ? 'correct' : 'incorrect']);
    if (ok) setCorrectCount((c) => c + 1);
    onRecordAnswer(card.skillId, card.question, raw, ok);
  };

  const handleNext = useCallback(() => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      setResumedSession(false);
      return;
    }
    setIdx((i) => i + 1);
    setAnswer('');
    setResult('idle');
    setResumedSession(false);
  }, [idx, deck.length]);

  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Enter' || finished || result === 'idle') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-review-action="true"]')) return;
    e.preventDefault();
    handleNext();
  };

  const handleAskAboutCard = () => {
    if (!card || !onAskTutor) return;
    const promptLines = [
      `Help me understand this Daily Review problem from "${card.skillTitle}":`,
      `Problem: ${card.question.prompt}${card.question.promptLatex ? ` ($${card.question.promptLatex}$)` : ''}`,
      `My answer: ${answer || '(none)'}`,
      `Correct answer: ${card.question.correctAnswer}`,
      'Walk me through why my answer missed and how to think about it visually.',
    ];
    onClose();
    onAskTutor(promptLines.join('\n'));
  };

  return (
    <dialog
      ref={dialogRef}
      className="review-dialog"
      aria-labelledby="daily-review-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={backdropHandlers.onPointerDown}
      onClick={backdropHandlers.onClick}
      onKeyDown={handleDialogKeyDown}
    >
      <div className="review-dialog-head">
        <div className="review-dialog-title-group">
          <span className="review-dialog-icon" aria-hidden="true">
            <Flame size={17} strokeWidth={1.7} />
          </span>
          <div>
            <h2 id="daily-review-title" className="type-title-3" style={{ fontSize: '16px' }}>
              5-Minute Daily Review
            </h2>
            {!finished && deck.length > 0 && (
              <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
                Question {idx + 1} of {deck.length}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          className="dialog-close-btn"
          data-review-action="true"
          aria-label="Close daily review"
          onClick={onClose}
        >
          <X size={14} strokeWidth={2} />
        </button>
      </div>

      <div className="review-dialog-body">
        {finished ? (
          <div className="review-summary" aria-live="polite">
            <div className="review-summary-icon" aria-hidden="true">
              <CheckCircle2 size={28} strokeWidth={1.65} />
            </div>
            <h3 className="type-title-2">Daily Review Complete</h3>
            <p className="type-subheadline" style={{ color: 'var(--text-secondary)', margin: 0, maxWidth: '40ch' }}>
              You solved <strong>{correctCount} of {deck.length}</strong> ({Math.round((correctCount / Math.max(1, deck.length)) * 100)}%) across your active review queue. Every attempt is saved to SQLite and updates your SmartScores.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-secondary"
                data-review-action="true"
                onClick={startFreshMix}
              >
                <RotateCw size={14} strokeWidth={1.75} /> Run another mix
              </button>
              <button type="button" className="btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : card ? (
          <>
            {resumedSession && (
              <div className="review-resume-bar">
                <span>Resumed your in-progress review ({outcomes.length}/{deck.length} answered).</span>
                <button
                  type="button"
                  className="btn-link"
                  data-review-action="true"
                  style={{ fontSize: '12.5px', padding: 0 }}
                  onClick={startFreshMix}
                >
                  <RotateCw size={12} strokeWidth={1.85} /> Start fresh mix
                </button>
              </div>
            )}

            {/* Segmented Apple-style step pips */}
            <div className="review-pips" aria-label={`Progress: ${idx + 1} of ${deck.length}`}>
              {deck.map((_, i) => {
                const outcome = outcomes[i];
                const stateCls = outcome
                  ? outcome
                  : i === idx
                    ? 'current'
                    : 'upcoming';
                return <span key={i} className={`review-pip ${stateCls}`} />;
              })}
            </div>

            <div className="review-meta-row">
              <span
                className={`tier-pill ${
                  card.sourceLabel === 'Mistake Recall'
                    ? 'tier-pill--orange'
                    : card.sourceLabel === 'Due Review'
                      ? 'tier-pill--blue'
                      : ''
                }`}
              >
                {card.sourceLabel}
              </span>
              <button
                type="button"
                className="btn-link"
                data-review-action="true"
                style={{ fontSize: '13px', padding: 0 }}
                onClick={() => {
                  onClose();
                  onOpenSkill(card.skillId);
                }}
              >
                <MathText text={card.skillTitle} />
              </button>
            </div>

            <div className="question-area review-question-area">
              <p className="question-prompt" style={{ fontSize: '16px', lineHeight: 1.5, margin: 0 }}>
                <MathText text={card.question.prompt} />
              </p>
              {card.question.promptLatex && (
                <div className="question-latex review-latex">
                  <MathFormula latex={card.question.promptLatex} display />
                </div>
              )}
            </div>

            {card.question.visual && (
              <QuestionVisual
                visual={card.question.visual}
                kind={card.question.kind}
                disabled={result !== 'idle'}
                value={answer}
                correctAnswer={card.question.correctAnswer}
                showSolution={result !== 'idle'}
                onChangeValue={setAnswer}
              />
            )}

            {isInteractive ? (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {result === 'idle' ? (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!answer.trim()}
                    onClick={() => handleCheck()}
                  >
                    Check answer
                  </button>
                ) : (
                  <button type="button" className="btn-primary" onClick={handleNext}>
                    {idx + 1 >= deck.length ? 'Finish Review' : 'Next'} <ArrowRight size={14} strokeWidth={1.9} />
                  </button>
                )}
              </div>
            ) : card.question.kind === 'choice' && card.question.choices ? (
              <div className="choices-grid">
                {card.question.choices.map((ch) => {
                  const isSel = answer === ch.value;
                  const isCorrectCh = ch.value === card.question.correctAnswer;
                  const cls =
                    result !== 'idle'
                      ? isCorrectCh
                        ? 'correct'
                        : isSel
                          ? 'incorrect'
                          : ''
                      : isSel
                        ? 'selected'
                        : '';
                  return (
                    <button
                      key={ch.value}
                      type="button"
                      disabled={result !== 'idle'}
                      className={`choice-btn ${cls}`}
                      onClick={() => {
                        setAnswer(ch.value);
                        handleCheck(ch.value);
                      }}
                    >
                      {ch.latex ? <MathFormula latex={ch.latex} /> : <MathText text={ch.label} />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (result === 'idle') handleCheck();
                  else handleNext();
                }}
                className="answer-input-row"
              >
                <input
                  type="text"
                  className="answer-input"
                  value={answer}
                  disabled={result !== 'idle'}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Type your answer..."
                  onChange={(e) => setAnswer(e.target.value)}
                />
                {result === 'idle' ? (
                  <button type="submit" className="btn-primary">
                    Check
                  </button>
                ) : (
                  <button type="button" className="btn-primary" onClick={handleNext}>
                    {idx + 1 >= deck.length ? 'Finish' : 'Next'} <ArrowRight size={14} strokeWidth={1.9} />
                  </button>
                )}
              </form>
            )}

            <div aria-live="polite" aria-atomic="true">
              {result !== 'idle' && (
                <div className={`feedback-panel ${result === 'correct' ? 'correct' : 'incorrect'}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ color: result === 'correct' ? 'var(--accent-green)' : 'var(--accent-orange)' }}>
                      {result === 'correct' ? 'Spot on!' : 'Let’s lock this in:'}
                    </strong>
                    {card.question.kind === 'choice' && (
                      <button type="button" className="btn-primary" style={{ height: '30px' }} onClick={handleNext}>
                        {idx + 1 >= deck.length ? 'Finish' : 'Next'} <ArrowRight size={14} strokeWidth={1.9} />
                      </button>
                    )}
                  </div>
                  {result === 'incorrect' && (
                    <>
                      <ol className="walkthrough-list" style={{ marginTop: '6px' }}>
                        {card.question.walkthroughSteps.map((step, i) => (
                          <li key={i}>
                            <MathText text={step} />
                          </li>
                        ))}
                      </ol>
                      {onAskTutor && (
                        <div className="review-feedback-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            data-review-action="true"
                            style={{ height: '30px', padding: '0 12px', fontSize: '12.5px' }}
                            onClick={handleAskAboutCard}
                          >
                            <Sparkles size={13} strokeWidth={1.8} /> Ask Lumina about this
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
            <Target size={16} strokeWidth={1.7} /> Building your personalized review queue...
          </div>
        )}
      </div>
    </dialog>
  );
}
