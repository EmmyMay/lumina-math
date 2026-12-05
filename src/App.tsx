import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CaretLeft,
  CaretRight,
  Flame,
  Flask,
  Function as FunctionIcon,
  GearSix,
  MagnifyingGlass,
  Notebook,
  Sidebar,
  Sparkle,
} from '@phosphor-icons/react';
import type { LabId, Question } from './types/math';
import { ALL_SKILLS, getSkillById, getTierById } from './curriculum/roadmap';
import { useProgressStore } from './store/useProgressStore';
import { loadLocalJson, savePersistedJson } from './store/desktopStorage';
import { buildPath, parseRoute, type AppRoute, type LessonStep } from './utils/router';
import { CommandPalette } from './components/CommandPalette';
import { DailyReviewDialog } from './components/DailyReviewDialog';
import { DesktopSidebar } from './components/DesktopSidebar';
import { RoadmapView } from './components/RoadmapView';
import { LessonStudio } from './components/LessonStudio';
import { SandboxGalleryView } from './components/SandboxGalleryView';
import { JournalView } from './components/JournalView';
import { PlacementDialog } from './components/PlacementDialog';
import { ScreenPointerOverlay } from './components/ScreenPointerOverlay';
import { SettingsDialog } from './components/SettingsDialog';
import { TutorAgent } from './components/TutorAgent';
import { isElectronDesktop, type DesktopSavedWhiteboard } from './utils/tutorClient';
import type {
  ActivePracticeSnapshot,
  PinnedContext,
  ScreenSnapshot,
  StudyMemorySnapshot,
  TutorHighlightSpec,
  TutorLabControlSpec,
  TutorPracticeProblemSpec,
  TutorSaveNoteSpec,
  TutorWorkspaceAction,
} from './utils/tutorProtocol';

const WORKSPACE_PREFS_KEY = 'lumina-workspace-prefs-v1';

interface WorkspacePrefs {
  sidebarOpen: boolean;
  tutorOpen: boolean;
  lastPath?: string;
}

