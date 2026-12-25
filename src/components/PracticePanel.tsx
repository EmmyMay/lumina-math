import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  HelpCircle,
  Keyboard,
  Pencil,
} from 'lucide-react';
import type { Question, SkillDefinition, SkillProgress } from '../types/math';
import { generateQuestion, generateWorkedExample } from '../curriculum/questionEngine';
import { getQuestionTierForScore } from '../store/useProgressStore';
import { checkAnswer } from '../utils/mathEval';
import { MathFormula, MathText } from './MathText';
import { QuestionVisual } from './QuestionVisual';
import type { ActivePracticeSnapshot } from '../utils/tutorProtocol';
import { WorkedExampleView } from './practice/WorkedExampleView';
import { MathKeypad, shouldShowMathPreview, toPreviewLatex } from './practice/MathKeypad';
import { StepScratchpad } from './practice/StepScratchpad';
import { FeedbackBanner } from './practice/FeedbackBanner';

interface PracticePanelProps {
  skill: SkillDefinition;
  progress: SkillProgress;
  onRecordAnswer: (
    skillId: string,
    question: Question,
    userAnswer: string,
    isCorrect: boolean
  ) => void;
  onPracticeContextChange?: (snap: ActivePracticeSnapshot | null) => void;
  onAskTutor?: (prompt: string) => void;
  injectedQuestion?: { question: Question; seq: number } | null;
  injectedPractice?: { question: Question; seq: number } | null;
}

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
  onPracticeContextChange,
  onAskTutor,
  injectedQuestion,
  injectedPractice,
}: PracticePanelProps) {
  const effectiveInjected = injectedQuestion ?? injectedPractice ?? null;
  const currentTier = getQuestionTierForScore(progress.smartScore);
  const [question, setQuestion] = useState<Question>(() =>
    effectiveInjected && effectiveInjected.question.skillId === skill.id
      ? effectiveInjected.question
      : generateQuestion(skill.id, currentTier)
  );
  const [isAgentDrill, setIsAgentDrill] = useState<boolean>(
    Boolean(effectiveInjected && effectiveInjected.question.skillId === skill.id)
  );
  const [inputValue, setInputValue] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [submittedAnswer, setSubmittedAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [workLines, setWorkLines] = useState<string[]>(['', '']);
  const [showExample, setShowExample] = useState(false);
  const [exampleQuestion, setExampleQuestion] = useState<Question>(() =>
    generateWorkedExample(skill.id, currentTier)
  );
  const [result, setResult] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [praise, setPraise] = useState(ENCOURAGEMENTS[0]);
  const [displayedScore, setDisplayedScore] = useState(progress.smartScore);
  const [shaking, setShaking] = useState(false);

  const displayedScoreRef = useRef(displayedScore);
  displayedScoreRef.current = displayedScore;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevSkillIdRef = useRef<string>(skill.id);
  const lastInjectedSeqRef = useRef<number>(
    effectiveInjected && effectiveInjected.question.skillId === skill.id
      ? effectiveInjected.seq
      : 0
  );
  const focusTimerRef = useRef<number>(0);

  const isInteractiveKind =
    question.kind === 'plot-number-line' ||
    question.kind === 'shade-grid' ||
    question.kind === 'plot-point' ||
    question.kind === 'plot-letter-grid';

  // Smoothly roll SmartScore counter on change (uses ref to avoid stale closure)
  useEffect(() => {
    const startVal = displayedScoreRef.current;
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

  // Share live practice state with the on-screen AI Tutor
  useEffect(() => {
    onPracticeContextChange?.({
      question,
      userAnswer: question.kind === 'choice' ? (selectedChoice ?? '') : inputValue,
      result,
      smartScore: progress.smartScore,
      streak: progress.streak,
    });
  }, [
    question,
    inputValue,
    selectedChoice,
    result,
    progress.smartScore,
    progress.streak,
    onPracticeContextChange,
  ]);

  useEffect(() => {
    return () => {
      onPracticeContextChange?.(null);
    };
  }, [onPracticeContextChange]);

  // Reset panel state only when switching skills
  useEffect(() => {
    if (prevSkillIdRef.current === skill.id) return;
    prevSkillIdRef.current = skill.id;
    const tier = getQuestionTierForScore(progress.smartScore);
    if (
      effectiveInjected &&
      effectiveInjected.question.skillId === skill.id &&
      effectiveInjected.seq !== lastInjectedSeqRef.current
    ) {
      lastInjectedSeqRef.current = effectiveInjected.seq;
      setQuestion(effectiveInjected.question);
      setIsAgentDrill(true);
    } else {
      setQuestion(generateQuestion(skill.id, tier));
      setIsAgentDrill(false);
    }
    setExampleQuestion(generateWorkedExample(skill.id, tier));
    setDisplayedScore(progress.smartScore);
    setInputValue('');
    setSelectedChoice(null);
    setSubmittedAnswer('');
    setShowHint(false);
    setShowKeypad(false);
    setShowExample(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
  }, [skill.id, progress.smartScore, effectiveInjected]);

  // Apply live custom practice problem injected by the AI Agent or Journal retry
  useEffect(() => {
    if (!effectiveInjected) return;
    if (effectiveInjected.question.skillId !== skill.id) return;
    if (effectiveInjected.seq === lastInjectedSeqRef.current) return;
    lastInjectedSeqRef.current = effectiveInjected.seq;
    setQuestion(effectiveInjected.question);
    setIsAgentDrill(true);
    setInputValue('');
    setSelectedChoice(null);
    setSubmittedAnswer('');
    setShowHint(false);
    setShowExample(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
    window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [effectiveInjected, skill.id]);

  useEffect(() => {
    return () => window.clearTimeout(focusTimerRef.current);
  }, []);

  const nextQuestion = useCallback(() => {
    const tier = getQuestionTierForScore(progress.smartScore);
    setQuestion(generateQuestion(skill.id, tier));
    setIsAgentDrill(false);
    setInputValue('');
    setSelectedChoice(null);
    setSubmittedAnswer('');
    setShowHint(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
    window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 30);
  }, [progress.smartScore, skill.id]);

  const updateWorkLine = (idx: number, val: string) => {
    setWorkLines((prev) => prev.map((line, i) => (i === idx ? val : line)));
  };

  const addWorkLine = () => {
    setWorkLines((prev) => (prev.length < 8 ? [...prev, ''] : prev));
  };

  const removeWorkLine = (idx: number) => {
    setWorkLines((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const openExample = () => {
    if (!showExample) {
      setExampleQuestion(generateWorkedExample(skill.id, question.tier));
    }
    setShowExample((v) => !v);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showExample) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, button, a, [contenteditable="true"], .tutor-pane'
        )
      ) {
        return;
      }
      if (e.key === 'Enter' && result !== 'idle') {
        e.preventDefault();
        nextQuestion();
      } else if ((e.key === 'h' || e.key === 'H') && result === 'idle') {
        e.preventDefault();
        setShowHint(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextQuestion, result, showExample]);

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

      setSubmittedAnswer(answer);
      setResult(isCorrect ? 'correct' : 'incorrect');
      if (isCorrect) {
        setPraise(
          question.encouragement ||
            ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]
        );
      } else {
        setShaking(true);
      }
      onRecordAnswer(skill.id, question, answer, isCorrect);
    },
    [inputValue, nextQuestion, onRecordAnswer, question, result, selectedChoice, skill.id]
  );

  const insertKey = (token: string) => {
    setInputValue((prev) => prev + token);
    inputRef.current?.focus();
  };

  const showAnswerPreview = result === 'idle' && shouldShowMathPreview(inputValue);

  return (
    <div
      className={`surface-card practice-card ${shaking ? 'practice-shake' : ''}`}
      onAnimationEnd={() => setShaking(false)}
    >
      <div className="smartscore-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            className="tabular"
            style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}
          >
            SmartScore {displayedScore}/100
          </span>
          <span className="tier-tag">{TIER_LABELS[question.tier]}</span>
          {progress.streak > 0 && (
            <span className="streak-readout">
              <Flame size={14} strokeWidth={1.7} />
              {progress.streak} streak
            </span>
          )}
        </div>

        <button
          type="button"
          className={`example-toggle-btn ${showExample ? 'active' : ''}`}
          onClick={openExample}
        >
          <BookOpen size={14} strokeWidth={1.65} />
          {showExample ? 'Back to practice' : 'Learn with an example'}
        </button>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progress.smartScore}
        aria-valuemin={0}
        aria-valuemax={100}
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

      {/* LEARN WITH AN EXAMPLE MODE */}
      {showExample ? (
        <WorkedExampleView
          skill={skill}
          exampleQuestion={exampleQuestion}
          tierLabel={TIER_LABELS[exampleQuestion.tier]}
          onAnotherExample={() =>
            setExampleQuestion(generateWorkedExample(skill.id, question.tier))
          }
          onBack={() => setShowExample(false)}
        />
      ) : (
        <>
          {/* ACTIVE PRACTICE QUESTION */}
          <div className="question-area">
            {isAgentDrill && (
              <span
                className="tier-pill"
                style={{
                  alignSelf: 'flex-start',
                  background: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                  marginBottom: '6px',
                }}
              >
                Custom Agent Drill
              </span>
            )}
            <p className="question-prompt">
              <MathText text={question.prompt} />
            </p>
            {question.promptLatex && (
              <div className="question-latex">
                <MathFormula latex={question.promptLatex} display />
              </div>
            )}
          </div>

          {/* Live Visual Diagram (Read-Only OR Interactive Plot/Shade) */}
          {question.visual && (
            <QuestionVisual
              visual={question.visual}
              kind={question.kind}
              disabled={result !== 'idle'}
              value={inputValue}
              correctAnswer={question.correctAnswer}
              showSolution={result !== 'idle'}
              onChangeValue={setInputValue}
            />
          )}

          {/* Answer Controls by Question Kind */}
          {isInteractiveKind ? (
            <div className="interactive-submit-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {result === 'idle' && inputValue && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setInputValue('')}
                  >
                    Clear selection
                  </button>
                )}
                {result === 'idle' && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    <HelpCircle size={15} strokeWidth={1.65} />
                    Hint <span className="kbd-hint">H</span>
                  </button>
                )}
              </div>

              {result === 'idle' ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!inputValue.trim()}
                  onClick={() => handleSubmit()}
                >
                  Check answer
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={nextQuestion}>
                  Next <ArrowRight size={15} strokeWidth={1.85} />
                </button>
              )}
            </div>
          ) : question.kind === 'choice' && question.choices ? (
            <>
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
                      role="radio"
                      aria-checked={isSelected}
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

              {result === 'idle' && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    className={`btn-ghost ${showScratchpad ? 'active' : ''}`}
                    onClick={() => setShowScratchpad((v) => !v)}
                  >
                    <Pencil size={15} strokeWidth={1.65} />
                    {showScratchpad ? 'Hide scratchpad' : 'Show work'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    <HelpCircle size={15} strokeWidth={1.65} />
                    Hint <span className="kbd-hint">H</span>
                  </button>
                </div>
              )}
            </>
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
                    Next <ArrowRight size={15} strokeWidth={1.85} />
                  </button>
                )}
              </div>

              {showAnswerPreview && (
                <div
                  className="katex-live-preview"
                  aria-label="Formatted math preview"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    alignSelf: 'flex-start',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    background: 'var(--bg-surface-secondary)',
                    border: '1px solid var(--separator)',
                    fontSize: '14px',
                    color: 'var(--text-primary)',
                    maxWidth: '100%',
                    overflowX: 'auto',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 500,
                      color: 'var(--text-tertiary)',
                      flexShrink: 0,
                    }}
                  >
                    Preview
                  </span>
                  <MathFormula latex={toPreviewLatex(inputValue)} />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowKeypad((v) => !v)}
                  >
                    <Keyboard size={15} strokeWidth={1.65} />
                    {showKeypad ? 'Hide keypad' : 'Math keypad'}
                  </button>
                  <button
                    type="button"
                    className={`btn-ghost ${showScratchpad ? 'active' : ''}`}
                    onClick={() => setShowScratchpad((v) => !v)}
                  >
                    <Pencil size={15} strokeWidth={1.65} />
                    {showScratchpad ? 'Hide scratchpad' : 'Show work'}
                  </button>
                </div>

                {result === 'idle' && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    <HelpCircle size={15} strokeWidth={1.65} />
                    Hint <span className="kbd-hint">H</span>
                  </button>
                )}
              </div>

              {showKeypad && result === 'idle' && (
                <MathKeypad
                  onInsert={insertKey}
                  onBackspace={() => setInputValue((v) => v.slice(0, -1))}
                  onClear={() => setInputValue('')}
                />
              )}
            </form>
          )}

          {/* LIVE STEP-BY-STEP SCRATCHPAD */}
          {showScratchpad && !isInteractiveKind && (
            <StepScratchpad
              workLines={workLines}
              onUpdateLine={updateWorkLine}
              onAddLine={addWorkLine}
              onRemoveLine={removeWorkLine}
              onClear={() => setWorkLines(['', ''])}
              onAskTutor={onAskTutor}
            />
          )}

          {/* HINT / CORRECT / INCORRECT + MISCONCEPTION FEEDBACK */}
          <FeedbackBanner
            result={result}
            showHint={showHint}
            question={question}
            submittedAnswer={submittedAnswer}
            praise={praise}
            onNext={nextQuestion}
            onAskTutor={onAskTutor}
          />
        </>
      )}
    </div>
  );
}
