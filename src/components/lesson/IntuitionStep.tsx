import { useEffect, useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';
import type { MentalTrick, SkillDefinition, TierDefinition } from '../../types/math';
import { getMentalTricks } from '../../curriculum/mentalTricks';
import type { LessonStep } from '../../utils/router';
import { ConceptShaderIllustration } from '../ConceptShaderIllustration';
import { InteractiveExplainer } from '../InteractiveExplainer';
import { MathFormula, MathText } from '../MathText';

export interface IntuitionStepProps {
  tier: TierDefinition;
  skill: SkillDefinition;
  stepDir: 'next' | 'prev';
  onGoToStep: (step: LessonStep) => void;
}

export function IntuitionStep({
  tier,
  skill,
  stepDir,
  onGoToStep,
}: IntuitionStepProps) {
  const [beatIndex, setBeatIndex] = useState(0);
  const [beatDir, setBeatDir] = useState<'next' | 'prev'>('next');
  const [showAllBeats, setShowAllBeats] = useState(false);

  useEffect(() => {
    setBeatIndex(0);
    setShowAllBeats(false);
  }, [skill.id]);

  const goToBeat = (nextIdx: number) => {
    setBeatDir(nextIdx >= beatIndex ? 'next' : 'prev');
    setBeatIndex(nextIdx);
  };

  const mentalTricks = getMentalTricks(skill.id);

  const beats: {
    label: string;
    heading: string;
    body: string;
    latex?: string;
    trap?: string;
    tricks?: MentalTrick[];
  }[] = [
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

  if (mentalTricks.length > 0) {
    beats.push({
      label: 'Mental shortcuts',
      heading: 'Fast mental math tricks',
      body: 'Keep these shortcuts in your pocket whenever you calculate or sanity-check answers in your head.',
      tricks: mentalTricks,
    });
  }

  const activeBeat = beats[beatIndex] ?? beats[0];

  return (
    <div
      id="lesson-panel-intuition"
      role="tabpanel"
      aria-labelledby="lesson-tab-intuition"
      className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
    >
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

            {activeBeat.tricks && activeBeat.tricks.length > 0 && (
              <div className="mental-tricks-list">
                {activeBeat.tricks.map((trick) => (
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
                  onClick={() => onGoToStep('explore')}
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
              {b.tricks && b.tricks.length > 0 && (
                <div className="mental-tricks-list">
                  {b.tricks.map((trick) => (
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
              )}
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => onGoToStep('explore')}
            >
              Explore visually <ArrowRight size={15} strokeWidth={1.85} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
