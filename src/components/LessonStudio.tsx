import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  PenTool,
  SlidersHorizontal,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { Question, SkillDefinition, SkillProgress, TierDefinition } from '../types/math';
import type { LessonStep } from '../utils/router';
import { ROADMAP } from '../curriculum/roadmap';
import { MathLabRenderer, type LabDimension } from '../labs/LabRegistry';
import { LAB_GUIDES } from '../labs/labGuideData';
import { ChapterIcon } from './ChapterIcon';
import { ConceptShaderIllustration } from './ConceptShaderIllustration';
import { InteractiveExplainer } from './InteractiveExplainer';
import { MathFormula, MathText } from './MathText';
import { PracticePanel } from './PracticePanel';
import type { ActivePracticeSnapshot, TutorLabControlSpec } from '../utils/tutorProtocol';

interface LessonStudioProps {
  tier: TierDefinition;
  skill: SkillDefinition;
  step: LessonStep;
  onChangeStep: (step: LessonStep) => void;
  progress: SkillProgress;
  prevSkill: SkillDefinition | null;
  nextSkill: SkillDefinition | null;
  onBack: () => void;
  onSelectSkill: (skillId: string) => void;
  onRecordAnswer: (
    skillId: string,
    question: Question,
    userAnswer: string,
    isCorrect: boolean
  ) => void;
  onToggleChallenge: (skillId: string, challengeId: number) => void;
  onSaveAhaNote: (skillId: string, note: string) => void;
  onPracticeContextChange?: (snap: ActivePracticeSnapshot | null) => void;
  onAskTutor?: (prompt: string) => void;
  labCommand?: { spec: TutorLabControlSpec; seq: number } | null;
  onConsumeLabCommand?: () => void;
  injectedPractice?: { question: Question; seq: number } | null;
}

const STEPS: { id: LessonStep; label: string; icon: LucideIcon }[] = [
  { id: 'why', label: 'Why', icon: Compass },
  { id: 'intuition', label: 'Intuition', icon: Lightbulb },
  { id: 'explore', label: 'Explore', icon: SlidersHorizontal },
  { id: 'practice', label: 'Practice', icon: Target },
  { id: 'reflect', label: 'Reflect', icon: PenTool },
];

