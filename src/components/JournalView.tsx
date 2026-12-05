import {
  Check,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import type { MistakeEntry, SkillProgress } from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';
import { SkillStatusIcon } from './SkillStatusIcon';
import { MathFormula, MathText } from './MathText';

interface JournalViewProps {
  skillsProgress: Record<string, SkillProgress>;
  mistakes: MistakeEntry[];
  dueReviewSkillIds: string[];
  onOpenSkill: (skillId: string) => void;
  onResolveMistake: (id: string) => void;
  onDeleteMistake: (id: string) => void;
}

export function JournalView({
  skillsProgress,
  mistakes,
  dueReviewSkillIds,
  onOpenSkill,
  onResolveMistake,
  onDeleteMistake,
}: JournalViewProps) {
  const notesList = ALL_SKILLS.map((s) => ({
    skill: s,
    note: skillsProgress[s.id]?.ahaNote?.trim() ?? '',
  })).filter((item) => item.note.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <header>
        <h1 className="type-large-title">Journal</h1>
        <p
          className="type-subheadline"
          style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}
        >
          Scheduled refreshers, past mistakes to revisit, and your own notes.
        </p>
      </header>

      {/* Due for Review — Inset Grouped List */}
      <section aria-label="Due for review">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '0 4px',
            marginBottom: '10px',
          }}
        >
          <h2 className="type-title-3">Due for Review</h2>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {dueReviewSkillIds.length} due
          </span>
        </div>

        <div className="chapter-panel">
          {dueReviewSkillIds.length === 0 ? (
            <p
              className="type-subheadline"
              style={{ margin: 0, padding: '16px 18px', color: 'var(--text-secondary)' }}
            >
              Nothing overdue right now. Skills you practice past 60% automatically surface here for quick spaced refreshers.
            </p>
          ) : (
            <div className="inset-list">
              {dueReviewSkillIds.map((sid) => {
                const skill = getSkillById(sid);
                if (!skill) return null;
                const prog = skillsProgress[sid];
                return (
                  <button
                    key={sid}
                    type="button"
                    className="skill-row"
                    onClick={() => onOpenSkill(sid)}
                  >
                    <SkillStatusIcon smartScore={prog?.smartScore ?? 0} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="skill-row-title">
                        <MathText text={skill.title} />
                      </span>
                      <span className="skill-row-desc">
                        SmartScore {prog?.smartScore ?? 0}% · Ready for a quick refresher
                      </span>
                    </div>
                    <ChevronRight size={15} strokeWidth={1.75} color="var(--text-tertiary)" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Mistake Notebook — Inset Grouped List */}
      <section aria-label="Mistake notebook">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '0 4px',
            marginBottom: '10px',
          }}
        >
          <h2 className="type-title-3">Mistake Notebook</h2>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {mistakes.filter((m) => !m.resolved).length} active
          </span>
        </div>

        <div className="chapter-panel">
          {mistakes.length === 0 ? (
            <p
              className="type-subheadline"
              style={{ margin: 0, padding: '16px 18px', color: 'var(--text-secondary)' }}
            >
              No mistakes logged yet. Any practice problem you miss is saved here with its walkthrough so you can turn confusion into clarity.
            </p>
          ) : (
            <div className="inset-list">
              {mistakes.map((m, idx) => {
                const skill = getSkillById(m.skillId);
                return (
                  <article
                    key={m.id}
                    style={{
                      padding: '16px 18px',
                      borderTop: idx > 0 ? '1px solid var(--separator)' : 'none',
                      opacity: m.resolved ? 0.6 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '8px',
                      }}
                    >
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => onOpenSkill(m.skillId)}
                      >
                        {skill ? <MathText text={skill.title} /> : m.skillId}
                        <ChevronRight size={14} strokeWidth={1.85} />
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{
                            height: '28px',
                            padding: '0 10px',
                            fontSize: '12.5px',
                            ...(m.resolved
                              ? {
                                  background: 'var(--accent-green-soft)',
                                  color: 'var(--accent-green)',
                                }
                              : {}),
                          }}
                          onClick={() => onResolveMistake(m.id)}
                        >
                          <Check size={13} strokeWidth={2.2} />
                          {m.resolved ? 'Clicked' : 'Mark clicked'}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Delete entry"
                          onClick={() => onDeleteMistake(m.id)}
                        >
                          <Trash2 size={14} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    <p style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 500 }}>
                      <MathText text={m.prompt} />
                    </p>
                    {m.promptLatex && (
                      <div className="question-latex" style={{ marginBottom: '10px' }}>
                        <MathFormula latex={m.promptLatex} display />
                      </div>
                    )}

                    <div
                      className="type-footnote"
                      style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', color: 'var(--text-secondary)' }}
                    >
                      <span>
                        Your try: <code>{m.userAnswer}</code>
                      </span>
                      <span style={{ color: 'var(--accent-green)' }}>
                        Target: <code>{m.correctAnswer}</code>
                      </span>
                    </div>

                    <ol className="walkthrough-list">
                      {m.walkthroughSteps.map((step, i) => (
                        <li key={i}>
                          <MathText text={step} />
                        </li>
                      ))}
                    </ol>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Personal Notes — Inset Grouped List */}
      <section aria-label="Personal notes">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '0 4px',
            marginBottom: '10px',
          }}
        >
          <h2 className="type-title-3">Your Notes</h2>
          <span className="type-footnote tabular" style={{ color: 'var(--text-tertiary)' }}>
            {notesList.length}
          </span>
        </div>

        <div className="chapter-panel">
          {notesList.length === 0 ? (
            <p
              className="type-subheadline"
              style={{ margin: 0, padding: '16px 18px', color: 'var(--text-secondary)' }}
            >
              Reflections you write in Step 4 of any lesson gather here into your personal math handbook.
            </p>
          ) : (
            <div className="inset-list">
              {notesList.map(({ skill, note }, idx) => (
                <div
                  key={skill.id}
                  style={{
                    padding: '14px 18px',
                    borderTop: idx > 0 ? '1px solid var(--separator)' : 'none',
                  }}
                >
                  <button
                    type="button"
                    className="btn-link"
                    style={{ marginBottom: '4px' }}
                    onClick={() => onOpenSkill(skill.id)}
                  >
                    <MathText text={skill.title} />
                    <ChevronRight size={14} strokeWidth={1.85} />
                  </button>
                  <p
                    style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      fontSize: '15px',
                      lineHeight: 1.55,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {note}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
