import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react';
import { MathLabRenderer, type LabDimension } from '../../labs/LabRegistry';
import type { SkillDefinition, SkillProgress } from '../../types/math';
import type { LessonStep } from '../../utils/router';
import type { TutorLabControlSpec } from '../../utils/tutorProtocol';
import { MathText } from '../MathText';

export interface ExploreStepProps {
  skill: SkillDefinition;
  progress: SkillProgress;
  stepDir: 'next' | 'prev';
  agentLabDim: LabDimension | undefined;
  onDimensionChange: (dim: LabDimension) => void;
  appliedLabCmd: { spec: TutorLabControlSpec; seq: number } | null;
  onToggleChallenge: (skillId: string, challengeId: number) => void;
  onGoToStep: (step: LessonStep) => void;
}

export function ExploreStep({
  skill,
  progress,
  stepDir,
  agentLabDim,
  onDimensionChange,
  appliedLabCmd,
  onToggleChallenge,
  onGoToStep,
}: ExploreStepProps) {
  const [experimentIdx, setExperimentIdx] = useState(0);

  useEffect(() => {
    setExperimentIdx(0);
  }, [skill.id]);

  const activeExperiment =
    skill.discoveryChallenges[experimentIdx] ?? skill.discoveryChallenges[0];
  const experimentDone = activeExperiment
    ? progress.completedChallenges.includes(activeExperiment.id)
    : false;

  return (
    <div
      id="lesson-panel-explore"
      role="tabpanel"
      aria-labelledby="lesson-tab-explore"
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
            <div
              className="type-footnote tabular"
              style={{ color: 'var(--text-tertiary)', marginBottom: '3px' }}
            >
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
          onDimensionChange={onDimensionChange}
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
          onClick={() => onGoToStep('intuition')}
        >
          <ArrowLeft size={14} strokeWidth={1.85} /> Intuition
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onGoToStep('practice')}
        >
          Practice <ArrowRight size={15} strokeWidth={1.85} />
        </button>
      </div>
    </div>
  );
}
