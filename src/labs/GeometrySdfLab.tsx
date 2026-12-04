import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type GeometryMode = 0 | 1; // 0 = Pythagorean Area & SDF, 1 = Circle, Pi & Radians Unroller

const TAU = Math.PI * 2;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;       // 0 = Pythagorean squares + SDF, 1 = Circle & radians unroller
uniform float u_legA;       // horizontal leg a (1..7)
uniform float u_legB;       // vertical leg b (1..7)
uniform float u_contours;   // 0 or 1: show SDF distance contour rings

uniform float u_radius;     // circle radius r (0.5..1.35)
uniform float u_angle;      // swept angle theta (0..TAU)

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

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

float sdTriangle(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / max(dot(e0, e0), 1e-6), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / max(dot(e1, e1), 1e-6), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / max(dot(e2, e2), 1e-6), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(
    min(
      vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
      vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))
    ),
    vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x))
  );
  return -sqrt(d.x) * sign(d.y);
}

vec3 bgStudio(vec2 uv) {
  float v = smoothstep(1.05, 0.1, length(uv - 0.5));
  return mix(vec3(0.022, 0.036, 0.074), vec3(0.052, 0.084, 0.152), v);
}

vec3 renderPythagorean(vec2 p, float aspect, float px) {
  vec3 col = bgStudio(v_uv);

  float a = max(u_legA, 0.5);
  float b = max(u_legB, 0.5);
  float c = sqrt(a * a + b * b);

  // Frame the entire 3-square proof diagram gracefully
  float spanX = a + 2.0 * b;
  float spanY = 2.0 * a + b;
  float viewHalfH = max(spanY * 0.58, (spanX / max(aspect, 0.6)) * 0.58) + 0.65;
  vec2 center = vec2(a * 0.5, b * 0.5 + 0.15);
  vec2 w = p * viewHalfH + center;
  float wpx = px * viewHalfH;

  // Faint unit backdrop grid
  vec2 g = abs(fract(w + 0.5) - 0.5);
  float gridL = 1.0 - smoothstep(wpx * 0.6, wpx * 1.6, min(g.x, g.y));
  col = mix(col, vec3(0.14, 0.22, 0.36), gridL * 0.24);

  vec2 vO = vec2(0.0, 0.0);
  vec2 vA = vec2(a, 0.0);
  vec2 vB = vec2(0.0, b);

  // Optional glowing Euclidean SDF distance contour field around triangle
  float dTri = sdTriangle(w, vO, vA, vB);
  if (u_contours > 0.5 && dTri > 0.0) {
    float wave = abs(fract(dTri * 1.25 - u_time * 0.12) - 0.5);
    float ring = 1.0 - smoothstep(0.0, 0.06, wave);
    float atten = exp(-dTri * 0.26);
    col += vec3(0.24, 0.64, 0.96) * ring * atten * 0.32;
  }

  vec3 cyan = vec3(0.18, 0.74, 0.98);
  vec3 gold = vec3(0.98, 0.74, 0.20);
  vec3 emerald = vec3(0.20, 0.90, 0.62);
  vec3 violet = vec3(0.66, 0.54, 0.98);

  // 1) Square a^2 below leg a: x in [0, a], y in [-a, 0]
  vec2 sqACenter = vec2(a * 0.5, -a * 0.5);
  float dSqA = sdBox(w - sqACenter, vec2(a * 0.5));
  if (dSqA < 0.0) {
    col = mix(col, cyan, 0.32);
    vec2 ga = abs(fract(w + 0.5) - 0.5);
    float subA = 1.0 - smoothstep(wpx * 0.7, wpx * 1.8, min(ga.x, ga.y));
    col = mix(col, vec3(0.75, 0.95, 1.0), subA * 0.36);
  }
  col = mix(col, cyan, (1.0 - smoothstep(wpx * 1.1, wpx * 2.6, abs(dSqA))) * 0.9);
  col += cyan * 0.14 * exp(-max(dSqA, 0.0) * 1.4);

  // 2) Square b^2 left of leg b: x in [-b, 0], y in [0, b]
  vec2 sqBCenter = vec2(-b * 0.5, b * 0.5);
  float dSqB = sdBox(w - sqBCenter, vec2(b * 0.5));
  if (dSqB < 0.0) {
    col = mix(col, gold, 0.32);
    vec2 gb = abs(fract(w + 0.5) - 0.5);
    float subB = 1.0 - smoothstep(wpx * 0.7, wpx * 1.8, min(gb.x, gb.y));
    col = mix(col, vec3(1.0, 0.94, 0.72), subB * 0.36);
  }
  col = mix(col, gold, (1.0 - smoothstep(wpx * 1.1, wpx * 2.6, abs(dSqB))) * 0.9);
  col += gold * 0.14 * exp(-max(dSqB, 0.0) * 1.4);

  // 3) Square c^2 outward along hypotenuse from vA=(a,0) to vB=(0,b)
  vec2 hypT = vec2(-a, b) / c;  // unit tangent along hypotenuse
  vec2 hypN = vec2(b, a) / c;   // outward unit normal
  vec2 relHyp = w - vA;
  vec2 hypUV = vec2(dot(relHyp, hypT), dot(relHyp, hypN));
  float dSqC = sdBox(hypUV - vec2(c * 0.5), vec2(c * 0.5));
  vec3 sqCCol = mix(emerald, violet, 0.32 + 0.15 * sin(u_time * 1.1));
  if (dSqC < 0.0) {
    col = mix(col, sqCCol, 0.34);
    vec2 gc = abs(fract(hypUV + 0.5) - 0.5);
    float subC = 1.0 - smoothstep(wpx * 0.7, wpx * 1.8, min(gc.x, gc.y));
    col = mix(col, vec3(0.84, 1.0, 0.94), subC * 0.36);
  }
  col = mix(col, emerald, (1.0 - smoothstep(wpx * 1.2, wpx * 2.8, abs(dSqC))) * 0.92);
  col += emerald * 0.18 * exp(-max(dSqC, 0.0) * 1.2);

  // Right triangle interior & crisp glowing edges
  if (dTri < 0.0) {
    col = mix(col, vec3(0.10, 0.16, 0.28), 0.75);
  }

  // Right-angle corner marker at origin (0, 0)
  float cornerSize = min(min(a, b) * 0.22, 0.55);
  float dCorner1 = sdSegment(w, vec2(cornerSize, 0.0), vec2(cornerSize, cornerSize));
  float dCorner2 = sdSegment(w, vec2(cornerSize, cornerSize), vec2(0.0, cornerSize));
  col = mix(col, vec3(0.88, 0.94, 1.0), (1.0 - smoothstep(wpx * 1.0, wpx * 2.2, min(dCorner1, dCorner2))) * 0.75);

  // Angle theta arc at vertex vA = (a, 0)
  vec2 fromA = w - vA;
  float rA = length(fromA);
  float angA = atan(fromA.y, -fromA.x); // 0 along -x towards origin, positive up towards vB
  float theta = atan(b, a);
  float arcR = min(min(a, b) * 0.36, 0.95);
  if (angA >= 0.0 && angA <= theta && rA <= arcR) {
    col = mix(col, emerald, 0.28);
  }
  if (angA >= 0.0 && angA <= theta) {
    float arcLine = 1.0 - smoothstep(wpx * 1.0, wpx * 2.5, abs(rA - arcR));
    col = mix(col, emerald, arcLine * 0.9);
  }

  // Triangle legs & glowing hypotenuse
  float segA = sdSegment(w, vO, vA);
  float segB = sdSegment(w, vO, vB);
  float segC = sdSegment(w, vA, vB);
  col = mix(col, cyan, (1.0 - smoothstep(wpx * 1.5, wpx * 3.4, segA)) * 0.95);
  col = mix(col, gold, (1.0 - smoothstep(wpx * 1.5, wpx * 3.4, segB)) * 0.95);
  col = mix(col, vec3(0.92, 1.0, 0.96), (1.0 - smoothstep(wpx * 1.8, wpx * 3.8, segC)) * 0.98);
  col += emerald * 0.30 * exp(-segC / (wpx * 8.0));

  // Draggable handles at vA, vB, and corner (a, b)
  float dHandleA = length(w - vA);
  float dHandleB = length(w - vB);
  col += cyan * 0.45 * exp(-dHandleA / (wpx * 12.0));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 4.5, wpx * 6.5, dHandleA));
  col += gold * 0.45 * exp(-dHandleB / (wpx * 12.0));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 4.5, wpx * 6.5, dHandleB));

  return col;
}

