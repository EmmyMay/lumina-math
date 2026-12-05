import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsInSimple,
  ArrowsOutSimple,
  CaretLeft,
  CaretRight,
  DownloadSimple,
  Eraser,
  Pause,
  PencilSimple,
  Play,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import {
  evaluateMathExpr,
  type AgentCanvasSpec,
  type CanvasPrimitive,
  type PinnedContext,
} from '../utils/tutorProtocol';

interface UserStroke {
  color: string;
  points: [number, number][]; // in math coordinates
}

interface AgentCanvasProps {
  spec: AgentCanvasSpec | null;
  /** Stable identifier so re-renders with equivalent parsed specs never wipe strokes or restart playback */
  specKey?: string;
  variant?: 'inline' | 'split';
  expanded?: boolean;
  onToggleExpand?: () => void;
  onClose?: () => void;
  onRequestIllustration?: () => void;
  onAskAboutSketch?: (pin: PinnedContext, autoPrompt: string) => void;
}

const DEFAULT_X_RANGE: [number, number] = [-6, 6];
const DEFAULT_Y_RANGE: [number, number] = [-4, 4];

interface LabelBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const PEN_COLORS = ['#38bdf8', '#ff9f0a', '#ff375f', '#30d158', '#f5f5f7'];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(10, 132, 255, ${alpha})`;
}

function niceStep(span: number): number {
  const rough = span / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-6))));
  const norm = rough / pow;
  if (norm < 1.5) return pow;
  if (norm < 3.5) return 2 * pow;
  if (norm < 7.5) return 5 * pow;
  return 10 * pow;
}

function formatTick(v: number): string {
  if (Math.abs(v) < 1e-9) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
  return Number(v.toFixed(2)).toString();
}

function findNonOverlappingPos(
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

  // Try original position first, then spiral vertical/horizontal nudges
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

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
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

  ctx.fillStyle = 'rgba(14, 16, 22, 0.94)';
  ctx.strokeStyle = hexToRgba(color, 0.58);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f5f5f7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, clampedX, clampedY + 0.5);
  ctx.restore();
}

export const AgentCanvas: React.FC<AgentCanvasProps> = ({
  spec,
  specKey,
  variant = 'split',
  expanded = false,
  onToggleExpand,
  onClose,
  onRequestIllustration,
  onAskAboutSketch,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const totalSteps = spec?.steps.length ?? 0;
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sketchMode, setSketchMode] = useState(false);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [strokes, setStrokes] = useState<UserStroke[]>([]);
  const [hoverCoord, setHoverCoord] = useState<[number, number] | null>(null);

  const strokesRef = useRef<UserStroke[]>([]);
  strokesRef.current = strokes;
  const activeStrokeRef = useRef<UserStroke | null>(null);
  const hoverCoordRef = useRef<[number, number] | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 380, h: 240 });

  const xRange: [number, number] = spec?.xRange ?? DEFAULT_X_RANGE;
  const yRange: [number, number] = spec?.yRange ?? DEFAULT_Y_RANGE;
  const showAxes = spec ? spec.showAxes !== false : true;
  const showGrid = spec ? spec.showGrid !== false : true;

  const sceneRef = useRef({ spec, xRange, yRange, showAxes, showGrid });
  sceneRef.current = { spec, xRange, yRange, showAxes, showGrid };

  const animStateRef = useRef<{
    stepIdx: number;
    elapsedMs: number;
    lastNow: number;
    playing: boolean;
  }>({
    stepIdx: 0,
    elapsedMs: 0,
    lastNow: performance.now(),
    playing: true,
  });

  const resolvedSpecKey = specKey ?? (spec ? JSON.stringify(spec) : '__blank__');

  const kickPaint = useCallback(() => {
    const c = canvasRef.current as (HTMLCanvasElement & { __kick?: () => void }) | null;
    c?.__kick?.();
  }, []);

  // Reset playback cleanly ONLY when a genuinely new illustration arrives (never on parent keystrokes)
  useEffect(() => {
    const shouldPlay = Boolean(spec && spec.steps.length > 0);
    setActiveStep(0);
    setPlaying(shouldPlay);
    setStrokes([]);
    animStateRef.current = {
      stepIdx: 0,
      elapsedMs: 0,
      lastNow: performance.now(),
      playing: shouldPlay,
    };
    kickPaint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSpecKey]);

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

  useEffect(() => {
    kickPaint();
  }, [strokes, spec, kickPaint]);

  const getPad = () => ({ left: 26, right: 20, top: 20, bottom: 24 });

  const toMathXY = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const pad = getPad();
      const plotW = Math.max(1, rect.width - pad.left - pad.right);
      const plotH = Math.max(1, rect.height - pad.top - pad.bottom);
      const { xRange: xr, yRange: yr } = sceneRef.current;
      const mx = xr[0] + ((px - pad.left) / plotW) * (xr[1] - xr[0]);
      const my = yr[1] - ((py - pad.top) / plotH) * (yr[1] - yr[0]);
      return [mx, my];
    },
    []
  );

  // Main high-DPI animated render loop (mounted ONCE, ResizeObserver-driven, repaints on idle resize!)
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;

    const toCanvasXY = (mx: number, my: number, w: number, h: number): [number, number] => {
      const pad = getPad();
      const plotW = Math.max(1, w - pad.left - pad.right);
      const plotH = Math.max(1, h - pad.top - pad.bottom);
      const { xRange: xr, yRange: yr } = sceneRef.current;
      const cx = pad.left + ((mx - xr[0]) / (xr[1] - xr[0])) * plotW;
      const cy = pad.top + ((yr[1] - my) / (yr[1] - yr[0])) * plotH;
      return [cx, cy];
    };

    const drawPrimitive = (
      el: CanvasPrimitive,
      w: number,
      h: number,
      t: number,
      nowMs: number,
      placed: LabelBox[]
    ) => {
      const { xRange: xr, yRange: yr } = sceneRef.current;
      const xRange = xr;
      const yRange = yr;
      const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
      const pad = getPad();
      const plotW = Math.max(1, w - pad.left - pad.right);
      const plotH = Math.max(1, h - pad.top - pad.bottom);

      switch (el.kind) {
        case 'area': {
          const col = el.color || '#30d158';
          const a = Math.min(el.from, el.to);
          const b = Math.max(el.from, el.to);
          const curEnd = a + (b - a) * ease;
          const samples = 90;
          ctx.save();
          ctx.beginPath();
          const [startX, baseY] = toCanvasXY(a, 0, w, h);
          ctx.moveTo(startX, baseY);
          let midY = 0;
          let count = 0;
          for (let i = 0; i <= samples; i++) {
            const x = a + ((curEnd - a) * i) / samples;
            const y = evaluateMathExpr(el.expr, x);
            if (!Number.isFinite(y)) continue;
            const [cx, cy] = toCanvasXY(x, y, w, h);
            ctx.lineTo(cx, cy);
            midY += y;
            count++;
          }
          const [endX] = toCanvasXY(curEnd, 0, w, h);
          ctx.lineTo(endX, baseY);
          ctx.closePath();
          ctx.fillStyle = hexToRgba(col, 0.24);
          ctx.fill();
          ctx.strokeStyle = hexToRgba(col, 0.65);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();

          if (el.label && ease > 0.7 && count > 0) {
            const [lx, ly] = toCanvasXY((a + b) / 2, (midY / count) * 0.45, w, h);
            drawPillLabel(ctx, lx, ly, el.label, col, (ease - 0.7) / 0.3, w, h, placed);
          }
          break;
        }

        case 'function': {
          const col = el.color || '#0a84ff';
          const domStart = el.domain ? el.domain[0] : xRange[0];
          const domEnd = el.domain ? el.domain[1] : xRange[1];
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
          let lastValidY = 0;
          for (let i = 0; i <= samples; i++) {
            const x = domStart + ((curEnd - domStart) * i) / samples;
            const y = evaluateMathExpr(el.expr, x);
            if (!Number.isFinite(y) || Math.abs(y) > (yRange[1] - yRange[0]) * 6) {
              penDown = false;
              continue;
            }
            const [cx, cy] = toCanvasXY(x, y, w, h);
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

          // Leading glowing tip while animating
          if (ease < 0.99 && Number.isFinite(lastValidY)) {
            const [tx, ty] = toCanvasXY(lastValidX, lastValidY, w, h);
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          if (el.label && ease > 0.75) {
            const lxVal = domStart + (domEnd - domStart) * 0.72;
            const lyVal = evaluateMathExpr(el.expr, lxVal);
            if (Number.isFinite(lyVal)) {
              const [lx, ly] = toCanvasXY(lxVal, lyVal, w, h);
              drawPillLabel(
                ctx,
                Math.min(Math.max(lx, 56), w - 56),
                Math.min(Math.max(ly - 16, 22), h - 22),
                el.label,
                col,
                (ease - 0.75) / 0.25,
                w,
                h,
                placed
              );
            }
          }
          break;
        }

        case 'line': {
          const col = el.color || '#bf5af2';
          const [x1, y1] = toCanvasXY(el.from[0], el.from[1], w, h);
          const [x2, y2] = toCanvasXY(el.to[0], el.to[1], w, h);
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
            drawPillLabel(ctx, (x1 + x2) / 2, (y1 + y2) / 2 - 14, el.label, col, (ease - 0.7) / 0.3, w, h, placed);
          }
          break;
        }

        case 'vector': {
          const col = el.color || '#32ade6';
          const [x1, y1] = toCanvasXY(el.from[0], el.from[1], w, h);
          const [x2, y2] = toCanvasXY(el.to[0], el.to[1], w, h);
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
            drawPillLabel(ctx, (x1 + x2) / 2 + 10, (y1 + y2) / 2 - 14, el.label, col, (ease - 0.7) / 0.3, w, h, placed);
          }
          break;
        }

        case 'circle': {
          const col = el.color || '#ff375f';
          const [cx, cy] = toCanvasXY(el.cx, el.cy, w, h);
          const rx = (el.r / (xRange[1] - xRange[0])) * plotW;
          const ry = (el.r / (yRange[1] - yRange[0])) * plotH;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2 * ease);
          if (el.fill && ease > 0.6) {
            ctx.fillStyle = hexToRgba(col, 0.18 * ((ease - 0.6) / 0.4));
            ctx.fill();
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();

          if (el.label && ease > 0.7) {
            drawPillLabel(ctx, cx, cy - Math.abs(ry) - 14, el.label, col, (ease - 0.7) / 0.3, w, h, placed);
          }
          break;
        }

        case 'arc': {
          const col = el.color || '#ff9f0a';
          const [cx, cy] = toCanvasXY(el.cx, el.cy, w, h);
          const rx = (el.r / (xRange[1] - xRange[0])) * plotW;
          const ry = (el.r / (yRange[1] - yRange[0])) * plotH;
          const startRad = (-el.startDeg * Math.PI) / 180;
          const endRad = (-el.endDeg * Math.PI) / 180;
          const curEnd = startRad + (endRad - startRad) * ease;
          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, startRad, curEnd, endRad < startRad);
          ctx.stroke();
          ctx.restore();

          if (el.label && ease > 0.7) {
            const mid = (startRad + endRad) / 2;
            drawPillLabel(
              ctx,
              cx + Math.cos(mid) * (Math.abs(rx) + 18),
              cy + Math.sin(mid) * (Math.abs(ry) + 18),
              el.label,
              col,
              (ease - 0.7) / 0.3,
              w,
              h,
              placed
            );
          }
          break;
        }

        case 'rect': {
          const col = el.color || '#2dd4bf';
          const [x1, y1] = toCanvasXY(el.x, el.y + el.h, w, h);
          const [x2, y2] = toCanvasXY(el.x + el.w, el.y, w, h);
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
            drawPillLabel(ctx, x1 + rw / 2, y1 + rh / 2, el.label, col, (ease - 0.7) / 0.3, w, h, placed);
          }
          break;
        }

        case 'polygon': {
          if (!el.points || el.points.length < 2) break;
          const col = el.color || '#30d158';
          const pts = el.points.map(([px, py]) => toCanvasXY(px, py, w, h));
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
            drawPillLabel(ctx, cx, cy, el.label, col, (ease - 0.75) / 0.25, w, h, placed);
          }
          break;
        }

        case 'point': {
          const col = el.color || '#ff9f0a';
          const [cx, cy] = toCanvasXY(el.x, el.y, w, h);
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
          ctx.strokeStyle = '#0b0c10';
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
              (ease - 0.6) / 0.4,
              w,
              h,
              placed
            );
          }
          break;
        }

        case 'number-line': {
          const lineY = toCanvasXY(0, el.y ?? 0, w, h)[1];
          const leftX = pad.left + 12;
          const rightX = w - pad.right - 12;
          const span = Math.max(1e-6, el.max - el.min);
          const mapVal = (v: number) => leftX + ((v - el.min) / span) * (rightX - leftX);

          ctx.save();
          // Main horizontal bar
          ctx.strokeStyle = 'rgba(245, 245, 247, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(leftX, lineY);
          ctx.lineTo(leftX + (rightX - leftX) * ease, lineY);
          ctx.stroke();

          // Ticks
          const step = niceStep(span);
          const firstTick = Math.ceil(el.min / step) * step;
          ctx.font = '500 10.5px "SF Mono", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(245, 245, 247, 0.56)';
          for (let v = firstTick; v <= el.max + step * 0.001; v += step) {
            const tx = mapVal(v);
            ctx.strokeStyle = 'rgba(245, 245, 247, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(tx, lineY - 5);
            ctx.lineTo(tx, lineY + 5);
            ctx.stroke();
            ctx.fillText(formatTick(v), tx, lineY + 18);
          }

          // Jump arcs
          if (el.jumps) {
            for (const j of el.jumps) {
              const col = j.color || '#0a84ff';
              const x1 = mapVal(j.from);
              const x2 = mapVal(j.to);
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
                const py = (1 - u) * (1 - u) * lineY + 2 * (1 - u) * u * (lineY - arcH * 1.4) + u * u * lineY;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();

              if (j.label && ease > 0.65) {
                drawPillLabel(ctx, mx, lineY - arcH * 0.85 - 12, j.label, col, (ease - 0.65) / 0.35, w, h, placed);
              }
            }
          }

          // Marks
          if (el.marks) {
            for (const m of el.marks) {
              const col = m.color || '#30d158';
              const mx = mapVal(m.value);
              ctx.beginPath();
              ctx.arc(mx, lineY, 5.5 * ease, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
              ctx.strokeStyle = '#0b0c10';
              ctx.lineWidth = 1.6;
              ctx.stroke();
              if (m.label && ease > 0.5) {
                drawPillLabel(ctx, mx, lineY - 20, m.label, col, (ease - 0.5) / 0.5, w, h, placed);
              }
            }
          }
          ctx.restore();
          break;
        }

        case 'text': {
          const [cx, cy] = toCanvasXY(el.x, el.y, w, h);
          ctx.save();
          ctx.globalAlpha = ease;
          const sz = el.size === 'lg' ? 12.5 : el.size === 'sm' ? 10.5 : 11.5;
          ctx.font = `600 ${sz}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
          const tw = ctx.measureText(el.text).width;
          const [tx, ty] = findNonOverlappingPos(cx, cy, tw + 8, sz + 6, w, h, placed);
          ctx.fillStyle = el.color || '#f5f5f7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text, tx, ty);
          ctx.restore();
          break;
        }

        case 'callout': {
          const [cx, cy] = toCanvasXY(el.x, el.y, w, h);
          drawPillLabel(ctx, cx, cy, el.text, el.color || '#ff9f0a', ease, w, h, placed);
          break;
        }
      }
    };

    const frame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const { spec: curSpec, xRange, yRange, showAxes, showGrid } = sceneRef.current;
      const { w, h } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Solid studio dark slate background
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 0, w, h);

      const pad = getPad();

      // Grid
      if (showGrid) {
        const xStep = niceStep(xRange[1] - xRange[0]);
        const yStep = niceStep(yRange[1] - yRange[0]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = Math.ceil(xRange[0] / xStep) * xStep; x <= xRange[1] + 1e-6; x += xStep) {
          const [cx] = toCanvasXY(x, 0, w, h);
          ctx.moveTo(cx, pad.top);
          ctx.lineTo(cx, h - pad.bottom);
        }
        for (let y = Math.ceil(yRange[0] / yStep) * yStep; y <= yRange[1] + 1e-6; y += yStep) {
          const [, cy] = toCanvasXY(0, y, w, h);
          ctx.moveTo(pad.left, cy);
          ctx.lineTo(w - pad.right, cy);
        }
        ctx.stroke();
      }

      // Axes + tick labels
      if (showAxes) {
        const [ox, oy] = toCanvasXY(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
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

        // Axis numbers
        const xStep = niceStep(xRange[1] - xRange[0]);
        const yStep = niceStep(yRange[1] - yRange[0]);
        ctx.font = '500 10px "SF Mono", ui-monospace, monospace';
        ctx.fillStyle = 'rgba(245, 245, 247, 0.42)';
        const labelY = Math.min(Math.max(oy + 12, pad.top + 10), h - 8);
        ctx.textAlign = 'center';
        for (let x = Math.ceil(xRange[0] / xStep) * xStep; x <= xRange[1] + 1e-6; x += xStep) {
          if (Math.abs(x) < 1e-6) continue;
          const [cx] = toCanvasXY(x, 0, w, h);
          ctx.fillText(formatTick(x), cx, labelY);
        }
        const labelX = Math.min(Math.max(ox - 8, 18), w - pad.right - 8);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let y = Math.ceil(yRange[0] / yStep) * yStep; y <= yRange[1] + 1e-6; y += yStep) {
          if (Math.abs(y) < 1e-6) continue;
          const [, cy] = toCanvasXY(0, y, w, h);
          ctx.fillText(formatTick(y), labelX, cy);
        }
      }

      // Draw progressive agent steps with true pause-freeze + per-primitive error isolation
      const state = animStateRef.current;
      const dtMs = Math.min(80, Math.max(0, now - state.lastNow));
      state.lastNow = now;
      if (state.playing) {
        state.elapsedMs += dtMs;
      }

      const stepDur = 680;
      const stepHold = 950;
      let needsContinuousRaf = false;
      const placedBoxes: LabelBox[] = [];

      if (curSpec && curSpec.steps.length > 0) {
        const curIdx = Math.min(state.stepIdx, curSpec.steps.length - 1);
        const curProgress = state.playing
          ? Math.min(1, state.elapsedMs / stepDur)
          : state.elapsedMs > 0
            ? Math.min(1, state.elapsedMs / stepDur)
            : 1;

        for (let s = 0; s <= curIdx; s++) {
          const p = s < curIdx ? 1 : curProgress;
          for (const el of curSpec.steps[s].elements) {
            try {
              drawPrimitive(el, w, h, p, now, placedBoxes);
              if (el.kind === 'point' && el.pulse) needsContinuousRaf = true;
            } catch {
              // Isolate malformed LLM primitive so other elements keep rendering
            }
          }
        }

        if (state.playing) {
          if (curProgress < 1) {
            needsContinuousRaf = true;
          } else if (curIdx < curSpec.steps.length - 1) {
            if (state.elapsedMs >= stepDur + stepHold) {
              const nextIdx = curIdx + 1;
              state.stepIdx = nextIdx;
              state.elapsedMs = 0;
              setActiveStep(nextIdx);
            }
            needsContinuousRaf = true;
          } else if (state.elapsedMs >= stepDur) {
            state.playing = false;
            setPlaying(false);
          }
        }
      }

      // Draw user freehand sketch strokes
      const allStrokes = activeStrokeRef.current
        ? [...strokesRef.current, activeStrokeRef.current]
        : strokesRef.current;
      for (const stroke of allStrokes) {
        if (stroke.points.length < 2) continue;
        ctx.save();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const [sx, sy] = toCanvasXY(stroke.points[0][0], stroke.points[0][1], w, h);
        ctx.moveTo(sx, sy);
        for (let i = 1; i < stroke.points.length; i++) {
          const [px, py] = toCanvasXY(stroke.points[i][0], stroke.points[i][1], w, h);
          ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Subtle hover crosshair when probing axes
      if (showAxes && hoverCoordRef.current && !activeStrokeRef.current) {
        const [hx, hy] = toCanvasXY(hoverCoordRef.current[0], hoverCoordRef.current[1], w, h);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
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

      // Only spin continuous rAF while actively animating or pulsing (hover/draw trigger kickPaint on demand!)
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
    (canvas as HTMLCanvasElement & { __kick?: () => void }).__kick = kick;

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
  }, []);

  const handleReplay = () => {
    setActiveStep(0);
    setPlaying(true);
    animStateRef.current.stepIdx = 0;
    animStateRef.current.elapsedMs = 0;
    animStateRef.current.lastNow = performance.now();
    animStateRef.current.playing = true;
    kickPaint();
  };

  const handleTogglePlay = () => {
    if (!spec || spec.steps.length === 0) return;
    if (!playing && activeStep >= spec.steps.length - 1 && animStateRef.current.elapsedMs >= 680) {
      handleReplay();
      return;
    }
    setPlaying((p) => !p);
    kickPaint();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${(spec?.title || 'lumina-whiteboard').toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleSendSketchToAgent = () => {
    if (!onAskAboutSketch || strokes.length === 0) return;
    const summary = strokes
      .map((s, idx) => {
        const first = s.points[0];
        const last = s.points[s.points.length - 1];
        const xs = s.points.map((p) => p[0]);
        const ys = s.points.map((p) => p[1]);
        const minX = Math.min(...xs).toFixed(1);
        const maxX = Math.max(...xs).toFixed(1);
        const minY = Math.min(...ys).toFixed(1);
        const maxY = Math.max(...ys).toFixed(1);
        return `Stroke ${idx + 1}: from (${first[0].toFixed(1)}, ${first[1].toFixed(1)}) to (${last[0].toFixed(1)}, ${last[1].toFixed(1)}), covering x∈[${minX},${maxX}], y∈[${minY},${maxY}]`;
      })
      .join('; ');
    onAskAboutSketch(
      {
        kind: 'whiteboard-sketch',
        label: `Whiteboard Sketch (${strokes.length} stroke${strokes.length === 1 ? '' : 's'})`,
        excerpt: `${spec ? `Drawn on "${spec.title}". ` : ''}${summary}`,
      },
      'Look at the region I just sketched on the whiteboard — explain what is happening there!'
    );
  };

  const currentCaption = spec?.steps[Math.min(activeStep, Math.max(0, totalSteps - 1))]?.caption;

  return (
    <section
      className={`agent-canvas-dock agent-canvas-dock--${variant}`}
      aria-label="Interactive Agent Math Whiteboard"
    >
      <div className="agent-canvas-head">
        <div className="agent-canvas-title-wrap">
          <span className="agent-canvas-live-dot" aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <h3 className="agent-canvas-title">{spec ? spec.title : 'Math Whiteboard'}</h3>
            {spec?.subtitle && <p className="agent-canvas-sub">{spec.subtitle}</p>}
          </div>
        </div>

        <div className="agent-canvas-actions">
          <button
            type="button"
            className={`canvas-tool-btn ${sketchMode ? 'active' : ''}`}
            onClick={() => setSketchMode((v) => !v)}
            title="Sketch / annotate on whiteboard"
          >
            <PencilSimple size={13} weight={sketchMode ? 'fill' : 'duotone'} />
            <span>Draw</span>
          </button>
          <button
            type="button"
            className="canvas-icon-btn"
            onClick={handleExportPng}
            title="Save whiteboard as PNG"
            aria-label="Save whiteboard as PNG"
          >
            <DownloadSimple size={14} weight="duotone" />
          </button>
          {onToggleExpand && (
            <button
              type="button"
              className="canvas-icon-btn"
              onClick={onToggleExpand}
              title={expanded ? 'Return to inline flow' : 'Pop out side-by-side whiteboard'}
              aria-label={expanded ? 'Return to inline flow' : 'Pop out side-by-side whiteboard'}
            >
              {expanded ? <ArrowsInSimple size={14} weight="bold" /> : <ArrowsOutSimple size={14} weight="bold" />}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="canvas-icon-btn"
              onClick={onClose}
              title="Close split whiteboard"
              aria-label="Close split whiteboard"
            >
              <X size={14} weight="bold" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Canvas Surface */}
      <div
        ref={hostRef}
        className={`agent-canvas-stage ${sketchMode ? 'is-sketching' : ''}`}
      >
        <canvas
          ref={canvasRef}
          className="agent-canvas-el"
          onPointerDown={(e) => {
            if (!sketchMode) return;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore pointer capture failures
            }
            const pt = toMathXY(e.clientX, e.clientY);
            if (!pt) return;
            activeStrokeRef.current = { color: penColor, points: [pt] };
            kickPaint();
          }}
          onPointerMove={(e) => {
            const pt = toMathXY(e.clientX, e.clientY);
            if (!pt) return;
            hoverCoordRef.current = pt;
            if (showAxes) {
              setHoverCoord([Number(pt[0].toFixed(1)), Number(pt[1].toFixed(1))]);
            }
            if (sketchMode && activeStrokeRef.current) {
              activeStrokeRef.current.points.push(pt);
            }
            kickPaint();
          }}
          onPointerUp={(e) => {
            if (activeStrokeRef.current) {
              const finished = activeStrokeRef.current;
              activeStrokeRef.current = null;
              if (finished.points.length > 1) {
                setStrokes((prev) => [...prev, finished]);
              }
            }
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
          }}
          onPointerCancel={() => {
            activeStrokeRef.current = null;
            hoverCoordRef.current = null;
            setHoverCoord(null);
            kickPaint();
          }}
          onPointerLeave={() => {
            hoverCoordRef.current = null;
            setHoverCoord(null);
            kickPaint();
          }}
        />

        {/* Floating coordinate readout */}
        {showAxes && hoverCoord && (
          <div className="agent-canvas-coord" aria-hidden="true">
            ({hoverCoord[0].toFixed(1)}, {hoverCoord[1].toFixed(1)})
          </div>
        )}

        {/* Blank canvas empty CTA */}
        {!spec && strokes.length === 0 && onRequestIllustration && (
          <div className="agent-canvas-blank-cta">
            <button
              type="button"
              className="canvas-cta-pill"
              onClick={onRequestIllustration}
            >
              <Sparkle size={14} weight="fill" />
              <span>Ask Agent to illustrate this screen</span>
            </button>
          </div>
        )}
      </div>

      {/* Sketch toolbar when Draw mode is active */}
      {sketchMode && (
        <div className="agent-canvas-sketch-bar">
          <div className="canvas-swatches">
            {PEN_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                className={`canvas-swatch ${penColor === col ? 'active' : ''}`}
                style={{ backgroundColor: col }}
                onClick={() => setPenColor(col)}
                aria-label={`Select ink color ${col}`}
              />
            ))}
          </div>
          <div className="canvas-sketch-actions">
            {strokes.length > 0 && (
              <>
                <button
                  type="button"
                  className="canvas-mini-btn"
                  onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                  title="Undo last stroke"
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="canvas-mini-btn"
                  onClick={() => setStrokes([])}
                  title="Clear sketch"
                >
                  <Eraser size={12} weight="duotone" /> Clear
                </button>
                {onAskAboutSketch && (
                  <button
                    type="button"
                    className="canvas-mini-btn canvas-mini-btn--primary"
                    onClick={handleSendSketchToAgent}
                  >
                    <Sparkle size={12} weight="fill" /> Ask about sketch
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Playback controls + step caption */}
      {spec && totalSteps > 0 && (
        <div className="agent-canvas-footer">
          {currentCaption && <p className="agent-canvas-caption">{currentCaption}</p>}
          <div className="agent-canvas-controls">
            <div className="canvas-play-group">
              <button
                type="button"
                className="canvas-icon-btn"
                onClick={handleTogglePlay}
                title={playing ? 'Pause' : 'Play animation'}
                aria-label={playing ? 'Pause' : 'Play animation'}
              >
                {playing ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
              </button>
              <button
                type="button"
                className="canvas-icon-btn"
                onClick={handleReplay}
                title="Replay from step 1"
                aria-label="Replay from step 1"
              >
                <ArrowCounterClockwise size={13} weight="bold" />
              </button>
            </div>

            {totalSteps > 1 && (
              <div className="canvas-step-nav">
                <button
                  type="button"
                  className="canvas-icon-btn"
                  disabled={activeStep <= 0}
                  onClick={() => {
                    setPlaying(false);
                    setActiveStep((s) => Math.max(0, s - 1));
                  }}
                  aria-label="Previous drawing step"
                >
                  <CaretLeft size={13} weight="bold" />
                </button>
                <div className="canvas-step-dots">
                  {spec.steps.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`canvas-step-dot ${idx === activeStep ? 'active' : idx < activeStep ? 'done' : ''}`}
                      onClick={() => {
                        setPlaying(false);
                        setActiveStep(idx);
                      }}
                      aria-label={`Jump to step ${idx + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="canvas-icon-btn"
                  disabled={activeStep >= totalSteps - 1}
                  onClick={() => {
                    setPlaying(false);
                    setActiveStep((s) => Math.min(totalSteps - 1, s + 1));
                  }}
                  aria-label="Next drawing step"
                >
                  <CaretRight size={13} weight="bold" />
                </button>
              </div>
            )}

            <span className="canvas-step-counter">
              {activeStep + 1}/{totalSteps}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
