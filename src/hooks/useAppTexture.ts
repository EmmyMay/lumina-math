import { useCallback, useEffect, useState } from 'react';
import { getResolvedTheme, subscribeResolvedTheme } from './useColorScheme';

/**
 * Ported directly from LetAgents' film-grain surface texture system
 * (`useFilmGrainBehind` + `useAppAppearance`).
 *
 * Generates monochrome 160x160 noise tiles with opacity baked directly into
 * each pixel's alpha channel (`darkStrength = 0.045`, `lightStrength = 0.022`),
 * writes `--app-grain-dark`, `--app-grain-light`, active `--app-grain`, and
 * `data-texture` onto `<html>` so every surface paints crisp grain underneath
 * text at 120fps with zero overlay washout.
 */

export const TEXTURE_SURFACES = [
  { id: 'background', label: 'Backgrounds', note: 'Main canvas, sidebar, and page backdrops.' },
  { id: 'cards', label: 'Cards & panels', note: 'Lesson cards, exercises, controls, and surfaces.' },
  { id: 'menus', label: 'Menus & dialogs', note: 'Command palette, settings, and floating sheets.' },
  { id: 'bubbles', label: 'Agent messages', note: 'Tutor bubbles and response cards.' },
] as const;

export type TextureSurface = (typeof TEXTURE_SURFACES)[number]['id'];

const SURFACES_KEY = 'lumina-textured-surfaces-v1';
const ALL_SURFACES: TextureSurface[] = TEXTURE_SURFACES.map((s) => s.id);
const DEFAULT_SURFACES: TextureSurface[] = ['background', 'cards', 'menus', 'bubbles'];

export const DARK_GRAIN_STRENGTH = 0.045;
export const LIGHT_GRAIN_STRENGTH = 0.022;

// Cache generated grain tiles per strength so the canvas work runs once per session.
const behindTiles = new Map<number, string>();

export function generateFilmGrainTile(strength = DARK_GRAIN_STRENGTH): string {
  if (typeof document === 'undefined') return '';
  const cached = behindTiles.get(strength);
  if (cached) return `url(${cached})`;

  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const ctx = typeof tile.getContext === 'function' ? tile.getContext('2d') : null;
  if (!ctx) return '';

  const image = ctx.createImageData(160, 160);
  const alpha = Math.round(255 * strength);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.random() * 255;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = alpha;
  }
  ctx.putImageData(image, 0, 0);
  const url = tile.toDataURL();
  behindTiles.set(strength, url);
  return `url(${url})`;
}

export function readStoredTextureSurfaces(): TextureSurface[] {
  try {
    const raw = window.localStorage.getItem(SURFACES_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return ALL_SURFACES.filter((id) => parsed.includes(id));
      }
    }
  } catch {
    // ignore storage failures
  }
  return [...DEFAULT_SURFACES];
}

function writeStoredTextureSurfaces(surfaces: TextureSurface[]): void {
  try {
    window.localStorage.setItem(SURFACES_KEY, JSON.stringify(surfaces));
  } catch {
    // ignore storage failures
  }
}

const listeners = new Set<(surfaces: TextureSurface[]) => void>();
let currentSurfaces: TextureSurface[] | null = null;

function getCurrentSurfaces(): TextureSurface[] {
  if (!currentSurfaces) {
    currentSurfaces = typeof window !== 'undefined' ? readStoredTextureSurfaces() : [...DEFAULT_SURFACES];
  }
  return currentSurfaces;
}

function applyRootTexture(
  surfaces: TextureSurface[],
  darkGrainCss: string,
  lightGrainCss: string,
  resolvedTheme: 'light' | 'dark'
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.texture = surfaces.join(' ');
  root.style.setProperty?.('--app-grain-dark', darkGrainCss || 'none');
  root.style.setProperty?.('--app-grain-light', lightGrainCss || 'none');
  const activeGrain = resolvedTheme === 'light' ? lightGrainCss : darkGrainCss;
  root.style.setProperty?.('--app-grain', activeGrain || 'none');
}

export function useAppTexture(
  darkStrength = DARK_GRAIN_STRENGTH,
  lightStrength = LIGHT_GRAIN_STRENGTH
) {
  const [surfaces, setSurfacesState] = useState<TextureSurface[]>(() => getCurrentSurfaces());

  useEffect(() => {
    const darkGrain = generateFilmGrainTile(darkStrength);
    const lightGrain = generateFilmGrainTile(lightStrength);
    applyRootTexture(getCurrentSurfaces(), darkGrain, lightGrain, getResolvedTheme());

    const onUpdate = (next: TextureSurface[]) => {
      setSurfacesState(next);
      applyRootTexture(next, darkGrain, lightGrain, getResolvedTheme());
    };
    listeners.add(onUpdate);

    const unsubTheme = subscribeResolvedTheme((resolved) => {
      applyRootTexture(getCurrentSurfaces(), darkGrain, lightGrain, resolved);
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === SURFACES_KEY) {
        const next = readStoredTextureSurfaces();
        currentSurfaces = next;
        for (const fn of listeners) fn(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(onUpdate);
      unsubTheme();
      window.removeEventListener('storage', onStorage);
    };
  }, [darkStrength, lightStrength]);

  const setSurfaces = useCallback(
    (next: TextureSurface[]) => {
      const clean = ALL_SURFACES.filter((id) => next.includes(id));
      currentSurfaces = clean;
      writeStoredTextureSurfaces(clean);
      const darkGrain = generateFilmGrainTile(darkStrength);
      const lightGrain = generateFilmGrainTile(lightStrength);
      applyRootTexture(clean, darkGrain, lightGrain, getResolvedTheme());
      for (const fn of listeners) fn(clean);
    },
    [darkStrength, lightStrength]
  );

  const toggleSurface = useCallback(
    (id: TextureSurface) => {
      const cur = getCurrentSurfaces();
      setSurfaces(cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]);
    },
    [setSurfaces]
  );

  const setAll = useCallback(
    (enabled: boolean) => {
      setSurfaces(enabled ? [...ALL_SURFACES] : []);
    },
    [setSurfaces]
  );

  return {
    surfaces,
    isTextured: (id: TextureSurface) => surfaces.includes(id),
    allTextured: surfaces.length === ALL_SURFACES.length,
    anyTextured: surfaces.length > 0,
    toggleSurface,
    setAll,
  };
}
