import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type CalcMode = 0 | 1 | 2;
type FnId = 0 | 1 | 2 | 3;
type RiemannRule = 0 | 1 | 2; // 0 = Left, 1 = Midpoint, 2 = Right

const CALCULUS_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;      // 0 = Local Linearity Zoom, 1 = Riemann Sums, 2 = Taylor
uniform float u_fn;        // 0 = x^2, 1 = sin(x), 2 = x^3 - x, 3 = exp(0.6x)
uniform float u_x0;        // tangent point or Taylor center
uniform float u_zoom;      // 1..80
uniform float u_h;         // secant delta h
uniform float u_a;         // Riemann lower bound
uniform float u_b;         // Riemann upper bound
uniform float u_n;         // Riemann rectangle count
uniform float u_rule;      // 0 = left, 1 = mid, 2 = right
uniform float u_taylorFn;  // 0 = sin(x), 1 = cos(x)
uniform float u_degree;    // Taylor degree 1..9

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float evalF(float x, float fnId) {
  if (fnId < 0.5) {
    return x * x;
  } else if (fnId < 1.5) {
    return sin(x);
  } else if (fnId < 2.5) {
    return x * x * x - x;
  } else {
    return exp(clamp(0.6 * x, -12.0, 12.0));
  }
}

float evalDF(float x, float fnId) {
  if (fnId < 0.5) {
    return 2.0 * x;
  } else if (fnId < 1.5) {
    return cos(x);
  } else if (fnId < 2.5) {
    return 3.0 * x * x - 1.0;
  } else {
    return 0.6 * exp(clamp(0.6 * x, -12.0, 12.0));
  }
}

vec3 drawAdaptiveGrid(vec2 p, float px, float zoom) {
  vec3 col = mix(vec3(0.025, 0.038, 0.078), vec3(0.048, 0.068, 0.128), v_uv.y);

  float logZ = log(max(zoom, 1.0)) / log(2.0);
  float level = floor(logZ);
  float fLvl = fract(logZ);
  float stepCoarse = pow(2.0, -level);
  float stepFine = stepCoarse * 0.5;

  vec2 gFine = abs(fract(p / stepFine - 0.5) - 0.5) * stepFine;
  float fineLine = 1.0 - smoothstep(0.0, px * 1.4, min(gFine.x, gFine.y));
  col += vec3(0.08, 0.13, 0.22) * fineLine * (0.25 + 0.35 * fLvl);

  vec2 gCoarse = abs(fract(p / stepCoarse - 0.5) - 0.5) * stepCoarse;
  float coarseLine = 1.0 - smoothstep(0.0, px * 1.7, min(gCoarse.x, gCoarse.y));
  col += vec3(0.14, 0.22, 0.36) * coarseLine * 0.65;

  // World Axes
  float ax = 1.0 - smoothstep(0.0, px * 2.2, min(abs(p.x), abs(p.y)));
  col = mix(col, vec3(0.34, 0.46, 0.65), ax * 0.8);
  return col;
}

