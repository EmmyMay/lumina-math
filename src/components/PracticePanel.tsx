import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Delete,
  Flame,
  HelpCircle,
  Keyboard,
  Lightbulb,
} from 'lucide-react';
import type { Question, SkillDefinition, SkillProgress } from '../types/math';
import { generateQuestion } from '../curriculum/questionEngine';
import { getQuestionTierForScore } from '../store/useProgressStore';
import { checkAnswer } from '../utils/mathEval';
import { MathFormula, MathText } from './MathText';

interface PracticePanelProps {
  skill: SkillDefinition;
  progress: SkillProgress;
  onRecordAnswer: (
    skillId: string,
    question: Question,
    userAnswer: string,
    isCorrect: boolean
  ) => void;
}

const KEYPAD_KEYS = [
  '-',
  '/',
  '.',
  'pi',
  'sqrt(',
  ')',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '0',
  '^',
  '%',
];

const TIER_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Warm-Up',
  2: 'Fluency',
  3: 'Challenge',
};

const ENCOURAGEMENTS = [
  'Clean reasoning.',
  'Spot on.',
  'Locked in.',
  'Exactly right.',
  'Nice work.',
];

export function PracticePanel({
  skill,
  progress,
  onRecordAnswer,
}: PracticePanelProps) {
  const currentTier = getQuestionTierForScore(progress.smartScore);
  const [question, setQuestion] = useState<Question>(() =>
    generateQuestion(skill.id, currentTier)
  );
  const [inputValue, setInputValue] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [result, setResult] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [praise, setPraise] = useState(ENCOURAGEMENTS[0]);
  const [displayedScore, setDisplayedScore] = useState(progress.smartScore);
  const [shakeKey, setShakeKey] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Smoothly roll SmartScore counter on change
  useEffect(() => {
    const startVal = displayedScore;
    const targetVal = progress.smartScore;
    if (startVal === targetVal) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayedScore(targetVal);
      return;
    }
    const startTime = performance.now();
    const duration = 260;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayedScore(Math.round(startVal + (targetVal - startVal) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress.smartScore]);

  useEffect(() => {
    const tier = getQuestionTierForScore(progress.smartScore);
    setQuestion(generateQuestion(skill.id, tier));
    setInputValue('');
    setSelectedChoice(null);
    setShowHint(false);
    setResult('idle');
  }, [skill.id]);

  const nextQuestion = useCallback(() => {
    const tier = getQuestionTierForScore(progress.smartScore);
    setQuestion(generateQuestion(skill.id, tier));
    setInputValue('');
    setSelectedChoice(null);
    setShowHint(false);
    setResult('idle');
    window.setTimeout(() => inputRef.current?.focus(), 30);
  }, [progress.smartScore, skill.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === 'Enter' && result !== 'idle' && !inInput) {
        e.preventDefault();
        nextQuestion();
      } else if ((e.key === 'h' || e.key === 'H') && result === 'idle' && !inInput) {
        e.preventDefault();
        setShowHint(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextQuestion, result]);

  const handleSubmit = useCallback(
    (overrideChoice?: string) => {
      if (result !== 'idle') {
        nextQuestion();
        return;
      }

      const answer =
        question.kind === 'choice'
          ? (overrideChoice ?? selectedChoice ?? '')
          : inputValue;

      if (!answer.trim()) return;

      const isCorrect = checkAnswer(
        answer,
        question.correctAnswer,
        question.kind,
        question.numericTolerance
      );

      setResult(isCorrect ? 'correct' : 'incorrect');
      if (isCorrect) {
        setPraise(
          question.encouragement ||
            ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]
        );
      } else {
        setShakeKey((k) => k + 1);
      }
      onRecordAnswer(skill.id, question, answer, isCorrect);
    },
    [inputValue, nextQuestion, onRecordAnswer, question, result, selectedChoice, skill.id]
  );

  const insertKey = (token: string) => {
    setInputValue((prev) => prev + token);
    inputRef.current?.focus();
  };

  return (
    <div
      key={shakeKey > 0 && result === 'incorrect' ? `shake-${shakeKey}` : 'practice'}
      className={`surface-card practice-card ${result === 'incorrect' ? 'practice-shake' : ''}`}
    >
      <div className="smartscore-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            className="tabular"
            style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}
          >
            SmartScore {displayedScore}/100
          </span>
          <span className="tier-tag">{TIER_LABELS[question.tier]}</span>
        </div>

        {progress.streak > 0 && (
          <span className="streak-readout">
            <Flame
              size={14}
              strokeWidth={1.85}
              color="var(--accent-orange)"
              fill="var(--accent-orange)"
            />
            {progress.streak} streak
          </span>
        )}
      </div>

      <div
        className="progress-track"
        aria-label={`SmartScore ${progress.smartScore} out of 100`}
      >
        <div
          className="progress-fill"
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, progress.smartScore / 100))})`,
            background:
              progress.smartScore >= 80
                ? 'var(--accent-green)'
                : progress.smartScore >= 48
                  ? 'var(--accent-orange)'
                  : 'var(--accent-primary)',
          }}
        />
      </div>

      {/* Borderless question directly on card surface */}
      <div className="question-area">
        <p className="question-prompt">
          <MathText text={question.prompt} />
        </p>
        {question.promptLatex && (
          <div className="question-latex">
            <MathFormula latex={question.promptLatex} display />
          </div>
        )}
      </div>

      {question.kind === 'choice' && question.choices ? (
        <div className="choices-grid" role="radiogroup" aria-label="Answer choices">
          {question.choices.map((choice) => {
            const isSelected = selectedChoice === choice.value;
            const isCorrectChoice = choice.value === question.correctAnswer;
            let stateClass = '';
            if (result !== 'idle') {
              if (isCorrectChoice) stateClass = 'correct';
              else if (isSelected) stateClass = 'incorrect';
            } else if (isSelected) {
              stateClass = 'selected';
            }

            return (
              <button
                key={choice.value}
                type="button"
                disabled={result !== 'idle'}
                className={`choice-btn ${stateClass}`}
                onClick={() => {
                  setSelectedChoice(choice.value);
                  handleSubmit(choice.value);
                }}
              >
                {choice.latex ? (
                  <MathFormula latex={choice.latex} />
                ) : (
                  <MathText text={choice.label} />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          <div className="answer-input-row">
            <input
              ref={inputRef}
              id="practice-answer-input"
              name="practice-answer"
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              disabled={result !== 'idle'}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                question.placeholder ||
                (question.kind === 'fraction'
                  ? 'e.g. 3/4 or -2/5'
                  : 'Type number, fraction, or pi/2...')
              }
              aria-label="Your answer"
              className="answer-input"
            />
            {result === 'idle' ? (
              <button type="submit" className="btn-primary">
                Check
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={nextQuestion}>
                Next <ArrowRight size={15} strokeWidth={2} />
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowKeypad((v) => !v)}
            >
              <Keyboard size={14} strokeWidth={1.85} />
              {showKeypad ? 'Hide keypad' : 'Math keypad'}
            </button>

            {result === 'idle' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowHint(true)}
              >
                <HelpCircle size={14} strokeWidth={1.85} />
                Hint <span className="kbd-hint">H</span>
              </button>
            )}
          </div>

          {showKeypad && result === 'idle' && (
            <div className="keypad-grid" aria-label="Math symbol keypad">
              {KEYPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="keypad-key"
                  onClick={() => insertKey(key)}
                >
                  {key}
                </button>
              ))}
              <button
                type="button"
                className="keypad-key"
                style={{ gridColumn: 'span 3' }}
                onClick={() => setInputValue((v) => v.slice(0, -1))}
                aria-label="Backspace"
              >
                <Delete size={14} style={{ verticalAlign: 'middle' }} /> Back
              </button>
              <button
                type="button"
                className="keypad-key"
                style={{ gridColumn: 'span 3' }}
                onClick={() => setInputValue('')}
              >
                Clear
              </button>
            </div>
          )}
        </form>
      )}

      {question.kind === 'choice' && result === 'idle' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowHint(true)}
          >
            <HelpCircle size={14} strokeWidth={1.85} />
            Hint <span className="kbd-hint">H</span>
          </button>
        </div>
      )}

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
            <Lightbulb size={14} strokeWidth={1.9} /> Intuition nudge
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
              <CheckCircle2 size={18} strokeWidth={2} color="var(--accent-green)" className="check-pop" />
              <span>{praise}</span>
            </div>
            <button type="button" className="btn-primary" onClick={nextQuestion}>
              Next problem <ArrowRight size={15} strokeWidth={2} />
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
            <button type="button" className="btn-primary" onClick={nextQuestion}>
              Try another <ArrowRight size={15} strokeWidth={2} />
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
    </div>
  );
}
