import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type ColorSchemePref = 'system' | 'light' | 'dark';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

const SCHEME_KEY = 'lumina-color-scheme';

function getStoredScheme(): ColorSchemePref {
  try {
    const val = window.localStorage.getItem(SCHEME_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore storage failures
  }
  return 'system';
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(pref: ColorSchemePref, systemDark: boolean): 'light' | 'dark' {
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;
}

function syncDesktopTheme(pref: ColorSchemePref): void {
  if (typeof window === 'undefined') return;
  const desktop = window.luminaDesktop;
  if (!desktop) return;
  try {
    desktop.setThemeSource?.(pref)?.catch(() => {});
    desktop.writeStateKey?.(SCHEME_KEY, pref)?.catch(() => {});
  } catch {
    // ignore preload/IPC failures
  }
}

const listeners = new Set<(pref: ColorSchemePref) => void>();
const resolvedListeners = new Set<(resolved: 'light' | 'dark') => void>();
let currentScheme: ColorSchemePref | null = null;
let activeTransitionCleanup = 0;

function readScheme(): ColorSchemePref {
  if (!currentScheme) {
    currentScheme = typeof window !== 'undefined' ? getStoredScheme() : 'system';
  }
  return currentScheme;
}

export function getResolvedTheme(): 'light' | 'dark' {
  return resolveTheme(readScheme(), getSystemDark());
}

export function subscribeResolvedTheme(fn: (resolved: 'light' | 'dark') => void): () => void {
  resolvedListeners.add(fn);
  return () => {
    resolvedListeners.delete(fn);
  };
}

function notifyResolvedTheme(pref: ColorSchemePref, systemDark = getSystemDark()): void {
  const resolved = resolveTheme(pref, systemDark);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.resolvedTheme = resolved;
  }
  for (const fn of resolvedListeners) {
    fn(resolved);
  }
}

function applySchemeToDom(pref: ColorSchemePref): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
  document.documentElement.style.colorScheme = pref === 'system' ? 'light dark' : pref;
  try {
    if (pref === 'system') {
      window.localStorage.removeItem(SCHEME_KEY);
    } else {
      window.localStorage.setItem(SCHEME_KEY, pref);
    }
  } catch {
    // ignore storage failures
  }
  syncDesktopTheme(pref);
  notifyResolvedTheme(pref);
}

function commitSchemeChange(next: ColorSchemePref, origin?: ThemeTransitionOrigin): void {
  const prevResolved = resolveTheme(readScheme(), getSystemDark());
  const nextResolved = resolveTheme(next, getSystemDark());

  const applyAll = () => {
    currentScheme = next;
    applySchemeToDom(next);
    flushSync(() => {
      for (const fn of listeners) fn(next);
    });
  };

  if (typeof document === 'undefined' || prevResolved === nextResolved) {
    currentScheme = next;
    applySchemeToDom(next);
    for (const fn of listeners) fn(next);
    return;
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const startVT = (
    document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    }
  ).startViewTransition;

  if (typeof startVT !== 'function') {
    applyAll();
    return;
  }

  const root = document.documentElement;
  window.clearTimeout(activeTransitionCleanup);

  if (!prefersReduced && origin && (origin.x > 0 || origin.y > 0)) {
    const maxR = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y)
    );
    root.style.setProperty('--theme-x', `${Math.round(origin.x)}px`);
    root.style.setProperty('--theme-y', `${Math.round(origin.y)}px`);
    root.style.setProperty('--theme-r', `${Math.ceil(maxR)}px`);
    root.dataset.themeTransition = 'radial';
  } else {
    root.dataset.themeTransition = 'fade';
  }

  try {
    const transition = startVT.call(document, applyAll);
    const cleanup = () => {
      delete root.dataset.themeTransition;
    };
    transition.finished.then(cleanup, cleanup);
    // Safety net cleanup in case a rapid click interrupts an in-flight transition
    activeTransitionCleanup = window.setTimeout(cleanup, 700);
  } catch {
    delete root.dataset.themeTransition;
    applyAll();
  }
}

export function useColorScheme() {
  const [scheme, setSchemeState] = useState<ColorSchemePref>(() => readScheme());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemDark());

  useEffect(() => {
    applySchemeToDom(readScheme());

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMqChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
      notifyResolvedTheme(readScheme(), e.matches);
    };
    mq.addEventListener('change', onMqChange);

    const onUpdate = (next: ColorSchemePref) => setSchemeState(next);
    listeners.add(onUpdate);

    const onStorage = (e: StorageEvent) => {
      if (e.key === SCHEME_KEY) {
        const next = getStoredScheme();
        currentScheme = next;
        applySchemeToDom(next);
        for (const fn of listeners) fn(next);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onMqChange);
      listeners.delete(onUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setScheme = useCallback((next: ColorSchemePref, origin?: ThemeTransitionOrigin) => {
    commitSchemeChange(next, origin);
  }, []);

  const resolvedTheme: 'light' | 'dark' = resolveTheme(scheme, systemDark);

  const toggleLightDark = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      commitSchemeChange(resolvedTheme === 'dark' ? 'light' : 'dark', origin);
    },
    [resolvedTheme]
  );

  return {
    scheme,
    systemDark,
    resolvedTheme,
    setScheme,
    toggleLightDark,
  };
}
