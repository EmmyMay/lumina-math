import { ArrowRight } from 'lucide-react';
import type { SkillDefinition, SkillProgress } from '../../types/math';
import { MathText } from '../MathText';

export interface ReflectStepProps {
  skill: SkillDefinition;
  progress: SkillProgress;
  nextSkill: SkillDefinition | null;
  stepDir: 'next' | 'prev';
  onSaveAhaNote: (skillId: string, note: string) => void;
  onBack: () => void;
  onSelectSkill: (skillId: string) => void;
}

export function ReflectStep({
  skill,
  progress,
  nextSkill,
  stepDir,
  onSaveAhaNote,
  onBack,
  onSelectSkill,
}: ReflectStepProps) {
  return (
    <div
      id="lesson-panel-reflect"
      role="tabpanel"
      aria-labelledby="lesson-tab-reflect"
      className={`lesson-rail ${stepDir === 'next' ? 'step-stage-next' : 'step-stage-prev'}`}
    >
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
  );
}