// Mode 0: Local Linearity & Derivative Zoom
vec3 renderDerivativeZoom(vec2 uv, float aspect) {
  float y0 = evalF(u_x0, u_fn);
  float df0 = evalDF(u_x0, u_fn);

  float blend = smoothstep(1.0, 3.0, u_zoom);
  vec2 cam = mix(vec2(0.0, 0.6), vec2(u_x0, y0), blend);
  float halfH = 2.65 / max(u_zoom, 1.0);
  float halfW = halfH * aspect;
  vec2 p = cam + vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  vec3 col = drawAdaptiveGrid(p, px, u_zoom);

  // Secant point & rise/run triangle
  float x1 = u_x0 + u_h;
  float y1 = evalF(x1, u_fn);
  float secSlope = (y1 - y0) / max(abs(u_h), 1e-5) * sign(u_h);

  vec2 pt0 = vec2(u_x0, y0);
  vec2 pt1 = vec2(x1, y1);
  vec2 corner = vec2(x1, y0);

  // Rise & run dashed legs
  float dRun = sdSegment(p, pt0, corner);
  float dRise = sdSegment(p, corner, pt1);
  float dashRun = smoothstep(0.0, 0.4, sin((p.x - u_x0) / max(px * 4.5, 1e-5)));
  float dashRise = smoothstep(0.0, 0.4, sin((p.y - y0) / max(px * 4.5, 1e-5)));
  col += vec3(0.98, 0.72, 0.25) * (1.0 - smoothstep(0.0, px * 2.0, dRun)) * (0.35 + 0.65 * dashRun) * 0.75;
  col += vec3(0.98, 0.45, 0.55) * (1.0 - smoothstep(0.0, px * 2.0, dRise)) * (0.35 + 0.65 * dashRise) * 0.75;

  // Secant line (warm amber)
  float ySec = y0 + secSlope * (p.x - u_x0);
  float dSec = abs(p.y - ySec) / sqrt(1.0 + secSlope * secSlope);
  col += vec3(1.0, 0.72, 0.22) * (exp(-dSec / (px * 7.0)) * 0.3 + (1.0 - smoothstep(0.0, px * 2.0, dSec)) * 0.8);

  // Exact Tangent line (luminous emerald)
  float yTan = y0 + df0 * (p.x - u_x0);
  float dTan = abs(p.y - yTan) / sqrt(1.0 + df0 * df0);
  col += vec3(0.20, 0.92, 0.62) * (exp(-dTan / (px * 9.0)) * 0.48 + (1.0 - smoothstep(0.0, px * 2.6, dTan)));

  // Function curve y = f(x) (vivid glowing cyan)
  float fx = evalF(p.x, u_fn);
  float dfx = evalDF(p.x, u_fn);
  float dCurve = abs(p.y - fx) / sqrt(1.0 + dfx * dfx);
  col += vec3(0.18, 0.84, 1.0) * (exp(-dCurve / (px * 10.0)) * 0.55 + (1.0 - smoothstep(0.0, px * 2.8, dCurve)));

  // Draggable handles at (x0, y0) and (x0+h, y1)
  float dP1 = length(p - pt1);
  col += vec3(1.0, 0.76, 0.28) * (exp(-dP1 / (px * 12.0)) * 0.7 + (1.0 - smoothstep(px * 5.5, px * 7.8, dP1)));

  float dP0 = length(p - pt0);
  col += vec3(0.25, 0.98, 0.70) * (exp(-dP0 / (px * 14.0)) * 0.85);
  col = mix(col, vec3(0.98, 1.0, 0.98), 1.0 - smoothstep(px * 6.0, px * 8.5, dP0));

  return col;
}

