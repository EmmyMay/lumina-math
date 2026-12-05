import { useMemo, useState } from 'react';
import { ShaderCanvas, type UniformValue } from './ShaderCanvas';
import type { TierId } from '../types/math';

interface ConceptShaderIllustrationProps {
  tierId: TierId;
  beat?: number; // 0..3 subtly shifts composition across intuition beats
  variant?: 'banner' | 'card';
  className?: string;
}

const TIER_TO_INDEX: Record<TierId, number> = {
  'tier-foundations': 0,
  'tier-0': 0,
  'tier-1': 1,
  'tier-2': 2,
  'tier-3': 3,
  'tier-4': 4,
  'tier-5': 5,
  'tier-6': 6,
  'tier-7': 7,
};

const ILLUSTRATION_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;
uniform float u_tier;
uniform float u_beat;
uniform vec2 u_hover; // damped pointer [-1, 1]

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 baseDark(vec2 p) {
  float v = smoothstep(2.2, 0.1, length(p));
  return mix(vec3(0.032, 0.035, 0.044), vec3(0.055, 0.062, 0.082), v);
}

// Tier 0: Number Sense — glowing signed number line + travelling parabolic arc crossing zero
vec3 drawTier0(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  float axisY = -0.14;

  // Subtle vertical zero beacon
  float dZero = abs(p.x);
  col += vec3(0.98, 0.78, 0.25) * (1.0 - smoothstep(px, px * 2.4, dZero)) * 0.25;
  col += vec3(0.98, 0.78, 0.25) * exp(-dZero * 12.0) * 0.08;

  // Main axis
  float dAxis = sdSeg(p, vec2(-1.85, axisY), vec2(1.85, axisY));
  col = mix(col, vec3(0.45, 0.54, 0.68), (1.0 - smoothstep(px, px * 2.2, dAxis)) * 0.65);

  // Integer ticks
  for (int i = -8; i <= 8; i++) {
    float tx = float(i) * 0.21;
    float h = i == 0 ? 0.16 : ((i == -4 || i == 4) ? 0.10 : 0.055);
    float dt = sdSeg(p, vec2(tx, axisY - h), vec2(tx, axisY + h));
    vec3 tc = i == 0 ? vec3(1.0, 0.80, 0.28) : (i > 0 ? vec3(0.24, 0.72, 1.0) : vec3(1.0, 0.42, 0.56));
    col = mix(col, tc, (1.0 - smoothstep(px, px * 2.2, dt)) * 0.75);
  }

  // Living directed jump
  float startX = -0.84 + 0.22 * sin(t * 0.55 + beat * 1.1) + hov.x * 0.22;
  float endX = 0.63 + 0.35 * cos(t * 0.68 + beat * 0.7) + hov.y * 0.25;
  float xMin = min(startX, endX);
  float xMax = max(startX, endX);
  float span = max(xMax - xMin, 0.05);
  float u = clamp((p.x - xMin) / span, 0.0, 1.0);
  float inSpan = step(xMin - 0.01, p.x) * step(p.x, xMax + 0.01);
  float arcY = axisY + 4.0 * u * (1.0 - u) * clamp(span * 0.46, 0.20, 0.56);

  vec3 arcCol = endX >= startX ? vec3(0.18, 0.74, 1.0) : vec3(1.0, 0.36, 0.52);
  float dArc = abs(p.y - arcY);
  col += arcCol * inSpan * (1.0 - smoothstep(px * 1.3, px * 3.5, dArc)) * 0.92;
  col += arcCol * inSpan * exp(-dArc * 22.0) * 0.22;

  // Start & Landing orbs
  float dS = length(p - vec2(startX, axisY));
  float dE = length(p - vec2(endX, axisY));
  col += vec3(1.0, 0.74, 0.22) * exp(-dS * 14.0) * 0.55;
  col = mix(col, vec3(1.0, 0.85, 0.42), 1.0 - smoothstep(0.032, 0.044, dS));
  col += vec3(0.20, 0.94, 0.62) * exp(-dE * 13.0) * 0.65;
  col = mix(col, vec3(0.96, 1.0, 0.98), 1.0 - smoothstep(0.036, 0.048, dE));

  return col;
}

