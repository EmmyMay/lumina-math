import { ArrowRight } from 'lucide-react';
import type { LabId } from '../types/math';
import { ROADMAP } from '../curriculum/roadmap';
import { MathLabRenderer } from '../labs/LabRegistry';
import { ChapterIcon } from './ChapterIcon';
import { MathText } from './MathText';

interface SandboxGalleryViewProps {
  activeLabId: LabId;
  onSelectLab: (labId: LabId) => void;
  onJumpToTierSkill: (skillId: string) => void;
}

export function SandboxGalleryView({
  activeLabId,
  onSelectLab,
  onJumpToTierSkill,
}: SandboxGalleryViewProps) {
  const activeTier =
    ROADMAP.find((t) => t.labId === activeLabId) ?? ROADMAP[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className="type-large-title">Interactive Labs</h1>
          <p
            className="type-subheadline"
            style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}
          >
            Drag, zoom, and explore the geometry directly—no quizzes or scores.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => onJumpToTierSkill(activeTier.skills[0].id)}
        >
          Open Chapter {activeTier.index + 1} lesson <ArrowRight size={15} strokeWidth={2} />
        </button>
      </div>

      <div
        className="preset-strip"
        role="tablist"
        aria-label="Choose math laboratory"
        style={{ marginTop: 0 }}
      >
        {ROADMAP.map((tier) => (
          <button
            key={tier.labId}
            type="button"
            role="tab"
            aria-selected={tier.labId === activeLabId}
            className={`lab-tab ${tier.labId === activeLabId ? 'active' : ''}`}
            onClick={() => onSelectLab(tier.labId)}
          >
            <ChapterIcon tierId={tier.id} size="sm" />
            <span>{tier.labTitle}</span>
          </button>
        ))}
      </div>

      <section className="surface-card shader-wrapper">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '4px 6px 14px',
          }}
        >
          <ChapterIcon tierId={activeTier.id} size="md" />
          <div>
            <h2 className="type-title-3">{activeTier.labTitle}</h2>
            <p
              className="type-footnote"
              style={{ margin: '2px 0 0', color: 'var(--text-secondary)' }}
            >
              <MathText text={activeTier.tagline} />
            </p>
          </div>
        </div>

        <MathLabRenderer labId={activeLabId} />
      </section>
    </div>
  );
}
