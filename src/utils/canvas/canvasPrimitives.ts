import { evaluateMathExpr } from '../tutor/mathExprEval';
import type { AgentCanvasSpec, CanvasPrimitive, UserStroke } from '../tutor/types';
import {
  computeEqualCircleRadius,
  DEFAULT_CANVAS_PAD,
  DEFAULT_X_RANGE,
  DEFAULT_Y_RANGE,
  findNonOverlappingPos,
  formatTick,
  generateTicks,
  hexToRgba,
  MAX_TICKS,
  resolveCoordExpr,
  toCanvasXY,
  type CanvasPadding,
  type LabelBox,
} from './canvasMath';

export interface CanvasThemePalette {
  isLight: boolean;
  bg: string;
  headerBg: string;
  border: string;
  grid: string;
  axis: string;
  tickText: string;
  text: string;
  mutedText: string;
  pillBg: string;
  pillText: string;
  pointBorder: string;
  numberLine: string;
  numberLineTick: string;
  crosshair: string;
  leadTip: string;
}

export function getCanvasPalette(isLight: boolean): CanvasThemePalette {
  if (isLight) {
    return {
      isLight: true,
      bg: '#f8f9fc',
      headerBg: '#ffffff',
      border: 'rgba(15, 23, 42, 0.12)',
      grid: 'rgba(15, 23, 42, 0.07)',
      axis: 'rgba(15, 23, 42, 0.34)',
      tickText: 'rgba(15, 23, 42, 0.58)',
      text: '#0f172a',
      mutedText: 'rgba(15, 23, 42, 0.68)',
      pillBg: 'rgba(255, 255, 255, 0.96)',
      pillText: '#0f172a',
      pointBorder: '#ffffff',
      numberLine: 'rgba(15, 23, 42, 0.48)',
      numberLineTick: 'rgba(15, 23, 42, 0.35)',
      crosshair: 'rgba(15, 23, 42, 0.18)',
      leadTip: '#0f172a',
    };
  }
  return {
    isLight: false,
    bg: '#0b0c10',
    headerBg: '#12141b',
    border: 'rgba(255, 255, 255, 0.1)',
    grid: 'rgba(255, 255, 255, 0.055)',
    axis: 'rgba(255, 255, 255, 0.28)',
    tickText: 'rgba(245, 245, 247, 0.45)',
    text: '#f5f5f7',
    mutedText: 'rgba(245, 245, 247, 0.65)',
    pillBg: 'rgba(14, 16, 22, 0.94)',
    pillText: '#f5f5f7',
    pointBorder: '#0b0c10',
    numberLine: 'rgba(245, 245, 247, 0.45)',
    numberLineTick: 'rgba(245, 245, 247, 0.35)',
    crosshair: 'rgba(255, 255, 255, 0.16)',
    leadTip: '#ffffff',
  };
}

/**
 * Detects whether the active UI theme is Light by inspecting computed styles / color-scheme.
 */
export function detectIsLightTheme(el?: HTMLElement | null): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const scheme = document.documentElement.style.colorScheme;
  if (scheme === 'light') return true;
  if (scheme === 'dark') return false;
  if (el) {
    try {
      const bg = getComputedStyle(el).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const lum = (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
        if (lum > 0.55) return true;
        if (lum < 0.45) return false;
      }
    } catch {
      // fall through
    }
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;
}

function adaptColorForTheme(color: string | undefined, fallback: string, palette: CanvasThemePalette): string {
  const c = (color || fallback).trim();
  if (!palette.isLight) return c;
  const lower = c.toLowerCase();
  if (lower === '#f5f5f7' || lower === '#ffffff' || lower === '#fff' || lower === 'white') {
    return palette.text;
  }
  return c;
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  palette: CanvasThemePalette,
  alpha = 1,
  canvasW = 9999,
  canvasH = 9999,
  placed?: LabelBox[]
) {
  if (!text) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 6;
  const h = 18;
  const w = metrics.width + padX * 2;
  const [clampedX, clampedY] = placed
    ? findNonOverlappingPos(x, y, w, h, canvasW, canvasH, placed)
    : [
        Math.min(Math.max(x, w / 2 + 6), Math.max(w / 2 + 6, canvasW - w / 2 - 6)),
        Math.min(Math.max(y, h / 2 + 4), Math.max(h / 2 + 4, canvasH - h / 2 - 4)),
      ];
  const rx = clampedX - w / 2;
  const ry = clampedY - h / 2;

  ctx.fillStyle = palette.pillBg;
  ctx.strokeStyle = hexToRgba(color, palette.isLight ? 0.68 : 0.58);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.pillText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, clampedX, clampedY + 0.5);
  ctx.restore();
}