// Tier 1: Algebra Foundations — luminous balance beam settling smoothly into equilibrium
vec3 drawTier1(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  float tilt = 0.14 * sin(t * 0.85 + beat * 0.8) * exp(-0.15 * abs(sin(t * 0.35))) + hov.x * 0.16;
  vec2 pivot = vec2(0.0, -0.32);

  // Fulcrum triangle
  vec2 fL = pivot + vec2(-0.16, -0.26);
  vec2 fR = pivot + vec2(0.16, -0.26);
  float df = min(min(sdSeg(p, pivot, fL), sdSeg(p, pivot, fR)), sdSeg(p, fL, fR));
  col = mix(col, vec3(0.95, 0.68, 0.22), (1.0 - smoothstep(px, px * 2.5, df)) * 0.85);

  // Tilted beam
  vec2 dir = vec2(cos(tilt), sin(tilt));
  vec2 a = pivot - dir * 1.12;
  vec2 b = pivot + dir * 1.12;
  float dBeam = sdSeg(p, a, b);
  float balanced = smoothstep(0.08, 0.0, abs(tilt));
  vec3 beamCol = mix(vec3(0.98, 0.62, 0.18), vec3(0.22, 0.90, 0.58), balanced);
  col += beamCol * (1.0 - smoothstep(px * 1.5, px * 4.0, dBeam)) * 0.92;
  col += beamCol * exp(-dBeam * 18.0) * 0.26;

  // Mystery x blocks on left, unit weights on right
  vec2 leftPan = a + vec2(0.0, 0.14);
  vec2 rightPan = b + vec2(0.0, 0.14);
  float bxL1 = sdBox(p - (leftPan + vec2(-0.11, 0.0)), vec2(0.085, 0.085));
  float bxL2 = sdBox(p - (leftPan + vec2(0.11, 0.0)), vec2(0.085, 0.085));
  float bxR = sdBox(p - rightPan, vec2(0.14, 0.085));

  col += vec3(0.32, 0.72, 1.0) * (1.0 - smoothstep(0.0, px * 2.5, min(bxL1, bxL2))) * 0.85;
  col += vec3(0.32, 0.72, 1.0) * exp(-max(min(bxL1, bxL2), 0.0) * 18.0) * 0.25;
  col += vec3(1.0, 0.76, 0.28) * (1.0 - smoothstep(0.0, px * 2.5, bxR)) * 0.85;
  col += vec3(1.0, 0.76, 0.28) * exp(-max(bxR, 0.0) * 18.0) * 0.25;

  return col;
}

// Tier 2: Functions & Graphs — breathing parabola + live glowing intersection & vertex
vec3 drawTier2(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  vec2 g = p * 2.4;

  // Crisp subtle grid
  vec2 gv = abs(fract(g + 0.5) - 0.5);
  float grid = 1.0 - smoothstep(px * 1.4, px * 3.0, min(gv.x, gv.y));
  col = mix(col, vec3(0.22, 0.26, 0.36), grid * 0.32);

  // Axes
  float ax = 1.0 - smoothstep(px * 1.5, px * 3.2, min(abs(g.x), abs(g.y)));
  col = mix(col, vec3(0.42, 0.48, 0.62), ax * 0.55);

  float h = 0.55 * sin(t * 0.6 + beat * 0.8) + hov.x * 0.7;
  float k = -0.55 + 0.28 * cos(t * 0.75) + hov.y * 0.45;
  float a = 0.45;
  float yPara = a * (g.x - h) * (g.x - h) + k;
  float slopeP = 2.0 * a * (g.x - h);
  float dPara = abs(g.y - yPara) / sqrt(1.0 + slopeP * slopeP);

  vec3 indigo = vec3(0.46, 0.48, 1.0);
  col += indigo * (1.0 - smoothstep(px * 2.2, px * 5.2, dPara)) * 0.95;
  col += indigo * exp(-dPara * 10.0) * 0.25;

  // Intersecting linear line
  float m = 0.42 + 0.18 * sin(t * 0.5);
  float b = 0.35;
  float dLine = abs(g.y - (m * g.x + b)) / sqrt(1.0 + m * m);
  vec3 cyan = vec3(0.24, 0.82, 1.0);
  col += cyan * (1.0 - smoothstep(px * 1.8, px * 4.4, dLine)) * 0.78;
  col += cyan * exp(-dLine * 12.0) * 0.15;

  // Vertex orb
  float dV = length(g - vec2(h, k));
  col += vec3(1.0, 0.78, 0.32) * exp(-dV * 6.5) * 0.6;
  col = mix(col, vec3(1.0, 0.94, 0.78), 1.0 - smoothstep(0.06, 0.09, dV));

  return col;
}