// Mode 1: Riemann Sums -> Exact Integral
vec3 renderRiemann(vec2 uv, float aspect) {
  vec2 cam = vec2(0.0, 0.65);
  float halfH = 2.65;
  float halfW = halfH * aspect;
  vec2 p = cam + vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  vec3 col = drawAdaptiveGrid(p, px, 1.0);

  float a = min(u_a, u_b);
  float b = max(u_a, u_b);
  float span = max(b - a, 1e-4);
  float n = max(1.0, round(u_n));
  float dx = span / n;

  // Render Riemann rectangles inside [a, b]
  if (p.x >= a && p.x <= b) {
    float idx = clamp(floor((p.x - a) / dx), 0.0, n - 1.0);
    float offset = (u_rule < 0.5) ? 0.0 : ((u_rule < 1.5) ? 0.5 : 1.0);
    float xSample = a + (idx + offset) * dx;
    float h = evalF(xSample, u_fn);

    float loY = min(0.0, h);
    float hiY = max(0.0, h);
    float inY = step(loY, p.y) * step(p.y, hiY);

    if (inY > 0.5) {
      vec3 fillCol = h >= 0.0 ? vec3(0.14, 0.82, 0.62) : vec3(0.98, 0.34, 0.52);
      float grad = 0.22 + 0.16 * smoothstep(loY, hiY, p.y);
      col = mix(col, fillCol, grad);

      // Crisp rectangle borders
      float localX = p.x - (a + idx * dx);
      float dEdgeX = min(localX, dx - localX);
      float dEdgeTop = abs(p.y - h);
      float edgeMask = 1.0 - smoothstep(0.0, px * 1.8, min(dEdgeX, dEdgeTop));
      col += fillCol * edgeMask * 0.65;
    }

    // Highlight exact sample dot on top edge when n <= 24
    if (n <= 24.5) {
      float dSample = length(p - vec2(xSample, h));
      col += vec3(1.0, 0.92, 0.55) * (1.0 - smoothstep(px * 3.0, px * 4.8, dSample)) * 0.85;
    }
  }

  // Curve y = f(x) on top
  float fx = evalF(p.x, u_fn);
  float dfx = evalDF(p.x, u_fn);
  float dCurve = abs(p.y - fx) / sqrt(1.0 + dfx * dfx);
  col += vec3(0.20, 0.86, 1.0) * (exp(-dCurve / (px * 9.0)) * 0.5 + (1.0 - smoothstep(0.0, px * 2.8, dCurve)));

  // Vertical draggable bound guides at x = a and x = b
  float dLineA = abs(p.x - a);
  float dLineB = abs(p.x - b);
  col += vec3(0.32, 0.88, 1.0) * (1.0 - smoothstep(0.0, px * 2.2, dLineA)) * 0.7;
  col += vec3(1.0, 0.74, 0.26) * (1.0 - smoothstep(0.0, px * 2.2, dLineB)) * 0.7;

  float dKnobA = length(p - vec2(a, 0.0));
  col += vec3(0.32, 0.88, 1.0) * exp(-dKnobA / (px * 12.0)) * 0.75;
  col = mix(col, vec3(0.96, 1.0, 1.0), 1.0 - smoothstep(px * 6.5, px * 9.0, dKnobA));

  float dKnobB = length(p - vec2(b, 0.0));
  col += vec3(1.0, 0.76, 0.28) * exp(-dKnobB / (px * 12.0)) * 0.75;
  col = mix(col, vec3(1.0, 0.98, 0.90), 1.0 - smoothstep(px * 6.5, px * 9.0, dKnobB));

  return col;
}

// Evaluate Taylor polynomial T_deg(x) and its derivative T'_deg(x) for sin or cos centered at x0
vec2 evalTaylor(float x, float x0, float deg, float isCos) {
  float dx = x - x0;
  float s0 = sin(x0);
  float c0 = cos(x0);

  float sum = 0.0;
  float power = 1.0;
  float fact = 1.0;

  for (int k = 0; k <= 9; k++) {
    float fk = float(k);
    if (fk > deg + 0.5) break;

    // k-th derivative at x0 for sin(x) (isCos=0) or cos(x) (isCos=1)
    int phase = (k + (isCos > 0.5 ? 1 : 0)) % 4;
    float deriv = 0.0;
    if (phase == 0) deriv = s0;
    else if (phase == 1) deriv = c0;
    else if (phase == 2) deriv = -s0;
    else deriv = -c0;

    sum += (deriv / fact) * power;

    power *= dx;
    fact *= (fk + 1.0);
  }

  // Exact derivative accumulation
  float dSum = 0.0;
  float pPrev = 1.0;
  float fPrev = 1.0;
  for (int k = 1; k <= 9; k++) {
    float fk = float(k);
    if (fk > deg + 0.5) break;
    int phase = (k + (isCos > 0.5 ? 1 : 0)) % 4;
    float deriv = 0.0;
    if (phase == 0) deriv = s0;
    else if (phase == 1) deriv = c0;
    else if (phase == 2) deriv = -s0;
    else deriv = -c0;

    dSum += (deriv / fPrev) * pPrev;
    pPrev *= dx;
    fPrev *= fk;
  }

  return vec2(sum, dSum);
}

