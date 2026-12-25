import { evaluateMathExpr } from '../tutor/mathExprEval';
import type { CanvasCoordExpr } from '../tutor/types';

export interface CanvasPadding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface LabelBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const DEFAULT_X_RANGE: [number, number] = [-6, 6];
export const DEFAULT_Y_RANGE: [number, number] = [-4, 4];
export const DEFAULT_CANVAS_PAD: CanvasPadding = {
  left: 26,
  right: 20,
  top: 20,
  bottom: 24,
};

/** Hard upper bound on axis/grid/number-line ticks to guarantee termination even on 1e16 ranges. */
export const MAX_TICKS = 120;

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(10, 132, 255, ${alpha})`;
}

export function niceStep(span: number, targetTicks = 8): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const clampedTarget = Math.min(MAX_TICKS, Math.max(1, targetTicks));
  const rough = span / clampedTarget;
  if (!Number.isFinite(rough) || rough <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-12))));
  const norm = rough / pow;
  let step: number;
  if (norm < 1.5) step = pow;
  else if (norm < 3.5) step = 2 * pow;
  else if (norm < 7.5) step = 5 * pow;
  else step = 10 * pow;
  // Guarantee step produces at most MAX_TICKS ticks across span
  if (span / step > MAX_TICKS) {
    step = span / MAX_TICKS;
  }
  return Number.isFinite(step) && step > 0 ? step : 1;
}

/**
 * Generates tick positions in [min, max] safely with an integer loop counter
 * bounded by MAX_TICKS so huge ranges (e.g. 1e16) can never infinite-loop.
 */
export function generateTicks(min: number, max: number, maxTicks = MAX_TICKS): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [];
  const cap = Math.min(MAX_TICKS, Math.max(1, Math.floor(maxTicks)));
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return [];

  let step = niceStep(span, Math.min(8, cap));
  if (span / step > cap) {
    step = span / cap;
  }

  // If min is so large relative to step that min + step === min in IEEE-754, widen step
  const maxAbs = Math.max(Math.abs(min), Math.abs(max));
  const minRepresentableStep = maxAbs * Number.EPSILON * 4;
  if (step <= minRepresentableStep) {
    step = span / Math.min(8, cap);
    if (step <= minRepresentableStep || !Number.isFinite(step)) {
      return [min, max];
    }
  }

  const firstIdx = Math.ceil(min / step);
  const firstTick = firstIdx * step;
  const ticks: number[] = [];
  const eps = step * 1e-6;

  for (let i = 0; i <= cap; i++) {
    const v = firstTick + i * step;
    if (v > max + eps) break;
    if (v >= min - eps) {
      const snapped = Math.abs(v) < step * 1e-9 ? 0 : v;
      if (ticks.length === 0 || ticks[ticks.length - 1] !== snapped) {
        ticks.push(snapped);
      }
    }
  }
  return ticks;
}

export function formatTick(v: number): string {
  if (!Number.isFinite(v)) return '';
  if (Math.abs(v) < 1e-9) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e6 || (abs > 0 && abs < 1e-3)) {
    return v.toExponential(1).replace(/\.0e/, 'e').replace(/e\+/, 'e');
  }
  if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
  return Number(v.toFixed(2)).toString();
}

export function toCanvasXY(
  mx: number,
  my: number,
  w: number,
  h: number,
  xRange: [number, number],
  yRange: [number, number],
  pad: CanvasPadding = DEFAULT_CANVAS_PAD
): [number, number] {
  const plotW = Math.max(1, w - pad.left - pad.right);
  const plotH = Math.max(1, h - pad.top - pad.bottom);
  const xSpan = Math.max(1e-9, xRange[1] - xRange[0]);
  const ySpan = Math.max(1e-9, yRange[1] - yRange[0]);
  const cx = pad.left + ((mx - xRange[0]) / xSpan) * plotW;
  const cy = pad.top + ((yRange[1] - my) / ySpan) * plotH;
  return [cx, cy];
}

export function toMathXY(
  px: number,
  py: number,
  w: number,
  h: number,
  xRange: [number, number],
  yRange: [number, number],
  pad: CanvasPadding = DEFAULT_CANVAS_PAD
): [number, number] {
  const plotW = Math.max(1, w - pad.left - pad.right);
  const plotH = Math.max(1, h - pad.top - pad.bottom);
  const mx = xRange[0] + ((px - pad.left) / plotW) * (xRange[1] - xRange[0]);
  const my = yRange[1] - ((py - pad.top) / plotH) * (yRange[1] - yRange[0]);
  return [mx, my];
}

/**
 * Computes an isotropic pixel radius for circles and arcs using the minimum
 * pixels-per-unit scale across both axes so circles remain geometrically round
 * (zero ellipse distortion in narrow inline or wide split views).
 */
export function computeEqualCircleRadius(
  r: number,
  w: number,
  h: number,
  xRange: [number, number],
  yRange: [number, number],
  pad: CanvasPadding = DEFAULT_CANVAS_PAD
): number {
  if (!Number.isFinite(r) || r <= 0) return 0;
  const plotW = Math.max(1, w - pad.left - pad.right);
  const plotH = Math.max(1, h - pad.top - pad.bottom);
  const pxPerUnitX = plotW / Math.max(1e-9, xRange[1] - xRange[0]);
  const pxPerUnitY = plotH / Math.max(1e-9, yRange[1] - yRange[0]);
  return Math.abs(r) * Math.min(pxPerUnitX, pxPerUnitY);
}

export function resolveCoordExpr(
  val: CanvasCoordExpr,
  paramValues?: Record<string, number>
): number {
  if (typeof val === 'number') return val;
  return evaluateMathExpr(val, 0, paramValues);
}

export function findNonOverlappingPos(
  cx: number,
  cy: number,
  w: number,
  h: number,
  canvasW: number,
  canvasH: number,
  placed: LabelBox[]
): [number, number] {
  const clamp = (x: number, y: number): [number, number] => [
    Math.min(Math.max(x, w / 2 + 6), Math.max(w / 2 + 6, canvasW - w / 2 - 6)),
    Math.min(Math.max(y, h / 2 + 4), Math.max(h / 2 + 4, canvasH - h / 2 - 4)),
  ];

  const overlaps = (x: number, y: number) => {
    const pad = 3;
    const x1 = x - w / 2 - pad;
    const y1 = y - h / 2 - pad;
    const x2 = x + w / 2 + pad;
    const y2 = y + h / 2 + pad;
    for (const b of placed) {
      if (x1 < b.x2 && x2 > b.x1 && y1 < b.y2 && y2 > b.y1) return true;
    }
    return false;
  };

  const offsets: [number, number][] = [
    [0, 0],
    [0, -22],
    [0, 22],
    [0, -44],
    [0, 44],
    [-34, -22],
    [34, -22],
    [-34, 22],
    [34, 22],
    [0, -66],
    [0, 66],
    [-60, 0],
    [60, 0],
  ];

  let best = clamp(cx, cy);
  for (const [dx, dy] of offsets) {
    const [tx, ty] = clamp(cx + dx, cy + dy);
    if (!overlaps(tx, ty)) {
      best = [tx, ty];
      break;
    }
  }

  placed.push({
    x1: best[0] - w / 2,
    y1: best[1] - h / 2,
    x2: best[0] + w / 2,
    y2: best[1] + h / 2,
  });
  return best;
}
