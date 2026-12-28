import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  FlaskConical,
  NotebookText,
  PanelLeft,
  Search,
  Settings,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { ALL_SKILLS, getSkillById, getTierById } from './curriculum/roadmap';
import { useProgressStore } from './store/useProgressStore';
import { useAppTexture } from './hooks/useAppTexture';
import { useColorScheme } from './hooks/useColorScheme';
import { useAppRouter, plainMathTitle } from './hooks/useAppRouter';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';
import { useAgentActions } from './hooks/useAgentActions';
import { loadLocalJson, savePersistedJson } from './store/desktopStorage';
import { buildPath } from './utils/router';
import { CommandPalette } from './components/CommandPalette';
import { DailyReviewDialog } from './components/DailyReviewDialog';
import { DesktopSidebar } from './components/DesktopSidebar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LessonStudio } from './components/LessonStudio';
import { PlacementDialog } from './components/PlacementDialog';
import { RoadmapView } from './components/RoadmapView';
import { ScreenPointerOverlay } from './components/ScreenPointerOverlay';
import { SettingsDialog } from './components/SettingsDialog';
import { TutorAgent } from './components/TutorAgent';
import { isElectronDesktop } from './utils/tutorClient';

const SandboxGalleryView = lazy(() =>
  import('./components/SandboxGalleryView').then((m) => ({ default: m.SandboxGalleryView }))
);
const JournalView = lazy(() =>
  import('./components/JournalView').then((m) => ({ default: m.JournalView }))
);

const WORKSPACE_PREFS_KEY = 'lumina-workspace-prefs-v1';
const DEFAULT_TUTOR_WIDTH = 460;
const MIN_TUTOR_WIDTH = 360;
const MAX_TUTOR_WIDTH = 860;

interface WorkspacePrefs {
  sidebarOpen: boolean;
  tutorOpen: boolean;
  tutorWidth?: number;
  lastPath?: string;
}

function clampTutorWidth(width: number): number {
  const maxAllowed =
    typeof window !== 'undefined'
      ? Math.min(MAX_TUTOR_WIDTH, Math.max(MIN_TUTOR_WIDTH, Math.round(window.innerWidth * 0.68)))
      : MAX_TUTOR_WIDTH;
  return Math.max(MIN_TUTOR_WIDTH, Math.min(Math.round(width), maxAllowed));
}

function ViewLoadingFallback({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="surface-card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '280px',
        color: 'var(--text-tertiary)',
      }}
    >
      <span className="type-footnote" style={{ fontFamily: 'var(--font-mono)' }}>
        {label}
      </span>
    </div>
  );
}

