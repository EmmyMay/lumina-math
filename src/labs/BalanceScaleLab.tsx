import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type BalanceMode = 0 | 1; // 0 = Equation Balance Studio, 1 = Powers & Exponential Zoom

function formatSide(coeff: number, constant: number): string {
  const parts: string[] = [];
  if (coeff !== 0) {
    if (coeff === 1) parts.push('x');
    else if (coeff === -1) parts.push('-x');
    else parts.push(`${Number.isInteger(coeff) ? coeff : coeff.toFixed(1)}x`);
  }
  if (constant !== 0 || parts.length === 0) {
    const absC = Math.abs(constant);
    const cStr = Number.isInteger(absC) ? String(absC) : absC.toFixed(1);
    if (parts.length === 0) {
      parts.push(constant < 0 ? `-${cStr}` : cStr);
    } else {
      parts.push(constant < 0 ? `- ${cStr}` : `+ ${cStr}`);
    }
  }
  return parts.join(' ');
}

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;       // 0 = balance scale, 1 = exponential & log
uniform float u_a;          // left x coeff
uniform float u_b;          // left const
uniform float u_c;          // right x coeff
uniform float u_d;          // right const
uniform float u_x;          // probe value of x
uniform float u_tilt;       // smooth damped tilt angle in radians
uniform float u_balanced;   // 0..1 glow factor

uniform float u_base;       // exponential base b (0.35..4.0)
uniform float u_expX;       // selected x0 (-2.5..3.5)
uniform float u_zoom;       // coordinate scale for exponential plot

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdEquilateralTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

vec3 bgGradient(vec2 uv) {
  float v = smoothstep(1.0, 0.1, length(uv - 0.5));
  return mix(vec3(0.024, 0.038, 0.078), vec3(0.055, 0.088, 0.16), v);
}

void drawWeightsOnPan(
  inout vec3 col,
  vec2 p,
  vec2 panTop,
  float xCount,
  float unitCount,
  float xVal,
  float px
) {
  int nx = int(floor(min(abs(xCount), 6.0) + 0.5));
  int nu = int(floor(min(abs(unitCount), 12.0) + 0.5));
  bool negX = xCount < -0.01;
  bool negU = unitCount < -0.01;

  // Mystery X blocks on inner-left side of pan
  float xW = 0.056;
  float xH = clamp(0.055 + abs(xVal) * 0.014, 0.055, 0.135);
  vec2 xOrigin = panTop + vec2(-0.14, 0.012);

  for (int i = 0; i < 6; i++) {
    if (i >= nx) break;
    int colIdx = i % 3;
    int rowIdx = i / 3;
    vec2 c = xOrigin + vec2(float(colIdx) * (xW * 2.15), xH + float(rowIdx) * (xH * 2.15));
    float d = sdRoundBox(p - c, vec2(xW, xH), 0.014);
    vec3 blockCol = negX ? vec3(0.98, 0.40, 0.52) : vec3(0.24, 0.78, 0.99);

    if (d < 0.0) {
      float inner = smoothstep(0.0, -0.035, d);
      col = mix(col, blockCol * (0.65 + 0.35 * inner), 0.88);
      // Glowing 'X' glyph inside each mystery block
      float cross1 = sdSegment(p - c, vec2(-0.022, -0.022), vec2(0.022, 0.022));
      float cross2 = sdSegment(p - c, vec2(-0.022, 0.022), vec2(0.022, -0.022));
      float xGlyph = 1.0 - smoothstep(px * 1.1, px * 2.6, min(cross1, cross2));
      col = mix(col, vec3(0.98, 1.0, 1.0), xGlyph * 0.92);
    }
    float outline = 1.0 - smoothstep(px * 0.9, px * 2.2, abs(d));
    col = mix(col, mix(blockCol, vec3(1.0), 0.5), outline * 0.9);
    col += blockCol * 0.16 * exp(-max(d, 0.0) * 30.0);
  }

  // Unit blocks on right side of pan
  float uHalf = 0.032;
  vec2 uOrigin = panTop + vec2(0.09, 0.012);
  for (int i = 0; i < 12; i++) {
    if (i >= nu) break;
    int colIdx = i % 3;
    int rowIdx = i / 3;
    vec2 c = uOrigin + vec2(float(colIdx) * (uHalf * 2.25), uHalf + float(rowIdx) * (uHalf * 2.25));
    float d = sdRoundBox(p - c, vec2(uHalf, uHalf), 0.008);
    vec3 uCol = negU ? vec3(0.98, 0.42, 0.55) : vec3(0.98, 0.76, 0.22);

    if (d < 0.0) {
      col = mix(col, uCol * 0.85, 0.88);
      // Tiny crisp center dot or minus sign
      if (negU) {
        float mSeg = sdSegment(p - c, vec2(-0.012, 0.0), vec2(0.012, 0.0));
        col = mix(col, vec3(1.0), (1.0 - smoothstep(px, px * 2.2, mSeg)) * 0.9);
      } else {
        float dot1 = 1.0 - smoothstep(0.006, 0.012, length(p - c));
        col = mix(col, vec3(1.0, 0.98, 0.88), dot1 * 0.75);
      }
    }
    float outline = 1.0 - smoothstep(px * 0.8, px * 2.0, abs(d));
    col = mix(col, mix(uCol, vec3(1.0), 0.45), outline * 0.85);
    col += uCol * 0.10 * exp(-max(d, 0.0) * 34.0);
  }
}

