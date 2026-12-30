import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  PenTool,
  SlidersHorizontal,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { getMentalTricks } from '../curriculum/mentalTricks';
import { MathLabRenderer, type LabDimension } from '../labs/LabRegistry';
import { LAB_GUIDES } from '../labs/labGuideData';
import type { Question, SkillDefinition, SkillProgress, TierDefinition } from '../types/math';
import type { LessonStep } from '../utils/router';
import type { ActivePracticeSnapshot, TutorLabControlSpec } from '../utils/tutorProtocol';
import { ChapterIcon } from './ChapterIcon';
import { MathText } from './MathText';
import { PracticePanel } from './PracticePanel';
import { ExploreStep } from './lesson/ExploreStep';
import { IntuitionStep } from './lesson/IntuitionStep';
import { ReflectStep } from './lesson/ReflectStep';
import { WhyStep } from './lesson/WhyStep';

export interface LessonStudioProps {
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
  const [peekLab, setPeekLab] = useState(false);
  const [peekTricks, setPeekTricks] = useState(false);
  const [agentLabDim, setAgentLabDim] = useState<LabDimension | undefined>(undefined);
  const [appliedLabCmd, setAppliedLabCmd] = useState<{
    spec: TutorLabControlSpec;
    seq: number;
  } | null>(null);
  const prevStepIdxRef = useRef(STEPS.findIndex((s) => s.id === step));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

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

  useEffect(() => {
    setPeekLab(false);
    setPeekTricks(false);
    setAgentLabDim(undefined);
    setAppliedLabCmd(null);
  }, [skill.id]);

  const mentalTricks = getMentalTricks(skill.id);

  const goToStep = (nextStep: LessonStep) => {
    const currIdx = STEPS.findIndex((s) => s.id === step);
    const nextIdx = STEPS.findIndex((s) => s.id === nextStep);
    setStepDir(nextIdx >= currIdx ? 'next' : 'prev');
    prevStepIdxRef.current = nextIdx;
    onChangeStep(nextStep);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % STEPS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + STEPS.length) % STEPS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = STEPS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      goToStep(STEPS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Unified 680px Rail: Sub-Nav + Header + Segmented Control */}
      <div className="lesson-rail" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <button type="button" className="btn-link" onClick={onBack} style={{ paddingLeft: 0 }}>
            <ChevronLeft size={15} strokeWidth={1.8} /> The Path
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {prevSkill && (
              <button type="button" className="btn-ghost" onClick={() => onSelectSkill(prevSkill.id)}>
                Previous
              </button>
            )}
            {nextSkill && (
              <button type="button" className="btn-ghost" onClick={() => onSelectSkill(nextSkill.id)}>
                Next <ChevronRight size={14} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>

        <header style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="focus-eyebrow">
            <ChapterIcon tierId={tier.id} size="sm" />
            <span>Chapter {tier.index + 1} · {tier.title}</span>
          </div>
          <h1 className="type-large-title"><MathText text={skill.title} /></h1>
        </header>

        <div className="segmented-control segmented-control--5" role="tablist" aria-label="Lesson stages">
          <span
            className="segmented-thumb"
            aria-hidden="true"
            style={{ transform: `translateX(${stepIndex * 100}%)` }}
          />
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isActive = s.id === step;
            return (
              <button
                key={s.id}
                ref={(el) => { tabRefs.current[idx] = el; }}
                id={`lesson-tab-${s.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`lesson-panel-${s.id}`}
                tabIndex={isActive ? 0 : -1}
                className={`segmented-btn ${isActive ? 'active' : ''}`}
                onClick={() => goToStep(s.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <Icon size={15} strokeWidth={1.65} />
                <span className="segmented-label">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {step === 'why' && (
        <WhyStep tier={tier} skill={skill} nextSkill={nextSkill} stepDir={stepDir} onGoToStep={goToStep} />
      )}

      {step === 'intuition' && (
        <IntuitionStep tier={tier} skill={skill} stepDir={stepDir} onGoToStep={goToStep} />
      )}

      {step === 'explore' && (
        <ExploreStep
          skill={skill}
          progress={progress}
          stepDir={stepDir}
          agentLabDim={agentLabDim}
          onDimensionChange={setAgentLabDim}
          appliedLabCmd={appliedLabCmd}
          onToggleChallenge={onToggleChallenge}
          onGoToStep={goToStep}
        />
      )}

      {step === 'practice' && (
        <div
          id="lesson-panel-practice"
          role="tabpanel"
          aria-labelledby="lesson-tab-practice"
          className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
              Wrong answers never reset you—they walk through the idea step by step.
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              {mentalTricks.length > 0 && (
                <button type="button" className="btn-link" onClick={() => setPeekTricks((v) => !v)}>
                  <Zap size={14} strokeWidth={1.75} />
                  {peekTricks ? 'Hide mental tricks' : 'Mental tricks'}
                </button>
              )}
              <button type="button" className="btn-link" onClick={() => setPeekLab((v) => !v)}>
                {peekLab ? <EyeOff size={15} strokeWidth={1.65} /> : <Eye size={15} strokeWidth={1.65} />}
                {peekLab ? 'Hide visual lab' : 'Peek at visual lab'}
              </button>
            </div>
          </div>

          {peekTricks && mentalTricks.length > 0 && (
            <section className="surface-card practice-tricks-drawer" aria-label="Mental math shortcuts">
              <div className="practice-tricks-head">
                <span className="type-footnote" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Mental shortcuts for this topic
                </span>
              </div>
              <div className="mental-tricks-list">
                {mentalTricks.map((trick) => (
                  <div key={trick.title} className="mental-trick-card">
                    <div className="mental-trick-title">
                      <Zap size={13} strokeWidth={1.85} />
                      <span>
                        <MathText text={trick.title} />
                      </span>
                    </div>
                    <p className="mental-trick-rule">
                      <MathText text={trick.rule} />
                    </p>
                    {trick.example && (
                      <div className="mental-trick-example">
                        <MathText text={trick.example} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {peekLab && (
            <section className="surface-card shader-wrapper">
              <MathLabRenderer labId={skill.labId} preset={skill.labPreset} skillId={skill.id} />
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <button type="button" className="btn-secondary" onClick={() => goToStep('explore')}>
              <ArrowLeft size={14} strokeWidth={1.85} /> Explore
            </button>
            <button type="button" className="btn-secondary" onClick={() => goToStep('reflect')}>
              Reflect <ArrowRight size={14} strokeWidth={1.85} />
            </button>
          </div>
        </div>
      )}

      {step === 'reflect' && (
        <ReflectStep
          tier={tier}
          skill={skill}
          progress={progress}
          nextSkill={nextSkill}
          stepDir={stepDir}
          onSaveAhaNote={onSaveAhaNote}
          onAskTutor={onAskTutor}
          onBack={onBack}
          onSelectSkill={onSelectSkill}
        />
      )}
    </div>
  );
}