function plainMathTitle(title: string): string {
  return title
    .replace(/\$/g, '')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ');
}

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

  const initialPrefs = useMemo(
    () =>
      loadLocalJson<WorkspacePrefs>(WORKSPACE_PREFS_KEY, {
        sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1080 : true,
        tutorOpen:
          typeof window !== 'undefined' && (isElectronDesktop() || window.innerWidth >= 1320),
      }),
    []
  );

  const [route, setRoute] = useState<AppRoute>(() => {
    const urlPath = window.location.pathname;
    if (urlPath && urlPath !== '/' && urlPath !== '/index.html') {
      return parseRoute(urlPath);
    }
    if (isElectronDesktop() && initialPrefs.lastPath) {
      return parseRoute(initialPrefs.lastPath);
    }
    return parseRoute(urlPath);
  });
  const [lessonDir, setLessonDir] = useState<'enter' | 'next' | 'prev'>('enter');
  const [placementOpen, setPlacementOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteTab, setPaletteTab] = useState<'jump' | 'formulas'>('jump');
  const [dailyReviewOpen, setDailyReviewOpen] = useState(false);
  const [pendingWhiteboard, setPendingWhiteboard] = useState<{ wb: DesktopSavedWhiteboard; seq: number } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(initialPrefs.sidebarOpen);
  const [tutorOpen, setTutorOpen] = useState<boolean>(initialPrefs.tutorOpen);
  const [tutorExpanded, setTutorExpanded] = useState(false);
  const [pointMode, setPointMode] = useState(false);
  const [pinnedContext, setPinnedContext] = useState<PinnedContext | null>(null);
  const [tutorPendingPrompt, setTutorPendingPrompt] = useState<string | null>(null);
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'incorrect' | null>(null);
  const [labCommand, setLabCommand] = useState<{ spec: TutorLabControlSpec; seq: number } | null>(null);
  const [injectedPractice, setInjectedPractice] = useState<{ question: Question; seq: number } | null>(null);
  const practiceSnapRef = useRef<ActivePracticeSnapshot | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const toolSeqRef = useRef(0);

  // Persist workspace pane layout + last visited path for instant desktop resume
  useEffect(() => {
    savePersistedJson<WorkspacePrefs>(WORKSPACE_PREFS_KEY, {
      sidebarOpen,
      tutorOpen,
      lastPath: buildPath(route),
    });
  }, [sidebarOpen, tutorOpen, route]);

  const handleToggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);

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

  // Global macOS desktop keyboard shortcuts (Cmd+\ sidebar, Cmd+1/2/3 views)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === '\\') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaletteTab('jump');
        setPaletteOpen((v) => !v);
      } else if (e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setPaletteTab('formulas');
        setPaletteOpen(true);
      } else if (e.key === '1') {
        e.preventDefault();
        navigate({ view: 'roadmap' });
      } else if (e.key === '2') {
        e.preventDefault();
        navigate({
          view: 'labs',
          labId: routeRef.current.view === 'labs' ? routeRef.current.labId : 'arithmetic-studio',
        });
      } else if (e.key === '3') {
        e.preventDefault();
        navigate({ view: 'journal' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  // Keep browser tab & history entry titles accurate, and canonicalize fallback URLs
  useEffect(() => {
    const canonical = buildPath(route);
    if (window.location.pathname !== canonical) {
      window.history.replaceState(route, '', canonical);
    }

    if (route.view === 'lesson') {
      const skill = getSkillById(route.skillId);
      document.title = skill
        ? `${plainMathTitle(skill.title)} — Lumina Math`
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
      : route.view === 'roadmap'
        ? 'main-content desktop-overview'
        : route.view === 'lesson'
          ? 'main-content lesson-shell'
          : 'main-content desktop-overview';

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

  const studyMemory = useMemo<StudyMemorySnapshot>(() => {
    const dueReviewSkills = dueReviewSkillIds
      .map((id) => {
        const s = getSkillById(id);
        if (!s) return null;
        return { id, title: s.title, smartScore: getSkillProgress(id).smartScore };
      })
      .filter((x): x is { id: string; title: string; smartScore: number } => x !== null);

    const weakestSkills = ALL_SKILLS.map((s) => {
      const p = getSkillProgress(s.id);
      return { id: s.id, title: s.title, smartScore: p.smartScore, attempts: p.attempts };
    })
      .filter((s) => s.attempts > 0 && s.smartScore < 85)
      .sort((a, b) => a.smartScore - b.smartScore || b.attempts - a.attempts)
      .slice(0, 6);

    const unresolvedMistakes = state.mistakes
      .filter((m) => !m.resolved)
      .slice(0, 8)
      .map((m) => ({
        id: m.id,
        skillId: m.skillId,
        prompt: m.prompt,
        userAnswer: m.userAnswer,
        correctAnswer: m.correctAnswer,
      }));

    const currentAhaNote =
      route.view === 'lesson' ? getSkillProgress(activeSkill.id).ahaNote || undefined : undefined;

    return {
      dailyStreak: state.dailyStreak,
      totalMinutes: state.totalMinutes,
      totalAnswered: state.totalAnswered,
      dueReviewSkills,
      weakestSkills,
      unresolvedMistakes,
      currentAhaNote,
    };
  }, [
    dueReviewSkillIds,
    getSkillProgress,
    state.mistakes,
    state.dailyStreak,
    state.totalMinutes,
    state.totalAnswered,
    route.view,
    activeSkill.id,
  ]);

  const handleAgentLabControl = useCallback(
    (spec: TutorLabControlSpec) => {
      const seq = ++toolSeqRef.current;
      setLabCommand({ spec, seq });
      const cur = routeRef.current;
      if (spec.labId) {
        const alreadyOnMatchingLessonLab =
          cur.view === 'lesson' &&
          cur.step === 'explore' &&
          getSkillById(cur.skillId)?.labId === spec.labId;
        const alreadyOnMatchingStandaloneLab =
          cur.view === 'labs' && cur.labId === spec.labId;
        if (!alreadyOnMatchingLessonLab && !alreadyOnMatchingStandaloneLab) {
          navigate({ view: 'labs', labId: spec.labId }, { scrollTop: false });
        }
      } else if (cur.view === 'lesson' && cur.step !== 'explore') {
        navigate({ view: 'lesson', skillId: cur.skillId, step: 'explore' }, { scrollTop: false });
      }
    },
    [navigate]
  );

  const handleAgentSaveNote = useCallback(
    (spec: TutorSaveNoteSpec) => {
      const cur = routeRef.current;
      const targetSkillId =
        spec.skillId || (cur.view === 'lesson' ? cur.skillId : activeSkill.id);
      const existing = getSkillProgress(targetSkillId).ahaNote.trim();
      const nextNote =
        spec.mode === 'replace' || !existing
          ? spec.note
          : `${existing}\n\n${spec.note}`;
      setAhaNote(targetSkillId, nextNote);
    },
    [activeSkill.id, getSkillProgress, setAhaNote]
  );

  const handleAgentInjectPractice = useCallback(
    (spec: TutorPracticeProblemSpec) => {
      const cur = routeRef.current;
      const targetSkillId =
        spec.skillId || (cur.view === 'lesson' ? cur.skillId : activeSkill.id);
      const seq = ++toolSeqRef.current;
      const customQ: Question = {
        id: `agent-custom-${Date.now()}-${seq}`,
        skillId: targetSkillId,
        tier: spec.tier ?? 2,
        prompt: spec.prompt,
        promptLatex: spec.promptLatex,
        visual: spec.visual,
        kind: spec.kind,
        choices: spec.choices,
        correctAnswer: spec.correctAnswer,
        displayAnswerLatex: spec.displayAnswerLatex ?? spec.correctAnswer,
        numericTolerance: spec.numericTolerance,
        visualHint: spec.visualHint,
        walkthroughSteps: spec.walkthroughSteps,
      };
      setInjectedPractice({ question: customQ, seq });
      if (cur.view !== 'lesson' || cur.skillId !== targetSkillId || cur.step !== 'practice') {
        navigate({ view: 'lesson', skillId: targetSkillId, step: 'practice' });
      }
    },
    [activeSkill.id, navigate]
  );

  const handleAgentWorkspace = useCallback((action: TutorWorkspaceAction) => {
    if (action === 'open_placement') {
      setPlacementOpen(true);
    } else if (action === 'open_settings') {
      setSettingsOpen(true);
    } else if (action === 'hide_sidebar') {
      setSidebarOpen(false);
    } else if (action === 'show_sidebar') {
      setSidebarOpen(true);
    } else if (action === 'toggle_sidebar') {
      setSidebarOpen((v) => !v);
    }
  }, []);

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
      studyMemory,
    }),
    [
      route,
      activeTier,
      activeSkill,
      pinnedContext,
      unresolvedMistakesCount,
      masteredSkillsCount,
      studyMemory,
    ]
  );

  return (
    <div
      className={`app-shell ${isElectronMac ? 'is-electron-mac' : ''} ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'} ${tutorOpen ? 'tutor-docked' : ''} ${tutorOpen && tutorExpanded ? 'tutor-expanded' : ''}`}
    >
      {/* Mobile/Tablet Top Bar (hidden on desktop >= 1080px where native 3-pane shell takes over) */}
      <header className="top-bar mobile-top-bar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => navigate({ view: 'roadmap' })}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="1.5" />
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
            <BookOpen size={16} weight={route.view === 'roadmap' || route.view === 'lesson' ? 'fill' : 'duotone'} /> Learn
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
            <Flask size={16} weight={route.view === 'labs' ? 'fill' : 'duotone'} /> Labs
          </button>
          <button
            type="button"
            className={`nav-pill ${route.view === 'journal' ? 'active' : ''}`}
            onClick={() => navigate({ view: 'journal' })}
          >
            <Notebook size={16} weight={route.view === 'journal' ? 'fill' : 'duotone'} /> Journal
            {journalBadgeCount > 0 && <span className="nav-badge">{journalBadgeCount}</span>}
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
            <Sparkle size={18} weight={tutorOpen ? 'fill' : 'duotone'} />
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

      {/* Native macOS 3-Pane Desktop Split View */}
      <div
        className={`workspace-shell ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'} ${tutorOpen ? 'tutor-docked' : ''} ${tutorOpen && tutorExpanded ? 'tutor-expanded' : ''}`}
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
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleSidebar={handleToggleSidebar}
        />

        <div className="desktop-center-col">
          {/* Native macOS Center Window Toolbar (flush with sidebar & agent inspector) */}
          <header className={`desktop-toolbar ${isElectronMac && !sidebarOpen ? 'needs-traffic-lights' : ''}`}>
            <div className="toolbar-left">
              {!sidebarOpen && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={handleToggleSidebar}
                  title="Show Curriculum Sidebar (⌘\)"
                  aria-label="Show Curriculum Sidebar"
                >
                  <Sidebar size={17} weight="duotone" />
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
                    <CaretRight size={11} weight="bold" className="crumb-sep" />
                    <span className="crumb-chapter">Ch. {activeTier.index + 1} · {activeTier.title}</span>
                    <CaretRight size={11} weight="bold" className="crumb-sep" />
                    <span className="crumb-current">{plainMathTitle(activeSkill.title)}</span>
                  </>
                )}
                {route.view === 'labs' && (
                  <>
                    <CaretRight size={11} weight="bold" className="crumb-sep" />
                    <span className="crumb-current">Interactive Labs</span>
                  </>
                )}
                {route.view === 'journal' && (
                  <>
                    <CaretRight size={11} weight="bold" className="crumb-sep" />
                    <span className="crumb-current">Journal & Review</span>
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
                    <CaretLeft size={15} weight="bold" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={!nextSkill}
                    title={nextSkill ? `Next: ${plainMathTitle(nextSkill.title)}` : 'Last lesson'}
                    aria-label="Next lesson"
                    onClick={() => nextSkill && openSkill(nextSkill.id)}
                  >
                    <CaretRight size={15} weight="bold" />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="toolbar-search-btn"
                onClick={() => {
                  setPaletteTab('jump');
                  setPaletteOpen(true);
                }}
                title="Quick Jump & Command Palette (⌘P)"
              >
                <MagnifyingGlass size={13} weight="bold" />
                <span>Jump</span>
                <span className="toolbar-kbd">⌘P</span>
              </button>

              <button
                type="button"
                className="icon-btn"
                aria-label="Formula Reference Sheet"
                title="Formula Sheet (⌘⇧F)"
                onClick={() => {
                  setPaletteTab('formulas');
                  setPaletteOpen(true);
                }}
              >
                <FunctionIcon size={16} weight="bold" />
              </button>

              <button
                type="button"
                className={`toolbar-agent-btn ${tutorOpen ? 'active' : ''}`}
                onClick={() => setTutorOpen((v) => !v)}
                title="Toggle Lumina Agent Inspector (⌘K)"
              >
                <Sparkle size={14} weight={tutorOpen ? 'fill' : 'duotone'} />
                <span>Lumina Agent</span>
                <span className="toolbar-kbd">⌘K</span>
              </button>

              {!sidebarOpen && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Settings"
                  title="Settings"
                  onClick={() => setSettingsOpen(true)}
                >
                  <GearSix size={16} weight="duotone" />
                </button>
              )}
            </div>
          </header>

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
                    labCommand={labCommand}
                    injectedPractice={injectedPractice}
                  />
                )}

                {route.view === 'labs' && (
                  <SandboxGalleryView
                    activeLabId={route.labId}
                    onSelectLab={(labId) => navigate({ view: 'labs', labId }, { scrollTop: false })}
                    onJumpToTierSkill={(sid) => openSkill(sid)}
                    labCommand={labCommand}
                  />
                )}

                {route.view === 'journal' && (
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
                  />
                )}
              </div>
            </main>
          </div>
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
          onLabControl={handleAgentLabControl}
          onSaveNote={handleAgentSaveNote}
          onResolveMistake={resolveMistake}
          onInjectPractice={handleAgentInjectPractice}
          onWorkspaceAction={handleAgentWorkspace}
          pendingWhiteboard={pendingWhiteboard}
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
              labId: route.view === 'labs' ? route.labId : 'arithmetic-studio',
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
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleSidebar={handleToggleSidebar}
        onToggleTutor={() => setTutorOpen((v) => !v)}
        onOpenWhiteboard={(wb) => {
          setTutorOpen(true);
          setPendingWhiteboard({ wb, seq: ++toolSeqRef.current });
        }}
      />

      <DailyReviewDialog
        open={dailyReviewOpen}
        onClose={() => setDailyReviewOpen(false)}
        skillsProgress={state.skills}
        mistakes={state.mistakes}
        dueReviewSkillIds={dueReviewSkillIds}
        onRecordAnswer={recordAnswer}
        onOpenSkill={(sid) => openSkill(sid)}
      />
    </div>
  );
}
