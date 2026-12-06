import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  FlaskConical,
} from 'lucide-react';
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
  const unresolvedMistakes = progressState.mistakes.filter((m) => !m.resolved).length;
  const reviewQueueCount = dueReviewCount + unresolvedMistakes;

  const recommendedTier =
    ROADMAP.find((t) => t.id === progressState.recommendedTierId) ?? ROADMAP[0];
  const nextSkill =
    recommendedTier.skills.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS[0];

  const nextSkillNumber = ALL_SKILLS.findIndex((s) => s.id === nextSkill.id) + 1;
  const nextSkillTier =
    ROADMAP.find((t) => t.id === nextSkill.tierId) ?? ROADMAP[0];

  // Only the active chapter opens by default — keeps the Overview calm and scannable
  const [expandedTiers, setExpandedTiers] = useState<Record<string, boolean>>(() => ({
    [nextSkillTier.id]: true,
  }));

  useEffect(() => {
    setExpandedTiers((prev) =>
      Object.keys(prev).length === 0 ? { [nextSkillTier.id]: true } : prev
    );
  }, [nextSkillTier.id]);

  const toggleTier = (tierId: string) => {
    setExpandedTiers((prev) => ({ ...prev, [tierId]: !prev[tierId] }));
  };

  const allExpanded = ROADMAP.every((t) => Boolean(expandedTiers[t.id]));
  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedTiers({ [nextSkillTier.id]: true });
    } else {
      const next: Record<string, boolean> = {};
      for (const t of ROADMAP) next[t.id] = true;
      setExpandedTiers(next);
    }
  };

  const getTierMastered = (tier: TierDefinition) =>
    tier.skills.filter((s) => getSkillProgress(s.id).smartScore >= 80).length;

  return (
    <div className="overview-page">
      {/* Level 1 — Unmistakable Editorial Hero (Zero Heavy KPI Wall) */}
      <section className="overview-hero" aria-label="Up next">
        <div className="overview-meta-bar">
          <span className="overview-eyebrow">
            {progressState.totalAnswered > 0 ? 'Continue' : 'Up Next'} · Chapter{' '}
            {nextSkillTier.index + 1} · Lesson {nextSkillNumber} of {totalSkills}
          </span>

          <div className="overview-inline-stats tabular">
            <span>
              {masteredCount} of {totalSkills} mastered
            </span>
            {progressState.dailyStreak > 0 && (
              <>
                <span className="overview-stat-dot" aria-hidden="true">·</span>
                <span>{progressState.dailyStreak}d streak</span>
              </>
            )}
            {reviewQueueCount > 0 && (
              <>
                <span className="overview-stat-dot" aria-hidden="true">·</span>
                <button
                  type="button"
                  className="overview-inline-link"
                  onClick={onOpenJournal}
                >
                  {reviewQueueCount} due for review
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overview-hero-grid">
          <div className="overview-hero-copy">
            <h1 className="overview-hero-title">
              <MathText text={nextSkill.title} />
            </h1>
            <p className="overview-hero-desc">
              <MathText text={nextSkill.shortDesc} />
            </p>

            <div className="overview-hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onSelectSkill(nextSkill.id)}
              >
                {progressState.totalAnswered > 0 ? 'Continue lesson' : 'Begin lesson'}
                <ArrowRight size={15} strokeWidth={1.9} />
              </button>

              {!progressState.placementCompleted ? (
                <button
                  type="button"
                  className="overview-quiet-action"
                  onClick={onOpenPlacement}
                >
                  Find your starting point
                </button>
              ) : (
                <button
                  type="button"
                  className="overview-quiet-action"
                  onClick={() => onOpenLab(nextSkillTier.labId)}
                >
                  Open {nextSkillTier.labTitle}
                </button>
              )}
            </div>
          </div>

          <div className="overview-hero-visual">
            <ConceptShaderIllustration tierId={nextSkillTier.id} variant="card" />
          </div>
        </div>
      </section>

      {/* Level 2 — Calm, Scannable Curriculum List */}
      <section className="overview-curriculum" aria-label="Curriculum Chapters">
        <div className="overview-section-head">
          <div className="overview-section-title-group">
            <h2 className="overview-section-title">Curriculum</h2>
            <span className="overview-section-sub tabular">
              {ROADMAP.length} chapters · {totalSkills} lessons
            </span>
          </div>
          <button
            type="button"
            className="overview-expand-btn"
            onClick={toggleExpandAll}
          >
            {allExpanded ? 'Collapse' : 'Expand all'}
          </button>
        </div>

        <div className="overview-chapter-list">
          {ROADMAP.map((tier) => {
            const doneCount = getTierMastered(tier);
            const isExpanded = Boolean(expandedTiers[tier.id]);
            const isCurrent = tier.id === nextSkillTier.id;

            return (
              <div
                key={tier.id}
                className={`overview-chapter ${isExpanded ? 'expanded' : ''} ${isCurrent ? 'is-current' : ''}`}
              >
                <button
                  type="button"
                  className="overview-chapter-trigger"
                  aria-expanded={isExpanded}
                  onClick={() => toggleTier(tier.id)}
                >
                  <span className="overview-chapter-num tabular">
                    {String(tier.index + 1).padStart(2, '0')}
                  </span>

                  <ChapterIcon tierId={tier.id} size="sm" />

                  <div className="overview-chapter-text">
                    <span className="overview-chapter-name">
                      <MathText text={tier.title} />
                    </span>
                    <span className="overview-chapter-tagline">
                      <MathText text={tier.tagline} />
                    </span>
                  </div>

                  <span className="overview-chapter-count tabular">
                    {doneCount}/{tier.skills.length}
                  </span>

                  <ChevronRight
                    size={15}
                    strokeWidth={1.75}
                    className={`overview-chapter-chevron ${isExpanded ? 'open' : ''}`}
                  />
                </button>

                {isExpanded && (
                  <div className="overview-chapter-body">
                    <div className="overview-lesson-list">
                      {tier.skills.map((skill) => {
                        const sp = getSkillProgress(skill.id);
                        const isNext = skill.id === nextSkill.id;
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            className={`overview-lesson-row ${isNext ? 'is-next' : ''}`}
                            onClick={() => onSelectSkill(skill.id)}
                          >
                            <SkillStatusIcon smartScore={sp.smartScore} />
                            <span className="overview-lesson-title">
                              <MathText text={skill.title} />
                            </span>
                            <span className="overview-lesson-meta">
                              {isNext && sp.smartScore === 0 && (
                                <span className="overview-next-pill">Up next</span>
                              )}
                              {sp.smartScore > 0 && (
                                <span
                                  className={`overview-lesson-score tabular ${sp.smartScore >= 80 ? 'mastered' : ''}`}
                                >
                                  {sp.smartScore}%
                                </span>
                              )}
                              <ChevronRight
                                size={13}
                                strokeWidth={1.75}
                                className="overview-lesson-caret"
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="overview-chapter-lab-row">
                      <button
                        type="button"
                        className="overview-lab-link"
                        onClick={() => onOpenLab(tier.labId)}
                      >
                        <FlaskConical size={13} strokeWidth={1.65} />
                        <span>Open {tier.labTitle}</span>
                        <ArrowRight size={12} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