export function LessonStudio({
  tier,
  skill,
  step,
  onChangeStep,
  progress,
  prevSkill,
  nextSkill,
  onBack,
  onSelectSkill,
  onRecordAnswer,
  onToggleChallenge,
  onSaveAhaNote,
  onPracticeContextChange,
  onAskTutor,
  labCommand,
  onConsumeLabCommand,
  injectedPractice,
}: LessonStudioProps) {
  const [stepDir, setStepDir] = useState<'next' | 'prev'>('next');
  const [beatIndex, setBeatIndex] = useState(0);
  const [beatDir, setBeatDir] = useState<'next' | 'prev'>('next');
  const [showAllBeats, setShowAllBeats] = useState(false);
  const [experimentIdx, setExperimentIdx] = useState(0);
  const [peekLab, setPeekLab] = useState(false);
  const [agentLabDim, setAgentLabDim] = useState<LabDimension | undefined>(undefined);
  const [appliedLabCmd, setAppliedLabCmd] = useState<{
    spec: TutorLabControlSpec;
    seq: number;
  } | null>(null);
  const prevStepIdxRef = useRef(STEPS.findIndex((s) => s.id === step));

  const matchingLabCmd =
    labCommand && (!labCommand.spec.labId || labCommand.spec.labId === skill.labId)
      ? labCommand
      : null;

  useEffect(() => {
    if (!matchingLabCmd) return;
    const { spec } = matchingLabCmd;
    const has3D = LAB_GUIDES[skill.labId]?.has3D ?? false;
    if (spec.dimension) {
      setAgentLabDim(spec.dimension === '3d' && !has3D ? '2d' : spec.dimension);
    } else if ((spec.preset3D || spec.cameraPreset) && has3D) {
      setAgentLabDim('3d');
    } else if (spec.preset2D) {
      setAgentLabDim('2d');
    }
    setAppliedLabCmd(matchingLabCmd);
    onConsumeLabCommand?.();
  }, [matchingLabCmd, skill.labId, onConsumeLabCommand]);

  useEffect(() => {
    const nextIdx = STEPS.findIndex((s) => s.id === step);
    if (nextIdx !== prevStepIdxRef.current) {
      setStepDir(nextIdx >= prevStepIdxRef.current ? 'next' : 'prev');
      prevStepIdxRef.current = nextIdx;
    }
  }, [step]);

  const goToStep = (nextStep: LessonStep) => {
    const currIdx = STEPS.findIndex((s) => s.id === step);
    const nextIdx = STEPS.findIndex((s) => s.id === nextStep);
    setStepDir(nextIdx >= currIdx ? 'next' : 'prev');
    prevStepIdxRef.current = nextIdx;
    onChangeStep(nextStep);
  };

  const goToBeat = (nextIdx: number) => {
    setBeatDir(nextIdx >= beatIndex ? 'next' : 'prev');
    setBeatIndex(nextIdx);
  };

  useEffect(() => {
    setBeatIndex(0);
    setShowAllBeats(false);
    setExperimentIdx(0);
    setPeekLab(false);
    setAgentLabDim(undefined);
    setAppliedLabCmd(null);
  }, [skill.id]);

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const nextChapter = ROADMAP[tier.index + 1] ?? null;

  const beats = [
    {
      label: 'First, a reassurance',
      heading: 'Why this often feels strange at first',
      body: skill.story.whyItFeelsWeird,
    },
    {
      label: 'The core picture',
      heading: 'What is actually happening',
      body: skill.story.intuition,
    },
    {
      label: 'Naming the pattern',
      heading: 'The shorthand behind what you just pictured',
      body: skill.story.keyIdeaCaption,
      latex: skill.story.keyIdeaLatex,
      trap: skill.story.commonTrap,
    },
  ];

  const activeBeat = beats[beatIndex] ?? beats[0];
  const activeExperiment =
    skill.discoveryChallenges[experimentIdx] ?? skill.discoveryChallenges[0];
  const experimentDone = activeExperiment
    ? progress.completedChallenges.includes(activeExperiment.id)
    : false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Unified 680px Rail: Sub-Nav + Header + Segmented Control */}
      <div className="lesson-rail" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <button
            type="button"
            className="btn-link"
            onClick={onBack}
            style={{ paddingLeft: 0 }}
          >
            <ChevronLeft size={15} strokeWidth={1.8} /> The Path
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {prevSkill && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onSelectSkill(prevSkill.id)}
              >
                Previous
              </button>
            )}
            {nextSkill && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onSelectSkill(nextSkill.id)}
              >
                Next <ChevronRight size={14} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>

        <header style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="focus-eyebrow">
            <ChapterIcon tierId={tier.id} size="sm" />
            <span>
              Chapter {tier.index + 1} · {tier.title}
            </span>
          </div>
          <h1 className="type-large-title">
            <MathText text={skill.title} />
          </h1>
        </header>

        <div
          className="segmented-control segmented-control--5"
          role="tablist"
          aria-label="Lesson stages"
        >
          <span
            className="segmented-thumb"
            aria-hidden="true"
            style={{ transform: `translateX(${stepIndex * 100}%)` }}
          />
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = s.id === step;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`segmented-btn ${isActive ? 'active' : ''}`}
                onClick={() => goToStep(s.id)}
              >
                <Icon size={15} strokeWidth={1.65} />
                <span className="segmented-label">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 0: WHY THIS MATTERS */}
      {step === 'why' && (
        <div className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}>
          <article className="surface-card beat-card">
            <ConceptShaderIllustration tierId={tier.id} beat={0} variant="banner" />

            <div>
              <span className="type-footnote" style={{ color: 'var(--text-tertiary)', display: 'block', marginBottom: '6px' }}>
                Before any rules or symbols
              </span>
              <h2 className="type-title-2">Why this is worth learning</h2>
            </div>

            <p className="beat-prose">
              <MathText text={skill.story.realWorld} />
            </p>

            <div className="why-grid">
              <div className="why-well">
                <span className="why-well-label">Why {tier.title} matters</span>
                <p className="why-well-body">
                  <MathText text={tier.whyItChangesLife} />
                </p>
              </div>

              <div className="why-well">
                <span className="why-well-label">What this unlocks next</span>
                <p className="why-well-body">
                  {nextSkill ? (
                    <>
                      Directly prepares you for{' '}
                      <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        <MathText text={nextSkill.title} />
                      </strong>
                      {nextChapter
                        ? ` and later opens the door to ${nextChapter.title}.`
                        : '.'}
                    </>
                  ) : (
                    'Brings together everything across the syllabus so you can reason calmly under uncertainty.'
                  )}
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                paddingTop: '14px',
                borderTop: '1px solid var(--separator)',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn-ghost"
                onClick={() => goToStep('explore')}
              >
                Jump straight to visual lab
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={() => goToStep('intuition')}
              >
                Build the intuition <ArrowRight size={15} strokeWidth={1.85} />
              </button>
            </div>
          </article>
        </div>
      )}

      {/* STEP 1: INTUITION */}
      {step === 'intuition' && (
        <div className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}>
          {!showAllBeats ? (
            <article className="surface-card beat-card">
              {beatIndex === 0 ? (
                <ConceptShaderIllustration
                  tierId={tier.id}
                  beat={beatIndex}
                  variant="banner"
                />
              ) : (
                <InteractiveExplainer tierId={tier.id} skillId={skill.id} />
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
                  {activeBeat.label} · {beatIndex + 1} of {beats.length}
                </span>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setShowAllBeats(true)}
                >
                  Read all
                </button>
              </div>

              <div
                key={`beat-${skill.id}-${beatIndex}`}
                className={beatDir === 'next' ? 'beat-stage-next' : 'beat-stage-prev'}
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <h2 className="type-title-2">{activeBeat.heading}</h2>

                {activeBeat.latex && (
                  <div className="formula-banner">
                    <div style={{ fontSize: '1.25rem', overflowX: 'auto' }}>
                      <MathFormula latex={activeBeat.latex} display />
                    </div>
                  </div>
                )}

                <p className="beat-prose">
                  <MathText text={activeBeat.body} />
                </p>

                {activeBeat.trap && (
                  <div className="trap-callout">
                    <div
                      className="type-footnote"
                      style={{ color: 'var(--accent-orange)', fontWeight: 600, marginBottom: '4px' }}
                    >
                      One gentle heads-up
                    </div>
                    <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.58 }}>
                      <MathText text={activeBeat.trap} />
                    </p>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  paddingTop: '14px',
                  borderTop: '1px solid var(--separator)',
                  flexWrap: 'wrap',
                }}
              >
                <div className="beat-dots" aria-label="Intuition progress">
                  {beats.map((b, i) => (
                    <button
                      key={b.label}
                      type="button"
                      className={`beat-dot ${i === beatIndex ? 'active' : ''}`}
                      aria-label={`Jump to thought ${i + 1}`}
                      onClick={() => goToBeat(i)}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {beatIndex > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => goToBeat(beatIndex - 1)}
                    >
                      Back
                    </button>
                  )}
                  {beatIndex < beats.length - 1 ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => goToBeat(beatIndex + 1)}
                    >
                      Next thought <ArrowRight size={15} strokeWidth={1.85} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => goToStep('explore')}
                    >
                      Explore visually <ArrowRight size={15} strokeWidth={1.85} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="surface-card beat-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="type-footnote" style={{ color: 'var(--text-tertiary)' }}>
                  Full lesson overview
                </span>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setShowAllBeats(false)}
                >
                  One step at a time
                </button>
              </div>
              {beats.map((b, i) => (
                <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h2 className="type-title-3">{b.heading}</h2>
                  {i === 1 && <InteractiveExplainer tierId={tier.id} skillId={skill.id} />}
                  {b.latex && (
                    <div className="formula-banner">
                      <MathFormula latex={b.latex} display />
                    </div>
                  )}
                  <p className="beat-prose">
                    <MathText text={b.body} />
                  </p>
                  {b.trap && (
                    <div className="trap-callout">
                      <MathText text={b.trap} />
                    </div>
                  )}
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => goToStep('explore')}
                >
                  Explore visually <ArrowRight size={15} strokeWidth={1.85} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: EXPLORE — Unified 760px Rail */}
      {step === 'explore' && (
        <div
          className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {activeExperiment && (
            <div
              className="surface-card"
              style={{
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ maxWidth: '58ch' }}>
                <div className="type-footnote tabular" style={{ color: 'var(--text-tertiary)', marginBottom: '3px' }}>
                  Experiment {experimentIdx + 1} of {skill.discoveryChallenges.length}
                </div>
                <div style={{ fontWeight: 500, fontSize: '15px', color: 'var(--text-primary)' }}>
                  <MathText text={activeExperiment.prompt} />
                </div>
                <div className="type-footnote" style={{ color: 'var(--text-secondary)', marginTop: '3px' }}>
                  Tip: <MathText text={activeExperiment.hint} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={
                    experimentDone
                      ? {
                          background: 'var(--accent-green-soft)',
                          color: 'var(--accent-green)',
                        }
                      : undefined
                  }
                  onClick={() => onToggleChallenge(skill.id, activeExperiment.id)}
                >
                  <Check size={14} strokeWidth={2} />
                  {experimentDone ? 'Tried it' : 'Mark tried'}
                </button>

                {skill.discoveryChallenges.length > 1 && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() =>
                      setExperimentIdx((i) => (i + 1) % skill.discoveryChallenges.length)
                    }
                  >
                    Next prompt <ChevronRight size={14} strokeWidth={1.8} />
                  </button>
                )}
              </div>
            </div>
          )}

          <section className="surface-card shader-wrapper" aria-label="Interactive math lab">
            <MathLabRenderer
              labId={skill.labId}
              dimension={agentLabDim}
              onDimensionChange={setAgentLabDim}
              preset={
                appliedLabCmd?.spec.preset2D
                  ? { ...(skill.labPreset ?? {}), ...appliedLabCmd.spec.preset2D }
                  : skill.labPreset
              }
              externalPresetId={appliedLabCmd?.spec.preset3D}
              externalCameraPreset={appliedLabCmd?.spec.cameraPreset}
              externalPresetSeq={appliedLabCmd?.seq}
              skillId={skill.id}
              onMilestone={(idx) => {
                const challenge = skill.discoveryChallenges[idx];
                if (challenge && !progress.completedChallenges.includes(challenge.id)) {
                  onToggleChallenge(skill.id, challenge.id);
                }
              }}
            />
          </section>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={() => goToStep('intuition')}
            >
              <ArrowLeft size={14} strokeWidth={1.85} /> Intuition
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => goToStep('practice')}
            >
              Practice <ArrowRight size={15} strokeWidth={1.85} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PRACTICE */}
      {step === 'practice' && (
        <div
          className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
              Wrong answers never reset you—they walk through the idea step by step.
            </span>
            <button
              type="button"
              className="btn-link"
              onClick={() => setPeekLab((v) => !v)}
            >
              {peekLab ? <EyeOff size={15} strokeWidth={1.65} /> : <Eye size={15} strokeWidth={1.65} />}
              {peekLab ? 'Hide visual lab' : 'Peek at visual lab'}
            </button>
          </div>

          {peekLab && (
            <section className="surface-card shader-wrapper">
              <MathLabRenderer
                labId={skill.labId}
                preset={skill.labPreset}
                skillId={skill.id}
              />
            </section>
          )}

          <PracticePanel
            skill={skill}
            progress={progress}
            onRecordAnswer={onRecordAnswer}
            onPracticeContextChange={onPracticeContextChange}
            onAskTutor={onAskTutor}
            injectedQuestion={injectedPractice}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={() => goToStep('explore')}
            >
              <ArrowLeft size={14} strokeWidth={1.85} /> Explore
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => goToStep('reflect')}
            >
              Reflect <ArrowRight size={14} strokeWidth={1.85} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: REFLECT */}
      {step === 'reflect' && (
        <div className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}>
          <div className="surface-card beat-card">
            <span className="type-footnote" style={{ color: 'var(--text-tertiary)' }}>
              Make it permanent
            </span>
            <h2 className="type-title-2">
              How would you explain this in one sentence?
            </h2>
            <p className="type-subheadline" style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Putting an idea into your own casual words locks it in. Your notes save automatically to your Journal.
            </p>

            <textarea
              id="aha-note-input"
              name="aha-note"
              rows={4}
              value={progress.ahaNote}
              onChange={(e) => onSaveAhaNote(skill.id, e.target.value)}
              placeholder="Write whatever clicked for you—plain, informal, just for yourself..."
              className="reflect-textarea"
            />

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
      )}
    </div>
  );
}