vec3 renderCircleUnroller(vec2 p, float aspect, float px) {
  vec3 col = bgStudio(v_uv);

  float r = clamp(u_radius, 0.45, 1.35);
  float theta = clamp(u_angle, 0.0, TAU);
  float arcLen = r * theta;

  // Compute responsive world framing so circle + full 2*pi*r tangent ruler always fit cleanly
  float totalWidth = r * (TAU + 2.2);
  float halfH = max(r * 2.15 + 0.55, (totalWidth * 0.56) / max(aspect, 0.65));
  vec2 w = p * halfH;
  float wpx = px * halfH;

  // Circle center placed on the left, resting on tangent ruler at y = baseY
  float cx = -halfH * aspect * 0.62 + r * 0.32;
  float baseY = -r * 0.82;
  vec2 C = vec2(cx, baseY + r);

  // Subtle background grid
  vec2 g = abs(fract(w + 0.5) - 0.5);
  float gridL = 1.0 - smoothstep(wpx * 0.6, wpx * 1.6, min(g.x, g.y));
  col = mix(col, vec3(0.14, 0.22, 0.36), gridL * 0.22);

  vec3 cyan = vec3(0.20, 0.78, 0.99);
  vec3 gold = vec3(0.98, 0.75, 0.20);
  vec3 emerald = vec3(0.20, 0.92, 0.62);
  vec3 violet = vec3(0.68, 0.56, 0.99);

  // Relative polar coordinates from circle center (0 angle starts at bottom tangent point, sweeping CCW)
  vec2 rel = w - C;
  float distC = length(rel);
  // Bottom tangent is direction (0, -1) -> angle = -PI/2. Rotate so bottom = 0, CCW increases!
  float ang = atan(rel.x, -rel.y); // 0 at (0, -1), +PI/2 at (1, 0), +PI at (0, 1)
  if (ang < 0.0) ang += TAU;

  // 1) Filled sector area (1/2 * r^2 * theta)
  if (distC <= r && ang <= theta && theta > 0.001) {
    float radialGrad = 0.26 + 0.20 * (distC / max(r, 0.01));
    vec3 secCol = mix(violet, cyan, ang / max(theta, 0.01));
    col = mix(col, secCol, radialGrad);
  }

  // Circle circumference outline
  float circD = abs(distC - r);
  col = mix(col, vec3(0.45, 0.62, 0.85), (1.0 - smoothstep(wpx * 1.1, wpx * 2.5, circD)) * 0.72);

  // Highlighted swept circular arc s = r * theta
  if (ang <= theta && theta > 0.001) {
    float arcLine = 1.0 - smoothstep(wpx * 2.0, wpx * 4.4, circD);
    vec3 arcCol = mix(cyan, gold, ang / TAU);
    col += arcCol * arcLine * 0.95;
    col += arcCol * 0.28 * exp(-circD / (wpx * 9.0));
  }

  // Radius spokes: reference bottom radius + swept terminal radius
  vec2 pStart = vec2(cx, baseY);
  vec2 pTip = C + vec2(sin(theta), -cos(theta)) * r;
  float dRad0 = sdSegment(w, C, pStart);
  float dRad1 = sdSegment(w, C, pTip);
  col = mix(col, vec3(0.65, 0.78, 0.95), (1.0 - smoothstep(wpx * 1.0, wpx * 2.2, dRad0)) * 0.75);
  col = mix(col, gold, (1.0 - smoothstep(wpx * 1.4, wpx * 3.0, dRad1)) * 0.95);

  // Center dot
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 3.5, wpx * 5.0, distC));

  // 2) Horizontal tangent unroll baseline from x = cx to cx + 2*pi*r
  vec2 rulerEnd = vec2(cx + TAU * r, baseY);
  float dTrack = sdSegment(w, pStart, rulerEnd);
  col = mix(col, vec3(0.38, 0.50, 0.70), (1.0 - smoothstep(wpx * 1.2, wpx * 2.6, dTrack)) * 0.75);

  // Tick marks along ruler at 1r, 2r, 3r, pi*r, 4r, 5r, 6r, 2*pi*r
  for (int k = 1; k <= 6; k++) {
    float tx = cx + float(k) * r;
    float dTick = sdSegment(w, vec2(tx, baseY - 0.11), vec2(tx, baseY + 0.11));
    col = mix(col, vec3(0.70, 0.84, 0.98), (1.0 - smoothstep(wpx * 1.0, wpx * 2.2, dTick)) * 0.8);
  }
  // Special glowing ticks for pi*r (gold) and 2*pi*r (emerald)
  float piX = cx + PI * r;
  float dPiTick = sdSegment(w, vec2(piX, baseY - 0.19), vec2(piX, baseY + 0.19));
  col = mix(col, gold, (1.0 - smoothstep(wpx * 1.5, wpx * 3.2, dPiTick)) * 0.96);
  col += gold * 0.25 * exp(-dPiTick / (wpx * 8.0));

  float tauX = cx + TAU * r;
  float dTauTick = sdSegment(w, vec2(tauX, baseY - 0.20), vec2(tauX, baseY + 0.20));
  col = mix(col, emerald, (1.0 - smoothstep(wpx * 1.5, wpx * 3.2, dTauTick)) * 0.96);
  col += emerald * 0.25 * exp(-dTauTick / (wpx * 8.0));

  // Glowing unrolled ribbon of exact length s = r * theta
  vec2 unrollTip = vec2(cx + arcLen, baseY);
  float dRibbon = sdSegment(w, pStart, unrollTip);
  vec3 ribCol = mix(cyan, gold, clamp(theta / TAU, 0.0, 1.0));
  col += ribCol * (1.0 - smoothstep(wpx * 2.4, wpx * 5.0, dRibbon)) * 0.96;
  col += ribCol * 0.30 * exp(-dRibbon / (wpx * 10.0));

  // Subtle dashed tether connecting arc tip to unrolled ribbon tip
  float dTether = sdSegment(w, pTip, unrollTip);
  float tDash = step(0.45, fract(length(w - pTip) * 3.5));
  col = mix(col, violet, (1.0 - smoothstep(wpx * 0.9, wpx * 2.2, dTether)) * tDash * 0.62);

  // Interactive glowing handles at arc tip and unrolled ruler tip
  float dArcTip = length(w - pTip);
  col += gold * 0.55 * exp(-dArcTip / (wpx * 12.0));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 4.5, wpx * 6.5, dArcTip));

  float dUnrollTip = length(w - unrollTip);
  col += emerald * 0.55 * exp(-dUnrollTip / (wpx * 12.0));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(wpx * 4.5, wpx * 6.5, dUnrollTip));

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = v_uv * 2.0 - 1.0;
  p.x *= aspect;
  float px = 2.0 / max(u_resolution.y, 1.0);

  vec3 col = u_mode < 0.5
    ? renderPythagorean(p, aspect, px)
    : renderCircleUnroller(p, aspect, px);

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const GeometrySdfLab: React.FC<LabProps> = ({ preset, onMilestone }) => {
  const [mode, setMode] = useState<GeometryMode>(() => (preset?.mode === 1 ? 1 : 0));

  // Pythagorean state
  const [legA, setLegA] = useState<number>(preset?.a ?? 4);
  const [legB, setLegB] = useState<number>(preset?.b ?? 3);
  const [showContours, setShowContours] = useState<boolean>(
    preset?.contours !== undefined ? preset.contours > 0.5 : true
  );

  // Circle & Radians unroller state
  const [radius, setRadius] = useState<number>(preset?.radius ?? 0.95);
  const [angle, setAngle] = useState<number>(preset?.angle ?? Math.PI);

  const milestoneSentRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!preset) return;
    if (preset.mode !== undefined) setMode(preset.mode === 1 ? 1 : 0);
    if (preset.a !== undefined) setLegA(Math.max(1, Math.min(7, preset.a)));
    if (preset.b !== undefined) setLegB(Math.max(1, Math.min(7, preset.b)));
    if (preset.contours !== undefined) setShowContours(preset.contours > 0.5);
    if (preset.radius !== undefined) setRadius(Math.max(0.5, Math.min(1.35, preset.radius)));
    if (preset.angle !== undefined) setAngle(Math.max(0, Math.min(TAU, preset.angle)));
  }, [preset]);

  const fireMilestone = (idx: number) => {
    if (!onMilestone || milestoneSentRef.current.has(idx)) return;
    milestoneSentRef.current.add(idx);
    onMilestone(idx);
  };

  const hypC = Math.hypot(legA, legB);
  const aSq = legA * legA;
  const bSq = legB * legB;
  const cSq = hypC * hypC;
  const thetaDeg = (Math.atan2(legB, legA) * 180) / Math.PI;
  const isIntTriple =
    Math.abs(legA - Math.round(legA)) < 0.05 &&
    Math.abs(legB - Math.round(legB)) < 0.05 &&
    Math.abs(hypC - Math.round(hypC)) < 0.05;

  const arcLength = radius * angle;
  const sectorArea = 0.5 * radius * radius * angle;
  const angleDeg = (angle * 180) / Math.PI;

  const uniforms: Record<string, UniformValue> = useMemo(
    () => ({
      u_mode: mode,
      u_legA: legA,
      u_legB: legB,
      u_contours: showContours ? 1 : 0,
      u_radius: radius,
      u_angle: angle,
    }),
    [mode, legA, legB, showContours, radius, angle]
  );

  const handlePointer = (nx: number, ny: number, isDown: boolean) => {
    if (!isDown) return;
    if (mode === 0) {
      // Smoothly map drag across canvas to right triangle legs (a, b) with gentle integer snapping
      const rawA = 1 + nx * 6;
      const rawB = 1 + ny * 6;
      const snapInt = (v: number) => {
        const nearest = Math.round(v);
        return Math.abs(v - nearest) < 0.14 ? nearest : Math.round(v * 10) / 10;
      };
      const nextA = Math.max(1, Math.min(7, snapInt(rawA)));
      const nextB = Math.max(1, Math.min(7, snapInt(rawB)));
      setLegA(nextA);
      setLegB(nextB);
      const nextC = Math.hypot(nextA, nextB);
      if (Math.abs(nextC - Math.round(nextC)) < 0.05) {
        fireMilestone(0);
      }
    } else {
      // Scrub angle theta across [0, 2*pi] with gentle snap at 1, pi/2, pi, 3pi/2, 2pi
      const rawAngle = Math.max(0, Math.min(TAU, nx * TAU));
      const landmarks = [1, Math.PI * 0.5, Math.PI, Math.PI * 1.5, TAU];
      let snapped = rawAngle;
      for (const mark of landmarks) {
        if (Math.abs(rawAngle - mark) < 0.11) {
          snapped = mark;
          break;
        }
      }
      setAngle(snapped);
      if (Math.abs(snapped - Math.PI) < 0.08 || Math.abs(snapped - TAU) < 0.08) {
        fireMilestone(1);
      }
    }
  };

  return (
    <div>
      <ShaderCanvas
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        ariaLabel={
          mode === 0
            ? 'Interactive Pythagorean theorem area and signed distance field WebGL2 shader'
            : 'Interactive circle, pi, and radians arc unroller WebGL2 shader'
        }
        onPointerMoveNormalized={handlePointer}
        overlay={
          <div className="shader-hud">
            {mode === 0 ? (
              <>
                <div className="shader-pill">
                  <span>
                    a = {legA.toFixed(1)}, b = {legB.toFixed(1)}, c = {hypC.toFixed(2)} · θ = {thetaDeg.toFixed(1)}°
                  </span>
                </div>
                <div
                  className="shader-pill"
                  style={
                    isIntTriple
                      ? { borderColor: 'rgba(52, 211, 153, 0.7)', color: '#6ee7b7' }
                      : undefined
                  }
                >
                  <span>
                    {aSq.toFixed(1)} + {bSq.toFixed(1)} = {cSq.toFixed(1)}
                    {isIntTriple ? ' · TRIPLE!' : ''}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="shader-pill">
                  <span>
                    θ = {angle.toFixed(2)} rad ({angleDeg.toFixed(0)}°) · s/r = {(arcLength / radius).toFixed(3)}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>
                    Arc s = {arcLength.toFixed(2)} · Sector Area = {sectorArea.toFixed(2)}
                  </span>
                </div>
              </>
            )}
          </div>
        }
      />

      <div className="preset-strip" role="tablist" aria-label="Geometry SDF modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Pythagorean Area &amp; SDF
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => setMode(1)}
        >
          Circle, π &amp; Radians Unroller
        </button>

        {mode === 0 ? (
          <>
            <button
              type="button"
              className={`preset-chip ${showContours ? 'active' : ''}`}
              onClick={() => setShowContours((v) => !v)}
            >
              {showContours ? 'SDF Contours: ON' : 'SDF Contours: OFF'}
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setLegA(4);
                setLegB(3);
                fireMilestone(0);
              }}
            >
              3-4-5 Triple
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setLegA(5);
                setLegB(5);
              }}
            >
              45°-45°-90°
            </button>
          </>
        ) : (
          <>
            <button type="button" className="preset-chip" onClick={() => setAngle(1)}>
              1 rad (s = r)
            </button>
            <button type="button" className="preset-chip" onClick={() => setAngle(Math.PI * 0.5)}>
              π/2 (90°)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setAngle(Math.PI);
                fireMilestone(1);
              }}
            >
              π (180°)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setAngle(TAU);
                fireMilestone(1);
              }}
            >
              2π (360°)
            </button>
          </>
        )}
      </div>

      {mode === 0 ? (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Horizontal Leg a</span>
              <span className="slider-val">
                {legA.toFixed(1)} (a² = {aSq.toFixed(1)})
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={7}
              step={0.1}
              value={legA}
              onChange={(e) => setLegA(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Vertical Leg b</span>
              <span className="slider-val">
                {legB.toFixed(1)} (b² = {bSq.toFixed(1)})
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={7}
              step={0.1}
              value={legB}
              onChange={(e) => setLegB(Number(e.target.value))}
            />
          </label>
        </div>
      ) : (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Angle θ (radians)</span>
              <span className="slider-val">
                {angle.toFixed(2)} rad ({(angle / Math.PI).toFixed(2)}π)
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={TAU}
              step={0.01}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Radius r</span>
              <span className="slider-val">{radius.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0.5}
              max={1.35}
              step={0.05}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
            />
          </label>
        </div>
      )}
    </div>
  );
};
