import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type {
  MistakeEntry,
  Question,
  SkillDefinition,
  SkillProgress,
  TierDefinition,
  UserProgressState,
} from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';
import type { AppRoute } from '../utils/router';
import type { DesktopSavedWhiteboard } from '../utils/tutorClient';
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
} from '../utils/tutorProtocol';

const HIGHLIGHT_SELECTOR_MAP: Record<TutorHighlightSpec['target'], string> = {
  formula: '.formula-banner, .question-latex',
  visual: '.q-visual-card, .explainer-box',
  practice: '.question-area, .practice-card',
  lab: '.three-stage, .shader-stage, .arith-stage',
  why: '.why-grid, .beat-prose',
  intuition: '.beat-card, .explainer-box',
};

export interface UseAgentActionsOptions {
  route: AppRoute;
  routeRef: RefObject<AppRoute>;
  activeSkill: SkillDefinition;
  activeTier: TierDefinition | undefined;
  progressState: UserProgressState;
  dueReviewSkillIds: string[];
  masteredSkillsCount: number;
  unresolvedMistakesCount: number;
  getSkillProgress: (skillId: string) => SkillProgress;
  setAhaNote: (skillId: string, note: string) => void;
  navigate: (next: AppRoute, options?: { replace?: boolean; scrollTop?: boolean }) => void;
  setTutorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setPlacementOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useAgentActions({
  route,
  routeRef,
  activeSkill,
  activeTier,
  progressState,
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
}: UseAgentActionsOptions) {
  const [pointMode, setPointMode] = useState(false);
  const [pinnedContext, setPinnedContext] = useState<PinnedContext | null>(null);
  const [tutorPendingPrompt, setTutorPendingPrompt] = useState<string | null>(null);
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'incorrect' | null>(null);
  const [labCommand, setLabCommand] = useState<{ spec: TutorLabControlSpec; seq: number } | null>(null);
  const [injectedPractice, setInjectedPractice] = useState<{ question: Question; seq: number } | null>(null);
  const [pendingWhiteboard, setPendingWhiteboard] = useState<{
    wb: DesktopSavedWhiteboard;
    seq: number;
  } | null>(null);

  const practiceSnapRef = useRef<ActivePracticeSnapshot | null>(null);
  const toolSeqRef = useRef(0);
  const highlightRafRef = useRef<number>(0);
  const highlightTimerRef = useRef<number>(0);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (highlightRafRef.current) cancelAnimationFrame(highlightRafRef.current);
      window.clearTimeout(highlightTimerRef.current);
      highlightedElRef.current?.classList.remove('agent-spotlight');
    };
  }, []);

  const handlePracticeContextChange = useCallback((snap: ActivePracticeSnapshot | null) => {
    practiceSnapRef.current = snap;
    const nextStatus = snap ? snap.result : null;
    setPracticeStatus((prev) => (prev === nextStatus ? prev : nextStatus));
  }, []);

  const getLivePractice = useCallback(() => practiceSnapRef.current, []);
  const handleTogglePointMode = useCallback(() => setPointMode((v) => !v), []);
  const handleExitPointMode = useCallback(() => setPointMode(false), []);
  const handleClearPinned = useCallback(() => setPinnedContext(null), []);
  const handleConsumePendingPrompt = useCallback(() => setTutorPendingPrompt(null), []);
  const handleConsumeLabCommand = useCallback(() => setLabCommand(null), []);

  const askTutorWithPrompt = useCallback(
    (prompt: string) => {
      setTutorPendingPrompt(prompt);
      setTutorOpen(true);
    },
    [setTutorOpen]
  );

  const handlePinTarget = useCallback(
    (target: PinnedContext, autoAskPrompt?: string) => {
      setPinnedContext(target);
      setTutorOpen(true);
      if (autoAskPrompt) {
        setTutorPendingPrompt(autoAskPrompt);
      }
    },
    [setTutorOpen]
  );

  // Retryable rAF spotlight (~260ms) so NAVIGATE + HIGHLIGHT in the same reply always lands on the new view
  const handleHighlightOnScreen = useCallback((spec: TutorHighlightSpec) => {
    if (highlightRafRef.current) {
      cancelAnimationFrame(highlightRafRef.current);
      highlightRafRef.current = 0;
    }
    window.clearTimeout(highlightTimerRef.current);
    if (highlightedElRef.current) {
      highlightedElRef.current.classList.remove('agent-spotlight');
      highlightedElRef.current = null;
    }

    const selector = HIGHLIGHT_SELECTOR_MAP[spec.target];
    const startTime = performance.now();

    const trySpotlight = () => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) {
        highlightRafRef.current = 0;
        highlightedElRef.current = el;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('agent-spotlight');
        void el.offsetWidth;
        el.classList.add('agent-spotlight');
        highlightTimerRef.current = window.setTimeout(() => {
          el.classList.remove('agent-spotlight');
          if (highlightedElRef.current === el) {
            highlightedElRef.current = null;
          }
        }, 2600);
        return;
      }

      if (performance.now() - startTime < 260) {
        highlightRafRef.current = requestAnimationFrame(trySpotlight);
      } else {
        highlightRafRef.current = 0;
      }
    };

    highlightRafRef.current = requestAnimationFrame(trySpotlight);
  }, []);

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
    [navigate, routeRef]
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
    [activeSkill.id, getSkillProgress, routeRef, setAhaNote]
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
    [activeSkill.id, navigate, routeRef]
  );

  const handleRetryMistake = useCallback(
    (mistake: MistakeEntry) => {
      const seq = ++toolSeqRef.current;
      const retryQuestion: Question = {
        id: `mistake-retry-${mistake.id}-${seq}`,
        skillId: mistake.skillId,
        tier: 2,
        prompt: mistake.prompt,
        promptLatex: mistake.promptLatex,
        kind: mistake.correctAnswer.includes('/') ? 'fraction' : 'number',
        correctAnswer: mistake.correctAnswer,
        displayAnswerLatex: mistake.correctAnswer,
        visualHint:
          mistake.walkthroughSteps[0] ||
          'Take it step by step and double-check signs and arithmetic.',
        walkthroughSteps:
          mistake.walkthroughSteps.length > 0
            ? mistake.walkthroughSteps
            : [`Target answer: ${mistake.correctAnswer}`],
        encouragement: 'Nailed the retry! That slip is locked down.',
      };
      setInjectedPractice({ question: retryQuestion, seq });
      navigate({ view: 'lesson', skillId: mistake.skillId, step: 'practice' });
    },
    [navigate]
  );

  const handleAgentWorkspace = useCallback(
    (action: TutorWorkspaceAction) => {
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
    },
    [setPlacementOpen, setSettingsOpen, setSidebarOpen]
  );

  const openSavedWhiteboard = useCallback(
    (wb: DesktopSavedWhiteboard) => {
      setTutorOpen(true);
      setPendingWhiteboard({ wb, seq: ++toolSeqRef.current });
    },
    [setTutorOpen]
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

    const unresolvedMistakes = progressState.mistakes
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
      dailyStreak: progressState.dailyStreak,
      totalMinutes: progressState.totalMinutes,
      totalAnswered: progressState.totalAnswered,
      dueReviewSkills,
      weakestSkills,
      unresolvedMistakes,
      currentAhaNote,
    };
  }, [
    dueReviewSkillIds,
    getSkillProgress,
    progressState.mistakes,
    progressState.dailyStreak,
    progressState.totalMinutes,
    progressState.totalAnswered,
    route.view,
    activeSkill.id,
  ]);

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

  return {
    pointMode,
    pinnedContext,
    tutorPendingPrompt,
    practiceStatus,
    labCommand,
    injectedPractice,
    pendingWhiteboard,
    screenSnapshot,
    getLivePractice,
    handlePracticeContextChange,
    handleTogglePointMode,
    handleExitPointMode,
    handleClearPinned,
    handleConsumePendingPrompt,
    handleConsumeLabCommand,
    askTutorWithPrompt,
    handlePinTarget,
    handleHighlightOnScreen,
    handleAgentLabControl,
    handleAgentSaveNote,
    handleAgentInjectPractice,
    handleRetryMistake,
    handleAgentWorkspace,
    openSavedWhiteboard,
  };
}
