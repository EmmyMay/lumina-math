import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePref = 'system' | 'light' | 'dark';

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
}

const listeners = new Set<(pref: ColorSchemePref) => void>();
let currentScheme: ColorSchemePref | null = null;

function readScheme(): ColorSchemePref {
  if (!currentScheme) {
    currentScheme = typeof window !== 'undefined' ? getStoredScheme() : 'system';
  }
  return currentScheme;
}

export function useColorScheme() {
  const [scheme, setSchemeState] = useState<ColorSchemePref>(() => readScheme());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemDark());

  useEffect(() => {
    applySchemeToDom(readScheme());

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMqChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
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

  const setScheme = useCallback((next: ColorSchemePref) => {
    currentScheme = next;
    applySchemeToDom(next);
    for (const fn of listeners) fn(next);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    scheme === 'system' ? (systemDark ? 'dark' : 'light') : scheme;

  const toggleLightDark = useCallback(() => {
    setScheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setScheme]);

  return {
    scheme,
    systemDark,
    resolvedTheme,
    setScheme,
    toggleLightDark,
  };
}
