import {
  ArrowRight,
  CaretRight,
  CheckCircle,
  ClockCountdown,
  Compass,
  Flame,
  Flask,
  Target,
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
  const unresolvedMistakes = progressState.mistakes.filter((m) => !m.resolved).length;

  const recommendedTier =
    ROADMAP.find((t) => t.id === progressState.recommendedTierId) ?? ROADMAP[0];
  const nextSkill =
    recommendedTier.skills.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS.find((s) => getSkillProgress(s.id).smartScore < 80) ??
    ALL_SKILLS[0];

  const nextSkillNumber = ALL_SKILLS.findIndex((s) => s.id === nextSkill.id) + 1;
  const nextSkillTier =
    ROADMAP.find((t) => t.id === nextSkill.tierId) ?? ROADMAP[0];

  const getTierMastered = (tier: TierDefinition) =>
    tier.skills.filter((s) => getSkillProgress(s.id).smartScore >= 80).length;

  return (
    <div className="desktop-dashboard">
      {/* Compact macOS Desktop Telemetry Strip */}
      <section className="kpi-strip" aria-label="Learning statistics">
        <div className="kpi-tile">
          <span className="kpi-icon kpi-icon--green">
            <CheckCircle size={15} weight="duotone" />
          </span>
          <div className="kpi-meta">
            <span className="kpi-value tabular">{masteredCount} / {totalSkills}</span>
            <span className="kpi-label">Skills Mastered</span>
          </div>
        </div>

        <div className="kpi-tile">
          <span className="kpi-icon kpi-icon--orange">
            <Flame size={15} weight="fill" />
          </span>
          <div className="kpi-meta">
            <span className="kpi-value tabular">{progressState.dailyStreak}d</span>
            <span className="kpi-label">Daily Streak</span>
          </div>
        </div>

        <div className="kpi-tile">
          <span className="kpi-icon kpi-icon--blue">
            <Target size={15} weight="duotone" />
          </span>
          <div className="kpi-meta">
            <span className="kpi-value tabular">{progressState.totalAnswered}</span>
            <span className="kpi-label">Problems Solved</span>
          </div>
        </div>

        <button
          type="button"
          className="kpi-tile kpi-tile--interactive"
          onClick={onOpenJournal}
        >
          <span className="kpi-icon kpi-icon--purple">
            <ClockCountdown size={15} weight="duotone" />
          </span>
          <div className="kpi-meta">
            <span className="kpi-value tabular">{dueReviewCount + unresolvedMistakes}</span>
            <span className="kpi-label">Due for Review</span>
          </div>
          <CaretRight size={14} weight="bold" className="kpi-caret" />
        </button>
      </section>

      {/* Up Next Focus Banner with Living Shader Preview */}
      <section className="surface-card focus-card" aria-label="Up next">
        <div className="focus-header-row">
          <div className="focus-eyebrow">
            <ChapterIcon tierId={nextSkillTier.id} size="sm" />
            <span>
              Chapter {nextSkillTier.index + 1} · Lesson {nextSkillNumber} of {totalSkills}
            </span>
          </div>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {Math.round((masteredCount / Math.max(1, totalSkills)) * 100)}% complete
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
                lineHeight: 1.54,
                color: 'var(--text-secondary)',
              }}
            >
              <MathText text={nextSkill.shortDesc} />
            </p>

            <div className="focus-cta-row">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onSelectSkill(nextSkill.id)}
              >
                {progressState.totalAnswered > 0 ? 'Continue lesson' : 'Begin lesson'}
                <ArrowRight size={16} weight="bold" />
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => onOpenLab(nextSkillTier.labId)}
              >
                <Flask size={15} weight="duotone" />
                Open {nextSkillTier.labTitle}
              </button>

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

      {/* Desktop Multi-Column Chapter Grid — Uses Full Desktop Width Intelligently */}
      <section aria-label="Curriculum Chapters">
        <div className="section-head-row">
          <div>
            <h2 className="type-title-2" style={{ margin: 0 }}>Curriculum</h2>
            <p className="type-footnote" style={{ margin: '3px 0 0', color: 'var(--text-secondary)' }}>
              Zero-to-Hero path across {ROADMAP.length} chapters and {totalSkills} interactive lessons
            </p>
          </div>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {masteredCount} of {totalSkills} mastered
          </span>
        </div>

        <div className="chapter-bento-grid">
          {ROADMAP.map((tier) => {
            const doneCount = getTierMastered(tier);
            const pct = Math.round(
              tier.skills.reduce(
                (acc, s) => acc + getSkillProgress(s.id).smartScore,
                0
              ) / Math.max(1, tier.skills.length)
            );
            const isCurrent = tier.id === nextSkillTier.id;

            return (
              <article
                key={tier.id}
                className={`chapter-bento-card ${isCurrent ? 'is-current' : ''}`}
              >
                <div className="chapter-bento-head">
                  <ChapterIcon tierId={tier.id} size="md" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="chapter-bento-title-row">
                      <span className="chapter-bento-num">Ch. {tier.index + 1}</span>
                      <span className="chapter-bento-count tabular">
                        {doneCount}/{tier.skills.length}
                      </span>
                    </div>
                    <h3 className="chapter-bento-title">
                      <MathText text={tier.title} />
                    </h3>
                    <p className="chapter-bento-tagline">
                      <MathText text={tier.tagline} />
                    </p>
                  </div>
                </div>

                {/* Subtle hairline chapter mastery bar */}
                <div className="chapter-bento-progress">
                  <div
                    className="chapter-bento-progress-fill"
                    style={{
                      width: `${Math.max(pct, 0)}%`,
                      background: `var(--${tier.id}-color)`,
                    }}
                  />
                </div>

                {/* Direct clickable lessons — no hidden accordion walls */}
                <div className="chapter-bento-skills">
                  {tier.skills.map((skill) => {
                    const sp = getSkillProgress(skill.id);
                    const isNext = skill.id === nextSkill.id;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        className={`bento-skill-row ${isNext ? 'is-next' : ''}`}
                        onClick={() => onSelectSkill(skill.id)}
                      >
                        <SkillStatusIcon smartScore={sp.smartScore} />
                        <span className="bento-skill-title">
                          <MathText text={skill.title} />
                        </span>
                        <span className="bento-skill-right">
                          {sp.smartScore > 0 && (
                            <span
                              className={`bento-skill-score tabular ${sp.smartScore >= 80 ? 'mastered' : ''}`}
                            >
                              {sp.smartScore}%
                            </span>
                          )}
                          <CaretRight size={12} weight="bold" className="bento-skill-caret" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="chapter-bento-footer">
                  <button
                    type="button"
                    className="bento-lab-btn"
                    onClick={() => onOpenLab(tier.labId)}
                  >
                    <Flask size={13} weight="duotone" />
                    <span>{tier.labTitle}</span>
                    <CaretRight size={11} weight="bold" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
