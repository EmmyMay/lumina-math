import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type NumberSenseMode = 0 | 1 | 2 | 3; // 0 = Fraction Area, 1 = Modular Clock, 2 = Prime Spiral, 3 = Signed Number Line

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function isPrimeJs(n: number): boolean {
  if (n < 2) return false;
  if (n === 2 || n === 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

function factorizeJs(n: number): string {
  if (n < 2) return n === 1 ? 'unit (1)' : '0';
  if (isPrimeJs(n)) return 'PRIME';
  const factors: number[] = [];
  let rem = n;
  let d = 2;
  while (d * d <= rem) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
    d += d === 2 ? 1 : 2;
  }
  if (rem > 1) factors.push(rem);
  return factors.join(' × ');
}

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;        // 0 = area, 1 = mod clock, 2 = prime spiral
uniform float u_num;         // a
uniform float u_den;         // b
uniform float u_scale;       // equivalent fraction subdivision multiplier (1..4)
uniform float u_useSecond;   // 0 or 1
uniform float u_num2;        // c
uniform float u_den2;        // d

uniform float u_modulus;     // M (6..72)
uniform float u_multiplier;  // k (1..24)
uniform float u_probeN;      // highlighted n on modular clock

uniform float u_spiralMax;   // max N visible in prime spiral
uniform vec2 u_spiralCursor; // normalized cursor in spiral coords

uniform float u_lineStart;   // signed number line start (-10..10)
uniform float u_lineStep;    // signed number line step (-10..10)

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

bool isPrimeInt(int n) {
  if (n < 2) return false;
  if (n == 2 || n == 3) return true;
  if (n % 2 == 0 || n % 3 == 0) return false;
  for (int i = 5; i <= 65; i += 6) {
    if (i * i > n) break;
    if (n % i == 0 || n % (i + 2) == 0) return false;
  }
  return true;
}

vec3 baseBackground(vec2 uv) {
  vec2 centered = uv - 0.5;
  float vignette = smoothstep(0.95, 0.15, length(centered));
  vec3 deep = vec3(0.025, 0.04, 0.08);
  vec3 mid = vec3(0.055, 0.085, 0.155);
  return mix(deep, mid, vignette);
}

vec3 renderFractionArea(vec2 p, float px) {
  vec3 col = baseBackground(v_uv);

  // Subtle ambient radial bloom
  col += vec3(0.03, 0.08, 0.14) * exp(-length(p) * 1.4);

  // Unit square spans [-0.74, 0.74] in normalized aspect space (side = 1.48)
  float halfSide = 0.70;
  vec2 boxPos = p - vec2(0.0, -0.02);
  vec2 local = (boxPos + halfSide) / (2.0 * halfSide); // [0,1]^2 inside square
  float boxDist = sdBox(boxPos, vec2(halfSide));

  // Outer aura around unit square
  col += vec3(0.16, 0.48, 0.78) * 0.12 * exp(-max(boxDist, 0.0) * 14.0);

  if (boxDist <= 0.0) {
    // Dark glass interior
    col = vec3(0.045, 0.072, 0.13);

    float fracA = clamp(u_num / max(u_den, 1.0), 0.0, 1.0);
    float fracC = clamp(u_num2 / max(u_den2, 1.0), 0.0, 1.0);
    bool inA = local.x <= fracA;
    bool inC = (u_useSecond > 0.5) && (local.y <= fracC);

    // Subtle cell shimmer
    float cellWave = 0.5 + 0.5 * sin(u_time * 1.8 + local.x * 5.0 + local.y * 4.0);

    vec3 cyanCol = vec3(0.14, 0.68, 0.96);
    vec3 goldCol = vec3(0.97, 0.72, 0.18);
    vec3 emeraldCol = vec3(0.18, 0.88, 0.62);

    if (u_useSecond > 0.5) {
      if (inA && inC) {
        col = mix(col, emeraldCol, 0.62 + 0.08 * cellWave);
        // Inner brilliance near overlap center
        vec2 ovCenter = vec2(fracA * 0.5, fracC * 0.5);
        col += emeraldCol * 0.22 * exp(-length(local - ovCenter) * 3.2);
      } else if (inA) {
        col = mix(col, cyanCol, 0.34 + 0.05 * cellWave);
      } else if (inC) {
        col = mix(col, goldCol, 0.34 + 0.05 * cellWave);
      }
    } else {
      if (inA) {
        col = mix(col, cyanCol, 0.56 + 0.07 * cellWave);
        col += vec3(0.18, 0.82, 0.98) * 0.14 * (1.0 - local.y * 0.5);
      }
    }

    // Primary denominator vertical grid lines (b columns)
    float gx = abs(fract(local.x * u_den + 0.5) - 0.5) / max(u_den, 1.0) * (2.0 * halfSide);
    float vLine = 1.0 - smoothstep(px * 0.8, px * 2.2, gx);
    col = mix(col, vec3(0.75, 0.90, 1.0), vLine * 0.55);

    if (u_useSecond > 0.5) {
      // Horizontal grid lines for second denominator d
      float gy = abs(fract(local.y * u_den2 + 0.5) - 0.5) / max(u_den2, 1.0) * (2.0 * halfSide);
      float hLine = 1.0 - smoothstep(px * 0.8, px * 2.2, gy);
      col = mix(col, vec3(1.0, 0.88, 0.58), hLine * 0.55);
    } else if (u_scale > 1.01) {
      // Equivalent fraction horizontal subdivisions (k rows -> a*k / b*k)
      float gy = abs(fract(local.y * u_scale + 0.5) - 0.5) / max(u_scale, 1.0) * (2.0 * halfSide);
      float eqLine = 1.0 - smoothstep(px * 0.7, px * 2.0, gy);
      col = mix(col, goldCol, eqLine * 0.72);
    }

    // Crisp luminous boundary lines at x = a/b and (optional) y = c/d
    float dCutX = abs(local.x - fracA) * (2.0 * halfSide);
    float cutXLine = 1.0 - smoothstep(px * 1.2, px * 3.0, dCutX);
    col += cyanCol * cutXLine * 0.95;
    col += cyanCol * 0.25 * exp(-dCutX * 26.0);

    if (u_useSecond > 0.5) {
      float dCutY = abs(local.y - fracC) * (2.0 * halfSide);
      float cutYLine = 1.0 - smoothstep(px * 1.2, px * 3.0, dCutY);
      col += goldCol * cutYLine * 0.95;
      col += goldCol * 0.25 * exp(-dCutY * 26.0);
    }
  }

  // Crisp unit square border
  float border = 1.0 - smoothstep(px * 1.0, px * 2.8, abs(boxDist));
  col = mix(col, vec3(0.65, 0.82, 0.98), border * 0.85);

  // Draggable interactive handle on the fraction boundary
  float fracA = clamp(u_num / max(u_den, 1.0), 0.0, 1.0);
  float fracC = u_useSecond > 0.5 ? clamp(u_num2 / max(u_den2, 1.0), 0.0, 1.0) : 0.5;
  vec2 handlePos = vec2(fracA, fracC) * (2.0 * halfSide) - halfSide + vec2(0.0, -0.02);
  float dHandle = length(p - handlePos);
  float pulse = 1.0 + 0.12 * sin(u_time * 4.0);
  col += vec3(0.32, 0.92, 0.85) * 0.45 * exp(-dHandle * 22.0) * pulse;
  float hCore = 1.0 - smoothstep(0.028, 0.036, dHandle);
  float hRing = 1.0 - smoothstep(0.004, 0.011, abs(dHandle - 0.044));
  col = mix(col, vec3(0.98, 1.0, 1.0), hCore);
  col = mix(col, vec3(0.22, 0.86, 0.98), hRing * 0.9);

  // Bottom horizontal ruler ticks (0 to 1)
  float rulerY = -halfSide - 0.095;
  float rulerSeg = sdSegment(p, vec2(-halfSide, rulerY), vec2(halfSide, rulerY));
  col = mix(col, vec3(0.45, 0.58, 0.78), (1.0 - smoothstep(px, px * 2.2, rulerSeg)) * 0.7);
  float fillSeg = sdSegment(p, vec2(-halfSide, rulerY), vec2(-halfSide + fracA * 2.0 * halfSide, rulerY));
  col += vec3(0.22, 0.76, 0.98) * (1.0 - smoothstep(px * 1.5, px * 3.5, fillSeg)) * 0.95;

  return col;
}

vec3 renderModularClock(vec2 p, float px) {
  vec3 col = baseBackground(v_uv);
  vec2 cp = p - vec2(0.0, -0.02);
  float R = 0.74;
  float r = length(cp);

  // Ambient halo around clock ring
  col += vec3(0.08, 0.22, 0.42) * 0.25 * exp(-abs(r - R) * 6.0);
  col += vec3(0.18, 0.10, 0.32) * 0.14 * exp(-r * 2.2);

  // Outer ring
  float ring = 1.0 - smoothstep(px * 1.2, px * 3.0, abs(r - R));
  col = mix(col, vec3(0.42, 0.68, 0.95), ring * 0.78);

  int M = int(floor(clamp(u_modulus, 6.0, 72.0) + 0.5));
  float fM = float(M);
  float k = u_multiplier;
  float probeMod = mod(floor(u_probeN + 0.5), fM);

  // Accumulate luminous modular chords: i -> (i * k) mod M
  vec3 chordGlow = vec3(0.0);
  for (int i = 0; i < 72; i++) {
    if (i >= M) break;
    float fi = float(i);
    float a1 = PI * 0.5 - TAU * (fi / fM);
    float target = mod(fi * k, fM);
    float a2 = PI * 0.5 - TAU * (target / fM);

    vec2 p1 = vec2(cos(a1), sin(a1)) * R;
    vec2 p2 = vec2(cos(a2), sin(a2)) * R;

    float d = sdSegment(cp, p1, p2);
    float isProbe = abs(fi - probeMod) < 0.5 ? 1.0 : 0.0;

    float chordLen = length(p2 - p1) / (2.0 * R);
    vec3 tint = mix(vec3(0.18, 0.72, 0.98), vec3(0.98, 0.64, 0.22), chordLen);
    tint = mix(tint, vec3(0.76, 0.45, 0.98), 0.25 * sin(fi * 0.3 + u_time * 0.7) + 0.25);

    float line = 1.0 - smoothstep(px * 0.6, px * 2.2, d);
    float soft = exp(-d * 48.0) * 0.11;

    float weight = clamp(24.0 / fM, 0.26, 0.75);
    chordGlow += tint * (line * weight + soft * weight);

    if (isProbe > 0.5) {
      float pLine = 1.0 - smoothstep(px * 1.6, px * 4.2, d);
      chordGlow += vec3(0.28, 0.98, 0.68) * (pLine * 1.1 + exp(-d * 24.0) * 0.42);
    }
  }

  col += chordGlow;

  // Render clock tick nodes on the circumference
  for (int i = 0; i < 72; i++) {
    if (i >= M) break;
    float fi = float(i);
    float ang = PI * 0.5 - TAU * (fi / fM);
    vec2 node = vec2(cos(ang), sin(ang)) * R;
    float dNode = length(cp - node);
    float nodeR = mix(0.022, 0.011, clamp((fM - 10.0) / 60.0, 0.0, 1.0));
    float dotMask = 1.0 - smoothstep(nodeR * 0.7, nodeR * 1.3, dNode);

    bool isStart = abs(fi - probeMod) < 0.5;
    float targetNode = mod(probeMod * k, fM);
    bool isEnd = abs(fi - targetNode) < 0.5;

    if (isStart) {
      col = mix(col, vec3(0.3, 1.0, 0.72), 1.0 - smoothstep(0.026, 0.036, dNode));
      col += vec3(0.2, 0.95, 0.65) * 0.45 * exp(-dNode * 24.0);
    } else if (isEnd) {
      col = mix(col, vec3(1.0, 0.82, 0.28), 1.0 - smoothstep(0.024, 0.034, dNode));
      col += vec3(1.0, 0.78, 0.22) * 0.4 * exp(-dNode * 24.0);
    } else {
      col = mix(col, vec3(0.84, 0.92, 1.0), dotMask * 0.82);
    }
  }

  return col;
}

vec3 renderPrimeSpiral(vec2 p, float px) {
  vec3 col = baseBackground(v_uv);
  vec2 cp = p - vec2(0.0, -0.02);

  float maxR = sqrt(max(u_spiralMax, 25.0));
  float worldScale = maxR / 0.80;
  vec2 sp = cp * worldScale;
  float r = length(sp);
  float theta = atan(sp.y, sp.x);
  if (theta < 0.0) theta += TAU;

  // Faint Archimedean spiral guide curve r = m + theta / TAU
  float spiralPhase = abs(fract(r - theta / TAU + 0.5) - 0.5);
  float guide = 1.0 - smoothstep(0.0, 0.06, spiralPhase);
  col += vec3(0.14, 0.24, 0.42) * guide * 0.28 * smoothstep(maxR * 1.05, 0.0, r);

  // Positive x-axis highlight (where perfect squares n = m^2 live on Sacks spiral!)
  if (sp.x > 0.0 && sp.x < maxR * 1.02) {
    float axisLine = 1.0 - smoothstep(px * worldScale * 1.0, px * worldScale * 2.5, abs(sp.y));
    col += vec3(0.55, 0.42, 0.96) * axisLine * 0.35;
  }

  // Evaluate nearest spiral lattice points around this pixel
  float baseTurn = floor(r - theta / TAU + 0.5);
  float dotRadius = clamp(0.16 + 0.0022 * maxR, 0.16, 0.30);
  int maxN = int(floor(u_spiralMax + 0.5));

  for (int dt = -1; dt <= 1; dt++) {
    float turn = baseTurn + float(dt);
    if (turn < -0.5) continue;
    float rEst = max(0.0, turn + theta / TAU);
    int nCenter = int(floor(rEst * rEst + 0.5));

    for (int dn = -2; dn <= 2; dn++) {
      int n = nCenter + dn;
      if (n < 1 || n > maxN) continue;
      float fn = float(n);
      float sr = sqrt(fn);
      float ang = TAU * sr;
      vec2 pt = vec2(cos(ang), sin(ang)) * sr;
      float d = length(sp - pt);

      if (d < dotRadius * 3.8) {
        bool prime = isPrimeInt(n);
        float sqRoot = floor(sr + 0.5);
        bool isSq = abs(sqRoot * sqRoot - fn) < 0.5;

        if (prime) {
          float core = 1.0 - smoothstep(dotRadius * 0.55, dotRadius * 1.15, d);
          float halo = exp(-d / (dotRadius * 1.35)) * 0.55;
          float twinkle = 0.88 + 0.12 * sin(u_time * 2.4 + fn * 0.37);
          vec3 goldStar = mix(vec3(1.0, 0.78, 0.22), vec3(1.0, 0.96, 0.78), core);
          col += goldStar * (core * 0.95 + halo) * twinkle;
        } else if (isSq) {
          float core = 1.0 - smoothstep(dotRadius * 0.55, dotRadius * 1.05, d);
          col = mix(col, vec3(0.56, 0.45, 0.98), core * 0.85);
        } else {
          float core = 1.0 - smoothstep(dotRadius * 0.32, dotRadius * 0.68, d);
          col = mix(col, vec3(0.24, 0.34, 0.52), core * 0.52);
        }
      }
    }
  }

  // Inspector cursor reticle
  vec2 curSp = (u_spiralCursor - vec2(0.0, -0.02)) * worldScale;
  float curR = length(curSp);
  float curT = atan(curSp.y, curSp.x);
  if (curT < 0.0) curT += TAU;
  float curTurn = max(0.0, floor(curR - curT / TAU + 0.5));
  float curN = clamp(floor((curTurn + curT / TAU) * (curTurn + curT / TAU) + 0.5), 1.0, u_spiralMax);
  float curSr = sqrt(curN);
  vec2 snapPt = vec2(cos(TAU * curSr), sin(TAU * curSr)) * curSr;
  float dSnap = length(sp - snapPt);
  float ringMask = 1.0 - smoothstep(dotRadius * 0.2, dotRadius * 0.55, abs(dSnap - dotRadius * 1.9));
  col = mix(col, vec3(0.22, 0.92, 0.98), ringMask * 0.95);
  col += vec3(0.22, 0.92, 0.98) * 0.25 * exp(-dSnap / (dotRadius * 2.4));

  return col;
}

vec3 renderSignedNumberLine(vec2 p, float px) {
  vec3 col = baseBackground(v_uv);

  float span = 1.38;
  float maxVal = 10.0;
  float axisY = -0.06;

  // Map number [-10, 10] to x [-span, span]
  float xStart = clamp(u_lineStart / maxVal, -1.0, 1.0) * span;
  float landVal = clamp(u_lineStart + u_lineStep, -maxVal, maxVal);
  float xLand = (landVal / maxVal) * span;

  // Subtle vertical zero landmark guide
  float dZeroLine = abs(p.x);
  col += vec3(0.95, 0.76, 0.28) * (1.0 - smoothstep(px * 0.8, px * 2.4, dZeroLine)) * 0.22;
  col += vec3(0.95, 0.76, 0.28) * exp(-dZeroLine * 14.0) * 0.08;

  // Main horizontal number line
  float dAxis = sdSegment(p, vec2(-span - 0.06, axisY), vec2(span + 0.06, axisY));
  col = mix(col, vec3(0.55, 0.65, 0.82), (1.0 - smoothstep(px * 1.0, px * 2.5, dAxis)) * 0.8);

  // Integer ticks from -10 to +10
  for (int i = -10; i <= 10; i++) {
    float tx = (float(i) / maxVal) * span;
    float isMajor = (i == 0 || i == -5 || i == 5 || i == -10 || i == 10) ? 1.0 : 0.0;
    float h = i == 0 ? 0.13 : (isMajor > 0.5 ? 0.08 : 0.045);
    float dTick = sdSegment(p, vec2(tx, axisY - h), vec2(tx, axisY + h));
    vec3 tCol = i == 0 ? vec3(0.98, 0.80, 0.30) : (i > 0 ? vec3(0.45, 0.76, 0.96) : vec3(0.96, 0.50, 0.62));
    col = mix(col, tCol, (1.0 - smoothstep(px * 0.8, px * 2.2, dTick)) * (i == 0 ? 0.95 : 0.65));
  }

  // Signed displacement bar on the axis
  vec3 stepCol = u_lineStep >= 0.0 ? vec3(0.20, 0.78, 0.98) : vec3(0.98, 0.38, 0.52);
  if (abs(xLand - xStart) > 0.005) {
    float dWalk = sdSegment(p, vec2(xStart, axisY), vec2(xLand, axisY));
    col += stepCol * (1.0 - smoothstep(px * 2.0, px * 4.5, dWalk)) * 0.9;
    col += stepCol * exp(-dWalk * 24.0) * 0.25;

    // Smooth parabolic jump arc above the line
    float t = clamp((p.x - min(xStart, xLand)) / max(abs(xLand - xStart), 1e-4), 0.0, 1.0);
    float inSpan = (p.x >= min(xStart, xLand) - 0.01 && p.x <= max(xStart, xLand) + 0.01) ? 1.0 : 0.0;
    float arcHeight = clamp(abs(xLand - xStart) * 0.38, 0.14, 0.44);
    float arcY = axisY + 4.0 * t * (1.0 - t) * arcHeight;
    float dArc = abs(p.y - arcY);
    col += stepCol * inSpan * (1.0 - smoothstep(px * 1.4, px * 3.6, dArc)) * 0.92;
    col += stepCol * inSpan * exp(-dArc * 28.0) * 0.18;
  }

  // Start point marker (amber)
  float dStart = length(p - vec2(xStart, axisY));
  col += vec3(0.98, 0.74, 0.24) * exp(-dStart * 18.0) * 0.42;
  col = mix(col, vec3(0.99, 0.82, 0.36), 1.0 - smoothstep(0.026, 0.036, dStart));

  // Landing point marker (bright emerald/white glow)
  float pulse = 1.0 + 0.12 * sin(u_time * 4.0);
  float dLand = length(p - vec2(xLand, axisY));
  col += vec3(0.22, 0.94, 0.62) * exp(-dLand * 16.0) * 0.52 * pulse;
  col = mix(col, vec3(0.96, 1.0, 0.98), 1.0 - smoothstep(0.030, 0.040, dLand));
  col = mix(col, vec3(0.22, 0.94, 0.62), (1.0 - smoothstep(0.005, 0.012, abs(dLand - 0.052))) * 0.9);

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (v_uv * 2.0 - 1.0);
  p.x *= aspect;
  float px = 2.0 / max(u_resolution.y, 1.0);

  vec3 col;
  if (u_mode < 0.5) {
    col = renderFractionArea(p, px);
  } else if (u_mode < 1.5) {
    col = renderModularClock(p, px);
  } else if (u_mode < 2.5) {
    col = renderPrimeSpiral(p, px);
  } else {
    col = renderSignedNumberLine(p, px);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const NumberSenseLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const [mode, setMode] = useState<NumberSenseMode>(() => {
    if (skillId === 't0-negatives') return 3;
    const m = preset?.mode;
    return m === 1 || m === 2 || m === 3 ? m : 0;
  });

  // Signed Number Line state
  const [lineStart, setLineStart] = useState<number>(preset?.start ?? -4);
  const [lineStep, setLineStep] = useState<number>(preset?.step ?? 7);

  // Fraction & Ratio Area Field state
  const [num, setNum] = useState<number>(preset?.num ?? 3);
  const [den, setDen] = useState<number>(preset?.den ?? 4);
  const [scale, setScale] = useState<number>(preset?.scale ?? 1);
  const [useSecond, setUseSecond] = useState<boolean>(Boolean(preset?.multiply ?? preset?.num2));
  const [num2, setNum2] = useState<number>(preset?.num2 ?? 2);
  const [den2, setDen2] = useState<number>(preset?.den2 ?? 3);

  // Modular Clock state
  const [modulus, setModulus] = useState<number>(preset?.modulus ?? 36);
  const [multiplier, setMultiplier] = useState<number>(preset?.multiplier ?? 2);
  const [probeN, setProbeN] = useState<number>(preset?.probeN ?? 7);

  // Prime Spiral state
  const [spiralMax, setSpiralMax] = useState<number>(preset?.spiralMax ?? 625);
  const [spiralCursor, setSpiralCursor] = useState<[number, number]>([0.22, 0.16]);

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
    if (skillId === 't0-negatives') {
      setMode(3);
    } else if (preset?.mode !== undefined) {
      setMode(preset.mode === 1 ? 1 : preset.mode === 2 ? 2 : preset.mode === 3 ? 3 : 0);
    }
    if (!preset) return;
    if (preset.start !== undefined) setLineStart(Math.max(-10, Math.min(10, Math.round(preset.start))));
    if (preset.step !== undefined) setLineStep(Math.max(-10, Math.min(10, Math.round(preset.step))));
    if (preset.num !== undefined) setNum(Math.max(0, Math.round(preset.num)));
    if (preset.den !== undefined) setDen(Math.max(1, Math.min(16, Math.round(preset.den))));
    if (preset.scale !== undefined) setScale(Math.max(1, Math.min(4, Math.round(preset.scale))));
    if (preset.multiply !== undefined) setUseSecond(preset.multiply > 0.5);
    if (preset.num2 !== undefined) {
      setNum2(Math.max(0, Math.round(preset.num2)));
      setUseSecond(true);
    }
    if (preset.den2 !== undefined) setDen2(Math.max(1, Math.min(12, Math.round(preset.den2))));
    if (preset.modulus !== undefined) setModulus(Math.max(6, Math.min(72, Math.round(preset.modulus))));
    if (preset.multiplier !== undefined) setMultiplier(preset.multiplier);
    if (preset.spiralMax !== undefined) setSpiralMax(Math.max(64, Math.min(2025, Math.round(preset.spiralMax))));
  }, [preset, skillId]);

  const fireMilestone = (idx: number) => {
    if (!onMilestone || milestoneSentRef.current.has(idx)) return;
    milestoneSentRef.current.add(idx);
    onMilestone(idx);
  };

  // Keep numerators clamped when denominators shrink
  const safeNum = Math.min(num, den);
  const safeNum2 = Math.min(num2, den2);

  // Derived fraction math
  const g1 = gcd(safeNum, den);
  const simpNum = safeNum / g1;
  const simpDen = den / g1;
  const prodNum = safeNum * safeNum2;
  const prodDen = den * den2;
  const gProd = gcd(prodNum, prodDen);
  const activeDecimal = useSecond ? prodNum / prodDen : safeNum / den;
  const activePercent = activeDecimal * 100;

  // Derived prime spiral hovered integer
  const inspectedN = useMemo(() => {
    const maxR = Math.sqrt(Math.max(spiralMax, 25));
    const worldScale = maxR / 0.8;
    const sx = spiralCursor[0] * worldScale;
    const sy = (spiralCursor[1] + 0.02) * worldScale;
    const r = Math.hypot(sx, sy);
    let theta = Math.atan2(sy, sx);
    if (theta < 0) theta += Math.PI * 2;
    const turn = Math.max(0, Math.floor(r - theta / (Math.PI * 2) + 0.5));
    const rEst = turn + theta / (Math.PI * 2);
    return Math.max(1, Math.min(Math.round(spiralMax), Math.round(rEst * rEst)));
  }, [spiralCursor, spiralMax]);

  const uniforms: Record<string, UniformValue> = useMemo(
    () => ({
      u_mode: mode,
      u_num: safeNum,
      u_den: den,
      u_scale: scale,
      u_useSecond: useSecond ? 1 : 0,
      u_num2: safeNum2,
      u_den2: den2,
      u_modulus: modulus,
      u_multiplier: multiplier,
      u_probeN: probeN,
      u_spiralMax: spiralMax,
      u_spiralCursor: spiralCursor,
      u_lineStart: lineStart,
      u_lineStep: lineStep,
    }),
    [mode, safeNum, den, scale, useSecond, safeNum2, den2, modulus, multiplier, probeN, spiralMax, spiralCursor, lineStart, lineStep]
  );

  const handlePointer = (nx: number, ny: number, isDown: boolean) => {
    if (!isDown) return;
    const aspect = aspectRef.current;
    const px = (nx * 2 - 1) * aspect;
    const py = ny * 2 - 1;

    if (mode === 0) {
      const halfSide = 0.7;
      const lx = Math.max(0, Math.min(1, (px + halfSide) / (2 * halfSide)));
      const ly = Math.max(0, Math.min(1, (py + 0.02 + halfSide) / (2 * halfSide)));
      const nextNum = Math.round(lx * den);
      setNum(nextNum);
      if (useSecond) {
        const nextNum2 = Math.round(ly * den2);
        setNum2(nextNum2);
        if (nextNum > 0 && nextNum2 > 0) fireMilestone(1);
      } else {
        if (nextNum === den / 2 && den % 2 === 0) fireMilestone(0);
      }
    } else if (mode === 1) {
      // Horizontal drag scrubs multiplier (1..12), angle from center picks probe residue
      const nextMult = Math.round((1 + nx * 11) * 20) / 20;
      setMultiplier(Math.max(1, Math.min(12, nextMult)));
      const ang = Math.atan2(py + 0.02, px);
      const frac = (((Math.PI * 0.5 - ang) / (Math.PI * 2)) % 1 + 1) % 1;
      setProbeN(Math.round(frac * modulus) % modulus);
      if (Math.abs(nextMult - 2) < 0.15 || Math.abs(nextMult - 3) < 0.15) fireMilestone(2);
    } else if (mode === 2) {
      setSpiralCursor([Math.max(-0.85, Math.min(0.85, px)), Math.max(-0.85, Math.min(0.85, py))]);
      if (isPrimeJs(inspectedN)) fireMilestone(2);
    } else {
      const span = 1.38;
      const val = Math.round(Math.max(-10, Math.min(10, (px / span) * 10)));
      const nextStep = Math.max(-10, Math.min(10, val - lineStart));
      setLineStep(nextStep);
      if (lineStart < 0 && lineStart + nextStep > 0) fireMilestone(0);
    }
  };

  const modResult = Math.round((probeN * multiplier) % modulus);

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          ariaLabel={
            mode === 0
              ? 'Interactive fraction and ratio area field WebGL2 shader'
              : mode === 1
                ? 'Interactive modular arithmetic clock web WebGL2 shader'
                : 'Interactive Sacks prime number spiral WebGL2 shader'
          }
          onPointerDownNormalized={() => {
            refreshAspect();
          }}
          onPointerMoveNormalized={handlePointer}
        overlay={
          <div className="shader-hud">
            {mode === 0 && (
              <>
                <div className="shader-pill">
                  {useSecond ? (
                    <span>
                      {safeNum}/{den} × {safeNum2}/{den2} = {prodNum}/{prodDen}
                      {gProd > 1 ? ` = ${prodNum / gProd}/${prodDen / gProd}` : ''}
                    </span>
                  ) : (
                    <span>
                      {safeNum}/{den}
                      {scale > 1 ? ` = ${safeNum * scale}/${den * scale}` : ''}
                      {g1 > 1 ? ` (${simpNum}/${simpDen})` : ''}
                    </span>
                  )}
                </div>
                <div className="shader-pill">
                  <span>
                    {activeDecimal.toFixed(3)} · {activePercent.toFixed(1)}%
                  </span>
                </div>
              </>
            )}

            {mode === 1 && (
              <>
                <div className="shader-pill">
                  <span>
                    ({probeN} × {multiplier.toFixed(2)}) mod {modulus} ≈ {modResult}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>Drag canvas to morph web</span>
                </div>
              </>
            )}

            {mode === 2 && (
              <>
                <div className="shader-pill">
                  <span>
                    n = {inspectedN} · {factorizeJs(inspectedN)}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>Primes glow gold · Squares on +x axis</span>
                </div>
              </>
            )}

            {mode === 3 && (
              <>
                <div className="shader-pill">
                  <span>
                    {lineStart} {lineStep >= 0 ? `+ ${lineStep}` : `− ${Math.abs(lineStep)}`} = {lineStart + lineStep}
                  </span>
                </div>
                <div className="shader-pill">
                  <span>Drag along the line to move landing</span>
                </div>
              </>
            )}
          </div>
        }
      />
      </div>

      <div className="preset-strip" role="tablist" aria-label="Number sense modes">
        <button
          type="button"
          className={`preset-chip ${mode === 3 ? 'active' : ''}`}
          onClick={() => setMode(3)}
        >
          Signed Number Line
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Fraction Area Field
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => setMode(1)}
        >
          Modular Clock Web
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 2 ? 'active' : ''}`}
          onClick={() => setMode(2)}
        >
          Prime Spiral
        </button>

        {mode === 0 && (
          <>
            <button
              type="button"
              className={`preset-chip ${useSecond ? 'active' : ''}`}
              onClick={() => {
                setUseSecond((prev) => !prev);
                fireMilestone(1);
              }}
            >
              {useSecond ? 'Multiplying a/b × c/d' : '+ Multiply 2nd Fraction'}
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setUseSecond(false);
                setNum(2);
                setDen(3);
                setScale(3);
                fireMilestone(0);
              }}
            >
              Equivalent 2/3 = 6/9
            </button>
          </>
        )}

        {mode === 1 && (
          <>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setModulus(48);
                setMultiplier(2);
              }}
            >
              Cardioid (×2)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setModulus(60);
                setMultiplier(3);
              }}
            >
              Nephroid (×3)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setModulus(12);
                setMultiplier(5);
              }}
            >
              12-Hour Clock (×5)
            </button>
          </>
        )}

        {mode === 2 && (
          <>
            <button type="button" className="preset-chip" onClick={() => setSpiralMax(256)}>
              1..256
            </button>
            <button type="button" className="preset-chip" onClick={() => setSpiralMax(900)}>
              1..900
            </button>
            <button type="button" className="preset-chip" onClick={() => setSpiralMax(1800)}>
              1..1800
            </button>
          </>
        )}

        {mode === 3 && (
          <>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setLineStart((s) => -s);
                setLineStep((d) => -d);
                fireMilestone(2);
              }}
            >
              Flip Sign (× −1)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => {
                setLineStart(-4);
                setLineStep(7);
              }}
            >
              Cross Zero (−4 + 7)
            </button>
          </>
        )}
      </div>

      {mode === 0 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Numerator a</span>
              <span className="slider-val">{safeNum}</span>
            </span>
            <input
              type="range"
              min={0}
              max={den}
              step={1}
              value={safeNum}
              onChange={(e) => setNum(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Denominator b</span>
              <span className="slider-val">{den}</span>
            </span>
            <input
              type="range"
              min={1}
              max={16}
              step={1}
              value={den}
              onChange={(e) => {
                const nextDen = Number(e.target.value);
                setDen(nextDen);
                if (num > nextDen) setNum(nextDen);
              }}
            />
          </label>

          {!useSecond ? (
            <label className="slider-control">
              <span className="slider-header">
                <span>Equivalent Scale k</span>
                <span className="slider-val">
                  ×{scale} ({safeNum * scale}/{den * scale})
                </span>
              </span>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={scale}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setScale(s);
                  if (s > 1) fireMilestone(0);
                }}
              />
            </label>
          ) : (
            <>
              <label className="slider-control">
                <span className="slider-header">
                  <span>2nd Numerator c</span>
                  <span className="slider-val">{safeNum2}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={den2}
                  step={1}
                  value={safeNum2}
                  onChange={(e) => setNum2(Number(e.target.value))}
                />
              </label>

              <label className="slider-control">
                <span className="slider-header">
                  <span>2nd Denominator d</span>
                  <span className="slider-val">{den2}</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={den2}
                  onChange={(e) => {
                    const nextDen2 = Number(e.target.value);
                    setDen2(nextDen2);
                    if (num2 > nextDen2) setNum2(nextDen2);
                  }}
                />
              </label>
            </>
          )}
        </div>
      )}

      {mode === 1 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Modulus m</span>
              <span className="slider-val">{modulus}</span>
            </span>
            <input
              type="range"
              min={6}
              max={72}
              step={1}
              value={modulus}
              onChange={(e) => setModulus(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Times Multiplier</span>
              <span className="slider-val">×{multiplier.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              step={0.05}
              value={multiplier}
              onChange={(e) => setMultiplier(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Inspect Residue n</span>
              <span className="slider-val">{probeN}</span>
            </span>
            <input
              type="range"
              min={0}
              max={modulus - 1}
              step={1}
              value={probeN}
              onChange={(e) => setProbeN(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {mode === 2 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Spiral Range N</span>
              <span className="slider-val">1 .. {spiralMax}</span>
            </span>
            <input
              type="range"
              min={64}
              max={2025}
              step={1}
              value={spiralMax}
              onChange={(e) => setSpiralMax(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {mode === 3 && (
        <div className="lab-controls">
          <label className="slider-control">
            <span className="slider-header">
              <span>Start Position</span>
              <span className="slider-val">{lineStart}</span>
            </span>
            <input
              type="range"
              min={-10}
              max={10}
              step={1}
              value={lineStart}
              onChange={(e) => setLineStart(Number(e.target.value))}
            />
          </label>

          <label className="slider-control">
            <span className="slider-header">
              <span>Directed Step</span>
              <span className="slider-val">{lineStep >= 0 ? `+${lineStep}` : lineStep}</span>
            </span>
            <input
              type="range"
              min={-10}
              max={10}
              step={1}
              value={lineStep}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLineStep(v);
                if (lineStart < 0 && lineStart + v > 0) fireMilestone(0);
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
};