// Tier 3: Geometry — breathing SDF concentric distance field & glowing right triangle
vec3 drawTier3(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  vec2 A = vec2(-0.62, -0.34);
  vec2 B = vec2(0.54 + 0.16 * sin(t * 0.65 + beat) + hov.x * 0.22, -0.34);
  vec2 C = vec2(-0.62, 0.36 + 0.14 * cos(t * 0.55) + hov.y * 0.18);

  float d1 = sdSeg(p, A, B);
  float d2 = sdSeg(p, A, C);
  float d3 = sdSeg(p, B, C);
  float dTri = min(min(d1, d2), d3);

  // Subtle breathing Euclidean SDF contour rings
  float rings = abs(fract(dTri * 7.5 - t * 0.18) - 0.5);
  float ringLine = 1.0 - smoothstep(0.02, 0.08, rings);
  col += vec3(0.18, 0.82, 0.54) * ringLine * exp(-dTri * 2.4) * 0.24;

  // Crisp glowing triangle edges
  col += vec3(0.24, 0.88, 0.58) * (1.0 - smoothstep(px * 1.2, px * 3.4, dTri)) * 0.95;
  col += vec3(0.24, 0.88, 0.58) * exp(-dTri * 18.0) * 0.25;

  // Right-angle corner square at A
  float corner = sdBox(p - (A + vec2(0.065, 0.065)), vec2(0.065));
  col += vec3(0.95, 0.98, 0.96) * (1.0 - smoothstep(px, px * 2.5, abs(corner))) * 0.55;

  // Glowing vertices
  float dv = min(min(length(p - A), length(p - B)), length(p - C));
  col += vec3(0.85, 1.0, 0.92) * (1.0 - smoothstep(0.026, 0.038, dv));

  return col;
}

// Tier 4: Trigonometry — revolving unit circle projecting a live glowing sine wave
vec3 drawTier4(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  vec2 c = vec2(-0.88, 0.0);
  float R = 0.48;
  float ang = t * 1.05 + beat * 0.9 + hov.x * 2.2;
  vec2 pt = c + vec2(cos(ang), sin(ang)) * R;

  // Circle
  float dCirc = abs(length(p - c) - R);
  col += vec3(0.45, 0.54, 0.72) * (1.0 - smoothstep(px, px * 2.6, dCirc)) * 0.65;

  // Radius & sine vertical shadow
  float dRad = sdSeg(p, c, pt);
  col += vec3(0.95, 0.96, 1.0) * (1.0 - smoothstep(px, px * 2.6, dRad)) * 0.8;
  float dSin = sdSeg(p, vec2(pt.x, 0.0), pt);
  col += vec3(1.0, 0.30, 0.48) * (1.0 - smoothstep(px * 1.4, px * 3.4, dSin)) * 0.95;

  // Projection bridge to wave start
  float waveStart = -0.22;
  float dBridge = sdSeg(p, pt, vec2(waveStart, pt.y));
  col += vec3(1.0, 0.30, 0.48) * (1.0 - smoothstep(px, px * 2.4, dBridge)) * 0.45;

  // Live unrolling sine wave on right
  if (p.x >= waveStart) {
    float wx = (p.x - waveStart) * 3.2;
    float wy = sin(ang - wx) * R;
    float slope = -cos(ang - wx) * R * 3.2;
    float dWave = abs(p.y - wy) / sqrt(1.0 + slope * slope);
    vec3 pink = vec3(1.0, 0.30, 0.48);
    col += pink * (1.0 - smoothstep(px * 1.4, px * 3.6, dWave)) * 0.95;
    col += pink * exp(-dWave * 20.0) * 0.25;
  }

  // Orbiting beacon
  float dPt = length(p - pt);
  col += vec3(1.0, 0.36, 0.54) * exp(-dPt * 14.0) * 0.65;
  col = mix(col, vec3(1.0), 1.0 - smoothstep(0.028, 0.04, dPt));

  return col;
}

