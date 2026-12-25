import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  ChevronRight,
  Sparkles,
  Square,
} from 'lucide-react';
import type { LabId } from '../types/math';
import { ROADMAP } from '../curriculum/roadmap';
import { MathLabRenderer, type LabDimension } from '../labs/LabRegistry';
import { LAB_GUIDES, type LabWalkthroughStep } from '../labs/labGuideData';
import { ChapterIcon } from './ChapterIcon';
import { MathFormula, MathText } from './MathText';
import type { TutorLabControlSpec } from '../utils/tutorProtocol';

interface SandboxGalleryViewProps {
  activeLabId: LabId;
  onSelectLab: (labId: LabId) => void;
  onJumpToTierSkill: (skillId: string) => void;
  labCommand?: { spec: TutorLabControlSpec; seq: number } | null;
  onConsumeLabCommand?: () => void;
}

export function SandboxGalleryView(props: SandboxGalleryViewProps) {
  return <SandboxGalleryInner key={props.activeLabId} {...props} />;
}

function SandboxGalleryInner({
  activeLabId,
  onSelectLab,
  onJumpToTierSkill,
  labCommand,
  onConsumeLabCommand,
}: SandboxGalleryViewProps) {
  const activeTier =
    ROADMAP.find((t) => t.labId === activeLabId) ?? ROADMAP[0];
  const guide = LAB_GUIDES[activeLabId];

  const [dimension, setDimension] = useState<LabDimension>(
    guide.has3D ? '3d' : '2d'
  );
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [preset3D, setPreset3D] = useState<string | undefined>(
    guide.walkthrough[0]?.preset3D
  );
  const [cameraPreset, setCameraPreset] = useState<string | undefined>(undefined);
  const [preset3DSeq, setPreset3DSeq] = useState(0);
  const [preset2D, setPreset2D] = useState<Record<string, number> | undefined>(
    guide.walkthrough[0]?.preset2D
  );

  // Apply live AI Agent lab control commands
  useEffect(() => {
    if (!labCommand) return;
    const { spec } = labCommand;
    if (spec.labId && spec.labId !== activeLabId) return;
    if (spec.dimension) {
      setDimension(spec.dimension === '3d' && !guide.has3D ? '2d' : spec.dimension);
    } else if ((spec.preset3D || spec.cameraPreset) && guide.has3D) {
      setDimension('3d');
    } else if (spec.preset2D && !spec.preset3D) {
      setDimension('2d');
    }
    if (spec.preset3D) {
      setPreset3D(spec.preset3D);
    }
    if (spec.cameraPreset) {
      setCameraPreset(spec.cameraPreset);
    }
    if (spec.preset2D) {
      setPreset2D({ ...spec.preset2D });
    }
    setPreset3DSeq((n) => n + 1);
    onConsumeLabCommand?.();
  }, [labCommand, activeLabId, guide.has3D, onConsumeLabCommand]);

  const handleSelectStep = (step: LabWalkthroughStep, idx: number) => {
    setActiveStepIdx(idx);
    if (step.preset3D && guide.has3D) {
      setDimension('3d');
      setPreset3D(step.preset3D);
      setCameraPreset(undefined);
      setPreset3DSeq((n) => n + 1);
    } else if (step.preset2D) {
      setDimension('2d');
      setPreset2D({ ...step.preset2D });
    }
  };

  return (
    <div className="labs-studio">
      {/* Compact Studio Header */}
      <div className="labs-studio-header">
        <div>
          <h1 className="type-large-title">Interactive Labs</h1>
          <p
            className="type-subheadline"
            style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}
          >
            Orbit 3D spaces, slice geometry, and watch equations respond in real time.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => onJumpToTierSkill(activeTier.skills[0].id)}
        >
          Chapter {activeTier.index + 1} lessons <ArrowRight size={15} strokeWidth={1.9} />
        </button>
      </div>

      {/* Responsive 3-Region Studio Workbench */}
      <div className="labs-workbench">
        {/* Left Sidebar Rail (Desktop) / Horizontal Rail (Mobile) */}
        <aside className="labs-rail" aria-label="Choose mathematics laboratory">
          <div className="labs-rail-title">Laboratories</div>
          <div className="labs-rail-list" role="tablist" aria-label="Math laboratories">
            {ROADMAP.map((tier) => {
              const meta = LAB_GUIDES[tier.labId];
              const isSelected = tier.labId === activeLabId;
              return (
                <button
                  key={tier.labId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`labs-rail-item ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelectLab(tier.labId)}
                >
                  <ChapterIcon tierId={tier.id} size="sm" />
                  <span className="labs-rail-text">
                    <span className="labs-rail-name">{meta.shortName}</span>
                    <span className="labs-rail-ch">Ch. {tier.index + 1}</span>
                  </span>
                  {meta.has3D && <span className="labs-3d-badge">3D</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Hero Stage */}
        <section className="surface-card labs-stage-card" aria-label={activeTier.labTitle}>
          <div className="labs-stage-header">
            <div className="labs-stage-title-group">
              <ChapterIcon tierId={activeTier.id} size="md" />
              <div style={{ minWidth: 0 }}>
                <h2 className="type-title-3">{activeTier.labTitle}</h2>
                <p
                  className="type-footnote"
                  style={{ margin: '2px 0 0', color: 'var(--text-secondary)' }}
                >
                  <MathText text={activeTier.tagline} />
                </p>
              </div>
            </div>

            {guide.has3D && (
              <div className="dim-switch" role="group" aria-label="Switch between 3D Studio and 2D Plane">
                <button
                  type="button"
                  className={`dim-switch-btn ${dimension === '3d' ? 'active' : ''}`}
                  onClick={() => setDimension('3d')}
                >
                  <Box size={13} strokeWidth={1.7} />
                  3D Studio
                </button>
                <button
                  type="button"
                  className={`dim-switch-btn ${dimension === '2d' ? 'active' : ''}`}
                  onClick={() => setDimension('2d')}
                >
                  <Square size={13} strokeWidth={1.7} />
                  2D Plane
                </button>
              </div>
            )}
          </div>

          <MathLabRenderer
            key={`${activeLabId}-${dimension}`}
            labId={activeLabId}
            dimension={dimension}
            onDimensionChange={setDimension}
            preset={preset2D}
            externalPresetId={preset3D}
            externalCameraPreset={cameraPreset}
            externalPresetSeq={preset3DSeq}
            showDimensionToggle={false}
          />
        </section>

        {/* Right Guided Explanation & Lesson Jump Inspector */}
        <aside className="labs-inspector" aria-label="Guided interactive explanations">
          <div className="surface-card labs-guide-card">
            <div className="labs-guide-head">
              <span className="labs-guide-eyebrow">
                <Sparkles size={14} strokeWidth={1.7} />
                Guided Walkthrough
              </span>
              <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
                {activeStepIdx + 1} / {guide.walkthrough.length}
              </span>
            </div>

            <div className="labs-guide-steps">
              {guide.walkthrough.map((step, idx) => {
                const isActive = idx === activeStepIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`labs-guide-step ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectStep(step, idx)}
                  >
                    <div className="labs-guide-step-top">
                      <span className="labs-step-num tabular">{idx + 1}</span>
                      <span className="labs-step-title">{step.title}</span>
                    </div>

                    {isActive && (
                      <div className="labs-guide-step-body">
                        <p>{step.summary}</p>
                        {step.formula && (
                          <div className="labs-guide-formula">
                            <MathFormula latex={step.formula} />
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="surface-card labs-lessons-card">
            <div className="labs-guide-head" style={{ paddingBottom: '8px' }}>
              <span className="labs-guide-eyebrow">
                Chapter {activeTier.index + 1} Lessons
              </span>
            </div>
            <div className="labs-lesson-links">
              {activeTier.skills.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  className="labs-lesson-row"
                  onClick={() => onJumpToTierSkill(skill.id)}
                >
                  <span className="labs-lesson-row-title">
                    <MathText text={skill.title} />
                  </span>
                  <ChevronRight size={13} strokeWidth={1.8} color="var(--text-tertiary)" />
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
