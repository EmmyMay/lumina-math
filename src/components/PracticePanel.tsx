import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  Backspace,
  BookOpen,
  Check,
  CheckCircle,
  Flame,
  Keyboard,
  Lightbulb,
  PencilSimple,
  Plus,
  Question as QuestionIcon,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import type { Question, SkillDefinition, SkillProgress } from '../types/math';
import { generateQuestion, generateWorkedExample } from '../curriculum/questionEngine';
import { getQuestionTierForScore } from '../store/useProgressStore';
import { checkAnswer } from '../utils/mathEval';
import { runMathVerification } from '../utils/mathVerifier';
import { MathFormula, MathText } from './MathText';
import { QuestionVisual } from './QuestionVisual';
import type { ActivePracticeSnapshot } from '../utils/tutorProtocol';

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
  onPracticeContextChange,
  onAskTutor,
  injectedQuestion,
}: PracticePanelProps) {
  const currentTier = getQuestionTierForScore(progress.smartScore);
  const [question, setQuestion] = useState<Question>(() =>
    injectedQuestion && injectedQuestion.question.skillId === skill.id
      ? injectedQuestion.question
      : generateQuestion(skill.id, currentTier)
  );
  const [isAgentDrill, setIsAgentDrill] = useState<boolean>(
    Boolean(injectedQuestion && injectedQuestion.question.skillId === skill.id)
  );
  const [inputValue, setInputValue] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevSkillIdRef = useRef<string>(skill.id);
  const lastInjectedSeqRef = useRef<number>(
    injectedQuestion && injectedQuestion.question.skillId === skill.id ? injectedQuestion.seq : 0
  );
  const focusTimerRef = useRef<number>(0);

  const isInteractiveKind =
    question.kind === 'plot-number-line' ||
    question.kind === 'shade-grid' ||
    question.kind === 'plot-point' ||
    question.kind === 'plot-letter-grid';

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

  // Share live practice state with the on-screen AI Tutor (unmount cleanup is separate so typing never clears+re-sets)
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

  // Reset panel state only when switching skills (never double-generate on initial mount)
  useEffect(() => {
    if (prevSkillIdRef.current === skill.id) return;
    prevSkillIdRef.current = skill.id;
    const tier = getQuestionTierForScore(progress.smartScore);
    if (injectedQuestion && injectedQuestion.question.skillId === skill.id && injectedQuestion.seq !== lastInjectedSeqRef.current) {
      lastInjectedSeqRef.current = injectedQuestion.seq;
      setQuestion(injectedQuestion.question);
      setIsAgentDrill(true);
    } else {
      setQuestion(generateQuestion(skill.id, tier));
      setIsAgentDrill(false);
    }
    setExampleQuestion(generateWorkedExample(skill.id, tier));
    setDisplayedScore(progress.smartScore);
    setInputValue('');
    setSelectedChoice(null);
    setShowHint(false);
    setShowKeypad(false);
    setShowExample(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
  }, [skill.id, progress.smartScore, injectedQuestion]);

  // Apply live custom practice problem injected by the AI Agent
  useEffect(() => {
    if (!injectedQuestion) return;
    if (injectedQuestion.question.skillId !== skill.id) return;
    if (injectedQuestion.seq === lastInjectedSeqRef.current) return;
    lastInjectedSeqRef.current = injectedQuestion.seq;
    setQuestion(injectedQuestion.question);
    setIsAgentDrill(true);
    setInputValue('');
    setSelectedChoice(null);
    setShowHint(false);
    setShowExample(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
    window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [injectedQuestion, skill.id]);

  useEffect(() => {
    return () => window.clearTimeout(focusTimerRef.current);
  }, []);

  const nextQuestion = useCallback(() => {
    const tier = getQuestionTierForScore(progress.smartScore);
    setQuestion(generateQuestion(skill.id, tier));
    setIsAgentDrill(false);
    setInputValue('');
    setSelectedChoice(null);
    setShowHint(false);
    setWorkLines(['', '']);
    setShaking(false);
    setResult('idle');
    window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 30);
  }, [progress.smartScore, skill.id]);

  // Live deterministic verification of learner's multi-line scratchpad work
  const scratchpadAnalysis = useMemo(() => {
    const indexed = workLines
      .map((text, idx) => ({ idx, text: text.trim() }))
      .filter((item) => item.text.length > 0);
    if (indexed.length < 2) {
      return {
        nonEmptyCount: indexed.length,
        stepStatusByLine: new Map<number, boolean>(),
        firstBad: null as { from: string; to: string; lineNum: number } | null,
        allValid: false,
      };
    }
    const res = runMathVerification({
      mode: 'steps',
      steps: indexed.map((i) => i.text),
    });
    const map = new Map<number, boolean>();
    let firstBad: { from: string; to: string; lineNum: number } | null = null;
    (res.stepChecks ?? []).forEach((sc, i) => {
      const targetLineIdx = indexed[i + 1].idx;
      map.set(targetLineIdx, sc.valid);
      if (!sc.valid && !firstBad) {
        firstBad = { from: sc.from, to: sc.to, lineNum: targetLineIdx + 1 };
      }
    });
    return {
      nonEmptyCount: indexed.length,
      stepStatusByLine: map,
      firstBad,
      allValid: res.passed,
    };
  }, [workLines]);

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
      // Never hijack OS/app shortcuts (Cmd+H, Ctrl+H, etc.) or active modal dialogs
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

      // Accept "68%" cleanly when prompt asks for a percentage (displayAnswerLatex ends with \%)
      const normalizedAttempt =
        question.displayAnswerLatex?.trim().endsWith('\\%') &&
        answer.trim().endsWith('%') &&
        !question.correctAnswer.trim().endsWith('%')
          ? answer.trim().slice(0, -1)
          : answer;

      const isCorrect = checkAnswer(
        normalizedAttempt,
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
              <Flame size={14} weight="fill" color="var(--accent-orange)" />
              {progress.streak} streak
            </span>
          )}
        </div>

        <button
          type="button"
          className={`example-toggle-btn ${showExample ? 'active' : ''}`}
          onClick={openExample}
        >
          <BookOpen size={14} weight={showExample ? 'fill' : 'duotone'} />
          {showExample ? 'Back to practice' : 'Learn with an example'}
        </button>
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

      {/* LEARN WITH AN EXAMPLE MODE */}
      {showExample ? (
        <div className="worked-example-panel" aria-label="Worked example">
          <div className="worked-example-head">
            <span className="worked-example-eyebrow">
              <BookOpen size={14} weight="duotone" color="var(--accent-primary)" />
              Worked Example · {TIER_LABELS[exampleQuestion.tier]}
            </span>
            <button
              type="button"
              className="btn-ghost"
              onClick={() =>
                setExampleQuestion(generateWorkedExample(skill.id, question.tier))
              }
            >
              <ArrowsClockwise size={14} weight="bold" />
              Another example
            </button>
          </div>

          <div className="worked-example-section">
            <span className="worked-example-label">Question</span>
            <p className="question-prompt" style={{ marginTop: '4px' }}>
              <MathText text={exampleQuestion.prompt} />
            </p>
            {exampleQuestion.promptLatex && (
              <div className="question-latex">
                <MathFormula latex={exampleQuestion.promptLatex} display />
              </div>
            )}
            {exampleQuestion.visual && (
              <QuestionVisual visual={exampleQuestion.visual} />
            )}
          </div>

          <div className="worked-example-key-idea">
            <span className="worked-example-label">Key idea</span>
            <div style={{ margin: '6px 0 4px', overflowX: 'auto' }}>
              <MathFormula latex={skill.story.keyIdeaLatex} />
            </div>
            <p className="type-footnote" style={{ margin: 0, color: 'var(--text-secondary)' }}>
              <MathText text={skill.story.keyIdeaCaption} />
            </p>
          </div>

          <div className="worked-example-section">
            <span className="worked-example-label">Solution</span>
            <ol className="walkthrough-list" style={{ marginTop: '6px' }}>
              {exampleQuestion.walkthroughSteps.map((step, i) => (
                <li key={i}>
                  <MathText text={step} />
                </li>
              ))}
            </ol>

            <div className="worked-example-answer">
              <CheckCircle size={16} weight="fill" color="var(--accent-green)" />
              <span>Answer:</span>
              <strong>
                {exampleQuestion.displayAnswerLatex ? (
                  <MathFormula latex={exampleQuestion.displayAnswerLatex} />
                ) : (
                  <code>{exampleQuestion.correctAnswer}</code>
                )}
              </strong>
            </div>
          </div>

          <div className="worked-example-footer">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setShowExample(false)}
            >
              <ArrowLeft size={14} weight="bold" /> Back to practice
            </button>
          </div>
        </div>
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
                    <QuestionIcon size={15} weight="duotone" />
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
                  Next <ArrowRight size={15} weight="bold" />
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className={`btn-ghost ${showScratchpad ? 'active' : ''}`}
                    onClick={() => setShowScratchpad((v) => !v)}
                  >
                    <PencilSimple size={15} weight="duotone" />
                    {showScratchpad ? 'Hide scratchpad' : 'Show work'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    <QuestionIcon size={15} weight="duotone" />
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
                    Next <ArrowRight size={15} weight="bold" />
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowKeypad((v) => !v)}
                  >
                    <Keyboard size={15} weight="duotone" />
                    {showKeypad ? 'Hide keypad' : 'Math keypad'}
                  </button>
                  <button
                    type="button"
                    className={`btn-ghost ${showScratchpad ? 'active' : ''}`}
                    onClick={() => setShowScratchpad((v) => !v)}
                  >
                    <PencilSimple size={15} weight="duotone" />
                    {showScratchpad ? 'Hide scratchpad' : 'Show work'}
                  </button>
                </div>

                {result === 'idle' && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    <QuestionIcon size={15} weight="duotone" />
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
                    <Backspace size={14} weight="duotone" style={{ verticalAlign: 'middle' }} /> Back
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

          {/* LIVE STEP-BY-STEP SCRATCHPAD (Locally verified algebra / expression steps) */}
          {showScratchpad && !isInteractiveKind && (
            <div className="scratchpad-card" aria-label="Step-by-step work scratchpad">
              <div className="scratchpad-head">
                <div className="scratchpad-title-row">
                  <PencilSimple size={14} weight="duotone" color="var(--accent-primary)" />
                  <span>Step-by-Step Scratchpad</span>
                  {scratchpadAnalysis.nonEmptyCount >= 2 && (
                    <span
                      className={`scratchpad-badge ${scratchpadAnalysis.allValid ? 'valid' : 'invalid'}`}
                    >
                      {scratchpadAnalysis.allValid
                        ? 'All steps equivalent ✓'
                        : `Check step ${scratchpadAnalysis.firstBad?.lineNum}`}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ height: '26px', padding: '0 8px', fontSize: '12px' }}
                  onClick={() => setWorkLines(['', ''])}
                >
                  Clear
                </button>
              </div>

              <div className="scratchpad-lines">
                {workLines.map((line, idx) => {
                  const status = scratchpadAnalysis.stepStatusByLine.get(idx);
                  return (
                    <div
                      key={idx}
                      className={`scratchpad-row ${status === true ? 'ok' : status === false ? 'bad' : ''}`}
                    >
                      <span className="scratchpad-num tabular">{idx + 1}</span>
                      <input
                        type="text"
                        className="scratchpad-input"
                        value={line}
                        spellCheck={false}
                        autoComplete="off"
                        placeholder={
                          idx === 0
                            ? 'Step 1 (e.g. 2x + 4 = 12 or (3 + 5) * 2)'
                            : idx === 1
                              ? 'Step 2 (e.g. 2x = 8 or 8 * 2)'
                              : `Step ${idx + 1}...`
                        }
                        onChange={(e) => updateWorkLine(idx, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (idx === workLines.length - 1) addWorkLine();
                          }
                        }}
                      />
                      {status === true && (
                        <span className="scratchpad-status ok" title="Algebraically equivalent to previous step">
                          <Check size={13} weight="bold" />
                        </span>
                      )}
                      {status === false && (
                        <span className="scratchpad-status bad" title="Equivalence breaks here — check signs or arithmetic">
                          <X size={13} weight="bold" />
                        </span>
                      )}
                      {workLines.length > 2 && (
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: '24px', height: '24px' }}
                          aria-label={`Remove step ${idx + 1}`}
                          onClick={() => removeWorkLine(idx)}
                        >
                          <X size={11} weight="bold" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="scratchpad-footer">
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ height: '28px', fontSize: '12.5px' }}
                  disabled={workLines.length >= 8}
                  onClick={addWorkLine}
                >
                  <Plus size={13} weight="bold" /> Add step
                </button>

                {onAskTutor && scratchpadAnalysis.nonEmptyCount > 0 && (
                  <button
                    type="button"
                    className="btn-link"
                    style={{ fontSize: '12.5px' }}
                    onClick={() => {
                      const lines = workLines.map((l) => l.trim()).filter(Boolean);
                      const stepsText = lines.map((l, i) => `Step ${i + 1}: ${l}`).join('\n');
                      const focus = scratchpadAnalysis.firstBad
                        ? `My step check flagged Step ${scratchpadAnalysis.firstBad.lineNum} (${scratchpadAnalysis.firstBad.from} -> ${scratchpadAnalysis.firstBad.to}). Help me spot why without spoiling the final answer!`
                        : 'Check my step-by-step work below and let me know if I am on the right track (without spoiling the final answer).';
                      onAskTutor(`${focus}\n\n${stepsText}`);
                    }}
                  >
                    <Sparkle size={13} weight="duotone" />
                    {scratchpadAnalysis.firstBad
                      ? `Ask Lumina about Step ${scratchpadAnalysis.firstBad.lineNum}`
                      : 'Ask Lumina to check my work'}
                  </button>
                )}
              </div>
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
                <Lightbulb size={15} weight="duotone" /> Intuition nudge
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
                  <CheckCircle size={18} weight="fill" color="var(--accent-green)" className="check-pop" />
                  <span>{praise}</span>
                </div>
                <button type="button" className="btn-primary" onClick={nextQuestion}>
                  Next problem <ArrowRight size={15} weight="bold" />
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
                  <button type="button" className="btn-primary" onClick={nextQuestion}>
                    Try another <ArrowRight size={15} weight="bold" />
                  </button>
                </div>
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
        </>
      )}
    </div>
  );
}
