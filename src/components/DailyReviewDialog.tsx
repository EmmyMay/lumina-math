import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle,
  Fire,
  Sparkle,
  Target,
  X,
} from '@phosphor-icons/react';
import type { MistakeEntry, Question, SkillProgress } from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';
import { generateQuestion } from '../curriculum/questionEngine';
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
}: DailyReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [deck, setDeck] = useState<ReviewCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      setDeck(buildDailyDeck(skillsProgress, mistakes, dueReviewSkillIds));
      setIdx(0);
      setAnswer('');
      setResult('idle');
      setCorrectCount(0);
      setFinished(false);
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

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
    if (ok) setCorrectCount((c) => c + 1);
    onRecordAnswer(card.skillId, card.question, raw, ok);
  };

  const handleNext = () => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setAnswer('');
    setResult('idle');
  };

  const pct = deck.length > 0 ? Math.round(((idx + (finished ? 1 : 0)) / deck.length) * 100) : 0;

  return (
    <dialog
      ref={dialogRef}
      className="review-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Fire size={18} weight="fill" color="var(--accent-orange)" />
          <h2 className="type-title-3">5-Minute Daily Review</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close daily review"
          onClick={onClose}
        >
          <X size={16} weight="bold" />
        </button>
      </div>

      <div className="dialog-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {finished ? (
          <div className="review-summary">
            <div className="review-summary-icon">
              <CheckCircle size={32} weight="fill" color="var(--accent-green)" />
            </div>
            <h3 className="type-title-2">Daily Review Complete</h3>
            <p className="type-subheadline" style={{ color: 'var(--text-secondary)', margin: 0 }}>
              You solved <strong>{correctCount} of {deck.length}</strong> ({Math.round((correctCount / Math.max(1, deck.length)) * 100)}%) across your active review queue. Every attempt is saved to SQLite and updates your SmartScores.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setDeck(buildDailyDeck(skillsProgress, mistakes, dueReviewSkillIds));
                  setIdx(0);
                  setAnswer('');
                  setResult('idle');
                  setCorrectCount(0);
                  setFinished(false);
                }}
              >
                <Sparkle size={14} weight="duotone" /> Run another mix
              </button>
              <button type="button" className="btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : card ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="tier-pill">{card.sourceLabel}</span>
                <button
                  type="button"
                  className="btn-link"
                  style={{ fontSize: '13px', padding: 0 }}
                  onClick={() => {
                    onClose();
                    onOpenSkill(card.skillId);
                  }}
                >
                  <MathText text={card.skillTitle} />
                </button>
              </div>
              <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
                {idx + 1} / {deck.length}
              </span>
            </div>

            <div className="progress-track" style={{ height: '5px' }}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="question-area" style={{ padding: '4px 0' }}>
              <p className="question-prompt" style={{ fontSize: '15.5px' }}>
                <MathText text={card.question.prompt} />
              </p>
              {card.question.promptLatex && (
                <div className="question-latex">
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
                    {idx + 1 >= deck.length ? 'Finish Review' : 'Next'} <ArrowRight size={14} weight="bold" />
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
                    {idx + 1 >= deck.length ? 'Finish' : 'Next'} <ArrowRight size={14} weight="bold" />
                  </button>
                )}
              </form>
            )}

            {result !== 'idle' && (
              <div className={`feedback-panel ${result === 'correct' ? 'correct' : 'incorrect'}`}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <strong style={{ color: result === 'correct' ? 'var(--accent-green)' : 'var(--accent-orange)' }}>
                    {result === 'correct' ? 'Spot on!' : 'Let’s lock this in:'}
                  </strong>
                  {card.question.kind === 'choice' && (
                    <button type="button" className="btn-primary" style={{ height: '30px' }} onClick={handleNext}>
                      {idx + 1 >= deck.length ? 'Finish' : 'Next'} <ArrowRight size={14} weight="bold" />
                    </button>
                  )}
                </div>
                {result === 'incorrect' && (
                  <ol className="walkthrough-list" style={{ marginTop: '6px' }}>
                    {card.question.walkthroughSteps.map((step, i) => (
                      <li key={i}>
                        <MathText text={step} />
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
            <Target size={16} /> Building your personalized review queue...
          </div>
        )}
      </div>
    </dialog>
  );
}