// Tier 5: Linear Algebra — smoothly shearing 2D warped grid + glowing basis arrows
vec3 drawTier5(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  float s = 0.42 * sin(t * 0.7 + beat * 0.8) + hov.x * 0.5;
  float rot = 0.22 * cos(t * 0.55) + hov.y * 0.3;
  float ca = cos(rot), sa = sin(rot);
  mat2 A = mat2(ca, sa, -sa + s, ca) * 1.05;
  float det = A[0][0] * A[1][1] - A[1][0] * A[0][1];
  mat2 invA = mat2(A[1][1], -A[0][1], -A[1][0], A[0][0]) / (abs(det) > 0.05 ? det : 0.05);

  vec2 q = (invA * p) * 2.6;
  vec2 gv = abs(fract(q + 0.5) - 0.5);
  float grid = 1.0 - smoothstep(px * 1.8, px * 4.2, min(gv.x, gv.y));
  vec3 teal = vec3(0.22, 0.76, 0.92);
  col += teal * grid * 0.48;

  // Transformed unit square fill
  vec2 uq = (invA * p) * 2.6;
  if (uq.x >= 0.0 && uq.x <= 1.0 && uq.y >= 0.0 && uq.y <= 1.0) {
    col += vec3(0.18, 0.86, 0.62) * 0.20;
  }

  // Basis vectors i-hat & j-hat
  vec2 iTip = (A * vec2(1.0, 0.0)) / 2.6;
  vec2 jTip = (A * vec2(0.0, 1.0)) / 2.6;
  col += vec3(0.22, 0.84, 1.0) * (1.0 - smoothstep(px * 1.4, px * 3.6, sdSeg(p, vec2(0.0), iTip))) * 0.95;
  col += vec3(1.0, 0.74, 0.26) * (1.0 - smoothstep(px * 1.4, px * 3.6, sdSeg(p, vec2(0.0), jTip))) * 0.95;

  return col;
}

// Tier 6: Calculus — glowing curve + sliding tangent line + subtle Riemann slice shimmer
vec3 drawTier6(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  vec2 g = p * 2.2;

  float x0 = 0.65 * sin(t * 0.65 + beat) + hov.x * 0.9;
  float f = 0.28 * g.x * g.x - 0.42;
  float df = 0.56 * g.x;
  float dCurve = abs(g.y - f) / sqrt(1.0 + df * df);

  // Subtle shaded integral ribbons under curve between [-1.2, x0]
  if (g.x >= -1.2 && g.x <= x0) {
    float binX = floor(g.x * 5.0) / 5.0 + 0.1;
    float binY = 0.28 * binX * binX - 0.42;
    float lo = min(-0.65, binY);
    float hi = max(-0.65, binY);
    if (g.y >= lo && g.y <= hi) {
      float edge = abs(fract(g.x * 5.0) - 0.5);
      col += vec3(0.70, 0.38, 0.98) * (0.14 + 0.08 * step(0.45, edge));
    }
  }

  vec3 purple = vec3(0.75, 0.42, 1.0);
  col += purple * (1.0 - smoothstep(px * 2.0, px * 4.8, dCurve)) * 0.95;
  col += purple * exp(-dCurve * 10.0) * 0.24;

  // Tangent line at x0
  float y0 = 0.28 * x0 * x0 - 0.42;
  float m0 = 0.56 * x0;
  float dTan = abs(g.y - (y0 + m0 * (g.x - x0))) / sqrt(1.0 + m0 * m0);
  col += vec3(0.22, 0.92, 0.62) * (1.0 - smoothstep(px * 1.6, px * 4.2, dTan)) * 0.9;

  // Tangent point beacon
  float dPt = length(g - vec2(x0, y0));
  col += vec3(0.22, 0.94, 0.65) * exp(-dPt * 6.0) * 0.65;
  col = mix(col, vec3(1.0), 1.0 - smoothstep(0.06, 0.09, dPt));

  return col;
}

