import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type AlgebraMode = 0 | 1 | 2 | 3; // 0 = Linear, 1 = Quadratics, 2 = Systems, 3 = Exp & Log
type IneqMode = 0 | 1 | 2; // 0 = Off, 1 = y > f(x), 2 = y < f(x)

function fmtNum(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
}

function fmtSigned(n: number): string {
  const r = Math.round(n * 100) / 100;
  if (r === 0) return '';
  return r > 0 ? ` + ${r}` : ` - ${Math.abs(r)}`;
}

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;   // 0=linear, 1=quadratic, 2=systems, 3=exp/log
uniform vec2 u_pan;     // world center offset
uniform float u_zoom;   // half-height in world units

// Mode 0: Linear y = m*x + b
uniform float u_m;
uniform float u_b;
uniform float u_ineq;   // 0=off, 1=above, 2=below

// Mode 1: Quadratic y = a*(x - h)^2 + k
uniform float u_qa;
uniform float u_qh;
uniform float u_qk;

// Mode 2: Systems y = m1*x + b1 & y = m2*x + b2
uniform float u_m1;
uniform float u_b1;
uniform float u_m2;
uniform float u_b2;
uniform float u_sysIneq; // 0=off, 1=overlapping region glow

// Mode 3: Exp & Log y = ea * eb^x
uniform float u_ea;
uniform float u_eb;
uniform float u_ex0;

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

vec3 drawPlaneGrid(vec2 w, float wpx) {
  float v = smoothstep(1.05, 0.1, length(v_uv - 0.5));
  vec3 col = mix(vec3(0.022, 0.036, 0.072), vec3(0.048, 0.078, 0.145), v);

  // Adaptive grid spacing based on zoom
  float stepMaj = u_zoom > 10.0 ? 2.0 : 1.0;
  float stepMin = stepMaj * 0.5;

  vec2 gMin = abs(fract(w / stepMin + 0.5) - 0.5) * stepMin;
  float minLine = 1.0 - smoothstep(wpx * 0.6, wpx * 1.6, min(gMin.x, gMin.y));
  col = mix(col, vec3(0.12, 0.19, 0.32), minLine * 0.34);

  vec2 gMaj = abs(fract(w / stepMaj + 0.5) - 0.5) * stepMaj;
  float majLine = 1.0 - smoothstep(wpx * 0.75, wpx * 1.9, min(gMaj.x, gMaj.y));
  col = mix(col, vec3(0.20, 0.32, 0.50), majLine * 0.56);

  // Glowing axes
  float axD = min(abs(w.x), abs(w.y));
  float axLine = 1.0 - smoothstep(wpx * 1.2, wpx * 2.8, axD);
  col = mix(col, vec3(0.56, 0.74, 0.96), axLine * 0.80);

  // Axis tick notches
  float tickX = abs(fract(w.x / stepMaj + 0.5) - 0.5) * stepMaj;
  float tickY = abs(fract(w.y / stepMaj + 0.5) - 0.5) * stepMaj;
  if (abs(w.y) < wpx * 6.0) {
    float tx = 1.0 - smoothstep(wpx * 0.8, wpx * 1.8, tickX);
    col = mix(col, vec3(0.75, 0.88, 1.0), tx * 0.65);
  }
  if (abs(w.x) < wpx * 6.0) {
    float ty = 1.0 - smoothstep(wpx * 0.8, wpx * 1.8, tickY);
    col = mix(col, vec3(0.75, 0.88, 1.0), ty * 0.65);
  }

  // Subtle origin marker
  float dOrigin = length(w);
  col += vec3(0.35, 0.62, 0.98) * 0.18 * exp(-dOrigin / (wpx * 14.0));
  return col;
}