// Mode 2: Taylor Polynomial Approximator
vec3 renderTaylor(vec2 uv, float aspect) {
  float halfH = 2.4;
  float halfW = halfH * aspect;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  vec3 col = drawAdaptiveGrid(p, px, 1.0);

  float trueY = u_taylorFn < 0.5 ? sin(p.x) : cos(p.x);
  float trueDY = u_taylorFn < 0.5 ? cos(p.x) : -sin(p.x);

  vec2 tay = evalTaylor(p.x, u_x0, u_degree, u_taylorFn);
  float tayY = tay.x;
  float tayDY = tay.y;

  // Translucent error ribbon between true wave and Taylor polynomial
  float lo = min(trueY, tayY);
  float hi = max(trueY, tayY);
  if (p.y >= lo && p.y <= hi) {
    float errFade = exp(-abs(tayY - trueY) * 0.45);
    col += vec3(0.62, 0.35, 0.98) * (0.08 + 0.14 * errFade);
  }

  // Ghost previous degree T_{N-2} for visual comparison
  if (u_degree > 2.5) {
    vec2 prevT = evalTaylor(p.x, u_x0, u_degree - 2.0, u_taylorFn);
    float dPrev = abs(p.y - prevT.x) / sqrt(1.0 + prevT.y * prevT.y);
    float dash = smoothstep(0.1, 0.5, sin(p.x * 16.0));
    col += vec3(0.65, 0.52, 0.88) * (1.0 - smoothstep(0.0, px * 1.9, dPrev)) * (0.2 + 0.45 * dash);
  }

  // True target function sin(x) or cos(x) (crisp cyan)
  float dTrue = abs(p.y - trueY) / sqrt(1.0 + trueDY * trueDY);
  col += vec3(0.18, 0.86, 1.0) * (exp(-dTrue / (px * 8.0)) * 0.45 + (1.0 - smoothstep(0.0, px * 2.5, dTrue)));

  // Active Taylor Polynomial T_N(x) (radiant amber-gold)
  float dTay = abs(p.y - tayY) / sqrt(1.0 + tayDY * tayDY);
  col += vec3(1.0, 0.72, 0.24) * (exp(-dTay / (px * 10.0)) * 0.58 + (1.0 - smoothstep(0.0, px * 2.9, dTay)));

  // Expansion center handle (x0, f(x0))
  float y0 = u_taylorFn < 0.5 ? sin(u_x0) : cos(u_x0);
  float dCenter = length(p - vec2(u_x0, y0));
  col += vec3(1.0, 0.82, 0.36) * exp(-dCenter / (px * 14.0)) * 0.85;
  col = mix(col, vec3(1.0, 0.98, 0.92), 1.0 - smoothstep(px * 6.0, px * 8.5, dCenter));

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec3 col;
  if (u_mode < 0.5) {
    col = renderDerivativeZoom(v_uv, aspect);
  } else if (u_mode < 1.5) {
    col = renderRiemann(v_uv, aspect);
  } else {
    col = renderTaylor(v_uv, aspect);
  }
  col = 1.0 - exp(-col * 1.2);
  fragColor = vec4(col, 1.0);
}
`;

function jsEvalF(x: number, fn: FnId): number {
  if (fn === 0) return x * x;
  if (fn === 1) return Math.sin(x);
  if (fn === 2) return x * x * x - x;
  return Math.exp(Math.max(-12, Math.min(12, 0.6 * x)));
}

function jsEvalDF(x: number, fn: FnId): number {
  if (fn === 0) return 2 * x;
  if (fn === 1) return Math.cos(x);
  if (fn === 2) return 3 * x * x - 1;
  return 0.6 * Math.exp(Math.max(-12, Math.min(12, 0.6 * x)));
}

function jsEvalAntiderivative(x: number, fn: FnId): number {
  if (fn === 0) return (x * x * x) / 3;
  if (fn === 1) return -Math.cos(x);
  if (fn === 2) return (x * x * x * x) / 4 - (x * x) / 2;
  return Math.exp(0.6 * x) / 0.6;
}

function jsEvalTaylor(x: number, x0: number, deg: number, isCos: boolean): number {
  const dx = x - x0;
  const s0 = Math.sin(x0);
  const c0 = Math.cos(x0);
  let sum = 0;
  let power = 1;
  let fact = 1;
  for (let k = 0; k <= deg; k++) {
    const phase = (k + (isCos ? 1 : 0)) % 4;
    const deriv = phase === 0 ? s0 : phase === 1 ? c0 : phase === 2 ? -s0 : -c0;
    sum += (deriv / fact) * power;
    power *= dx;
    fact *= k + 1;
  }
  return sum;
}

const FN_LABELS: Array<{ id: FnId; label: string }> = [
  { id: 0, label: 'x²' },
  { id: 1, label: 'sin(x)' },
  { id: 2, label: 'x³ − x' },
  { id: 3, label: 'e^(0.6x)' },
];

const TAYLOR_DEGREES = [1, 3, 5, 7, 9];

export const CalculusZoomLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const [mode, setMode] = useState<CalcMode>(0);
  const [fnId, setFnId] = useState<FnId>(0);
  const [x0, setX0] = useState<number>(1.0);
  const [zoom, setZoom] = useState<number>(1.0);
  const [h, setH] = useState<number>(0.85);

  const [boundA, setBoundA] = useState<number>(-1.0);
  const [boundB, setBoundB] = useState<number>(1.8);
  const [nRects, setNRects] = useState<number>(10);
  const [rule, setRule] = useState<RiemannRule>(0);

  const [taylorFn, setTaylorFn] = useState<0 | 1>(0);
  const [degree, setDegree] = useState<number>(3);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const dragTargetRef = useRef<'none' | 'x0' | 'h' | 'a' | 'b' | 'taylorCenter'>('none');
  const milestonesFiredRef = useRef<Set<number>>(new Set());

  const fireMilestone = useCallback(
    (idx: number) => {
      if (!onMilestone || milestonesFiredRef.current.has(idx)) return;
      milestonesFiredRef.current.add(idx);
      onMilestone(idx);
    },
    [onMilestone]
  );

  useEffect(() => {
    if (!preset) return;
    if (typeof preset.mode === 'number') {
      setMode(Math.max(0, Math.min(2, Math.round(preset.mode))) as CalcMode);
    }
    if (typeof preset.fn === 'number') {
      setFnId(Math.max(0, Math.min(3, Math.round(preset.fn))) as FnId);
    }
    if (typeof preset.x0 === 'number') setX0(preset.x0);
    if (typeof preset.zoom === 'number') setZoom(preset.zoom);
    if (typeof preset.h === 'number') setH(preset.h);
    if (typeof preset.a === 'number') setBoundA(preset.a);
    if (typeof preset.b === 'number') setBoundB(preset.b);
    if (typeof preset.n === 'number') setNRects(preset.n);
    if (typeof preset.degree === 'number') setDegree(preset.degree);
  }, [preset, skillId]);

  const getWorldPos = useCallback(
    (nx: number, ny: number): [number, number] => {
      const el = stageWrapRef.current;
      const aspect = el ? el.getBoundingClientRect().width / Math.max(1, el.getBoundingClientRect().height) : 1.6;
      if (mode === 0) {
        const y0 = jsEvalF(x0, fnId);
        const t = Math.max(0, Math.min(1, (zoom - 1) / 2));
        const blend = t * t * (3 - 2 * t);
        const camX = x0 * blend;
        const camY = 0.6 * (1 - blend) + y0 * blend;
        const halfH = 2.65 / Math.max(zoom, 1);
        const halfW = halfH * aspect;
        return [camX + (nx * 2 - 1) * halfW, camY + (ny * 2 - 1) * halfH];
      }
      if (mode === 1) {
        const halfH = 2.65;
        const halfW = halfH * aspect;
        return [(nx * 2 - 1) * halfW, 0.65 + (ny * 2 - 1) * halfH];
      }
      const halfH = 2.4;
      const halfW = halfH * aspect;
      return [(nx * 2 - 1) * halfW, (ny * 2 - 1) * halfH];
    },
    [mode, x0, fnId, zoom]
  );

  const handlePointerDown = useCallback(
    (nx: number, ny: number) => {
      const [wx, wy] = getWorldPos(nx, ny);
      if (mode === 0) {
        const y0 = jsEvalF(x0, fnId);
        const y1 = jsEvalF(x0 + h, fnId);
        const d0 = Math.hypot(wx - x0, wy - y0);
        const d1 = Math.hypot(wx - (x0 + h), wy - y1);
        dragTargetRef.current = d1 < d0 && d1 < 0.7 / Math.max(1, zoom * 0.5) ? 'h' : 'x0';
      } else if (mode === 1) {
        const da = Math.abs(wx - boundA);
        const db = Math.abs(wx - boundB);
        dragTargetRef.current = da <= db ? 'a' : 'b';
        fireMilestone(1);
      } else {
        dragTargetRef.current = 'taylorCenter';
        fireMilestone(2);
      }
    },
    [mode, getWorldPos, x0, fnId, h, zoom, boundA, boundB, fireMilestone]
  );

  const handlePointerMove = useCallback(
    (nx: number, ny: number, isDown: boolean) => {
      if (!isDown || dragTargetRef.current === 'none') return;
      const [wx] = getWorldPos(nx, ny);
      if (dragTargetRef.current === 'x0') {
        setX0(Math.max(-2.6, Math.min(2.6, Math.round(wx * 50) / 50)));
      } else if (dragTargetRef.current === 'h') {
        const nextH = Math.max(0.02, Math.min(2.0, wx - x0));
        setH(Math.round(nextH * 100) / 100);
        if (nextH < 0.1) fireMilestone(0);
      } else if (dragTargetRef.current === 'a') {
        setBoundA(Math.max(-3.0, Math.min(boundB - 0.15, Math.round(wx * 20) / 20)));
      } else if (dragTargetRef.current === 'b') {
        setBoundB(Math.min(3.0, Math.max(boundA + 0.15, Math.round(wx * 20) / 20)));
      } else if (dragTargetRef.current === 'taylorCenter') {
        setX0(Math.max(-3.0, Math.min(3.0, Math.round(wx * 20) / 20)));
      }
    },
    [getWorldPos, x0, boundA, boundB, fireMilestone]
  );

  const handlePointerUp = useCallback(() => {
    dragTargetRef.current = 'none';
  }, []);

  const handleWheelZoom = useCallback(
    (deltaY: number) => {
      if (mode !== 0) return;
      setZoom((prev) => {
        const factor = deltaY < 0 ? 1.15 : 1 / 1.15;
        const next = Math.max(1, Math.min(80, prev * factor));
        if (next >= 20) fireMilestone(0);
        return Math.round(next * 10) / 10;
      });
    },
    [mode, fireMilestone]
  );

  const uniforms = useMemo<Record<string, UniformValue>>(
    () => ({
      u_mode: mode,
      u_fn: fnId,
      u_x0: x0,
      u_zoom: zoom,
      u_h: h,
      u_a: boundA,
      u_b: boundB,
      u_n: nRects,
      u_rule: rule,
      u_taylorFn: taylorFn,
      u_degree: degree,
    }),
    [mode, fnId, x0, zoom, h, boundA, boundB, nRects, rule, taylorFn, degree]
  );

  // Live mathematical readouts
  const y0 = jsEvalF(x0, fnId);
  const exactSlope = jsEvalDF(x0, fnId);
  const secantSlope = (jsEvalF(x0 + h, fnId) - y0) / h;

  const { riemannSum, exactIntegral } = useMemo(() => {
    const a = Math.min(boundA, boundB);
    const b = Math.max(boundA, boundB);
    const dx = (b - a) / nRects;
    const offset = rule === 0 ? 0 : rule === 1 ? 0.5 : 1;
    let sum = 0;
    for (let i = 0; i < nRects; i++) {
      const xs = a + (i + offset) * dx;
      sum += jsEvalF(xs, fnId) * dx;
    }
    const exact = jsEvalAntiderivative(b, fnId) - jsEvalAntiderivative(a, fnId);
    return { riemannSum: sum, exactIntegral: exact };
  }, [boundA, boundB, nRects, rule, fnId]);

  const taylorSampleErr = useMemo(() => {
    const testX = x0 + 1.8;
    const exact = taylorFn === 0 ? Math.sin(testX) : Math.cos(testX);
    const approx = jsEvalTaylor(testX, x0, degree, taylorFn === 1);
    return Math.abs(exact - approx);
  }, [x0, degree, taylorFn]);

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={CALCULUS_SHADER}
          uniforms={uniforms}
          ariaLabel="Interactive WebGL2 Calculus Derivative Zoom, Riemann Integral, and Taylor Series Laboratory"
          onPointerDownNormalized={handlePointerDown}
          onPointerMoveNormalized={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheelZoom={handleWheelZoom}
          overlay={
            <div className="shader-hud">
              {mode === 0 && (
                <>
                  <div className="shader-pill">
                    <span>x₀ = {x0.toFixed(2)}</span>
                    <span style={{ color: '#34d399' }}>f&apos;(x₀) = {exactSlope.toFixed(3)}</span>
                    <span style={{ color: '#fbbf24' }}>Δy/Δx = {secantSlope.toFixed(3)}</span>
                  </div>
                  <div className="shader-pill">
                    <span style={{ color: '#38bdf8' }}>Zoom {zoom.toFixed(1)}×</span>
                  </div>
                </>
              )}

              {mode === 1 && (
                <>
                  <div className="shader-pill">
                    <span>
                      [{boundA.toFixed(2)}, {boundB.toFixed(2)}], n = {nRects}
                    </span>
                    <span style={{ color: '#34d399' }}>Σ = {riemannSum.toFixed(4)}</span>
                  </div>
                  <div className="shader-pill">
                    <span style={{ color: '#38bdf8' }}>∫ exact = {exactIntegral.toFixed(4)}</span>
                    <span style={{ color: '#fbbf24' }}>
                      err = {Math.abs(riemannSum - exactIntegral).toFixed(4)}
                    </span>
                  </div>
                </>
              )}

              {mode === 2 && (
                <>
                  <div className="shader-pill">
                    <span style={{ color: '#38bdf8' }}>
                      f(x) = {taylorFn === 0 ? 'sin(x)' : 'cos(x)'}
                    </span>
                    <span style={{ color: '#fbbf24' }}>T_{degree}(x) around x₀={x0.toFixed(2)}</span>
                  </div>
                  <div className="shader-pill">
                    <span>|err at x₀+1.8| = {taylorSampleErr.toExponential(2)}</span>
                  </div>
                </>
              )}
            </div>
          }
        />
      </div>

      {/* Mode Switcher */}
      <div className="preset-strip" role="tablist" aria-label="Calculus lab modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Local Linearity &amp; Derivative Zoom
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => {
            setMode(1);
            fireMilestone(1);
          }}
        >
          Riemann Sums → Exact Integral
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 2 ? 'active' : ''}`}
          onClick={() => {
            setMode(2);
            setX0(0);
            fireMilestone(2);
          }}
        >
          Taylor Polynomial Approximator
        </button>
      </div>

      {/* Secondary Function / Degree Selector */}
      {(mode === 0 || mode === 1) && (
        <div className="preset-strip">
          {FN_LABELS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`preset-chip ${fnId === f.id ? 'active' : ''}`}
              onClick={() => setFnId(f.id)}
            >
              f(x) = {f.label}
            </button>
          ))}
          {mode === 1 && (
            <>
              <button
                type="button"
                className={`preset-chip ${rule === 0 ? 'active' : ''}`}
                onClick={() => setRule(0)}
              >
                Left
              </button>
              <button
                type="button"
                className={`preset-chip ${rule === 1 ? 'active' : ''}`}
                onClick={() => setRule(1)}
              >
                Midpoint
              </button>
              <button
                type="button"
                className={`preset-chip ${rule === 2 ? 'active' : ''}`}
                onClick={() => setRule(2)}
              >
                Right
              </button>
            </>
          )}
        </div>
      )}

      {mode === 2 && (
        <div className="preset-strip">
          <button
            type="button"
            className={`preset-chip ${taylorFn === 0 ? 'active' : ''}`}
            onClick={() => setTaylorFn(0)}
          >
            Target: sin(x)
          </button>
          <button
            type="button"
            className={`preset-chip ${taylorFn === 1 ? 'active' : ''}`}
            onClick={() => setTaylorFn(1)}
          >
            Target: cos(x)
          </button>
          {TAYLOR_DEGREES.map((d) => (
            <button
              key={d}
              type="button"
              className={`preset-chip ${degree === d ? 'active' : ''}`}
              onClick={() => {
                setDegree(d);
                if (d >= 7) fireMilestone(2);
              }}
            >
              N = {d}
            </button>
          ))}
        </div>
      )}

      {/* Sliders */}
      <div className="lab-controls">
        {mode === 0 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Zoom Magnification</span>
                <span className="slider-val">{zoom.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={80}
                step={0.5}
                value={zoom}
                onChange={(e) => {
                  const z = Number(e.target.value);
                  setZoom(z);
                  if (z >= 20) fireMilestone(0);
                }}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Tangent Point x₀</span>
                <span className="slider-val">{x0.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-2.4}
                max={2.4}
                step={0.05}
                value={x0}
                onChange={(e) => setX0(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Secant Step h → 0</span>
                <span className="slider-val">{h.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.02}
                max={2.0}
                step={0.02}
                value={h}
                onChange={(e) => {
                  const nextH = Number(e.target.value);
                  setH(nextH);
                  if (nextH <= 0.1) fireMilestone(0);
                }}
              />
            </label>
          </>
        )}

        {mode === 1 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Rectangles n</span>
                <span className="slider-val">{nRects}</span>
              </div>
              <input
                type="range"
                min={2}
                max={80}
                step={1}
                value={nRects}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setNRects(n);
                  if (n >= 40) fireMilestone(1);
                }}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Lower Bound a</span>
                <span className="slider-val">{boundA.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-2.8}
                max={boundB - 0.15}
                step={0.05}
                value={boundA}
                onChange={(e) => setBoundA(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Upper Bound b</span>
                <span className="slider-val">{boundB.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={boundA + 0.15}
                max={2.8}
                step={0.05}
                value={boundB}
                onChange={(e) => setBoundB(Number(e.target.value))}
              />
            </label>
          </>
        )}

        {mode === 2 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Polynomial Degree N</span>
                <span className="slider-val">N = {degree}</span>
              </div>
              <input
                type="range"
                min={1}
                max={9}
                step={2}
                value={degree}
                onChange={(e) => setDegree(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Expansion Center x₀</span>
                <span className="slider-val">{x0.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-2.5}
                max={2.5}
                step={0.05}
                value={x0}
                onChange={(e) => setX0(Number(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};