// Tier 7: Probability — breathing Gaussian bell curve with shaded probability interval
vec3 drawTier7(vec2 p, float px, float t, float beat, vec2 hov) {
  vec3 col = baseDark(p);
  float baseY = -0.42;
  float mu = 0.28 * sin(t * 0.55 + beat) + hov.x * 0.55;
  float sig = 0.42 + 0.08 * cos(t * 0.7) + hov.y * 0.1;

  float z = (p.x - mu) / max(sig, 0.18);
  float pdf = exp(-0.5 * z * z) * 0.88;
  float curveY = baseY + pdf;
  float slope = -z / max(sig, 0.18) * pdf;
  float dBell = abs(p.y - curveY) / sqrt(1.0 + slope * slope);

  // Shaded ±1 sigma probability mass
  if (p.y >= baseY && p.y <= curveY) {
    float inSigma = step(abs(p.x - mu), sig);
    col += mix(vec3(0.96, 0.74, 0.16) * 0.10, vec3(0.98, 0.78, 0.22) * 0.30, inSigma);
  }

  // Baseline
  col = mix(col, vec3(0.45, 0.50, 0.60), (1.0 - smoothstep(px, px * 2.4, abs(p.y - baseY))) * 0.55);

  // Crisp amber bell curve
  vec3 amber = vec3(0.99, 0.78, 0.22);
  col += amber * (1.0 - smoothstep(px * 1.4, px * 3.6, dBell)) * 0.95;
  col += amber * exp(-dBell * 18.0) * 0.26;

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = v_uv * 2.0 - 1.0;
  p.x *= aspect;
  float px = 2.0 / max(u_resolution.y, 1.0);

  vec3 col;
  if (u_tier < 0.5) {
    col = drawTier0(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 1.5) {
    col = drawTier1(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 2.5) {
    col = drawTier2(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 3.5) {
    col = drawTier3(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 4.5) {
    col = drawTier4(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 5.5) {
    col = drawTier5(p, px, u_time, u_beat, u_hover);
  } else if (u_tier < 6.5) {
    col = drawTier6(p, px, u_time, u_beat, u_hover);
  } else {
    col = drawTier7(p, px, u_time, u_beat, u_hover);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function ConceptShaderIllustration({
  tierId,
  beat = 0,
  variant = 'banner',
  className = '',
}: ConceptShaderIllustrationProps) {
  const [hover, setHover] = useState<[number, number]>([0, 0]);
  const tierIndex = TIER_TO_INDEX[tierId] ?? 0;

  const uniforms: Record<string, UniformValue> = useMemo(
    () => ({
      u_tier: tierIndex,
      u_beat: beat,
      u_hover: hover,
    }),
    [tierIndex, beat, hover]
  );

  return (
    <ShaderCanvas
      fragmentShader={ILLUSTRATION_FRAG}
      uniforms={uniforms}
      className={`concept-shader concept-shader--${variant} ${className}`}
      ariaLabel={`Interactive animated mathematical illustration for ${tierId}`}
      onPointerMoveNormalized={(x, y) => {
        setHover([(x - 0.5) * 2, (y - 0.5) * 2]);
      }}
      onPointerUp={() => setHover([0, 0])}
    />
  );
}