vec3 renderBalanceScale(vec2 p, float px) {
  vec3 col = bgGradient(v_uv);

  // Subtle ambient equilibrium aura
  vec3 statusCol = mix(vec3(0.24, 0.68, 0.98), vec3(0.20, 0.92, 0.62), u_balanced);
  float pulse = 1.0 + 0.12 * sin(u_time * 3.6);
  col += statusCol * (0.14 + 0.18 * u_balanced) * pulse * exp(-length(p - vec2(0.0, -0.18)) * 1.7);

  // Studio floor line
  float floorY = -0.68;
  float floorDist = abs(p.y - floorY);
  col = mix(col, vec3(0.32, 0.44, 0.64), (1.0 - smoothstep(px, px * 2.4, floorDist)) * 0.55);

  // Pedestal base
  float baseD = sdRoundBox(p - vec2(0.0, -0.62), vec2(0.34, 0.045), 0.018);
  if (baseD < 0.0) col = mix(col, vec3(0.14, 0.20, 0.32), 0.95);
  col = mix(col, statusCol, (1.0 - smoothstep(px, px * 2.4, abs(baseD))) * 0.65);

  // Vertical pillar & triangular fulcrum
  float pillarD = sdRoundBox(p - vec2(0.0, -0.42), vec2(0.038, 0.18), 0.012);
  if (pillarD < 0.0) col = mix(col, vec3(0.16, 0.24, 0.38), 0.95);
  col = mix(col, statusCol, (1.0 - smoothstep(px, px * 2.2, abs(pillarD))) * 0.6);

  vec2 pivot = vec2(0.0, -0.20);
  float triD = sdEquilateralTriangle(p - vec2(0.0, -0.28), 0.11);
  if (triD < 0.0) col = mix(col, mix(vec3(0.15, 0.28, 0.46), vec3(0.14, 0.52, 0.38), u_balanced), 0.9);
  col = mix(col, statusCol, (1.0 - smoothstep(px, px * 2.4, abs(triD))) * 0.9);

  // Beam endpoints rotated by u_tilt
  float beamHalf = 0.78;
  vec2 dir = vec2(cos(u_tilt), sin(u_tilt));
  vec2 leftTip = pivot - dir * beamHalf;
  vec2 rightTip = pivot + dir * beamHalf;

  // Center equilibrium level reference ticks
  float refLine = sdSegment(p, pivot - vec2(0.90, 0.0), pivot + vec2(0.90, 0.0));
  float dash = step(0.5, fract(p.x * 16.0));
  col = mix(col, vec3(0.45, 0.62, 0.82), (1.0 - smoothstep(px, px * 2.0, refLine)) * dash * 0.28);

  // Glowing beam bar
  float beamD = sdSegment(p, leftTip, rightTip) - 0.024;
  if (beamD < 0.0) col = mix(col, mix(vec3(0.22, 0.36, 0.56), vec3(0.18, 0.64, 0.48), u_balanced), 0.92);
  col = mix(col, statusCol, (1.0 - smoothstep(px, px * 2.5, abs(beamD))) * 0.95);
  col += statusCol * (0.24 + 0.30 * u_balanced) * exp(-max(beamD, 0.0) * 24.0);

  // Center pivot jewel & balance resonance ring
  float dPivot = length(p - pivot);
  col = mix(col, vec3(0.96, 0.99, 1.0), 1.0 - smoothstep(0.030, 0.040, dPivot));
  col += statusCol * (0.35 + 0.5 * u_balanced) * exp(-dPivot * 18.0);
  if (u_balanced > 0.2) {
    float waveR = 0.07 + 0.14 * fract(u_time * 0.55);
    float ringD = abs(dPivot - waveR);
    float ringA = (1.0 - smoothstep(0.002, 0.012, ringD)) * (1.0 - fract(u_time * 0.55)) * u_balanced;
    col += vec3(0.24, 0.98, 0.68) * ringA * 0.85;
  }

  // Hanging chains + horizontal pans (pans stay level directly below/above tips)
  float panDrop = 0.06;
  vec2 leftPan = leftTip + vec2(0.0, panDrop);
  vec2 rightPan = rightTip + vec2(0.0, panDrop);

  // Small vertical stem supporting each pan plate
  float stemL = sdSegment(p, leftTip, leftPan);
  float stemR = sdSegment(p, rightTip, rightPan);
  col = mix(col, statusCol, (1.0 - smoothstep(px * 1.4, px * 3.2, min(stemL, stemR))) * 0.85);

  float panHalfW = 0.34;
  float panL = sdRoundBox(p - leftPan, vec2(panHalfW, 0.018), 0.009);
  float panR = sdRoundBox(p - rightPan, vec2(panHalfW, 0.018), 0.009);
  float pansD = min(panL, panR);
  if (pansD < 0.0) col = mix(col, vec3(0.24, 0.34, 0.52), 0.95);
  col = mix(col, statusCol, (1.0 - smoothstep(px, px * 2.4, abs(pansD))) * 0.9);
  col += statusCol * 0.16 * exp(-max(pansD, 0.0) * 26.0);

  // Draw LHS and RHS weight stacks
  drawWeightsOnPan(col, p, leftPan + vec2(0.0, 0.018), u_a, u_b, u_x, px);
  drawWeightsOnPan(col, p, rightPan + vec2(0.0, 0.018), u_c, u_d, u_x, px);

  return col;
}

