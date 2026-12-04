import { useState } from 'react';
import {
  ArrowRight,
  CaretRight,
  Compass,
  Flask,
} from '@phosphor-icons/react';
import type { LabId, SkillProgress, TierDefinition, UserProgressState } from '../types/math';
import { ALL_SKILLS, ROADMAP } from '../curriculum/roadmap';
import { ChapterIcon } from './ChapterIcon';
import { ConceptShaderIllustration } from './ConceptShaderIllustration';
import { SkillStatusIcon } from './SkillStatusIcon';
import { MathText } from './MathText';

interface RoadmapViewProps {
  progressState: UserProgressState;
  getSkillProgress: (skillId: string) => SkillProgress;
  dueReviewCount: number;
  onSelectSkill: (skillId: string) => void;
  onOpenLab: (labId: LabId) => void;
  onOpenPlacement: () => void;
  onOpenJournal: () => void;
}

export function RoadmapView({
  progressState,
  getSkillProgress,
  dueReviewCount,
  onSelectSkill,
  onOpenLab,
  onOpenPlacement,
  onOpenJournal,
}: RoadmapViewProps) {
  const totalSkills = ALL_SKILLS.length;
  const masteredCount = ALL_SKILLS.filter(
    (s) => getSkillProgress(s.id).smartScore >= 80
  ).length;

  const recommendedTier =
    ROADMAP.find((t) => t.id === progressState.recommendedTierId) ?? ROADMAP[0];
  const nextSkill =
    recommendedTier.skills.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS[0];

  const nextSkillNumber = ALL_SKILLS.findIndex((s) => s.id === nextSkill.id) + 1;
  const nextSkillTier =
    ROADMAP.find((t) => t.id === nextSkill.tierId) ?? ROADMAP[0];

  const [openChapterId, setOpenChapterId] = useState<string>(nextSkillTier.id);

  const getTierMastered = (tier: TierDefinition) =>
    tier.skills.filter((s) => getSkillProgress(s.id).smartScore >= 80).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Compact Above-the-Fold Up Next Focus Card with Living Shader Preview */}
      <section className="surface-card focus-card" aria-label="Up next">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '14px',
          }}
        >
          <div className="focus-eyebrow">
            <ChapterIcon tierId={nextSkillTier.id} size="sm" />
            <span>
              Chapter {nextSkillTier.index + 1} · Lesson {nextSkillNumber} of {totalSkills}
            </span>
          </div>
          <span
            className="type-footnote tabular"
            style={{ color: 'var(--text-tertiary)' }}
          >
            {masteredCount} of {totalSkills} mastered
          </span>
        </div>

        <div className="focus-layout">
          <div>
            <h1 className="type-large-title" style={{ margin: '0 0 8px' }}>
              <MathText text={nextSkill.title} />
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: '15px',
                lineHeight: 1.52,
                color: 'var(--text-secondary)',
              }}
            >
              <MathText text={nextSkill.shortDesc} />
            </p>

            <div
              style={{
                marginTop: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn-primary"
                onClick={() => onSelectSkill(nextSkill.id)}
              >
                {progressState.totalAnswered > 0 ? 'Continue lesson' : 'Begin lesson'}
                <ArrowRight size={16} weight="bold" />
              </button>

              {dueReviewCount > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onOpenJournal}
                >
                  {dueReviewCount} due for review
                </button>
              )}

              <button
                type="button"
                className="btn-link"
                onClick={onOpenPlacement}
              >
                <Compass size={15} weight="duotone" />
                {progressState.placementCompleted
                  ? 'Adjust starting point'
                  : 'Find your starting point'}
              </button>
            </div>
          </div>

          <ConceptShaderIllustration tierId={nextSkillTier.id} variant="card" />
        </div>
      </section>

      {/* Apple Inset Grouped Chapters */}
      <section aria-label="The Path">
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            padding: '0 4px',
            marginBottom: '12px',
          }}
        >
          <h2 className="type-title-2">The Path</h2>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {ROADMAP.length} chapters · {totalSkills} lessons
          </span>
        </div>

        <div className="chapter-group">
          {ROADMAP.map((tier) => {
            const isOpen = openChapterId === tier.id;
            const doneCount = getTierMastered(tier);
            const pct = Math.round(
              tier.skills.reduce(
                (acc, s) => acc + getSkillProgress(s.id).smartScore,
                0
              ) / Math.max(1, tier.skills.length)
            );

            return (
              <div
                key={tier.id}
                className={`chapter-item ${isOpen ? 'open' : ''}`}
              >
                <button
                  type="button"
                  className="chapter-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenChapterId(isOpen ? '' : tier.id)}
                >
                  <ChapterIcon tierId={tier.id} size="md" />

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <span className="chapter-title">
                      <MathText text={tier.title} />
                    </span>
                    <span className="chapter-sub">
                      <MathText text={tier.tagline} />
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <span
                      className="type-footnote tabular"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {doneCount}/{tier.skills.length}
                    </span>
                    <CaretRight
                      size={15}
                      weight="bold"
                      className="chapter-chevron"
                    />
                  </div>
                </button>

                <div className="chapter-collapse" aria-hidden={!isOpen}>
                  <div className="chapter-collapse-inner">
                    <div className="chapter-body">
                      {pct > 0 && (
                        <div
                          className="chapter-progress-hairline"
                          style={{
                            transform: `scaleX(${Math.max(0.02, Math.min(1, pct / 100))})`,
                            background: `var(--${tier.id}-color)`,
                          }}
                        />
                      )}

                      <div className="inset-list">
                        {tier.skills.map((skill) => {
                          const sp = getSkillProgress(skill.id);
                          return (
                            <button
                              key={skill.id}
                              type="button"
                              tabIndex={isOpen ? 0 : -1}
                              className="skill-row"
                              onClick={() => onSelectSkill(skill.id)}
                            >
                              <SkillStatusIcon smartScore={sp.smartScore} />

                              <div style={{ minWidth: 0, flex: 1 }}>
                                <span className="skill-row-title">
                                  <MathText text={skill.title} />
                                </span>
                                <span className="skill-row-desc">
                                  <MathText text={skill.shortDesc} />
                                </span>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                {sp.smartScore > 0 && (
                                  <span
                                    className="type-footnote tabular"
                                    style={{
                                      color:
                                        sp.smartScore >= 80
                                          ? 'var(--accent-green)'
                                          : 'var(--text-secondary)',
                                    }}
                                  >
                                    {sp.smartScore}%
                                  </span>
                                )}
                                <CaretRight
                                  size={14}
                                  weight="bold"
                                  color="var(--text-tertiary)"
                                  className="skill-row-caret"
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="chapter-lab-footer">
                        <button
                          type="button"
                          tabIndex={isOpen ? 0 : -1}
                          className="btn-link"
                          onClick={() => onOpenLab(tier.labId)}
                        >
                          <Flask size={15} weight="duotone" />
                          Open {tier.labTitle}
                          <CaretRight size={13} weight="bold" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
