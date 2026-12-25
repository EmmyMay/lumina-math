import { useCallback, useEffect, useRef, useState } from 'react';
import type { DbFullBackup, DbProgressSnapshot } from '../../shared/ipcTypes';
import type {
  MistakeEntry,
  Question,
  SkillProgress,
  TierId,
  UserProgressState,
} from '../types/math';
import { hydrateFromDesktopFile, savePersistedJson } from './desktopStorage';

const STORAGE_KEY = 'lumina-math-progress-v1';
const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];
const MAX_MISTAKES = 200;

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00`);
  const db = new Date(`${b}T00:00:00`);
  return Math.round((db.getTime() - da.getTime()) / (1000 * 60 * 60 * 24));
}

export function createEmptySkillProgress(skillId: string): SkillProgress {
  return {
    skillId,
    smartScore: 0,
    attempts: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    lastPracticedAt: null,
    nextReviewAt: null,
    srsStage: 0,
    completedChallenges: [],
    ahaNote: '',
  };
}

const DEFAULT_STATE: UserProgressState = {
  version: 1,
  skills: {},
  mistakes: [],
  dailyStreak: 0,
  lastActiveDate: null,
  totalMinutes: 0,
  totalAnswered: 0,
  placementCompleted: false,
  recommendedTierId: 'tier-foundations',
};

function normalizeProgressState(
  parsed: Partial<UserProgressState> | Partial<DbProgressSnapshot> | Record<string, unknown>
): UserProgressState {
  const raw = parsed as Partial<UserProgressState>;
  return {
    ...DEFAULT_STATE,
    ...raw,
    skills:
      raw.skills && typeof raw.skills === 'object' && !Array.isArray(raw.skills)
        ? raw.skills
        : {},
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.slice(0, MAX_MISTAKES) : [],
    recommendedTierId: (raw.recommendedTierId as TierId | undefined) ?? 'tier-foundations',
  };
}

function loadState(): UserProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    return normalizeProgressState(parsed);
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * Empathetic SmartScore delta:
 * - Rewards consistent understanding smoothly (0 -> 50 -> 80 -> 100).
 * - Never harshly wipes progress on a mistake (-3 to -6 max, never below 0).
 */
export function computeNextSmartScore(
  current: number,
  isCorrect: boolean,
  newStreak: number
): number {
  if (isCorrect) {
    if (current < 45) return Math.min(100, current + 12 + Math.min(4, newStreak));
    if (current < 75) return Math.min(100, current + 8 + Math.min(3, newStreak));
    if (current < 90) return Math.min(100, current + 5 + (newStreak >= 3 ? 2 : 0));
    return Math.min(100, current + 4);
  } else {
    if (current <= 20) return Math.max(0, current - 2);
    if (current <= 60) return Math.max(0, current - 4);
    return Math.max(0, current - 6);
  }
}

export function getQuestionTierForScore(smartScore: number): 1 | 2 | 3 {
  if (smartScore < 48) return 1;
  if (smartScore < 80) return 2;
  return 3;
}

export function useProgressStore() {
  const [state, setState] = useState<UserProgressState>(loadState);
  const hydratedRef = useRef<boolean>(!window.luminaDesktop);
  const skipNextSaveRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number>(0);
  const hasPendingDbSaveRef = useRef<boolean>(false);
  const latestStateRef = useRef<UserProgressState>(state);
  latestStateRef.current = state;

  // Hydrate from Electron SQLite BEFORE enabling writes (prevents empty mount state from wiping DB!)
  useEffect(() => {
    let active = true;
    const db = window.luminaDesktop?.db;
    if (db) {
      db.loadProgress()
        .then((loaded) => {
          if (!active) return;
          if (loaded && typeof loaded === 'object') {
            skipNextSaveRef.current = true;
            setState(normalizeProgressState(loaded));
          }
          hydratedRef.current = true;
        })
        .catch(() => {
          if (active) hydratedRef.current = true;
        });
      return () => {
        active = false;
      };
    }

    hydrateFromDesktopFile<Partial<UserProgressState>>(STORAGE_KEY, (parsed) => {
      if (!active || !parsed || typeof parsed !== 'object') return;
      skipNextSaveRef.current = true;
      setState(normalizeProgressState(parsed));
    }).finally(() => {
      if (active) hydratedRef.current = true;
    });

    return () => {
      active = false;
    };
  }, []);

  // Flush any pending debounced SQLite write immediately before window close or reload
  useEffect(() => {
    const flushDb = () => {
      if (!hasPendingDbSaveRef.current) return;
      window.clearTimeout(saveTimerRef.current);
      hasPendingDbSaveRef.current = false;
      window.luminaDesktop?.db?.saveProgress(latestStateRef.current).catch(() => {
        // ignore teardown errors
      });
    };
    window.addEventListener('beforeunload', flushDb);
    window.addEventListener('pagehide', flushDb);
    return () => {
      window.removeEventListener('beforeunload', flushDb);
      window.removeEventListener('pagehide', flushDb);
    };
  }, []);

  // Persist after hydration completes:
  // On Electron, write localStorage cache + SQLite normalized tables ONLY (eliminates duplicate kv_settings writes).
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore quota errors
      }
      return;
    }

    const db = window.luminaDesktop?.db;
    if (db) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore quota errors
      }

      window.clearTimeout(saveTimerRef.current);
      hasPendingDbSaveRef.current = true;
      saveTimerRef.current = window.setTimeout(() => {
        hasPendingDbSaveRef.current = false;
        db.saveProgress(state).catch(() => {
          // ignore sqlite background sync errors cleanly
        });
      }, 220);

      return () => {
        window.clearTimeout(saveTimerRef.current);
      };
    }

    savePersistedJson(STORAGE_KEY, state);
  }, [state]);

  // Gently accumulate study minutes only when window is visible, focused, and user is active (<120s idle)
  useEffect(() => {
    let cancelled = false;
    const recordMinuteIfActive = async () => {
      if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
      const getIdle = window.luminaDesktop?.getSystemIdleTime;
      if (getIdle) {
        try {
          const idleSec = await getIdle();
          if (cancelled || idleSec >= 120) return;
        } catch {
          // fall back to visibility + focus gate
        }
      }
      if (cancelled) return;
      setState((prev) => ({ ...prev, totalMinutes: prev.totalMinutes + 1 }));
      window.luminaDesktop?.db?.recordStudyMinute(todayKey()).catch(() => {});
    };

    const interval = window.setInterval(() => {
      void recordMinuteIfActive();
    }, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const touchActivity = (prev: UserProgressState): Pick<UserProgressState, 'dailyStreak' | 'lastActiveDate'> => {
    const today = todayKey();
    if (prev.lastActiveDate === today) {
      return { dailyStreak: Math.max(1, prev.dailyStreak), lastActiveDate: today };
    }
    if (prev.lastActiveDate && daysBetween(prev.lastActiveDate, today) === 1) {
      return { dailyStreak: prev.dailyStreak + 1, lastActiveDate: today };
    }
    return { dailyStreak: 1, lastActiveDate: today };
  };

  const getSkillProgress = useCallback(
    (skillId: string): SkillProgress =>
      state.skills[skillId] ?? createEmptySkillProgress(skillId),
    [state.skills]
  );

  const recordAnswer = useCallback(
    (skillId: string, question: Question, userAnswer: string, isCorrect: boolean) => {
      const now = Date.now();
      const dateKey = todayKey();
      window.luminaDesktop?.db
        ?.recordAttempt(
          {
            id: `att-${now}-${Math.random().toString(36).slice(2, 7)}`,
            skillId,
            tier: question.tier,
            kind: question.kind,
            prompt: question.prompt,
            promptLatex: question.promptLatex,
            userAnswer: userAnswer.trim() || '(blank)',
            correctAnswer: question.correctAnswer,
            isCorrect,
            createdAt: now,
          },
          dateKey
        )
        .catch(() => {});

      setState((prev) => {
        const existing = prev.skills[skillId] ?? createEmptySkillProgress(skillId);
        const nextStreak = isCorrect ? existing.streak + 1 : 0;
        const nextSmartScore = computeNextSmartScore(
          existing.smartScore,
          isCorrect,
          nextStreak
        );

        let nextSrsStage = existing.srsStage;
        let nextReviewAt = existing.nextReviewAt;
        if (isCorrect && nextSmartScore >= 60) {
          nextSrsStage = Math.min(SRS_INTERVAL_DAYS.length - 1, existing.srsStage + (nextSmartScore >= 80 ? 1 : 0));
          const days = SRS_INTERVAL_DAYS[nextSrsStage];
          nextReviewAt = now + days * 24 * 60 * 60 * 1000;
        } else if (!isCorrect) {
          nextSrsStage = Math.max(0, existing.srsStage - 1);
          nextReviewAt = now + 24 * 60 * 60 * 1000;
        }

        const updatedSkill: SkillProgress = {
          ...existing,
          smartScore: nextSmartScore,
          attempts: existing.attempts + 1,
          correct: existing.correct + (isCorrect ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(existing.bestStreak, nextStreak),
          lastPracticedAt: now,
          nextReviewAt,
          srsStage: nextSrsStage,
        };

        let nextMistakes = prev.mistakes;
        if (!isCorrect) {
          const entry: MistakeEntry = {
            id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
            skillId,
            prompt: question.prompt,
            promptLatex: question.promptLatex,
            userAnswer: userAnswer.trim() || '(blank)',
            correctAnswer: question.correctAnswer,
            walkthroughSteps: question.walkthroughSteps,
            timestamp: now,
            resolved: false,
          };
          nextMistakes = [entry, ...prev.mistakes].slice(0, MAX_MISTAKES);
        }

        return {
          ...prev,
          ...touchActivity(prev),
          totalAnswered: prev.totalAnswered + 1,
          skills: {
            ...prev.skills,
            [skillId]: updatedSkill,
          },
          mistakes: nextMistakes,
        };
      });
    },
    []
  );

  const toggleChallenge = useCallback((skillId: string, challengeId: number) => {
    setState((prev) => {
      const existing = prev.skills[skillId] ?? createEmptySkillProgress(skillId);
      const has = existing.completedChallenges.includes(challengeId);
      const completedChallenges = has
        ? existing.completedChallenges.filter((id) => id !== challengeId)
        : [...existing.completedChallenges, challengeId];
      // Small intuition boost for exploring the shader lab!
      const bonusScore =
        !has && existing.smartScore < 20 ? Math.min(20, existing.smartScore + 6) : existing.smartScore;
      return {
        ...prev,
        ...touchActivity(prev),
        skills: {
          ...prev.skills,
          [skillId]: {
            ...existing,
            smartScore: bonusScore,
            completedChallenges,
            lastPracticedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const setAhaNote = useCallback((skillId: string, note: string) => {
    setState((prev) => {
      const existing = prev.skills[skillId] ?? createEmptySkillProgress(skillId);
      return {
        ...prev,
        skills: {
          ...prev.skills,
          [skillId]: {
            ...existing,
            ahaNote: note,
          },
        },
      };
    });
  }, []);

  const resolveMistake = useCallback((mistakeId: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, resolved: !m.resolved } : m
      ),
    }));
  }, []);

  /** Idempotently marks a mistake resolved (never toggles back to unresolved). */
  const markMistakeResolved = useCallback((mistakeId: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, resolved: true } : m
      ),
    }));
  }, []);

  const deleteMistake = useCallback((mistakeId: string) => {
    window.luminaDesktop?.db?.deleteMistake(mistakeId).catch(() => {});
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }));
  }, []);

  const completePlacement = useCallback((recommendedTierId: TierId, masteredSkillIds: string[]) => {
    const now = Date.now();
    setState((prev) => {
      const nextSkills = { ...prev.skills };
      for (const sid of masteredSkillIds) {
        const existing = nextSkills[sid] ?? createEmptySkillProgress(sid);
        if (existing.smartScore < 70) {
          nextSkills[sid] = {
            ...existing,
            smartScore: 72,
            lastPracticedAt: now,
            nextReviewAt: now + 7 * 24 * 60 * 60 * 1000,
            srsStage: 2,
          };
        }
      }
      return {
        ...prev,
        ...touchActivity(prev),
        placementCompleted: true,
        recommendedTierId,
        skills: nextSkills,
      };
    });
  }, []);

  const exportJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const exportFullBackupJson = useCallback(async (): Promise<string> => {
    const db = window.luminaDesktop?.db;
    if (db?.exportFullBackup) {
      const full = await db.exportFullBackup();
      return JSON.stringify(full, null, 2);
    }
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importJson = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return false;

      // Full SQLite backup format (`lumina-full-backup-v1`)
      if (
        parsed.format === 'lumina-full-backup-v1' &&
        parsed.progress &&
        typeof parsed.progress === 'object'
      ) {
        const prog = parsed.progress as Partial<UserProgressState>;
        if (!prog.skills || typeof prog.skills !== 'object' || Array.isArray(prog.skills)) {
          return false;
        }
        const next = normalizeProgressState(prog);
        hydratedRef.current = true;
        window.clearTimeout(saveTimerRef.current);
        hasPendingDbSaveRef.current = false;
        skipNextSaveRef.current = true;
        setState(next);

        const db = window.luminaDesktop?.db;
        if (db?.importFullBackup) {
          db.importFullBackup(parsed as unknown as DbFullBackup).catch(() => {});
        } else if (db?.saveProgress) {
          db.saveProgress(next, true).catch(() => {});
        } else {
          savePersistedJson(STORAGE_KEY, next);
        }
        return true;
      }

      // Progress-only JSON snapshot format
      const snap = parsed as Partial<UserProgressState>;
      if (
        !snap.skills ||
        typeof snap.skills !== 'object' ||
        Array.isArray(snap.skills)
      ) {
        return false;
      }
      const next = normalizeProgressState(snap);
      hydratedRef.current = true;
      window.clearTimeout(saveTimerRef.current);
      hasPendingDbSaveRef.current = false;
      skipNextSaveRef.current = true;
      setState(next);

      const db = window.luminaDesktop?.db;
      if (db?.saveProgress) {
        // replaceAll = true prevents stale SQLite skills/mistakes from resurrecting
        db.saveProgress(next, true).catch(() => {});
      } else {
        savePersistedJson(STORAGE_KEY, next);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    hydratedRef.current = true;
    window.clearTimeout(saveTimerRef.current);
    hasPendingDbSaveRef.current = false;
    const fresh: UserProgressState = { ...DEFAULT_STATE, skills: {}, mistakes: [] };
    skipNextSaveRef.current = true;
    setState(fresh);

    const db = window.luminaDesktop?.db;
    if (db) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // ignore quota errors
      }
      db.resetProgress().catch(() => {});
    } else {
      savePersistedJson(STORAGE_KEY, fresh);
    }
  }, []);

  const dueReviewSkillIds = Object.values(state.skills)
    .filter((s) => s.nextReviewAt !== null && s.nextReviewAt <= Date.now() && s.smartScore >= 40)
    .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0))
    .map((s) => s.skillId);

  return {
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
  };
}
