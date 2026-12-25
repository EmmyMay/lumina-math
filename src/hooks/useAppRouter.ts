import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { LabId } from '../types/math';
import { ALL_SKILLS, getSkillById } from '../curriculum/roadmap';
import { buildPath, parseRoute, type AppRoute, type LessonStep } from '../utils/router';
import { isElectronDesktop } from '../utils/tutorClient';

export function plainMathTitle(title: string): string {
  return title
    .replace(/\$/g, '')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ');
}

interface UseAppRouterOptions {
  initialLastPath?: string;
  mainScrollRef: RefObject<HTMLDivElement | null>;
}

export function useAppRouter({ initialLastPath, mainScrollRef }: UseAppRouterOptions) {
  const [route, setRoute] = useState<AppRoute>(() => {
    const urlPath = window.location.pathname;
    if (urlPath && urlPath !== '/' && urlPath !== '/index.html') {
      return parseRoute(urlPath);
    }
    if (isElectronDesktop() && initialLastPath) {
      return parseRoute(initialLastPath);
    }
    return parseRoute(urlPath);
  });
  const [lessonDir, setLessonDir] = useState<'enter' | 'next' | 'prev'>('enter');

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
  }, [mainScrollRef]);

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

  return {
    route,
    routeRef,
    lessonDir,
    navigate,
    openSkill,
    openLab,
    changeLessonStep,
  };
}