export interface DrawSceneOptions {
  spec: AgentCanvasSpec | null;
  width: number;
  height: number;
  activeStep: number;
  stepProgress: number;
  nowMs: number;
  strokes: UserStroke[];
  hoverCoord?: [number, number] | null;
  paramValues?: Record<string, number>;
  isLight?: boolean;
  pad?: CanvasPadding;
}

export interface DrawSceneResult {
  hasPulse: boolean;
}

function drawPrimitive(
  ctx: CanvasRenderingContext2D,
  el: CanvasPrimitive,
  w: number,
  h: number,
  xRange: [number, number],
  yRange: [number, number],
  pad: CanvasPadding,
  t: number,
  nowMs: number,
  placed: LabelBox[],
  palette: CanvasThemePalette,
  paramValues?: Record<string, number>
): boolean {
  const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const plotW = Math.max(1, w - pad.left - pad.right);
  const mapXY = (mx: number, my: number) => toCanvasXY(mx, my, w, h, xRange, yRange, pad);

  switch (el.kind) {
    case 'area': {
      const col = adaptColorForTheme(el.color, '#30d158', palette);
      const rawA = resolveCoordExpr(el.from, paramValues);
      const rawB = resolveCoordExpr(el.to, paramValues);
      if (!Number.isFinite(rawA) || !Number.isFinite(rawB)) return false;
      const a = Math.min(rawA, rawB);
      const b = Math.max(rawA, rawB);
      const curEnd = a + (b - a) * ease;
      const samples = 90;
      ctx.save();
      ctx.beginPath();
      const [startX, baseY] = mapXY(a, 0);
      ctx.moveTo(startX, baseY);
      let midY = 0;
      let count = 0;
      for (let i = 0; i <= samples; i++) {
        const x = a + ((curEnd - a) * i) / samples;
        const y = evaluateMathExpr(el.expr, x, paramValues);
        if (!Number.isFinite(y)) continue;
        const [cx, cy] = mapXY(x, y);
        ctx.lineTo(cx, cy);
        midY += y;
        count++;
      }
      const [endX] = mapXY(curEnd, 0);
      ctx.lineTo(endX, baseY);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(col, palette.isLight ? 0.2 : 0.24);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(col, 0.7);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.7 && count > 0) {
        const [lx, ly] = mapXY((a + b) / 2, (midY / count) * 0.45);
        drawPillLabel(ctx, lx, ly, el.label, col, palette, (ease - 0.7) / 0.3, w, h, placed);
      }
      return false;
    }

    case 'function': {
      const col = adaptColorForTheme(el.color, '#0a84ff', palette);
      const domStart = el.domain ? resolveCoordExpr(el.domain[0], paramValues) : xRange[0];
      const domEnd = el.domain ? resolveCoordExpr(el.domain[1], paramValues) : xRange[1];
      if (!Number.isFinite(domStart) || !Number.isFinite(domEnd)) return false;
      const curEnd = domStart + (domEnd - domStart) * ease;
      const samples = Math.max(140, Math.round(plotW * 0.7));

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = el.width ?? 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (el.dashed) ctx.setLineDash([6, 5]);

      ctx.beginPath();
      let penDown = false;
      let lastValidX = domStart;
      let lastValidY = Number.NaN;
      for (let i = 0; i <= samples; i++) {
        const x = domStart + ((curEnd - domStart) * i) / samples;
        const y = evaluateMathExpr(el.expr, x, paramValues);
        if (!Number.isFinite(y) || Math.abs(y) > (yRange[1] - yRange[0]) * 6) {
          penDown = false;
          continue;
        }
        const [cx, cy] = mapXY(x, y);
        if (!penDown) {
          ctx.moveTo(cx, cy);
          penDown = true;
        } else {
          ctx.lineTo(cx, cy);
        }
        lastValidX = x;
        lastValidY = y;
      }
      ctx.stroke();
      ctx.restore();

      if (ease < 0.99 && Number.isFinite(lastValidY)) {
        const [tx, ty] = mapXY(lastValidX, lastValidY);
        ctx.save();
        ctx.fillStyle = palette.leadTip;
        ctx.beginPath();
        ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (el.label && ease > 0.75) {
        const lxVal = domStart + (domEnd - domStart) * 0.72;
        const lyVal = evaluateMathExpr(el.expr, lxVal, paramValues);
        if (Number.isFinite(lyVal)) {
          const [lx, ly] = mapXY(lxVal, lyVal);
          drawPillLabel(
            ctx,
            Math.min(Math.max(lx, 56), w - 56),
            Math.min(Math.max(ly - 16, 22), h - 22),
            el.label,
            col,
            palette,
            (ease - 0.75) / 0.25,
            w,
            h,
            placed
          );
        }
      }
      return false;
    }

    case 'line': {
      const col = adaptColorForTheme(el.color, '#bf5af2', palette);
      const fx = resolveCoordExpr(el.from[0], paramValues);
      const fy = resolveCoordExpr(el.from[1], paramValues);
      const tx = resolveCoordExpr(el.to[0], paramValues);
      const ty = resolveCoordExpr(el.to[1], paramValues);
      if (![fx, fy, tx, ty].every(Number.isFinite)) return false;
      const [x1, y1] = mapXY(fx, fy);
      const [x2, y2] = mapXY(tx, ty);
      const cx = x1 + (x2 - x1) * ease;
      const cy = y1 + (y2 - y1) * ease;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = el.width ?? 2;
      if (el.dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.7) {
        drawPillLabel(
          ctx,
          (x1 + x2) / 2,
          (y1 + y2) / 2 - 14,
          el.label,
          col,
          palette,
          (ease - 0.7) / 0.3,
          w,
          h,
          placed
        );
      }
      return false;
    }

    case 'vector': {
      const col = adaptColorForTheme(el.color, '#32ade6', palette);
      const fx = resolveCoordExpr(el.from[0], paramValues);
      const fy = resolveCoordExpr(el.from[1], paramValues);
      const tx = resolveCoordExpr(el.to[0], paramValues);
      const ty = resolveCoordExpr(el.to[1], paramValues);
      if (![fx, fy, tx, ty].every(Number.isFinite)) return false;
      const [x1, y1] = mapXY(fx, fy);
      const [x2, y2] = mapXY(tx, ty);
      const cx = x1 + (x2 - x1) * ease;
      const cy = y1 + (y2 - y1) * ease;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      if (ease > 0.15) {
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const headLen = 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - headLen * Math.cos(ang - 0.42), cy - headLen * Math.sin(ang - 0.42));
        ctx.lineTo(cx - headLen * Math.cos(ang + 0.42), cy - headLen * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      if (el.label && ease > 0.7) {
        drawPillLabel(
          ctx,
          (x1 + x2) / 2 + 10,
          (y1 + y2) / 2 - 14,
          el.label,
          col,
          palette,
          (ease - 0.7) / 0.3,
          w,
          h,
          placed
        );
      }
      return false;
    }

    case 'circle': {
      const col = adaptColorForTheme(el.color, '#ff375f', palette);
      const ecx = resolveCoordExpr(el.cx, paramValues);
      const ecy = resolveCoordExpr(el.cy, paramValues);
      const er = resolveCoordExpr(el.r, paramValues);
      if (![ecx, ecy, er].every(Number.isFinite) || er <= 0) return false;
      const [cx, cy] = mapXY(ecx, ecy);
      const rPx = computeEqualCircleRadius(er, w, h, xRange, yRange, pad);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2 * ease);
      if (el.fill && ease > 0.6) {
        ctx.fillStyle = hexToRgba(col, 0.18 * ((ease - 0.6) / 0.4));
        ctx.fill();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.7) {
        drawPillLabel(
          ctx,
          cx,
          cy - rPx - 14,
          el.label,
          col,
          palette,
          (ease - 0.7) / 0.3,
          w,
          h,
          placed
        );
      }
      return false;
    }

    case 'arc': {
      const col = adaptColorForTheme(el.color, '#ff9f0a', palette);
      const ecx = resolveCoordExpr(el.cx, paramValues);
      const ecy = resolveCoordExpr(el.cy, paramValues);
      const er = resolveCoordExpr(el.r, paramValues);
      const startDeg = resolveCoordExpr(el.startDeg, paramValues);
      const endDeg = resolveCoordExpr(el.endDeg, paramValues);
      if (![ecx, ecy, er, startDeg, endDeg].every(Number.isFinite) || er <= 0) return false;
      const [cx, cy] = mapXY(ecx, ecy);
      const rPx = computeEqualCircleRadius(er, w, h, xRange, yRange, pad);
      const startRad = (-startDeg * Math.PI) / 180;
      const endRad = (-endDeg * Math.PI) / 180;
      const curEnd = startRad + (endRad - startRad) * ease;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, startRad, curEnd, endRad < startRad);
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.7) {
        const mid = (startRad + endRad) / 2;
        drawPillLabel(
          ctx,
          cx + Math.cos(mid) * (rPx + 18),
          cy + Math.sin(mid) * (rPx + 18),
          el.label,
          col,
          palette,
          (ease - 0.7) / 0.3,
          w,
          h,
          placed
        );
      }
      return false;
    }

    case 'rect': {
      const col = adaptColorForTheme(el.color, '#2dd4bf', palette);
      const rx = resolveCoordExpr(el.x, paramValues);
      const ry = resolveCoordExpr(el.y, paramValues);
      const rwVal = resolveCoordExpr(el.w, paramValues);
      const rhVal = resolveCoordExpr(el.h, paramValues);
      if (![rx, ry, rwVal, rhVal].every(Number.isFinite)) return false;
      const [x1, y1] = mapXY(rx, ry + rhVal);
      const [x2, y2] = mapXY(rx + rwVal, ry);
      const rw = x2 - x1;
      const rh = y2 - y1;
      ctx.save();
      ctx.globalAlpha = ease;
      if (el.fill !== false) {
        ctx.fillStyle = hexToRgba(col, 0.2);
        ctx.fillRect(x1, y1, rw, rh);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1, y1, rw, rh);
      ctx.restore();

      if (el.label && ease > 0.7) {
        drawPillLabel(
          ctx,
          x1 + rw / 2,
          y1 + rh / 2,
          el.label,
          col,
          palette,
          (ease - 0.7) / 0.3,
          w,
          h,
          placed
        );
      }
      return false;
    }

    case 'polygon': {
      if (!el.points || el.points.length < 2) return false;
      const col = adaptColorForTheme(el.color, '#30d158', palette);
      const pts: [number, number][] = [];
      for (const [pxExpr, pyExpr] of el.points) {
        const px = resolveCoordExpr(pxExpr, paramValues);
        const py = resolveCoordExpr(pyExpr, paramValues);
        if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
        pts.push(mapXY(px, py));
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      const totalEdges = pts.length;
      const edgeProg = ease * totalEdges;
      for (let i = 0; i < totalEdges; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % totalEdges];
        if (edgeProg >= i + 1) {
          ctx.lineTo(p1[0], p1[1]);
        } else if (edgeProg > i) {
          const f = edgeProg - i;
          ctx.lineTo(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f);
        }
      }
      if (el.fill !== false && ease > 0.75) {
        ctx.closePath();
        ctx.fillStyle = hexToRgba(col, 0.18 * ((ease - 0.75) / 0.25));
        ctx.fill();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.75) {
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        drawPillLabel(ctx, cx, cy, el.label, col, palette, (ease - 0.75) / 0.25, w, h, placed);
      }
      return false;
    }

    case 'point': {
      const col = adaptColorForTheme(el.color, '#ff9f0a', palette);
      const px = resolveCoordExpr(el.x, paramValues);
      const py = resolveCoordExpr(el.y, paramValues);
      if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
      const [cx, cy] = mapXY(px, py);
      const r = 5 * ease;
      ctx.save();
      if (el.pulse) {
        const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.005);
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4 + pulse * 5, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(col, 0.45 * (1 - pulse * 0.6));
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = palette.pointBorder;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      if (el.label && ease > 0.6) {
        drawPillLabel(
          ctx,
          Math.min(Math.max(cx, 54), w - 54),
          Math.max(cy - 18, 22),
          el.label,
          col,
          palette,
          (ease - 0.6) / 0.4,
          w,
          h,
          placed
        );
      }
      return Boolean(el.pulse);
    }

    case 'number-line': {
      const lineY = mapXY(0, el.y ?? 0)[1];
      const leftX = pad.left + 12;
      const rightX = w - pad.right - 12;
      const span = Math.max(1e-6, el.max - el.min);
      const mapVal = (v: number) => leftX + ((v - el.min) / span) * (rightX - leftX);

      ctx.save();
      ctx.strokeStyle = palette.numberLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, lineY);
      ctx.lineTo(leftX + (rightX - leftX) * ease, lineY);
      ctx.stroke();

      const ticks = generateTicks(el.min, el.max, MAX_TICKS);
      ctx.font = '500 10.5px "SF Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.tickText;
      for (const v of ticks) {
        const tx = mapVal(v);
        ctx.strokeStyle = palette.numberLineTick;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, lineY - 5);
        ctx.lineTo(tx, lineY + 5);
        ctx.stroke();
        ctx.fillText(formatTick(v), tx, lineY + 18);
      }

      if (el.jumps) {
        for (const j of el.jumps) {
          const fromVal = resolveCoordExpr(j.from, paramValues);
          const toVal = resolveCoordExpr(j.to, paramValues);
          if (!Number.isFinite(fromVal) || !Number.isFinite(toVal)) continue;
          const col = adaptColorForTheme(j.color, '#0a84ff', palette);
          const x1 = mapVal(fromVal);
          const x2 = mapVal(toVal);
          const mx = (x1 + x2) / 2;
          const arcH = Math.min(54, Math.max(24, Math.abs(x2 - x1) * 0.32));
          const steps = 40;
          const maxI = Math.round(steps * ease);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let i = 0; i <= maxI; i++) {
            const u = i / steps;
            const px = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
            const py =
              (1 - u) * (1 - u) * lineY +
              2 * (1 - u) * u * (lineY - arcH * 1.4) +
              u * u * lineY;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          if (j.label && ease > 0.65) {
            drawPillLabel(
              ctx,
              mx,
              lineY - arcH * 0.85 - 12,
              j.label,
              col,
              palette,
              (ease - 0.65) / 0.35,
              w,
              h,
              placed
            );
          }
        }
      }

      if (el.marks) {
        for (const m of el.marks) {
          const mVal = resolveCoordExpr(m.value, paramValues);
          if (!Number.isFinite(mVal)) continue;
          const col = adaptColorForTheme(m.color, '#30d158', palette);
          const mx = mapVal(mVal);
          ctx.beginPath();
          ctx.arc(mx, lineY, 5.5 * ease, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = palette.pointBorder;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          if (m.label && ease > 0.5) {
            drawPillLabel(
              ctx,
              mx,
              lineY - 20,
              m.label,
              col,
              palette,
              (ease - 0.5) / 0.5,
              w,
              h,
              placed
            );
          }
        }
      }
      ctx.restore();
      return false;
    }

    case 'text': {
      const txVal = resolveCoordExpr(el.x, paramValues);
      const tyVal = resolveCoordExpr(el.y, paramValues);
      if (!Number.isFinite(txVal) || !Number.isFinite(tyVal)) return false;
      const [cx, cy] = mapXY(txVal, tyVal);
      ctx.save();
      ctx.globalAlpha = ease;
      const sz = el.size === 'lg' ? 12.5 : el.size === 'sm' ? 10.5 : 11.5;
      ctx.font = `600 ${sz}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      const tw = ctx.measureText(el.text).width;
      const [tx, ty] = findNonOverlappingPos(cx, cy, tw + 8, sz + 6, w, h, placed);
      ctx.fillStyle = adaptColorForTheme(el.color, palette.text, palette);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text, tx, ty);
      ctx.restore();
      return false;
    }

    case 'callout': {
      const txVal = resolveCoordExpr(el.x, paramValues);
      const tyVal = resolveCoordExpr(el.y, paramValues);
      if (!Number.isFinite(txVal) || !Number.isFinite(tyVal)) return false;
      const [cx, cy] = mapXY(txVal, tyVal);
      drawPillLabel(
        ctx,
        cx,
        cy,
        el.text,
        adaptColorForTheme(el.color, '#ff9f0a', palette),
        palette,
        ease,
        w,
        h,
        placed
      );
      return false;
    }
  }
}

/**
 * Pure canvas scene renderer supporting progressive animated steps, live parameter sliders,
 * Light/Dark palettes, distortion-free circles/arcs, guarded ticks, and student freehand ink strokes.
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  options: DrawSceneOptions
): DrawSceneResult {
  const {
    spec,
    width: w,
    height: h,
    activeStep,
    stepProgress,
    nowMs,
    strokes,
    hoverCoord,
    paramValues,
    pad = DEFAULT_CANVAS_PAD,
  } = options;

  const isLight = options.isLight ?? detectIsLightTheme();
  const palette = getCanvasPalette(isLight);

  const xRange: [number, number] = spec?.xRange ?? DEFAULT_X_RANGE;
  const yRange: [number, number] = spec?.yRange ?? DEFAULT_Y_RANGE;
  const showAxes = spec ? spec.showAxes !== false : true;
  const showGrid = spec ? spec.showGrid !== false : true;

  // Solid studio background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  const xTicks = showGrid || showAxes ? generateTicks(xRange[0], xRange[1], MAX_TICKS) : [];
  const yTicks = showGrid || showAxes ? generateTicks(yRange[0], yRange[1], MAX_TICKS) : [];

  // Grid
  if (showGrid) {
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const x of xTicks) {
      const [cx] = toCanvasXY(x, 0, w, h, xRange, yRange, pad);
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, h - pad.bottom);
    }
    for (const y of yTicks) {
      const [, cy] = toCanvasXY(0, y, w, h, xRange, yRange, pad);
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(w - pad.right, cy);
    }
    ctx.stroke();
  }

  // Axes + tick labels
  if (showAxes) {
    const [ox, oy] = toCanvasXY(0, 0, w, h, xRange, yRange, pad);
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (oy >= pad.top && oy <= h - pad.bottom) {
      ctx.moveTo(pad.left, oy);
      ctx.lineTo(w - pad.right, oy);
    }
    if (ox >= pad.left && ox <= w - pad.right) {
      ctx.moveTo(ox, pad.top);
      ctx.lineTo(ox, h - pad.bottom);
    }
    ctx.stroke();

    ctx.font = '500 10px "SF Mono", ui-monospace, monospace';
    ctx.fillStyle = palette.tickText;
    const labelY = Math.min(Math.max(oy + 12, pad.top + 10), h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const x of xTicks) {
      if (Math.abs(x) < 1e-9) continue;
      const [cx] = toCanvasXY(x, 0, w, h, xRange, yRange, pad);
      ctx.fillText(formatTick(x), cx, labelY);
    }
    const labelX = Math.min(Math.max(ox - 8, 18), w - pad.right - 8);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const y of yTicks) {
      if (Math.abs(y) < 1e-9) continue;
      const [, cy] = toCanvasXY(0, y, w, h, xRange, yRange, pad);
      ctx.fillText(formatTick(y), labelX, cy);
    }
  }

  // Progressive agent steps with per-primitive error isolation
  let hasPulse = false;
  const placedBoxes: LabelBox[] = [];

  if (spec && spec.steps.length > 0) {
    const curIdx = Math.min(Math.max(0, activeStep), spec.steps.length - 1);
    for (let s = 0; s <= curIdx; s++) {
      const p = s < curIdx ? 1 : stepProgress;
      for (const el of spec.steps[s].elements) {
        try {
          if (
            drawPrimitive(
              ctx,
              el,
              w,
              h,
              xRange,
              yRange,
              pad,
              p,
              nowMs,
              placedBoxes,
              palette,
              paramValues
            )
          ) {
            hasPulse = true;
          }
        } catch {
          // Isolate malformed LLM primitive so other elements keep rendering
        }
      }
    }
  }

  // User freehand sketch strokes
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = adaptColorForTheme(stroke.color, '#38bdf8', palette);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const [sx, sy] = toCanvasXY(stroke.points[0][0], stroke.points[0][1], w, h, xRange, yRange, pad);
    ctx.moveTo(sx, sy);
    for (let i = 1; i < stroke.points.length; i++) {
      const [px, py] = toCanvasXY(stroke.points[i][0], stroke.points[i][1], w, h, xRange, yRange, pad);
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Subtle hover crosshair when probing axes
  if (showAxes && hoverCoord) {
    const [hx, hy] = toCanvasXY(hoverCoord[0], hoverCoord[1], w, h, xRange, yRange, pad);
    ctx.save();
    ctx.strokeStyle = palette.crosshair;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hx, pad.top);
    ctx.lineTo(hx, h - pad.bottom);
    ctx.moveTo(pad.left, hy);
    ctx.lineTo(w - pad.right, hy);
    ctx.stroke();
    ctx.restore();
  }

  return { hasPulse };
}
