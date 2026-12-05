import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Flame,
  Flask,
  GearSix,
  Notebook,
  SidebarSimple,
} from '@phosphor-icons/react';
import type { LabId } from './types/math';
import { ALL_SKILLS, getSkillById, getTierById } from './curriculum/roadmap';
import { useProgressStore } from './store/useProgressStore';
import { buildPath, parseRoute, type AppRoute, type LessonStep } from './utils/router';
import { RoadmapView } from './components/RoadmapView';
import { LessonStudio } from './components/LessonStudio';
import { SandboxGalleryView } from './components/SandboxGalleryView';
import { JournalView } from './components/JournalView';
import { PlacementDialog } from './components/PlacementDialog';
import { ScreenPointerOverlay } from './components/ScreenPointerOverlay';
import { SettingsDialog } from './components/SettingsDialog';
import { TutorAgent } from './components/TutorAgent';
import { isElectronDesktop } from './utils/tutorClient';
import type {
  ActivePracticeSnapshot,
  PinnedContext,
  ScreenSnapshot,
  TutorHighlightSpec,
} from './utils/tutorProtocol';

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

  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname)
  );
  const [lessonDir, setLessonDir] = useState<'enter' | 'next' | 'prev'>('enter');
  const [placementOpen, setPlacementOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' && (isElectronDesktop() || window.innerWidth >= 1240)
  );
  const [tutorExpanded, setTutorExpanded] = useState(false);
  const [pointMode, setPointMode] = useState(false);
  const [pinnedContext, setPinnedContext] = useState<PinnedContext | null>(null);
  const [tutorPendingPrompt, setTutorPendingPrompt] = useState<string | null>(null);
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'incorrect' | null>(null);
  const practiceSnapRef = useRef<ActivePracticeSnapshot | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  const handlePracticeContextChange = useCallback((snap: ActivePracticeSnapshot | null) => {
    practiceSnapRef.current = snap;
    const nextStatus = snap ? snap.result : null;
    setPracticeStatus((prev) => (prev === nextStatus ? prev : nextStatus));
  }, []);

  const getLivePractice = useCallback(() => practiceSnapRef.current, []);
  const handleToggleTutorExpand = useCallback(() => setTutorExpanded((v) => !v), []);
  const handleTogglePointMode = useCallback(() => setPointMode((v) => !v), []);
  const handleExitPointMode = useCallback(() => setPointMode(false), []);
  const handleClearPinned = useCallback(() => setPinnedContext(null), []);
  const handleConsumePendingPrompt = useCallback(() => setTutorPendingPrompt(null), []);

  const askTutorWithPrompt = useCallback((prompt: string) => {
    setTutorPendingPrompt(prompt);
    setTutorOpen(true);
  }, []);

  const handlePinTarget = useCallback((target: PinnedContext, autoAskPrompt?: string) => {
    setPinnedContext(target);
    setTutorOpen(true);
    if (autoAskPrompt) {
      setTutorPendingPrompt(autoAskPrompt);
    }
  }, []);

  const handleHighlightOnScreen = useCallback((spec: TutorHighlightSpec) => {
    const selectorMap: Record<TutorHighlightSpec['target'], string> = {
      formula: '.formula-banner, .question-latex',
      visual: '.q-visual-card, .explainer-box',
      practice: '.question-area, .practice-card',
      lab: '.three-stage, .shader-stage, .arith-stage',
      why: '.why-grid, .beat-prose',
      intuition: '.beat-card, .explainer-box',
    };
    const el = document.querySelector(selectorMap[spec.target]) as HTMLElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('agent-spotlight');
    void el.offsetWidth;
    el.classList.add('agent-spotlight');
    window.setTimeout(() => {
      el.classList.remove('agent-spotlight');
    }, 2600);
  }, []);

  const routeRef = useRef(route);
  routeRef.current = route;

  const scrollMainToTop = useCallback(() => {
    const scroller = mainScrollRef.current;
    if (scroller && scroller.scrollTop > 0) {
      scroller.scrollTop = 0;
    }
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const navigate = useCallback(
    (next: AppRoute, options?: { replace?: boolean; scrollTop?: boolean }) => {
      const prev = routeRef.current;
      const nextPath = buildPath(next);
      const currPath = window.location.pathname;

      const isLessonSwap =
        prev.view === 'lesson' &&
        next.view === 'lesson' &&
        prev.skillId !== next.skillId;

      let dir: 'enter' | 'next' | 'prev' = 'enter';
      if (isLessonSwap) {
        const prevIdx = ALL_SKILLS.findIndex((s) => s.id === prev.skillId);
        const nextIdx = ALL_SKILLS.findIndex((s) => s.id === next.skillId);
        dir = nextIdx >= prevIdx ? 'next' : 'prev';
      }

      if (nextPath !== currPath) {
        if (options?.replace) {
          window.history.replaceState(next, '', nextPath);
        } else {
          window.history.pushState(next, '', nextPath);
        }
      }

      setLessonDir(dir);
      setRoute(next);

      if (options?.scrollTop !== false) {
        scrollMainToTop();
      }
    },
    [scrollMainToTop]
  );

  // Sync browser Back / Forward buttons and trackpad swipe-back
  useEffect(() => {
    const onPopState = () => {
      const prev = routeRef.current;
      const next = parseRoute(window.location.pathname);

      const isLessonSwap =
        prev.view === 'lesson' &&
        next.view === 'lesson' &&
        prev.skillId !== next.skillId;

      if (isLessonSwap) {
        const prevIdx = ALL_SKILLS.findIndex((s) => s.id === prev.skillId);
        const nextIdx = ALL_SKILLS.findIndex((s) => s.id === next.skillId);
        const dir: 'next' | 'prev' = nextIdx >= prevIdx ? 'next' : 'prev';
        setLessonDir(dir);
        setRoute(next);
      } else {
        setLessonDir('enter');
        setRoute(next);
      }
      scrollMainToTop();
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scrollMainToTop]);

  // Keep browser tab & history entry titles accurate, and canonicalize fallback URLs
  useEffect(() => {
    const canonical = buildPath(route);
    if (window.location.pathname !== canonical) {
      window.history.replaceState(route, '', canonical);
    }

    if (route.view === 'lesson') {
      const skill = getSkillById(route.skillId);
      document.title = skill
        ? `${skill.title.replace(/\$/g, '')} — Lumina Math`
        : 'Lumina Math';
    } else if (route.view === 'labs') {
      document.title = 'Interactive Labs — Lumina Math';
    } else if (route.view === 'journal') {
      document.title = 'Journal — Lumina Math';
    } else {
      document.title = 'Lumina Math';
    }
  }, [route]);

  const openSkill = useCallback(
    (skillId: string, step: LessonStep = 'why') => {
      navigate({ view: 'lesson', skillId, step });
    },
    [navigate]
  );

  const changeLessonStep = useCallback(
    (step: LessonStep) => {
      if (routeRef.current.view !== 'lesson') return;
      navigate(
        { view: 'lesson', skillId: routeRef.current.skillId, step },
        { scrollTop: false }
      );
    },
    [navigate]
  );

  const openLab = useCallback(
    (labId: LabId) => {
      navigate({ view: 'labs', labId });
    },
    [navigate]
  );

  const activeSkill = useMemo(() => {
    const id = route.view === 'lesson' ? route.skillId : ALL_SKILLS[0].id;
    return getSkillById(id) ?? ALL_SKILLS[0];
  }, [route]);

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

  const navIndex = route.view === 'labs' ? 1 : route.view === 'journal' ? 2 : 0;

  const mainClass =
    route.view === 'labs'
      ? 'main-content wide'
      : route.view === 'lesson'
        ? 'main-content lesson-shell'
        : 'main-content';

  const isElectronMac =
    isElectronDesktop() && window.luminaDesktop?.platform === 'darwin';

  const masteredSkillsCount = useMemo(
    () =>
      ALL_SKILLS.filter((s) => getSkillProgress(s.id).smartScore >= 80).length,
    [getSkillProgress]
  );

  const unresolvedMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes]
  );

  const screenSnapshot = useMemo<ScreenSnapshot>(
    () => ({
      route,
      tier: route.view === 'lesson' ? activeTier : undefined,
      skill: route.view === 'lesson' ? activeSkill : undefined,
      lessonStep: route.view === 'lesson' ? route.step : undefined,
      activeLabId:
        route.view === 'labs'
          ? route.labId
          : route.view === 'lesson'
            ? activeSkill.labId
            : undefined,
      practice: null,
      pinned: pinnedContext,
      unresolvedMistakesCount,
      masteredSkillsCount,
      totalSkillsCount: ALL_SKILLS.length,
    }),
    [
      route,
      activeTier,
      activeSkill,
      pinnedContext,
      unresolvedMistakesCount,
      masteredSkillsCount,
    ]
  );

  return (
    <div className={`app-shell ${isElectronMac ? 'is-electron-mac' : ''}`}>
      <header className="top-bar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => navigate({ view: 'roadmap' })}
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
            className={`nav-pill ${route.view === 'roadmap' || route.view === 'lesson' ? 'active' : ''}`}
            onClick={() => navigate({ view: 'roadmap' })}
          >
            <BookOpen
              size={16}
              weight={route.view === 'roadmap' || route.view === 'lesson' ? 'fill' : 'duotone'}
            />{' '}
            Learn
          </button>
          <button
            type="button"
            className={`nav-pill ${route.view === 'labs' ? 'active' : ''}`}
            onClick={() =>
              navigate({
                view: 'labs',
                labId: route.view === 'labs' ? route.labId : 'number-sense',
              })
            }
          >
            <Flask size={16} weight={route.view === 'labs' ? 'fill' : 'duotone'} /> Labs
          </button>
          <button
            type="button"
            className={`nav-pill ${route.view === 'journal' ? 'active' : ''}`}
            onClick={() => navigate({ view: 'journal' })}
          >
            <Notebook size={16} weight={route.view === 'journal' ? 'fill' : 'duotone'} /> Journal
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
            className={`icon-btn ${tutorOpen ? 'active' : ''}`}
            aria-label={tutorOpen ? 'Hide AI Agent pane' : 'Show AI Agent pane'}
            title="Toggle AI Agent (⌘K)"
            onClick={() => setTutorOpen((v) => !v)}
          >
            <SidebarSimple size={18} weight={tutorOpen ? 'fill' : 'duotone'} />
          </button>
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

      <div className={`workspace-shell ${tutorOpen ? 'tutor-docked' : ''} ${tutorOpen && tutorExpanded ? 'tutor-expanded' : ''}`}>
        <div ref={mainScrollRef} className="workspace-main-scroll">
          <main className={mainClass}>
            <div
              key={route.view === 'lesson' ? `lesson-${activeSkill.id}` : route.view}
              className={
                route.view === 'lesson'
                  ? `view-stage view-stage--lesson-${lessonDir}`
                  : 'view-stage'
              }
            >
              {route.view === 'roadmap' && (
                <RoadmapView
                  progressState={state}
                  getSkillProgress={getSkillProgress}
                  dueReviewCount={dueReviewSkillIds.length}
                  onSelectSkill={(sid) => openSkill(sid)}
                  onOpenLab={openLab}
                  onOpenPlacement={() => setPlacementOpen(true)}
                  onOpenJournal={() => navigate({ view: 'journal' })}
                />
              )}

              {route.view === 'lesson' && activeTier && (
                <LessonStudio
                  tier={activeTier}
                  skill={activeSkill}
                  step={route.step}
                  onChangeStep={changeLessonStep}
                  progress={getSkillProgress(activeSkill.id)}
                  prevSkill={prevSkill}
                  nextSkill={nextSkill}
                  onBack={() => navigate({ view: 'roadmap' })}
                  onSelectSkill={(sid) => openSkill(sid)}
                  onRecordAnswer={recordAnswer}
                  onToggleChallenge={toggleChallenge}
                  onSaveAhaNote={setAhaNote}
                  onPracticeContextChange={handlePracticeContextChange}
                  onAskTutor={askTutorWithPrompt}
                />
              )}

              {route.view === 'labs' && (
                <SandboxGalleryView
                  activeLabId={route.labId}
                  onSelectLab={(labId) => navigate({ view: 'labs', labId }, { scrollTop: false })}
                  onJumpToTierSkill={(sid) => openSkill(sid)}
                />
              )}

              {route.view === 'journal' && (
                <JournalView
                  skillsProgress={state.skills}
                  mistakes={state.mistakes}
                  dueReviewSkillIds={dueReviewSkillIds}
                  onOpenSkill={(sid) => openSkill(sid)}
                  onResolveMistake={resolveMistake}
                  onDeleteMistake={deleteMistake}
                />
              )}
            </div>
          </main>
        </div>

        <TutorAgent
          snapshot={screenSnapshot}
          getLivePractice={getLivePractice}
          practiceStatus={practiceStatus}
          open={tutorOpen}
          onOpenChange={setTutorOpen}
          expanded={tutorExpanded}
          onToggleExpand={handleToggleTutorExpand}
          pointMode={pointMode}
          onTogglePointMode={handleTogglePointMode}
          pinned={pinnedContext}
          onPinTarget={handlePinTarget}
          onClearPinned={handleClearPinned}
          pendingPrompt={tutorPendingPrompt}
          onConsumePendingPrompt={handleConsumePendingPrompt}
          onNavigate={navigate}
          onHighlightOnScreen={handleHighlightOnScreen}
        />
      </div>

      <ScreenPointerOverlay
        pointMode={pointMode}
        onExitPointMode={handleExitPointMode}
        onPinTarget={handlePinTarget}
      />

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'roadmap' || route.view === 'lesson' ? 'active' : ''}`}
          onClick={() => navigate({ view: 'roadmap' })}
        >
          <BookOpen
            size={20}
            weight={route.view === 'roadmap' || route.view === 'lesson' ? 'fill' : 'duotone'}
          />
          <span>Learn</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'labs' ? 'active' : ''}`}
          onClick={() =>
            navigate({
              view: 'labs',
              labId: route.view === 'labs' ? route.labId : 'number-sense',
            })
          }
        >
          <Flask size={20} weight={route.view === 'labs' ? 'fill' : 'duotone'} />
          <span>Labs</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'journal' ? 'active' : ''}`}
          onClick={() => navigate({ view: 'journal' })}
        >
          <Notebook size={20} weight={route.view === 'journal' ? 'fill' : 'duotone'} />
          <span>Journal</span>
        </button>
      </nav>

      <PlacementDialog
        open={placementOpen}
        onClose={() => setPlacementOpen(false)}
        onComplete={(tierId, masteredIds) => {
          completePlacement(tierId, masteredIds);
          navigate({ view: 'roadmap' });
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
