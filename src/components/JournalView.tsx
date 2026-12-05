import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Flame,
  Play,
  Trash2,
} from 'lucide-react';
import type { MistakeEntry, SkillProgress } from '../types/math';
import { ALL_SKILLS, getSkillById, ROADMAP } from '../curriculum/roadmap';
import type { DesktopStudyDay } from '../utils/tutorClient';
import { SkillStatusIcon } from './SkillStatusIcon';
import { MathFormula, MathText } from './MathText';

interface JournalViewProps {
  skillsProgress: Record<string, SkillProgress>;
  mistakes: MistakeEntry[];
  dueReviewSkillIds: string[];
  dailyStreak: number;
  totalMinutes: number;
  totalAnswered: number;
  onOpenSkill: (skillId: string) => void;
  onResolveMistake: (id: string) => void;
  onDeleteMistake: (id: string) => void;
  onStartDailyReview: () => void;
}

function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function JournalView({
  skillsProgress,
  mistakes,
  dueReviewSkillIds,
  dailyStreak,
  totalMinutes,
  totalAnswered,
  onOpenSkill,
  onResolveMistake,
  onDeleteMistake,
  onStartDailyReview,
}: JournalViewProps) {
  const [studyDays, setStudyDays] = useState<DesktopStudyDay[]>([]);

  useEffect(() => {
    let active = true;
    const db = window.luminaDesktop?.db;
    if (db?.listStudyDays) {
      db.listStudyDays(190)
        .then((rows) => {
          if (active) setStudyDays(rows);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [totalAnswered, totalMinutes]);

  const notesList = ALL_SKILLS.map((s) => ({
    skill: s,
    note: skillsProgress[s.id]?.ahaNote?.trim() ?? '',
  })).filter((item) => item.note.length > 0);

  // Build 12-week (84-day) study activity calendar from SQLite study_days
  const heatmapCells = useMemo(() => {
    const byKey = new Map<string, DesktopStudyDay>();
    for (const row of studyDays) {
      byKey.set(row.dateKey, row);
    }
    const today = new Date();
    const todayKey = localDateKey(today);
    // Fallback in browser preview when SQLite isn't present
    if (!byKey.has(todayKey) && (totalAnswered > 0 || totalMinutes > 0) && !window.luminaDesktop) {
      byKey.set(todayKey, {
        dateKey: todayKey,
        minutes: totalMinutes,
        answered: totalAnswered,
        correct: totalAnswered,
      });
    }

    const cells: {
      dateKey: string;
      label: string;
      answered: number;
      correct: number;
      minutes: number;
      level: 0 | 1 | 2 | 3 | 4;
    }[] = [];

    for (let offset = 181; offset >= 0; offset -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = localDateKey(d);
      const row = byKey.get(key);
      const answered = row?.answered ?? 0;
      const minutes = row?.minutes ?? 0;
      const score = answered + Math.floor(minutes / 2);
      const level: 0 | 1 | 2 | 3 | 4 =
        score === 0 ? 0 : score <= 3 ? 1 : score <= 8 ? 2 : score <= 16 ? 3 : 4;
      cells.push({
        dateKey: key,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        answered,
        correct: row?.correct ?? 0,
        minutes,
        level,
      });
    }
    return cells;
  }, [studyDays, totalAnswered, totalMinutes]);

  const accuracyPct = useMemo(() => {
    let attempts = 0;
    let correct = 0;
    for (const p of Object.values(skillsProgress)) {
      attempts += p.attempts;
      correct += p.correct;
    }
    return attempts > 0 ? Math.round((correct / attempts) * 100) : null;
  }, [skillsProgress]);

  const chapterMastery = useMemo(
    () =>
      ROADMAP.map((tier) => {
        const mastered = tier.skills.filter(
          (s) => (skillsProgress[s.id]?.smartScore ?? 0) >= 80
        ).length;
        const avgScore = Math.round(
          tier.skills.reduce((sum, s) => sum + (skillsProgress[s.id]?.smartScore ?? 0), 0) /
            tier.skills.length
        );
        return {
          id: tier.id,
          index: tier.index,
          title: tier.title,
          mastered,
          total: tier.skills.length,
          avgScore,
          firstSkillId: tier.skills[0].id,
        };
      }),
    [skillsProgress]
  );

  const activeMistakesCount = mistakes.filter((m) => !m.resolved).length;
  const activeDaysCount = heatmapCells.filter((c) => c.level > 0).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className="type-large-title">Journal</h1>
          <p
            className="type-subheadline"
            style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}
          >
            Study consistency, spaced refreshers, past mistakes, and personal notes.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={onStartDailyReview}
        >
          <Play size={14} fill="currentColor" strokeWidth={2} />
          Start 5-Min Daily Review
          {dueReviewSkillIds.length + activeMistakesCount > 0 && (
            <span className="review-cta-count tabular">
              {Math.min(6, dueReviewSkillIds.length + activeMistakesCount)}
            </span>
          )}
        </button>
      </header>

      {/* SQLite Study Consistency Heatmap & Analytics */}
      <section aria-label="Study activity analytics" className="surface-card analytics-card">
        <div className="analytics-kpi-row">
          <div className="analytics-kpi">
            <span className="analytics-kpi-label">Daily Streak</span>
            <span className="analytics-kpi-val tabular">
              <Flame size={15} color="var(--accent-orange)" fill="var(--accent-orange)" />
              {dailyStreak}d
            </span>
          </div>
          <div className="analytics-kpi">
            <span className="analytics-kpi-label">Problems Solved</span>
            <span className="analytics-kpi-val tabular">{totalAnswered}</span>
          </div>
          <div className="analytics-kpi">
            <span className="analytics-kpi-label">Accuracy</span>
            <span className="analytics-kpi-val tabular">
              {accuracyPct !== null ? `${accuracyPct}%` : '—'}
            </span>
          </div>
          <div className="analytics-kpi">
            <span className="analytics-kpi-label">Study Time</span>
            <span className="analytics-kpi-val tabular">{totalMinutes}m</span>
          </div>
        </div>

        <div className="heatmap-block">
          <div className="heatmap-head">
            <span className="type-footnote" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              26-Week Study Activity · {activeDaysCount} active day{activeDaysCount === 1 ? '' : 's'}
            </span>
            <div className="heatmap-legend" aria-hidden="true">
              <span>Less</span>
              <span className="heatmap-cell lv-0" />
              <span className="heatmap-cell lv-1" />
              <span className="heatmap-cell lv-2" />
              <span className="heatmap-cell lv-3" />
              <span className="heatmap-cell lv-4" />
              <span>More</span>
            </div>
          </div>

          <div className="heatmap-scroll">
            <div className="heatmap-grid" role="img" aria-label="26 week study activity calendar">
              {heatmapCells.map((cell) => (
                <div
                  key={cell.dateKey}
                  className={`heatmap-cell lv-${cell.level}`}
                  title={`${cell.label}: ${cell.answered} solved${cell.minutes > 0 ? `, ${cell.minutes}m studied` : ''}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="chapter-bars">
          {chapterMastery.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className="chapter-bar-row"
              onClick={() => onOpenSkill(ch.firstSkillId)}
              title={`Open Chapter ${ch.index + 1}: ${ch.title}`}
            >
              <span className="chapter-bar-name">
                Ch.{ch.index + 1} {ch.title}
              </span>
              <span className="chapter-bar-track">
                <span className="chapter-bar-fill" style={{ width: `${ch.avgScore}%` }} />
              </span>
              <span className="chapter-bar-meta tabular">
                {ch.mastered}/{ch.total}
              </span>
            </button>
          ))}
        </div>
      </section>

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
            {activeMistakesCount} active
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
