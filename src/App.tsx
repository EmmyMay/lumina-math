import { useMemo, useState } from 'react';
import {
  BookOpen,
  Flame,
  Flask,
  GearSix,
  Notebook,
} from '@phosphor-icons/react';
import type { LabId } from './types/math';
import { ALL_SKILLS, getSkillById, getTierById } from './curriculum/roadmap';
import { useProgressStore } from './store/useProgressStore';
import { RoadmapView } from './components/RoadmapView';
import { LessonStudio } from './components/LessonStudio';
import { SandboxGalleryView } from './components/SandboxGalleryView';
import { JournalView } from './components/JournalView';
import { PlacementDialog } from './components/PlacementDialog';
import { SettingsDialog } from './components/SettingsDialog';

type ViewMode = 'roadmap' | 'lesson' | 'labs' | 'journal';

export default function App() {
  const {
    state,
    getSkillProgress,
    recordAnswer,
    toggleChallenge,
    setAhaNote,
    resolveMistake,
    deleteMistake,
    completePlacement,
    exportJson,
    importJson,
    resetProgress,
    dueReviewSkillIds,
  } = useProgressStore();

  const [view, setView] = useState<ViewMode>('roadmap');
  const [activeSkillId, setActiveSkillId] = useState<string>(ALL_SKILLS[0].id);
  const [lessonDir, setLessonDir] = useState<'enter' | 'next' | 'prev'>('enter');
  const [activeLabId, setActiveLabId] = useState<LabId>('number-sense');
  const [placementOpen, setPlacementOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const runViewTransition = (transitionType: string, update: () => void) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    if (!prefersReduced && typeof doc.startViewTransition === 'function') {
      document.documentElement.dataset.transition = transitionType;
      const vt = doc.startViewTransition(update);
      vt.finished.finally(() => {
        delete document.documentElement.dataset.transition;
      });
    } else {
      update();
    }
  };

  const openSkill = (skillId: string) => {
    const currIdx = ALL_SKILLS.findIndex((s) => s.id === activeSkillId);
    const nextIdx = ALL_SKILLS.findIndex((s) => s.id === skillId);
    const dir: 'enter' | 'next' | 'prev' =
      view === 'lesson'
        ? nextIdx >= currIdx
          ? 'next'
          : 'prev'
        : 'enter';

    runViewTransition(`lesson-${dir}`, () => {
      setLessonDir(dir);
      setActiveSkillId(skillId);
      setView('lesson');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLab = (labId: LabId) => {
    setActiveLabId(labId);
    setView('labs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSkill = useMemo(
    () => getSkillById(activeSkillId) ?? ALL_SKILLS[0],
    [activeSkillId]
  );
  const activeTier = useMemo(
    () => getTierById(activeSkill.tierId),
    [activeSkill.tierId]
  );

  const skillIdx = ALL_SKILLS.findIndex((s) => s.id === activeSkill.id);
  const prevSkill = skillIdx > 0 ? ALL_SKILLS[skillIdx - 1] : null;
  const nextSkill =
    skillIdx >= 0 && skillIdx < ALL_SKILLS.length - 1
      ? ALL_SKILLS[skillIdx + 1]
      : null;

  const journalBadgeCount =
    dueReviewSkillIds.length + state.mistakes.filter((m) => !m.resolved).length;

  const navIndex = view === 'labs' ? 1 : view === 'journal' ? 2 : 0;

  const mainClass =
    view === 'labs'
      ? 'main-content wide'
      : view === 'lesson'
        ? 'main-content lesson-shell'
        : 'main-content';

  return (
    <div className="app-shell">
      <header className="top-bar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => setView('roadmap')}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <line
                x1="3"
                y1="12"
                x2="21"
                y2="12"
                stroke="#ffffff"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />
              <path
                d="M3 12c2.2-6 4.8-6 7 0s4.8 6 7 0c.7-2 1.4-3.2 2-3.8"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-title">Lumina Math</span>
        </button>

        <nav className="top-nav" aria-label="Primary navigation">
          <span
            className="top-nav-thumb"
            aria-hidden="true"
            style={{ transform: `translateX(${navIndex * 100}%)` }}
          />
          <button
            type="button"
            className={`nav-pill ${view === 'roadmap' || view === 'lesson' ? 'active' : ''}`}
            onClick={() => setView('roadmap')}
          >
            <BookOpen size={16} weight={view === 'roadmap' || view === 'lesson' ? 'fill' : 'duotone'} /> Learn
          </button>
          <button
            type="button"
            className={`nav-pill ${view === 'labs' ? 'active' : ''}`}
            onClick={() => setView('labs')}
          >
            <Flask size={16} weight={view === 'labs' ? 'fill' : 'duotone'} /> Labs
          </button>
          <button
            type="button"
            className={`nav-pill ${view === 'journal' ? 'active' : ''}`}
            onClick={() => setView('journal')}
          >
            <Notebook size={16} weight={view === 'journal' ? 'fill' : 'duotone'} /> Journal
            {journalBadgeCount > 0 && (
              <span className="nav-badge">{journalBadgeCount}</span>
            )}
          </button>
        </nav>

        <div className="top-actions">
          {state.dailyStreak > 0 && (
            <span className="streak-readout" title="Daily learning streak">
              <Flame size={15} weight="fill" color="var(--accent-orange)" />
              {state.dailyStreak}d
            </span>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            <GearSix size={18} weight="duotone" />
          </button>
        </div>
      </header>

      <main className={mainClass}>
        <div
          key={view === 'lesson' ? `lesson-${activeSkill.id}` : view}
          className={
            view === 'lesson'
              ? `view-stage view-stage--lesson-${lessonDir} lesson-vt-root`
              : 'view-stage'
          }
        >
          {view === 'roadmap' && (
            <RoadmapView
              progressState={state}
              getSkillProgress={getSkillProgress}
              dueReviewCount={dueReviewSkillIds.length}
              onSelectSkill={openSkill}
              onOpenLab={openLab}
              onOpenPlacement={() => setPlacementOpen(true)}
              onOpenJournal={() => setView('journal')}
            />
          )}

          {view === 'lesson' && activeTier && (
            <LessonStudio
              tier={activeTier}
              skill={activeSkill}
              progress={getSkillProgress(activeSkill.id)}
              prevSkill={prevSkill}
              nextSkill={nextSkill}
              onBack={() => setView('roadmap')}
              onSelectSkill={openSkill}
              onRecordAnswer={recordAnswer}
              onToggleChallenge={toggleChallenge}
              onSaveAhaNote={setAhaNote}
            />
          )}

          {view === 'labs' && (
            <SandboxGalleryView
              activeLabId={activeLabId}
              onSelectLab={setActiveLabId}
              onJumpToTierSkill={openSkill}
            />
          )}

          {view === 'journal' && (
            <JournalView
              skillsProgress={state.skills}
              mistakes={state.mistakes}
              dueReviewSkillIds={dueReviewSkillIds}
              onOpenSkill={openSkill}
              onResolveMistake={resolveMistake}
              onDeleteMistake={deleteMistake}
            />
          )}
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'roadmap' || view === 'lesson' ? 'active' : ''}`}
          onClick={() => setView('roadmap')}
        >
          <BookOpen size={20} weight={view === 'roadmap' || view === 'lesson' ? 'fill' : 'duotone'} />
          <span>Learn</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'labs' ? 'active' : ''}`}
          onClick={() => setView('labs')}
        >
          <Flask size={20} weight={view === 'labs' ? 'fill' : 'duotone'} />
          <span>Labs</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'journal' ? 'active' : ''}`}
          onClick={() => setView('journal')}
        >
          <Notebook size={20} weight={view === 'journal' ? 'fill' : 'duotone'} />
          <span>Journal</span>
        </button>
      </nav>

      <PlacementDialog
        open={placementOpen}
        onClose={() => setPlacementOpen(false)}
        onComplete={(tierId, masteredIds) => {
          completePlacement(tierId, masteredIds);
          setView('roadmap');
        }}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onExportJson={exportJson}
        onImportJson={importJson}
        onResetProgress={resetProgress}
      />
    </div>
  );
}