vec3 renderExponentialZoom(vec2 p, float px) {
  vec3 col = bgGradient(v_uv);

  float scale = u_zoom;
  vec2 w = p * scale; // world coordinates
  float wpx = px * scale;

  // Anti-aliased coordinate grid
  vec2 gridMajor = abs(fract(w + 0.5) - 0.5);
  float majorLine = 1.0 - smoothstep(wpx * 0.7, wpx * 1.8, min(gridMajor.x, gridMajor.y));
  vec2 gridMinor = abs(fract(w * 2.0 + 0.5) - 0.5) * 0.5;
  float minorLine = 1.0 - smoothstep(wpx * 0.6, wpx * 1.5, min(gridMinor.x, gridMinor.y));
  col = mix(col, vec3(0.14, 0.22, 0.36), minorLine * 0.30);
  col = mix(col, vec3(0.22, 0.34, 0.54), majorLine * 0.55);

  // Glowing axes
  float axisD = min(abs(w.x), abs(w.y));
  float axisLine = 1.0 - smoothstep(wpx * 1.2, wpx * 2.8, axisD);
  col = mix(col, vec3(0.58, 0.74, 0.94), axisLine * 0.78);

  // Mirror line y = x (dashed silver-violet)
  float dMirror = abs(w.y - w.x) * 0.70710678;
  float mirrorDash = step(0.45, fract((w.x + w.y) * 1.8));
  float mirrorLine = (1.0 - smoothstep(wpx * 1.0, wpx * 2.5, dMirror)) * mirrorDash;
  col = mix(col, vec3(0.68, 0.58, 0.98), mirrorLine * 0.65);

  // Linear growth comparison y = b * x
  float b = clamp(u_base, 0.25, 4.5);
  float linVal = b * w.x;
  float dLin = abs(w.y - linVal) / sqrt(1.0 + b * b);
  float linDash = step(0.35, fract(w.x * 2.4));
  col = mix(col, vec3(0.52, 0.62, 0.76), (1.0 - smoothstep(wpx * 1.0, wpx * 2.4, dLin)) * linDash * 0.55);

  // Exponential curve y = b^x (gradient-normalized SDF)
  float clampedX = clamp(w.x, -12.0, 12.0);
  float expY = pow(b, clampedX);
  float logB = log(b);
  float expDeriv = expY * logB;
  float dExp = abs(w.y - expY) / sqrt(1.0 + expDeriv * expDeriv);
  vec3 cyan = vec3(0.20, 0.78, 0.99);
  col += cyan * (1.0 - smoothstep(wpx * 1.6, wpx * 3.8, dExp)) * 0.95;
  col += cyan * 0.24 * exp(-dExp / (wpx * 8.0));

  // Inverse logarithm curve y = log_b(x) for x > 0
  if (w.x > 0.001 && abs(logB) > 0.02) {
    float logY = log(w.x) / logB;
    float logDeriv = 1.0 / max(abs(w.x * logB), 1e-4);
    float dLog = abs(w.y - logY) / sqrt(1.0 + logDeriv * logDeriv);
    vec3 gold = vec3(0.98, 0.74, 0.20);
    col += gold * (1.0 - smoothstep(wpx * 1.6, wpx * 3.8, dLog)) * 0.95;
    col += gold * 0.22 * exp(-dLog / (wpx * 8.0));
  }

  // Highlighted point (x0, b^x0) and its reflected twin (b^x0, x0)
  float x0 = u_expX;
  float y0 = pow(b, x0);
  vec2 ptExp = vec2(x0, y0);
  vec2 ptLog = vec2(y0, x0);

  // Reflection chord across y = x
  float dChord = sdSegment(w, ptExp, ptLog);
  float chordDash = step(0.4, fract(length(w - ptExp) * 3.5));
  col = mix(col, vec3(0.75, 0.65, 1.0), (1.0 - smoothstep(wpx * 1.0, wpx * 2.4, dChord)) * chordDash * 0.7);

  // Point on b^x
  float dP1 = length(w - ptExp);
  col += cyan * 0.55 * exp(-dP1 / (wpx * 12.0));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 5.0, wpx * 7.0, dP1));

  // Twin point on log_b(x)
  float dP2 = length(w - ptLog);
  col += vec3(0.98, 0.74, 0.20) * 0.55 * exp(-dP2 / (wpx * 12.0));
  col = mix(col, vec3(1.0, 0.95, 0.82), 1.0 - smoothstep(wpx * 5.0, wpx * 7.0, dP2));

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = v_uv * 2.0 - 1.0;
  p.x *= aspect;
  float px = 2.0 / max(u_resolution.y, 1.0);

  vec3 col = u_mode < 0.5 ? renderBalanceScale(p, px) : renderExponentialZoom(p, px);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const BalanceScaleLab: React.FC<LabProps> = ({ preset, onMilestone }) => {
  const [mode, setMode] = useState<BalanceMode>(() => (preset?.mode === 1 ? 1 : 0));

  // Balance equation: a*x + b = c*x + d
  const [a, setA] = useState<number>(preset?.a ?? 2);
  const [b, setB] = useState<number>(preset?.b ?? 3);
  const [c, setC] = useState<number>(preset?.c ?? 0);
  const [d, setD] = useState<number>(preset?.d ?? 11);
  const [xVal, setXVal] = useState<number>(preset?.x ?? 2);

  // Smooth visual tilt animation
  const [tilt, setTilt] = useState<number>(0);
  const tiltRef = useRef<number>(0);

  // Exponential mode state
  const [base, setBase] = useState<number>(preset?.base ?? 2);
  const [expX, setExpX] = useState<number>(preset?.exp ?? 1.5);
  const [zoom, setZoom] = useState<number>(5.5);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const aspectRef = useRef<number>(1.6);
  const milestoneSentRef = useRef<Set<number>>(new Set());

  const refreshAspect = () => {
    const el = stageWrapRef.current?.querySelector('canvas') ?? stageWrapRef.current;
    if (!el) return aspectRef.current;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      aspectRef.current = rect.width / Math.max(1, rect.height);
    }
    return aspectRef.current;
  };

  useEffect(() => {
    if (!preset) return;
    if (preset.mode !== undefined) setMode(preset.mode === 1 ? 1 : 0);
    if (preset.a !== undefined) setA(preset.a);
    if (preset.b !== undefined) setB(preset.b);
    if (preset.c !== undefined) setC(preset.c);
    if (preset.d !== undefined) setD(preset.d);
    if (preset.x !== undefined) setXVal(preset.x);
    if (preset.base !== undefined) setBase(Math.max(0.35, Math.min(4, preset.base)));
    if (preset.exp !== undefined) setExpX(Math.max(-2.5, Math.min(3.5, preset.exp)));
  }, [preset]);

  const fireMilestone = (idx: number) => {
    if (!onMilestone || milestoneSentRef.current.has(idx)) return;
    milestoneSentRef.current.add(idx);
    onMilestone(idx);
  };

  const lhs = a * xVal + b;
  const rhs = c * xVal + d;
  const diff = rhs - lhs;
  const isBalanced = Math.abs(diff) < 0.04;

  // Target beam tilt angle: if RHS > LHS, right side goes DOWN (negative angle)
  const targetTilt = Math.max(-0.34, Math.min(0.34, Math.atan(-diff * 0.14)));

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const next = tiltRef.current + (targetTilt - tiltRef.current) * 0.16;
      tiltRef.current = Math.abs(targetTilt - next) < 0.0008 ? targetTilt : next;
      setTilt(tiltRef.current);
      if (tiltRef.current !== targetTilt) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [targetTilt]);

  useEffect(() => {
    if (mode === 0 && isBalanced) {
      fireMilestone(0);
    }
  }, [mode, isBalanced]);

  const uniforms: Record<string, UniformValue> = useMemo(
    () => ({
      u_mode: mode,
      u_a: a,
      u_b: b,
      u_c: c,
      u_d: d,
      u_x: xVal,
      u_tilt: tilt,
      u_balanced: isBalanced ? 1 : 0,
      u_base: base,
      u_expX: expX,
      u_zoom: zoom,
    }),
    [mode, a, b, c, d, xVal, tilt, isBalanced, base, expX, zoom]
  );

  const handlePointer = (nx: number, ny: number, isDown: boolean) => {
    if (!isDown) return;
    if (mode === 0) {
      // Drag horizontally across the scale to scrub x smoothly with gentle half-integer snap
      const rawX = -2 + nx * 12;
      const nearestHalf = Math.round(rawX * 2) / 2;
      const snapped = Math.abs(rawX - nearestHalf) < 0.16 ? nearestHalf : Math.round(rawX * 10) / 10;
      setXVal(Math.max(-2, Math.min(10, snapped)));
    } else {
      const aspect = aspectRef.current;
      const wx = (nx * 2 - 1) * aspect * zoom;
      const nextX = Math.max(-2.5, Math.min(3.5, Math.round(wx * 20) / 20));
      setExpX(nextX);
      const nextBase = Math.max(0.35, Math.min(4, Math.round((0.4 + ny * 3.2) * 20) / 20));
      if (Math.abs(nextBase - 1) > 0.08) setBase(nextBase);
      fireMilestone(1);
    }
  };

  const handleWheelZoom = (deltaY: number) => {
    if (mode !== 1) return;
    setZoom((z) => Math.max(2.2, Math.min(14, z * (deltaY > 0 ? 1.1 : 0.91))));
  };

  const applyBothSides = (op: 'sub1' | 'add1' | 'subX' | 'addX' | 'divA') => {
    if (op === 'sub1') {
      setB((v) => v - 1);
      setD((v) => v - 1);
    } else if (op === 'add1') {
      setB((v) => v + 1);
      setD((v) => v + 1);
    } else if (op === 'subX') {
      setA((v) => v - 1);
      setC((v) => v - 1);
    } else if (op === 'addX') {
      setA((v) => v + 1);
      setC((v) => v + 1);
    } else if (op === 'divA') {
      const divisor = Math.abs(a) > 1 ? a : Math.abs(c) > 1 ? c : 2;
      setA((v) => Math.round((v / divisor) * 100) / 100);
      setB((v) => Math.round((v / divisor) * 100) / 100);
      setC((v) => Math.round((v / divisor) * 100) / 100);
      setD((v) => Math.round((v / divisor) * 100) / 100);
    }
    fireMilestone(1);
  };

  const expY = Math.pow(base, expX);
  const exactSol = a !== c ? (d - b) / (a - c) : null;

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          ariaLabel={
            mode === 0
              ? 'Interactive equation balance scale WebGL2 shader'
              : 'Interactive powers, exponential growth and logarithm mirror WebGL2 shader'
          }
          onPointerDownNormalized={() => {
            refreshAspect();
          }}
          onPointerMoveNormalized={handlePointer}
          onWheelZoom={handleWheelZoom}
        overlay={
          <div className="shader-hud">
            {mode === 0 ? (
              <>
                <div className="shader-pill">
                  <span>
                    {formatSide(a, b)} = {formatSide(c, d)}
                  </span>
                </div>
                <div
                  className="shader-pill"
                  style={
                    isBalanced
                      ? {
                          borderColor: 'rgba(52, 211, 153, 0.7)',
                          color: '#6ee7b7',
                        }
                      : undefined
                  }
                >
                  <span>
                    LHS {lhs.toFixed(1)} {isBalanced ? '===' : lhs < rhs ? '<' : '>'} RHS {rhs.toFixed(1)}
                    {isBalanced ? ' · BALANCED' : ''}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="shader-pill">
                  <span>
                    {base.toFixed(2)}^{expX.toFixed(2)} = {expY.toFixed(2)}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>
                    log_{base.toFixed(2)}({expY.toFixed(2)}) = {expX.toFixed(2)}
                  </span>
                </div>
              </>
            )}
          </div>
        }
      />
      </div>

      <div className="preset-strip" role="tablist" aria-label="Balance scale modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Equation Balance Studio
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => setMode(1)}
        >
          Powers &amp; Log Mirror
        </button>

        {mode === 0 && (
          <>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setA(2);
                setB(3);
                setC(0);
                setD(11);
                setXVal(1);
              }}
            >
              2x + 3 = 11
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setA(3);
                setB(2);
                setC(1);
                setD(10);
                setXVal(2);
              }}
            >
              3x + 2 = x + 10
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setA(4);
                setB(-2);
                setC(2);
                setD(6);
                setXVal(1);
              }}
            >
              4x - 2 = 2x + 6
            </button>
          </>
        )}

        {mode === 1 && (
          <>
            <button type="button" className="preset-chip" onClick={() => setBase(2)}>
              Base 2 (Doubling)
            </button>
            <button type="button" className="preset-chip" onClick={() => setBase(2.72)}>
              Base e ≈ 2.72
            </button>
            <button type="button" className="preset-chip" onClick={() => setBase(0.5)}>
              Decay (0.5^x)
            </button>
            <button type="button" className="preset-chip" onClick={() => setZoom(5.5)}>
              Reset Zoom
            </button>
          </>
        )}
      </div>

      {mode === 0 ? (
        <>
          <div className="preset-strip" aria-label="Operations on both sides">
            <button type="button" className="preset-chip" onClick={() => applyBothSides('sub1')}>
              − 1 both sides
            </button>
            <button type="button" className="preset-chip" onClick={() => applyBothSides('add1')}>
              + 1 both sides
            </button>
            <button type="button" className="preset-chip" onClick={() => applyBothSides('subX')}>
              − x both sides
            </button>
            <button type="button" className="preset-chip" onClick={() => applyBothSides('addX')}>
              + x both sides
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyBothSides('divA')}
              disabled={Math.abs(a) <= 1 && Math.abs(c) <= 1}
            >
              ÷ {Math.abs(a) > 1 ? a : Math.abs(c) > 1 ? c : 2} both sides
            </button>
          </div>

          <div className="lab-controls">
            <label className="slider-control">
              <span className="slider-header">
                <span>Test value x</span>
                <span className="slider-val">
                  {xVal.toFixed(1)}
                  {exactSol !== null && isBalanced ? ' ✓' : ''}
                </span>
              </span>
              <input
                type="range"
                min={-2}
                max={10}
                step={0.5}
                value={xVal}
                onChange={(e) => setXVal(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <span className="slider-header">
                <span>Left x-weights (a)</span>
                <span className="slider-val">{a}</span>
              </span>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <span className="slider-header">
                <span>Left units (b)</span>
                <span className="slider-val">{b}</span>
              </span>
              <input
                type="range"
                min={-6}
                max={12}
                step={1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <span className="slider-header">
                <span>Right units (d)</span>
                <span className="slider-val">{d}</span>
              </span>
              <input
                type="range"
                min={-6}
                max={12}
                step={1}
                value={d}
                onChange={(e) => setD(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      ) : (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Base b</span>
              <span className="slider-val">{base.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0.35}
              max={4}
              step={0.05}
              value={base}
              onChange={(e) => {
                const v = Number(e.target.value);
                setBase(Math.abs(v - 1) < 0.06 ? 1.1 : v);
              }}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Exponent x</span>
              <span className="slider-val">{expX.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={-2.5}
              max={3.5}
              step={0.05}
              value={expX}
              onChange={(e) => setExpX(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Viewport Zoom</span>
              <span className="slider-val">±{zoom.toFixed(1)}</span>
            </span>
            <input
              type="range"
              min={2.5}
              max={12}
              step={0.25}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
        </div>
      )}
    </div>
  );
};