export default function App() {
  useAppTexture();
  useColorScheme();

  const {
    state,
    getSkillProgress,
    recordAnswer,
    toggleChallenge,
    setAhaNote,
    resolveMistake,
    markMistakeResolved,
    deleteMistake,
    completePlacement,
    exportJson,
    exportFullBackupJson,
    importJson,
    resetProgress,
    dueReviewSkillIds,
  } = useProgressStore();

  const initialPrefs = useMemo(
    () =>
      loadLocalJson<WorkspacePrefs>(WORKSPACE_PREFS_KEY, {
        sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1080 : true,
        tutorOpen:
          typeof window !== 'undefined' && (isElectronDesktop() || window.innerWidth >= 1320),
      }),
    []
  );

  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const { route, routeRef, lessonDir, navigate, openSkill, openLab, changeLessonStep } =
    useAppRouter({ initialLastPath: initialPrefs.lastPath, mainScrollRef });

  const [placementOpen, setPlacementOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteTab, setPaletteTab] = useState<'jump' | 'formulas'>('jump');
  const [dailyReviewOpen, setDailyReviewOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(initialPrefs.sidebarOpen);
  const [tutorOpen, setTutorOpen] = useState<boolean>(initialPrefs.tutorOpen);
  const [tutorExpanded, setTutorExpanded] = useState(false);
  const [tutorWidth, setTutorWidth] = useState<number>(() =>
    clampTutorWidth(initialPrefs.tutorWidth ?? DEFAULT_TUTOR_WIDTH)
  );
  const [tutorResizing, setTutorResizing] = useState(false);
  const [tutorPoppedOut, setTutorPoppedOut] = useState(false);
  const [tutorFloating, setTutorFloating] = useState(false);

  useEffect(() => {
    savePersistedJson<WorkspacePrefs>(WORKSPACE_PREFS_KEY, {
      sidebarOpen,
      tutorOpen,
      tutorWidth,
      lastPath: buildPath(route),
    });
  }, [sidebarOpen, tutorOpen, tutorWidth, route]);

  const handleToggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);
  const handleToggleTutor = useCallback(() => {
    if (tutorPoppedOut && window.luminaDesktop?.openTutorPopout) {
      void window.luminaDesktop.openTutorPopout();
      return;
    }
    setTutorOpen((v) => !v);
  }, [tutorPoppedOut]);
  const handleToggleTutorExpand = useCallback(() => setTutorExpanded((v) => !v), []);
  const handleResetTutorWidth = useCallback(() => setTutorWidth(DEFAULT_TUTOR_WIDTH), []);

  const handleTutorResizePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = tutorWidth;
      setTutorResizing(true);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = (ev: PointerEvent) => {
        const delta = startX - ev.clientX;
        setTutorWidth(clampTutorWidth(startWidth + delta));
      };
      const onUp = () => {
        setTutorResizing(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [tutorWidth]
  );

  const handlePopoutTutor = useCallback(() => {
    if (window.luminaDesktop?.openTutorPopout) {
      void window.luminaDesktop.openTutorPopout().then((opened) => {
        if (opened) {
          setTutorPoppedOut(true);
          setTutorOpen(false);
        }
      });
    } else {
      setTutorFloating(true);
      setTutorOpen(true);
    }
  }, []);

  const handleDockBackTutor = useCallback(() => {
    if (tutorPoppedOut && window.luminaDesktop?.closeTutorPopout) {
      void window.luminaDesktop.closeTutorPopout();
    }
    setTutorPoppedOut(false);
    setTutorFloating(false);
    setTutorOpen(true);
  }, [tutorPoppedOut]);
  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
  const handleOpenPalette = useCallback((tab: 'jump' | 'formulas') => {
    setPaletteTab(tab);
    setPaletteOpen(true);
  }, []);
  const handleTogglePalette = useCallback((tab: 'jump' | 'formulas') => {
    setPaletteTab(tab);
    setPaletteOpen((v) => !v);
  }, []);

  useGlobalShortcuts({
    routeRef,
    navigate,
    onToggleSidebar: handleToggleSidebar,
    onToggleTutor: handleToggleTutor,
    onOpenPalette: handleOpenPalette,
    onTogglePalette: handleTogglePalette,
    onOpenSettings: handleOpenSettings,
    exportFullBackupJson,
    importJson,
  });

  const activeSkill = useMemo(() => {
    const id = route.view === 'lesson' ? route.skillId : ALL_SKILLS[0].id;
    return getSkillById(id) ?? ALL_SKILLS[0];
  }, [route]);

  const activeTier = useMemo(() => getTierById(activeSkill.tierId), [activeSkill.tierId]);
  const skillIdx = ALL_SKILLS.findIndex((s) => s.id === activeSkill.id);
  const prevSkill = skillIdx > 0 ? ALL_SKILLS[skillIdx - 1] : null;
  const nextSkill =
    skillIdx >= 0 && skillIdx < ALL_SKILLS.length - 1 ? ALL_SKILLS[skillIdx + 1] : null;

  const masteredSkillsCount = useMemo(
    () => ALL_SKILLS.filter((s) => getSkillProgress(s.id).smartScore >= 80).length,
    [getSkillProgress]
  );

  const unresolvedMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes]
  );

  const agent = useAgentActions({
    route,
    routeRef,
    activeSkill,
    activeTier,
    progressState: state,
    dueReviewSkillIds,
    masteredSkillsCount,
    unresolvedMistakesCount,
    getSkillProgress,
    setAhaNote,
    navigate,
    setTutorOpen,
    setSidebarOpen,
    setPlacementOpen,
    setSettingsOpen,
  });

  // Live Main <-> Pop-Out Tutor Window synchronization on Electron
  useEffect(() => {
    const desktop = window.luminaDesktop;
    if (!desktop) return;
    const unsubState = desktop.onTutorPopoutState((isOpen) => {
      setTutorPoppedOut(isOpen);
      if (isOpen) {
        setTutorOpen(false);
      }
    });
    const unsubReq = desktop.onTutorStateRequest(() => {
      void desktop.syncTutorState({
        snapshot: agent.screenSnapshot,
        pinned: agent.pinnedContext,
        practiceStatus: agent.practiceStatus,
        pendingPrompt: agent.tutorPendingPrompt,
        pendingWhiteboard: agent.pendingWhiteboard,
      });
    });
    const unsubAction = desktop.onTutorActionDispatch((act) => {
      switch (act.type) {
        case 'navigate':
          if (act.payload) navigate(act.payload as Parameters<typeof navigate>[0]);
          break;
        case 'highlight':
          if (act.payload) agent.handleHighlightOnScreen(act.payload as Parameters<typeof agent.handleHighlightOnScreen>[0]);
          break;
        case 'labControl':
          if (act.payload) agent.handleAgentLabControl(act.payload as Parameters<typeof agent.handleAgentLabControl>[0]);
          break;
        case 'saveNote':
          if (act.payload) agent.handleAgentSaveNote(act.payload as Parameters<typeof agent.handleAgentSaveNote>[0]);
          break;
        case 'resolveMistake':
          if (typeof act.payload === 'string') markMistakeResolved(act.payload);
          break;
        case 'injectPractice':
          if (act.payload) agent.handleAgentInjectPractice(act.payload as Parameters<typeof agent.handleAgentInjectPractice>[0]);
          break;
        case 'workspace':
          if (act.payload) agent.handleAgentWorkspace(act.payload as Parameters<typeof agent.handleAgentWorkspace>[0]);
          break;
        case 'togglePointMode':
          agent.handleTogglePointMode();
          break;
        case 'clearPinned':
          agent.handleClearPinned();
          break;
        case 'consumePendingPrompt':
          agent.handleConsumePendingPrompt();
          break;
        case 'dockBack':
          setTutorPoppedOut(false);
          setTutorOpen(true);
          break;
      }
    });
    return () => {
      unsubState();
      unsubReq();
      unsubAction();
    };
  }, [agent, markMistakeResolved, navigate]);

  useEffect(() => {
    if (!tutorPoppedOut || !window.luminaDesktop?.syncTutorState) return;
    void window.luminaDesktop.syncTutorState({
      snapshot: agent.screenSnapshot,
      pinned: agent.pinnedContext,
      practiceStatus: agent.practiceStatus,
      pendingPrompt: agent.tutorPendingPrompt,
      pendingWhiteboard: agent.pendingWhiteboard,
    });
  }, [
    tutorPoppedOut,
    agent.screenSnapshot,
    agent.pinnedContext,
    agent.practiceStatus,
    agent.tutorPendingPrompt,
    agent.pendingWhiteboard,
  ]);

  const tutorDocked = tutorOpen && !tutorPoppedOut && !tutorFloating;

  const journalBadgeCount = dueReviewSkillIds.length + unresolvedMistakesCount;
  const navIndex = route.view === 'labs' ? 1 : route.view === 'journal' ? 2 : 0;
  const mainClass =
    route.view === 'labs'
      ? 'main-content wide'
      : route.view === 'lesson'
        ? 'main-content lesson-shell'
        : 'main-content desktop-overview';
  const isElectronMac =
    isElectronDesktop() && window.luminaDesktop?.platform === 'darwin';
  const stageResetKey = route.view === 'lesson' ? `lesson-${activeSkill.id}` : route.view;

  return (
    <div
      data-app-texture="grain"
      style={{ '--tutor-width': `${tutorWidth}px` } as React.CSSProperties}
      className={`app-shell ${isElectronMac ? 'is-electron-mac' : ''} ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'} ${tutorDocked ? 'tutor-docked' : ''} ${tutorDocked && tutorExpanded ? 'tutor-expanded' : ''}`}
    >
      {/* Mobile/Tablet Top Bar */}
      <header className="top-bar mobile-top-bar">
        <button type="button" className="brand-btn" onClick={() => navigate({ view: 'roadmap' })}>
          <span className="brand-mark" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.4" />
              <path
                d="M3 12c2.2-6 4.8-6 7 0s4.8 6 7 0c.7-2 1.4-3.2 2-3.8"
                stroke="currentColor"
                strokeWidth="2.1"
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
            <BookOpen size={15} strokeWidth={1.65} /> Learn
          </button>
          <button
            type="button"
            className={`nav-pill ${route.view === 'labs' ? 'active' : ''}`}
            onClick={() =>
              navigate({
                view: 'labs',
                labId: route.view === 'labs' ? route.labId : 'arithmetic-studio',
              })
            }
          >
            <FlaskConical size={15} strokeWidth={1.65} /> Labs
          </button>
          <button
            type="button"
            className={`nav-pill ${route.view === 'journal' ? 'active' : ''}`}
            onClick={() => navigate({ view: 'journal' })}
          >
            <NotebookText size={15} strokeWidth={1.65} /> Journal
            {journalBadgeCount > 0 && <span className="nav-badge">{journalBadgeCount}</span>}
          </button>
        </nav>

        <div className="top-actions">
          {state.dailyStreak > 0 && (
            <span className="streak-readout" title="Daily learning streak">
              <Flame size={14} strokeWidth={1.7} />
              {state.dailyStreak}d
            </span>
          )}
          <button
            type="button"
            className={`icon-btn ${tutorOpen ? 'active' : ''}`}
            aria-label={tutorOpen ? 'Hide AI Agent pane' : 'Show AI Agent pane'}
            title="Toggle AI Agent (⌘K)"
            onClick={handleToggleTutor}
          >
            <Sparkles size={16} strokeWidth={1.65} />
          </button>
          <button type="button" className="icon-btn" aria-label="Settings" onClick={handleOpenSettings}>
            <Settings size={16} strokeWidth={1.65} />
          </button>
        </div>
      </header>

      {/* Native macOS 3-Pane Desktop Split View */}
      <div
        className={`workspace-shell ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'} ${tutorDocked ? 'tutor-docked' : ''} ${tutorDocked && tutorExpanded ? 'tutor-expanded' : ''} ${tutorResizing ? 'tutor-resizing' : ''}`}
      >
        <DesktopSidebar
          open={sidebarOpen}
          isElectronMac={isElectronMac}
          route={route}
          activeTierId={route.view === 'lesson' ? activeTier?.id : undefined}
          activeSkillId={route.view === 'lesson' ? activeSkill.id : undefined}
          dailyStreak={state.dailyStreak}
          masteredCount={masteredSkillsCount}
          journalBadgeCount={journalBadgeCount}
          getSkillProgress={getSkillProgress}
          onNavigate={navigate}
          onSelectSkill={(sid) => openSkill(sid)}
          onOpenLab={openLab}
          onOpenPlacement={() => setPlacementOpen(true)}
          onOpenSettings={handleOpenSettings}
          onToggleSidebar={handleToggleSidebar}
        />

        <div className="desktop-center-col">
          <header
            className={`desktop-toolbar ${isElectronMac && !sidebarOpen ? 'needs-traffic-lights' : ''}`}
          >
            <div className="toolbar-left">
              {!sidebarOpen && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={handleToggleSidebar}
                  title="Show Curriculum Sidebar (⌘\)"
                  aria-label="Show Curriculum Sidebar"
                >
                  <PanelLeft size={16} strokeWidth={1.65} />
                </button>
              )}

              <nav className="desktop-breadcrumb" aria-label="Breadcrumb">
                <button
                  type="button"
                  className={`crumb-btn ${route.view === 'roadmap' ? 'current' : ''}`}
                  onClick={() => navigate({ view: 'roadmap' })}
                >
                  Overview
                </button>
                {route.view === 'lesson' && activeTier && (
                  <>
                    <ChevronRight size={12} strokeWidth={1.8} className="crumb-sep" />
                    <span className="crumb-chapter">
                      Ch. {activeTier.index + 1} · {activeTier.title}
                    </span>
                    <ChevronRight size={12} strokeWidth={1.8} className="crumb-sep" />
                    <span className="crumb-current">{plainMathTitle(activeSkill.title)}</span>
                  </>
                )}
                {route.view === 'labs' && (
                  <>
                    <ChevronRight size={12} strokeWidth={1.8} className="crumb-sep" />
                    <span className="crumb-current">Interactive Labs</span>
                  </>
                )}
                {route.view === 'journal' && (
                  <>
                    <ChevronRight size={12} strokeWidth={1.8} className="crumb-sep" />
                    <span className="crumb-current">Journal &amp; Review</span>
                  </>
                )}
              </nav>
            </div>

            <div className="toolbar-right">
              {route.view === 'lesson' && (
                <div className="toolbar-stepper">
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={!prevSkill}
                    title={prevSkill ? `Previous: ${plainMathTitle(prevSkill.title)}` : 'First lesson'}
                    aria-label="Previous lesson"
                    onClick={() => prevSkill && openSkill(prevSkill.id)}
                  >
                    <ChevronLeft size={15} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={!nextSkill}
                    title={nextSkill ? `Next: ${plainMathTitle(nextSkill.title)}` : 'Last lesson'}
                    aria-label="Next lesson"
                    onClick={() => nextSkill && openSkill(nextSkill.id)}
                  >
                    <ChevronRight size={15} strokeWidth={1.8} />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="toolbar-search-btn"
                onClick={() => handleOpenPalette('jump')}
                title="Quick Jump & Command Palette (⌘P)"
              >
                <Search size={13} strokeWidth={1.8} />
                <span>Jump</span>
                <span className="toolbar-kbd">⌘P</span>
              </button>

              <button
                type="button"
                className="icon-btn"
                aria-label="Formula Reference Sheet"
                title="Formula Sheet (⌘⇧F)"
                onClick={() => handleOpenPalette('formulas')}
              >
                <Sigma size={15} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                className={`toolbar-agent-btn ${tutorOpen ? 'active' : ''}`}
                onClick={handleToggleTutor}
                title="Toggle Lumina Agent Inspector (⌘K)"
              >
                <Sparkles size={14} strokeWidth={1.7} />
                <span>Lumina Agent</span>
                <span className="toolbar-kbd">⌘K</span>
              </button>

              {!sidebarOpen && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Settings"
                  title="Settings"
                  onClick={handleOpenSettings}
                >
                  <Settings size={15} strokeWidth={1.65} />
                </button>
              )}
            </div>
          </header>

          <div ref={mainScrollRef} className="workspace-main-scroll">
            <main className={mainClass}>
              <ErrorBoundary
                title="This view ran into a snag"
                fallbackMessage="You can retry rendering this view or jump to another section from the sidebar."
                resetKey={stageResetKey}
              >
                <div
                  key={stageResetKey}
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
                      onPracticeContextChange={agent.handlePracticeContextChange}
                      onAskTutor={agent.askTutorWithPrompt}
                      labCommand={agent.labCommand}
                      onConsumeLabCommand={agent.handleConsumeLabCommand}
                      injectedPractice={agent.injectedPractice}
                    />
                  )}

                  {route.view === 'labs' && (
                    <Suspense fallback={<ViewLoadingFallback label="Loading Interactive Labs…" />}>
                      <SandboxGalleryView
                        activeLabId={route.labId}
                        onSelectLab={(labId) =>
                          navigate({ view: 'labs', labId }, { scrollTop: false })
                        }
                        onJumpToTierSkill={(sid) => openSkill(sid)}
                        labCommand={agent.labCommand}
                        onConsumeLabCommand={agent.handleConsumeLabCommand}
                      />
                    </Suspense>
                  )}

                  {route.view === 'journal' && (
                    <Suspense fallback={<ViewLoadingFallback label="Loading Study Journal…" />}>
                      <JournalView
                        skillsProgress={state.skills}
                        mistakes={state.mistakes}
                        dueReviewSkillIds={dueReviewSkillIds}
                        dailyStreak={state.dailyStreak}
                        totalMinutes={state.totalMinutes}
                        totalAnswered={state.totalAnswered}
                        onOpenSkill={(sid) => openSkill(sid)}
                        onResolveMistake={resolveMistake}
                        onDeleteMistake={deleteMistake}
                        onStartDailyReview={() => setDailyReviewOpen(true)}
                        onEditAhaNote={setAhaNote}
                        onAskTutor={agent.askTutorWithPrompt}
                        onRetryMistake={agent.handleRetryMistake}
                      />
                    </Suspense>
                  )}
                </div>
              </ErrorBoundary>
            </main>
          </div>
        </div>

        {!tutorPoppedOut && (
          <ErrorBoundary
            title="Lumina Agent paused"
            fallbackMessage="The AI Tutor inspector encountered an unexpected error. Your conversation history is preserved."
            resetKey={tutorOpen ? 'open' : 'closed'}
          >
            <TutorAgent
              snapshot={agent.screenSnapshot}
              getLivePractice={agent.getLivePractice}
              practiceStatus={agent.practiceStatus}
              open={tutorOpen}
              onOpenChange={(next) => {
                setTutorOpen(next);
                if (!next) setTutorFloating(false);
              }}
              expanded={tutorExpanded}
              onToggleExpand={handleToggleTutorExpand}
              pointMode={agent.pointMode}
              onTogglePointMode={agent.handleTogglePointMode}
              pinned={agent.pinnedContext}
              onPinTarget={agent.handlePinTarget}
              onClearPinned={agent.handleClearPinned}
              pendingPrompt={agent.tutorPendingPrompt}
              onConsumePendingPrompt={agent.handleConsumePendingPrompt}
              onNavigate={navigate}
              onHighlightOnScreen={agent.handleHighlightOnScreen}
              onLabControl={agent.handleAgentLabControl}
              onSaveNote={agent.handleAgentSaveNote}
              onResolveMistake={markMistakeResolved}
              onInjectPractice={agent.handleAgentInjectPractice}
              onWorkspaceAction={agent.handleAgentWorkspace}
              pendingWhiteboard={agent.pendingWhiteboard}
              isFloating={tutorFloating}
              onPopout={handlePopoutTutor}
              onDockBack={handleDockBackTutor}
              onResizePointerDown={handleTutorResizePointerDown}
              onResetWidth={handleResetTutorWidth}
              isCustomWidth={Math.abs(tutorWidth - DEFAULT_TUTOR_WIDTH) > 8}
            />
          </ErrorBoundary>
        )}
      </div>

      <ScreenPointerOverlay
        pointMode={agent.pointMode}
        onExitPointMode={agent.handleExitPointMode}
        onPinTarget={agent.handlePinTarget}
      />

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'roadmap' || route.view === 'lesson' ? 'active' : ''}`}
          onClick={() => navigate({ view: 'roadmap' })}
        >
          <BookOpen size={19} strokeWidth={1.65} />
          <span>Learn</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'labs' ? 'active' : ''}`}
          onClick={() =>
            navigate({
              view: 'labs',
              labId: route.view === 'labs' ? route.labId : 'arithmetic-studio',
            })
          }
        >
          <FlaskConical size={19} strokeWidth={1.65} />
          <span>Labs</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${route.view === 'journal' ? 'active' : ''}`}
          onClick={() => navigate({ view: 'journal' })}
        >
          <NotebookText size={19} strokeWidth={1.65} />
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
        onExportFullBackupJson={exportFullBackupJson}
        onImportJson={importJson}
        onResetProgress={resetProgress}
      />

      <CommandPalette
        open={paletteOpen}
        initialTab={paletteTab}
        onClose={() => setPaletteOpen(false)}
        getSkillProgress={getSkillProgress}
        onSelectSkill={(sid) => openSkill(sid)}
        onOpenLab={openLab}
        onOpenJournal={() => navigate({ view: 'journal' })}
        onOpenRoadmap={() => navigate({ view: 'roadmap' })}
        onStartDailyReview={() => setDailyReviewOpen(true)}
        onOpenPlacement={() => setPlacementOpen(true)}
        onOpenSettings={handleOpenSettings}
        onToggleSidebar={handleToggleSidebar}
        onToggleTutor={handleToggleTutor}
        onOpenWhiteboard={agent.openSavedWhiteboard}
      />

      <DailyReviewDialog
        open={dailyReviewOpen}
        onClose={() => setDailyReviewOpen(false)}
        skillsProgress={state.skills}
        mistakes={state.mistakes}
        dueReviewSkillIds={dueReviewSkillIds}
        onRecordAnswer={recordAnswer}
        onOpenSkill={(sid) => openSkill(sid)}
        onAskTutor={agent.askTutorWithPrompt}
      />
    </div>
  );
}
