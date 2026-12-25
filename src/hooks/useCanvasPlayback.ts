import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentCanvasSpec, UserStroke } from '../utils/tutor/types';
import { drawScene } from '../utils/canvas/canvasPrimitives';

const STEP_DURATION_MS = 680;
const STEP_HOLD_MS = 950;

export interface UseCanvasPlaybackOptions {
  spec: AgentCanvasSpec | null;
  resolvedSpecKey: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  hostRef: React.RefObject<HTMLDivElement | null>;
  strokesRef: React.MutableRefObject<UserStroke[]>;
  activeStrokeRef: React.MutableRefObject<UserStroke | null>;
  hoverCoordRef: React.MutableRefObject<[number, number] | null>;
  paramValuesRef: React.MutableRefObject<Record<string, number>>;
  isLightRef: React.MutableRefObject<boolean>;
}

export function useCanvasPlayback({
  spec,
  resolvedSpecKey,
  canvasRef,
  hostRef,
  strokesRef,
  activeStrokeRef,
  hoverCoordRef,
  paramValuesRef,
  isLightRef,
}: UseCanvasPlaybackOptions) {
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(Boolean(spec && spec.steps.length > 0));
  const sizeRef = useRef<{ w: number; h: number }>({ w: 380, h: 240 });
  const specRef = useRef<AgentCanvasSpec | null>(spec);
  specRef.current = spec;

  const animStateRef = useRef<{
    stepIdx: number;
    elapsedMs: number;
    lastNow: number;
    playing: boolean;
  }>({
    stepIdx: 0,
    elapsedMs: 0,
    lastNow: performance.now(),
    playing: Boolean(spec && spec.steps.length > 0),
  });

  const kickRef = useRef<() => void>(() => {});
  const kickPaint = useCallback(() => {
    kickRef.current();
  }, []);

  // Reset playback cleanly ONLY when a genuinely new illustration arrives
  useEffect(() => {
    const shouldPlay = Boolean(specRef.current && specRef.current.steps.length > 0);
    setActiveStep(0);
    setPlaying(shouldPlay);
    animStateRef.current = {
      stepIdx: 0,
      elapsedMs: 0,
      lastNow: performance.now(),
      playing: shouldPlay,
    };
    kickPaint();
  }, [resolvedSpecKey, kickPaint]);

  useEffect(() => {
    if (animStateRef.current.stepIdx !== activeStep) {
      animStateRef.current.stepIdx = activeStep;
      animStateRef.current.elapsedMs = 0;
      animStateRef.current.lastNow = performance.now();
    }
    kickPaint();
  }, [activeStep, kickPaint]);

  useEffect(() => {
    animStateRef.current.playing = playing;
    animStateRef.current.lastNow = performance.now();
    kickPaint();
  }, [playing, kickPaint]);

  // Mount ResizeObserver + on-demand rAF loop once
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;

    const frame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const curSpec = specRef.current;
      const { w, h } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const state = animStateRef.current;
      const dtMs = Math.min(80, Math.max(0, now - state.lastNow));
      state.lastNow = now;
      if (state.playing) {
        state.elapsedMs += dtMs;
      }

      const curIdx =
        curSpec && curSpec.steps.length > 0
          ? Math.min(state.stepIdx, curSpec.steps.length - 1)
          : 0;
      const curProgress = state.playing
        ? Math.min(1, state.elapsedMs / STEP_DURATION_MS)
        : state.elapsedMs > 0
          ? Math.min(1, state.elapsedMs / STEP_DURATION_MS)
          : 1;

      const allStrokes = activeStrokeRef.current
        ? [...strokesRef.current, activeStrokeRef.current]
        : strokesRef.current;

      const { hasPulse } = drawScene(ctx, {
        spec: curSpec,
        width: w,
        height: h,
        activeStep: curIdx,
        stepProgress: curProgress,
        nowMs: now,
        strokes: allStrokes,
        hoverCoord: activeStrokeRef.current ? null : hoverCoordRef.current,
        paramValues: paramValuesRef.current,
        isLight: isLightRef.current,
      });

      let needsContinuousRaf = hasPulse;

      if (curSpec && curSpec.steps.length > 0 && state.playing) {
        if (curProgress < 1) {
          needsContinuousRaf = true;
        } else if (curIdx < curSpec.steps.length - 1) {
          if (state.elapsedMs >= STEP_DURATION_MS + STEP_HOLD_MS) {
            const nextIdx = curIdx + 1;
            state.stepIdx = nextIdx;
            state.elapsedMs = 0;
            setActiveStep(nextIdx);
          }
          needsContinuousRaf = true;
        } else if (state.elapsedMs >= STEP_DURATION_MS) {
          state.playing = false;
          setPlaying(false);
        }
      }

      if (needsContinuousRaf) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const kick = () => {
      if (!disposed && !rafId) {
        animStateRef.current.lastNow = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };
    kickRef.current = kick;

    const applySize = (cssW: number, cssH: number) => {
      const w = Math.max(200, Math.round(cssW));
      const h = Math.max(160, Math.round(cssH));
      sizeRef.current = { w, h };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      kick();
    };

    applySize(host.clientWidth || 380, host.clientHeight || 240);
    const ro = new ResizeObserver((entries) => {
      const e = entries[0];
      if (!e) return;
      applySize(e.contentRect.width, e.contentRect.height);
    });
    ro.observe(host);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [activeStrokeRef, canvasRef, hostRef, hoverCoordRef, isLightRef, paramValuesRef, strokesRef]);

  const handleReplay = useCallback(() => {
    setActiveStep(0);
    setPlaying(true);
    animStateRef.current.stepIdx = 0;
    animStateRef.current.elapsedMs = 0;
    animStateRef.current.lastNow = performance.now();
    animStateRef.current.playing = true;
    kickPaint();
  }, [kickPaint]);

  const handleTogglePlay = useCallback(() => {
    const curSpec = specRef.current;
    if (!curSpec || curSpec.steps.length === 0) return;
    if (
      !playing &&
      activeStep >= curSpec.steps.length - 1 &&
      animStateRef.current.elapsedMs >= STEP_DURATION_MS
    ) {
      handleReplay();
      return;
    }
    setPlaying((p) => !p);
    kickPaint();
  }, [activeStep, handleReplay, kickPaint, playing]);

  const goToStep = useCallback((idx: number) => {
    setPlaying(false);
    setActiveStep(idx);
  }, []);

  return {
    activeStep,
    playing,
    sizeRef,
    kickPaint,
    handleReplay,
    handleTogglePlay,
    goToStep,
  };
}