void drawGlowPoint(inout vec3 col, vec2 w, vec2 pt, vec3 tint, float wpx, float pulseAmt) {
  float d = length(w - pt);
  float pulse = 1.0 + pulseAmt * sin(u_time * 4.2);
  col += tint * 0.52 * pulse * exp(-d / (wpx * 13.0));
  float ring = 1.0 - smoothstep(wpx * 1.0, wpx * 2.2, abs(d - wpx * 8.5 * pulse));
  col = mix(col, tint, ring * 0.85);
  float core = 1.0 - smoothstep(wpx * 4.8, wpx * 6.6, d);
  col = mix(col, vec3(0.98, 1.0, 1.0), core);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = v_uv * 2.0 - 1.0;
  p.x *= aspect;
  vec2 w = p * u_zoom + u_pan;
  float wpx = (2.0 * u_zoom) / max(u_resolution.y, 1.0);

  vec3 col = drawPlaneGrid(w, wpx);

  vec3 cyan = vec3(0.20, 0.78, 0.99);
  vec3 gold = vec3(0.98, 0.75, 0.20);
  vec3 emerald = vec3(0.20, 0.92, 0.62);
  vec3 violet = vec3(0.68, 0.56, 0.99);

  if (u_mode < 0.5) {
    // MODE 0: Linear y = m*x + b + optional inequality shading
    float lineY = u_m * w.x + u_b;
    float signedD = (w.y - lineY) / sqrt(1.0 + u_m * u_m);
    float dLine = abs(signedD);

    // Inequality half-plane glow
    if (u_ineq > 0.5) {
      float side = u_ineq < 1.5 ? signedD : -signedD;
      if (side > 0.0) {
        float fade = exp(-side * 0.14);
        float bands = 0.5 + 0.5 * sin((w.x + w.y) * 3.5 - u_time * 1.4);
        vec3 fieldCol = u_ineq < 1.5 ? cyan : emerald;
        col = mix(col, fieldCol, 0.16 + 0.14 * fade + 0.04 * bands);
      }
    }

    // Rise-over-run slope triangle from (0, b) -> (1, b) -> (1, b + m)
    vec2 p0 = vec2(0.0, u_b);
    vec2 p1 = vec2(1.0, u_b);
    vec2 p2 = vec2(1.0, u_b + u_m);
    float dRun = sdSegment(w, p0, p1);
    float dRise = sdSegment(w, p1, p2);
    col = mix(col, gold, (1.0 - smoothstep(wpx * 1.2, wpx * 2.8, dRun)) * 0.85);
    col = mix(col, emerald, (1.0 - smoothstep(wpx * 1.2, wpx * 2.8, dRise)) * 0.85);

    // Main line (dashed when strict inequality is active, solid otherwise)
    float dash = u_ineq > 0.5 ? step(0.35, fract(w.x * sqrt(1.0 + u_m * u_m) * 1.4)) : 1.0;
    float lineCore = (1.0 - smoothstep(wpx * 1.6, wpx * 3.6, dLine)) * dash;
    col += cyan * lineCore * 0.95;
    col += cyan * 0.25 * exp(-dLine / (wpx * 8.0));

    // Y-intercept and slope handle points
    drawGlowPoint(col, w, p0, gold, wpx, 0.08);
    drawGlowPoint(col, w, p2, cyan, wpx, 0.05);
  } else if (u_mode < 1.5) {
    // MODE 1: Quadratics y = a*(x - h)^2 + k
    float dx = w.x - u_qh;
    float fy = u_qa * dx * dx + u_qk;
    float dfdx = 2.0 * u_qa * dx;
    float dCurve = abs(w.y - fy) / sqrt(1.0 + dfdx * dfdx);

    // Subtle glowing parabola interior energy
    float insideSign = (w.y - fy) * sign(u_qa == 0.0 ? 1.0 : u_qa);
    if (insideSign > 0.0) {
      col += violet * 0.08 * exp(-insideSign * 0.35);
    }

    // Axis of symmetry x = h (dashed violet)
    float symDash = step(0.45, fract(w.y * 1.8));
    float dSym = abs(w.x - u_qh);
    col = mix(col, violet, (1.0 - smoothstep(wpx * 1.0, wpx * 2.4, dSym)) * symDash * 0.62);

    // Parabola SDF curve
    col += cyan * (1.0 - smoothstep(wpx * 1.6, wpx * 3.8, dCurve)) * 0.96;
    col += cyan * 0.26 * exp(-dCurve / (wpx * 8.5));

    // Real x-intercept roots when -k/a >= 0
    if (abs(u_qa) > 0.02) {
      float ratio = -u_qk / u_qa;
      if (ratio >= -0.001) {
        float rootOffset = sqrt(max(ratio, 0.0));
        vec2 r1 = vec2(u_qh - rootOffset, 0.0);
        vec2 r2 = vec2(u_qh + rootOffset, 0.0);
        drawGlowPoint(col, w, r1, emerald, wpx, 0.14);
        if (rootOffset > 0.04) {
          drawGlowPoint(col, w, r2, emerald, wpx, 0.14);
        }
      }
    }

    // Glowing draggable vertex (h, k)
    drawGlowPoint(col, w, vec2(u_qh, u_qk), gold, wpx, 0.10);
  } else if (u_mode < 2.5) {
    // MODE 2: Systems of Equations
    float y1 = u_m1 * w.x + u_b1;
    float y2 = u_m2 * w.x + u_b2;
    float s1 = (w.y - y1) / sqrt(1.0 + u_m1 * u_m1);
    float s2 = (w.y - y2) / sqrt(1.0 + u_m2 * u_m2);
    float d1 = abs(s1);
    float d2 = abs(s2);

    // Overlapping inequality region: y > L1 AND y < L2
    if (u_sysIneq > 0.5) {
      if (s1 > 0.0) col = mix(col, cyan, 0.10);
      if (s2 < 0.0) col = mix(col, gold, 0.10);
      if (s1 > 0.0 && s2 < 0.0) {
        float wave = 0.5 + 0.5 * sin((w.x - w.y) * 3.2 + u_time * 1.8);
        col = mix(col, emerald, 0.26 + 0.07 * wave);
      }
    }

    // Line 1 (Cyan)
    col += cyan * (1.0 - smoothstep(wpx * 1.6, wpx * 3.6, d1)) * 0.95;
    col += cyan * 0.22 * exp(-d1 / (wpx * 8.0));

    // Line 2 (Gold)
    col += gold * (1.0 - smoothstep(wpx * 1.6, wpx * 3.6, d2)) * 0.95;
    col += gold * 0.22 * exp(-d2 / (wpx * 8.0));

    // Intersection point (x*, y*)
    float denom = u_m1 - u_m2;
    if (abs(denom) > 0.005) {
      float ix = (u_b2 - u_b1) / denom;
      float iy = u_m1 * ix + u_b1;
      vec2 inter = vec2(ix, iy);

      // Dashed projections to axes
      float dProjX = sdSegment(w, inter, vec2(ix, 0.0));
      float dProjY = sdSegment(w, inter, vec2(0.0, iy));
      float pDash = step(0.45, fract((w.x + w.y) * 2.4));
      col = mix(col, emerald, (1.0 - smoothstep(wpx * 0.9, wpx * 2.2, min(dProjX, dProjY))) * pDash * 0.58);

      drawGlowPoint(col, w, inter, emerald, wpx, 0.16);
    }
  } else {
    // MODE 3: Exponentials & Logarithms
    // Mirror line y = x
    float dMir = abs(w.y - w.x) * 0.70710678;
    float mirDash = step(0.45, fract((w.x + w.y) * 1.8));
    col = mix(col, violet, (1.0 - smoothstep(wpx * 1.0, wpx * 2.4, dMir)) * mirDash * 0.65);

    float b = clamp(u_eb, 0.25, 4.5);
    float logB = log(b);
    float cx = clamp(w.x, -14.0, 14.0);
    float expY = u_ea * pow(b, cx);
    float expDeriv = expY * logB;
    float dExp = abs(w.y - expY) / sqrt(1.0 + expDeriv * expDeriv);
    col += cyan * (1.0 - smoothstep(wpx * 1.6, wpx * 3.8, dExp)) * 0.96;
    col += cyan * 0.24 * exp(-dExp / (wpx * 8.0));

    // Inverse log_b(x / a) defined where x / a > 0
    float arg = w.x / (abs(u_ea) < 0.05 ? 0.05 : u_ea);
    if (arg > 0.001 && abs(logB) > 0.02) {
      float logY = log(arg) / logB;
      float logDeriv = 1.0 / max(abs(w.x * logB), 1e-4);
      float dLog = abs(w.y - logY) / sqrt(1.0 + logDeriv * logDeriv);
      col += gold * (1.0 - smoothstep(wpx * 1.6, wpx * 3.8, dLog)) * 0.96;
      col += gold * 0.24 * exp(-dLog / (wpx * 8.0));
    }

    // Active point & reflected inverse point
    float y0 = u_ea * pow(b, u_ex0);
    vec2 pExp = vec2(u_ex0, y0);
    vec2 pLog = vec2(y0, u_ex0);
    float dChord = sdSegment(w, pExp, pLog);
    float cDash = step(0.4, fract(length(w - pExp) * 3.2));
    col = mix(col, violet, (1.0 - smoothstep(wpx * 1.0, wpx * 2.4, dChord)) * cDash * 0.72);

    drawGlowPoint(col, w, pExp, cyan, wpx, 0.10);
    drawGlowPoint(col, w, pLog, gold, wpx, 0.10);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const AlgebraFieldLab: React.FC<LabProps> = ({ preset, onMilestone }) => {
  const [mode, setMode] = useState<AlgebraMode>(() => {
    const m = preset?.mode;
    return m === 1 || m === 2 || m === 3 ? m : 0;
  });

  // Camera pan/zoom state
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [zoom, setZoom] = useState<number>(preset?.zoom ?? 5.5);
  const [panMode, setPanMode] = useState<boolean>(false);
  const lastPtrRef = useRef<{ x: number; y: number } | null>(null);

  // Mode 0: Linear
  const [m, setM] = useState<number>(preset?.m ?? 1.5);
  const [b, setB] = useState<number>(preset?.b ?? 1);
  const [ineq, setIneq] = useState<IneqMode>(() => {
    const iq = preset?.ineq;
    return iq === 1 || iq === 2 ? iq : 0;
  });

  // Mode 1: Quadratic y = a(x - h)^2 + k
  const [qa, setQa] = useState<number>(preset?.a ?? 0.75);
  const [qh, setQh] = useState<number>(preset?.h ?? 1);
  const [qk, setQk] = useState<number>(preset?.k ?? -2);

  // Mode 2: Systems
  const [m1, setM1] = useState<number>(preset?.m1 ?? 1);
  const [b1, setB1] = useState<number>(preset?.b1 ?? -1);
  const [m2, setM2] = useState<number>(preset?.m2 ?? -0.5);
  const [b2, setB2] = useState<number>(preset?.b2 ?? 2);
  const [sysIneq, setSysIneq] = useState<boolean>(false);

  // Mode 3: Exponentials & Logs
  const [ea, setEa] = useState<number>(preset?.a ?? 1);
  const [eb, setEb] = useState<number>(preset?.base ?? 2);
  const [ex0, setEx0] = useState<number>(1);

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
    if (preset.mode !== undefined) {
      setMode(preset.mode === 1 ? 1 : preset.mode === 2 ? 2 : preset.mode === 3 ? 3 : 0);
    }
    if (preset.zoom !== undefined) setZoom(Math.max(2, Math.min(14, preset.zoom)));
    if (preset.m !== undefined) setM(preset.m);
    if (preset.b !== undefined) setB(preset.b);
    if (preset.ineq !== undefined) setIneq(preset.ineq === 1 ? 1 : preset.ineq === 2 ? 2 : 0);
    if (preset.a !== undefined) {
      setQa(preset.a);
      setEa(Math.max(0.25, preset.a));
    }
    if (preset.h !== undefined) setQh(preset.h);
    if (preset.k !== undefined) setQk(preset.k);
    if (preset.m1 !== undefined) setM1(preset.m1);
    if (preset.b1 !== undefined) setB1(preset.b1);
    if (preset.m2 !== undefined) setM2(preset.m2);
    if (preset.b2 !== undefined) setB2(preset.b2);
    if (preset.base !== undefined) setEb(Math.max(0.3, Math.min(4, preset.base)));
  }, [preset]);

  const fireMilestone = (idx: number) => {
    if (!onMilestone || milestoneSentRef.current.has(idx)) return;
    milestoneSentRef.current.add(idx);
    onMilestone(idx);
  };

  const toWorld = (nx: number, ny: number): [number, number] => {
    const aspect = aspectRef.current;
    const wx = (nx * 2 - 1) * aspect * zoom + pan[0];
    const wy = (ny * 2 - 1) * zoom + pan[1];
    return [wx, wy];
  };

  const handlePointerDown = (nx: number, ny: number) => {
    refreshAspect();
    lastPtrRef.current = { x: nx, y: ny };
  };

  const handlePointerUp = () => {
    lastPtrRef.current = null;
  };

  const handlePointerMove = (nx: number, ny: number, isDown: boolean) => {
    if (!isDown) return;

    if (panMode) {
      if (lastPtrRef.current) {
        const dx = nx - lastPtrRef.current.x;
        const dy = ny - lastPtrRef.current.y;
        const aspect = aspectRef.current;
        setPan(([px, py]) => [
          Math.max(-12, Math.min(12, px - dx * 2 * aspect * zoom)),
          Math.max(-12, Math.min(12, py - dy * 2 * zoom)),
        ]);
      }
      lastPtrRef.current = { x: nx, y: ny };
      return;
    }

    const [wx, wy] = toWorld(nx, ny);
    const snap = (v: number) => Math.round(v * 4) / 4;

    if (mode === 0) {
      // Near y-axis adjusts b; away from y-axis aims slope m through pointer
      if (Math.abs(wx) < 0.75) {
        setB(Math.max(-6, Math.min(6, snap(wy))));
      } else {
        const nextM = Math.max(-5, Math.min(5, Math.round(((wy - b) / wx) * 10) / 10));
        setM(nextM);
      }
      fireMilestone(0);
    } else if (mode === 1) {
      const nh = Math.max(-6, Math.min(6, snap(wx)));
      const nk = Math.max(-6, Math.min(6, snap(wy)));
      setQh(nh);
      setQk(nk);
      if (Math.abs(nk) < 0.15) fireMilestone(1);
    } else if (mode === 2) {
      // Pin the intersection point (x*, y*) directly to the dragged coordinates
      const ix = Math.max(-6, Math.min(6, snap(wx)));
      const iy = Math.max(-6, Math.min(6, snap(wy)));
      if (Math.abs(m1 - m2) > 0.05) {
        setB1(Math.round((iy - m1 * ix) * 20) / 20);
        setB2(Math.round((iy - m2 * ix) * 20) / 20);
        fireMilestone(2);
      }
    } else {
      setEx0(Math.max(-2.5, Math.min(3.5, Math.round(wx * 20) / 20)));
      fireMilestone(3);
    }
  };

  const handleWheelZoom = (deltaY: number) => {
    setZoom((z) => Math.max(2, Math.min(14, z * (deltaY > 0 ? 1.1 : 0.91))));
  };

  const resetView = () => {
    setPan([0, 0]);
    setZoom(5.5);
  };

  const uniforms: Record<string, UniformValue> = useMemo(
    () => ({
      u_mode: mode,
      u_pan: pan,
      u_zoom: zoom,
      u_m: m,
      u_b: b,
      u_ineq: ineq,
      u_qa: qa,
      u_qh: qh,
      u_qk: qk,
      u_m1: m1,
      u_b1: b1,
      u_m2: m2,
      u_b2: b2,
      u_sysIneq: sysIneq ? 1 : 0,
      u_ea: ea,
      u_eb: eb,
      u_ex0: ex0,
    }),
    [mode, pan, zoom, m, b, ineq, qa, qh, qk, m1, b1, m2, b2, sysIneq, ea, eb, ex0]
  );

  // Quadratic derived math: standard form a*x^2 + B*x + C, discriminant = -4*a*k
  const disc = -4 * qa * qk;
  const rootsText = useMemo(() => {
    if (Math.abs(qa) < 0.02) return 'Degenerate (a ≈ 0)';
    if (disc > 0.005) {
      const off = Math.sqrt(-qk / qa);
      return `Roots: x = ${fmtNum(qh - off)}, ${fmtNum(qh + off)}`;
    }
    if (Math.abs(disc) <= 0.005) {
      return `Double root: x = ${fmtNum(qh)}`;
    }
    return 'No real roots (Δ < 0)';
  }, [qa, qh, qk, disc]);

  // Systems intersection
  const sysResult = useMemo(() => {
    const den = m1 - m2;
    if (Math.abs(den) < 0.005) {
      return Math.abs(b1 - b2) < 0.05 ? 'Coincident (∞ solutions)' : 'Parallel (no solution)';
    }
    const ix = (b2 - b1) / den;
    const iy = m1 * ix + b1;
    return `Intersection: (${fmtNum(ix)}, ${fmtNum(iy)})`;
  }, [m1, b1, m2, b2]);

  const expY0 = ea * Math.pow(eb, ex0);

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          ariaLabel="Interactive WebGL2 signed distance field coordinate plane for algebra"
          onPointerDownNormalized={handlePointerDown}
          onPointerMoveNormalized={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheelZoom={handleWheelZoom}
        overlay={
          <div className="shader-hud">
            {mode === 0 && (
              <>
                <div className="shader-pill">
                  <span>
                    y {ineq === 1 ? '>' : ineq === 2 ? '<' : '='} {fmtNum(m)}x{fmtSigned(b)}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>
                    Slope m = {fmtNum(m)} · y-int (0, {fmtNum(b)})
                  </span>
                </div>
              </>
            )}

            {mode === 1 && (
              <>
                <div className="shader-pill">
                  <span>
                    y = {fmtNum(qa)}(x{fmtSigned(-qh)})²{fmtSigned(qk)}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>
                    Δ = {fmtNum(disc)} · {rootsText}
                  </span>
                </div>
              </>
            )}

            {mode === 2 && (
              <>
                <div className="shader-pill">
                  <span>
                    L1: y = {fmtNum(m1)}x{fmtSigned(b1)} · L2: y = {fmtNum(m2)}x{fmtSigned(b2)}
                  </span>
                </div>
                <div className="shader-pill" style={{ borderColor: 'rgba(52, 211, 153, 0.5)', color: '#6ee7b7' }}>
                  <span>{sysResult}</span>
                </div>
              </>
            )}

            {mode === 3 && (
              <>
                <div className="shader-pill">
                  <span>
                    y = {fmtNum(ea)}·{fmtNum(eb)}^x · Pt ({fmtNum(ex0)}, {fmtNum(expY0)})
                  </span>
                </div>
                <div className="shader-pill">
                  <span>
                    Inverse ({fmtNum(expY0)}, {fmtNum(ex0)}) across y = x
                  </span>
                </div>
              </>
            )}
          </div>
        }
      />
      </div>

      <div className="preset-strip" role="tablist" aria-label="Algebra field modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Linear &amp; Slope
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => setMode(1)}
        >
          Quadratics
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 2 ? 'active' : ''}`}
          onClick={() => setMode(2)}
        >
          Systems
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 3 ? 'active' : ''}`}
          onClick={() => setMode(3)}
        >
          Exp &amp; Log
        </button>

        <button
          type="button"
          className={`preset-chip ${panMode ? 'active' : ''}`}
          onClick={() => setPanMode((p) => !p)}
        >
          {panMode ? 'Panning View' : 'Drag Math Handle'}
        </button>
        <button type="button" className="preset-chip" onClick={() => setZoom((z) => Math.max(2, z * 0.82))}>
          Zoom +
        </button>
        <button type="button" className="preset-chip" onClick={() => setZoom((z) => Math.min(14, z * 1.22))}>
          Zoom −
        </button>
        <button type="button" className="preset-chip" onClick={resetView}>
          Reset View
        </button>
      </div>

      {mode === 0 && (
        <>
          <div className="preset-strip" aria-label="Linear inequality shading">
            <button
              type="button"
              className={`preset-chip ${ineq === 0 ? 'active' : ''}`}
              onClick={() => setIneq(0)}
            >
              Equality (=)
            </button>
            <button
              type="button"
              className={`preset-chip ${ineq === 1 ? 'active' : ''}`}
              onClick={() => setIneq(1)}
            >
              Shade y &gt; mx + b
            </button>
            <button
              type="button"
              className={`preset-chip ${ineq === 2 ? 'active' : ''}`}
              onClick={() => setIneq(2)}
            >
              Shade y &lt; mx + b
            </button>
          </div>
          <div className="lab-controls">
            <label className="slider-control">
              <span className="slider-header">
                <span>Slope m</span>
                <span className="slider-val">{fmtNum(m)}</span>
              </span>
              <input
                type="range"
                min={-4}
                max={4}
                step={0.1}
                value={m}
                onChange={(e) => setM(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <span className="slider-header">
                <span>y-Intercept b</span>
                <span className="slider-val">{fmtNum(b)}</span>
              </span>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.25}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      )}

      {mode === 1 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Stretch a</span>
              <span className="slider-val">{fmtNum(qa)}</span>
            </span>
            <input
              type="range"
              min={-2.5}
              max={2.5}
              step={0.05}
              value={qa}
              onChange={(e) => {
                const v = Number(e.target.value);
                setQa(Math.abs(v) < 0.08 ? 0.1 : v);
              }}
            />
          </label>
          <label className="slider-control">
            <span className="slider-header">
              <span>Vertex x (h)</span>
              <span className="slider-val">{fmtNum(qh)}</span>
            </span>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.25}
              value={qh}
              onChange={(e) => setQh(Number(e.target.value))}
            />
          </label>
          <label className="slider-control">
            <span className="slider-header">
              <span>Vertex y (k)</span>
              <span className="slider-val">{fmtNum(qk)}</span>
            </span>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.25}
              value={qk}
              onChange={(e) => setQk(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {mode === 2 && (
        <>
          <div className="preset-strip" aria-label="Systems options">
            <button
              type="button"
              className={`preset-chip ${sysIneq ? 'active' : ''}`}
              onClick={() => setSysIneq((v) => !v)}
            >
              {sysIneq ? 'Inequality Overlap: ON' : 'Show Inequality Overlap'}
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setM1(1);
                setB1(-1);
                setM2(-1);
                setB2(3);
              }}
            >
              Perpendicular Meet (2, 1)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setM1(1);
                setB1(-1);
                setM2(1);
                setB2(2);
              }}
            >
              Parallel Lines
            </button>
          </div>
          <div className="lab-controls">
            <label className="slider-control">
              <span className="slider-header">
                <span>Line 1 Slope m₁</span>
                <span className="slider-val">{fmtNum(m1)}</span>
              </span>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.1}
                value={m1}
                onChange={(e) => setM1(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <span className="slider-header">
                <span>Line 1 Intercept b₁</span>
                <span className="slider-val">{fmtNum(b1)}</span>
              </span>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.25}
                value={b1}
                onChange={(e) => setB1(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <span className="slider-header">
                <span>Line 2 Slope m₂</span>
                <span className="slider-val">{fmtNum(m2)}</span>
              </span>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.1}
                value={m2}
                onChange={(e) => setM2(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <span className="slider-header">
                <span>Line 2 Intercept b₂</span>
                <span className="slider-val">{fmtNum(b2)}</span>
              </span>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.25}
                value={b2}
                onChange={(e) => setB2(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      )}

      {mode === 3 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Scale a</span>
              <span className="slider-val">{fmtNum(ea)}</span>
            </span>
            <input
              type="range"
              min={0.25}
              max={3}
              step={0.05}
              value={ea}
              onChange={(e) => setEa(Number(e.target.value))}
            />
          </label>
          <label className="slider-control">
            <span className="slider-header">
              <span>Base b</span>
              <span className="slider-val">{fmtNum(eb)}</span>
            </span>
            <input
              type="range"
              min={0.35}
              max={3.5}
              step={0.05}
              value={eb}
              onChange={(e) => {
                const v = Number(e.target.value);
                setEb(Math.abs(v - 1) < 0.06 ? 1.1 : v);
              }}
            />
          </label>
          <label className="slider-control">
            <span className="slider-header">
              <span>Sample x₀</span>
              <span className="slider-val">{fmtNum(ex0)}</span>
            </span>
            <input
              type="range"
              min={-2.5}
              max={3.5}
              step={0.05}
              value={ex0}
              onChange={(e) => setEx0(Number(e.target.value))}
            />
          </label>
        </div>
      )}
    </div>
  );
};
