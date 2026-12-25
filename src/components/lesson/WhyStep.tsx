import { ArrowRight } from 'lucide-react';
import { ROADMAP } from '../../curriculum/roadmap';
import type { SkillDefinition, TierDefinition } from '../../types/math';
import type { LessonStep } from '../../utils/router';
import { ConceptShaderIllustration } from '../ConceptShaderIllustration';
import { MathText } from '../MathText';

export interface WhyStepProps {
  tier: TierDefinition;
  skill: SkillDefinition;
  nextSkill: SkillDefinition | null;
  stepDir: 'next' | 'prev';
  onGoToStep: (step: LessonStep) => void;
}

export function WhyStep({
  tier,
  skill,
  nextSkill,
  stepDir,
  onGoToStep,
}: WhyStepProps) {
  const nextChapter = ROADMAP[tier.index + 1] ?? null;

  return (
    <div
      id="lesson-panel-why"
      role="tabpanel"
      aria-labelledby="lesson-tab-why"
      className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
    >
      <article className="surface-card beat-card">
        <ConceptShaderIllustration tierId={tier.id} beat={0} variant="banner" />

        <div>
          <span
            className="type-footnote"
            style={{ color: 'var(--text-tertiary)', display: 'block', marginBottom: '6px' }}
          >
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
            onClick={() => onGoToStep('explore')}
          >
            Jump straight to visual lab
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={() => onGoToStep('intuition')}
          >
            Build the intuition <ArrowRight size={15} strokeWidth={1.85} />
          </button>
        </div>
      </article>
    </div>
  );
}
