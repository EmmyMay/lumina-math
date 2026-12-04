import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type TrigMode = 0 | 1 | 2;

const TRIG_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;      // 0 = Unit Circle <-> Wave, 1 = Wave Interference, 2 = Polar Rose / Lissajous
uniform float u_theta;     // radians
uniform float u_amp;       // amplitude
uniform float u_freq;      // frequency or petal k
uniform float u_phase;     // phase offset radians
uniform float u_subMode;   // in mode 2: 0 = Polar Rose, 1 = Lissajous
uniform vec2 u_src1;       // interference source 1 in world coords
uniform vec2 u_src2;       // interference source 2 in world coords

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

vec3 bgGradient(vec2 uv) {
  vec3 c1 = vec3(0.025, 0.042, 0.088);
  vec3 c2 = vec3(0.055, 0.075, 0.145);
  return mix(c1, c2, smoothstep(0.0, 1.0, uv.y * 0.75 + uv.x * 0.25));
}

// Mode 0: Unit Circle <-> Sine & Cosine Projection
vec3 renderUnitCircleWave(vec2 uv, float aspect) {
  vec3 col = bgGradient(uv);
  float px = 2.6 / max(u_resolution.y, 1.0);

  // World coordinates: y in [-1.55, 1.55], x in [-1.55*aspect, 1.55*aspect]
  float halfH = 1.55;
  float halfW = halfH * aspect;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);

  // Layout: Circle on the left, wave plot on the right
  float circleX = -halfW * 0.46;
  float waveStartX = -halfW * 0.04;
  float waveEndX = halfW * 0.94;
  float waveSpanX = max(waveEndX - waveStartX, 0.5);
  float R = min(0.88, halfW * 0.36);

  // Subtle ambient vignette behind unit circle
  vec2 pc = p - vec2(circleX, 0.0);
  float rDist = length(pc);
  col += vec3(0.04, 0.09, 0.16) * exp(-rDist * rDist * 1.4);

  // Subtle background grid
  vec2 grid = abs(fract(p * 2.0 - 0.5) - 0.5) / (2.0 * px);
  float gLine = 1.0 - smoothstep(0.0, 1.4, min(grid.x, grid.y));
  col += vec3(0.07, 0.11, 0.19) * gLine * 0.45;

  // Main horizontal axis across whole canvas
  float hAxis = 1.0 - smoothstep(0.0, px * 2.0, abs(p.y));
  col = mix(col, vec3(0.28, 0.38, 0.52), hAxis * 0.65);

  // Vertical axis through circle center
  float vAxisC = 1.0 - smoothstep(0.0, px * 2.0, abs(pc.x));
  col = mix(col, vec3(0.28, 0.38, 0.52), vAxisC * 0.65);

  // Vertical divider at waveStartX
  float vAxisW = 1.0 - smoothstep(0.0, px * 2.2, abs(p.x - waveStartX));
  col = mix(col, vec3(0.35, 0.48, 0.68), vAxisW * 0.75);

  // Degree spokes every 30 deg inside circle
  float ang = atan(pc.y, pc.x);
  float spoke = abs(sin(ang * 6.0)) * rDist;
  float inCirc = smoothstep(R + px, R - px, rDist);
  float spokeMask = (1.0 - smoothstep(0.0, px * 1.6, spoke)) * inCirc;
  col += vec3(0.12, 0.19, 0.30) * spokeMask * 0.55;

  // Scaled radius by amplitude (clamped inside view)
  float effR = R * clamp(u_amp, 0.35, 1.35);

  // Reference unit circle (R)
  float dRefCircle = abs(rDist - R);
  col += vec3(0.18, 0.28, 0.42) * (1.0 - smoothstep(0.0, px * 2.0, dRefCircle)) * 0.6;

  // Active amplitude circle (effR)
  float dCircle = abs(rDist - effR);
  float circleGlow = exp(-dCircle / (px * 10.0)) * 0.42 + (1.0 - smoothstep(0.0, px * 2.4, dCircle));
  col += vec3(0.22, 0.72, 0.98) * circleGlow * 0.85;

  // Current angle point on circle
  float cVal = cos(u_theta);
  float sVal = sin(u_theta);
  vec2 tip = vec2(circleX + effR * cVal, effR * sVal);
  vec2 center = vec2(circleX, 0.0);
  vec2 projX = vec2(tip.x, 0.0);

  // Filled angle wedge sector [0, theta mod TAU]
  float normTheta = mod(u_theta, TAU);
  float normAng = mod(ang, TAU);
  if (normAng <= normTheta && rDist < effR * 0.32) {
    col += vec3(0.98, 0.75, 0.22) * 0.22;
  }
  float dArc = abs(rDist - effR * 0.32);
  if (normAng <= normTheta) {
    col += vec3(0.98, 0.78, 0.28) * (1.0 - smoothstep(0.0, px * 2.4, dArc)) * 0.9;
  }

  // Cosine horizontal shadow (cyan)
  float dCosSeg = sdSegment(p, center, projX);
  float cosGlow = exp(-dCosSeg / (px * 7.0)) * 0.55 + (1.0 - smoothstep(0.0, px * 3.0, dCosSeg));
  col += vec3(0.16, 0.84, 0.98) * cosGlow;

  // Sine vertical shadow (rose)
  float dSinSeg = sdSegment(p, projX, tip);
  float sinGlow = exp(-dSinSeg / (px * 7.0)) * 0.55 + (1.0 - smoothstep(0.0, px * 3.0, dSinSeg));
  col += vec3(0.99, 0.35, 0.52) * sinGlow;

  // Radius arm (bright gold/white)
  float dArm = sdSegment(p, center, tip);
  float armGlow = exp(-dArm / (px * 6.0)) * 0.45 + (1.0 - smoothstep(0.0, px * 2.6, dArm));
  col += vec3(0.96, 0.94, 0.82) * armGlow;

  // Horizontal dashed projection bridge from circle tip to wave start
  vec2 waveOriginPt = vec2(waveStartX, tip.y);
  float dBridge = sdSegment(p, tip, waveOriginPt);
  float dash = smoothstep(0.15, 0.55, sin(p.x * 28.0));
  float bridgeLine = (1.0 - smoothstep(0.0, px * 2.2, dBridge)) * (0.4 + 0.6 * dash);
  float bridgeGlow = exp(-dBridge / (px * 8.0)) * 0.28;
  col += vec3(0.99, 0.42, 0.58) * (bridgeLine + bridgeGlow);

  // Right-side Wave Plot: x in [waveStartX, waveEndX] maps to t in [0, 2.5*TAU]
  if (p.x >= waveStartX - px * 4.0 && p.x <= waveEndX + px * 4.0) {
    float tNorm = (p.x - waveStartX) / waveSpanX;
    float tSpan = 2.0 * TAU; // 2 full base cycles across plot
    float t = tNorm * tSpan;

    // Subtle pi vertical ticks on wave plot
    float piGrid = abs(fract((t / PI) + 0.5) - 0.5) * (waveSpanX / (tSpan / PI));
    float piLine = 1.0 - smoothstep(0.0, px * 1.5, piGrid);
    col += vec3(0.14, 0.22, 0.36) * piLine * 0.45;

    // Scrolling waves anchored at t=0 -> u_theta
    float arg = u_theta - u_freq * t;
    float ySin = effR * sin(arg);
    float dySinDx = -effR * cos(arg) * (u_freq * tSpan / waveSpanX);
    float distSin = abs(p.y - ySin) / sqrt(1.0 + dySinDx * dySinDx);

    float yCos = effR * cos(arg);
    float dyCosDx = effR * sin(arg) * (u_freq * tSpan / waveSpanX);
    float distCos = abs(p.y - yCos) / sqrt(1.0 + dyCosDx * dyCosDx);

    // Soft ribbon under sine wave
    float underSin = smoothstep(px * 2.0, -px * 2.0, abs(p.y - ySin * 0.5) - abs(ySin) * 0.5);
    col += vec3(0.98, 0.28, 0.48) * underSin * 0.08;

    // Cosine wave (subtle glowing cyan)
    float cosWaveMask = exp(-distCos / (px * 6.0)) * 0.26 + (1.0 - smoothstep(0.0, px * 2.0, distCos)) * 0.65;
    col += vec3(0.18, 0.82, 0.98) * cosWaveMask;

    // Sine wave (vivid glowing rose)
    float sinWaveMask = exp(-distSin / (px * 9.0)) * 0.52 + (1.0 - smoothstep(0.0, px * 2.8, distSin));
    col += vec3(0.99, 0.36, 0.54) * sinWaveMask;
  }

  // Glowing node dots: tip on circle & active point on wave
  float dTip = length(p - tip);
  col += vec3(1.0, 0.95, 0.85) * (exp(-dTip / (px * 12.0)) * 0.7 + (1.0 - smoothstep(px * 6.5, px * 8.5, dTip)));

  float dWavePt = length(p - waveOriginPt);
  col += vec3(1.0, 0.55, 0.68) * (exp(-dWavePt / (px * 11.0)) * 0.7 + (1.0 - smoothstep(px * 5.5, px * 7.5, dWavePt)));

  return col;
}

// Mode 1: 2D Wave Interference & Harmonics
vec3 renderInterference(vec2 uv, float aspect) {
  float halfH = 1.6;
  float halfW = halfH * aspect;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  // Reserve bottom 24% strip for crisp 1D superposition oscilloscope
  float splitY = -halfH + (2.0 * halfH) * 0.26;
  if (p.y < splitY) {
    vec3 col = vec3(0.03, 0.05, 0.10);
    float midY = 0.5 * (-halfH + splitY);
    float stripH = (splitY - (-halfH)) * 0.36;

    // Divider line
    float divLine = 1.0 - smoothstep(0.0, px * 2.0, abs(p.y - splitY));
    col = mix(col, vec3(0.32, 0.45, 0.65), divLine);

    // Zero baseline
    float zLine = 1.0 - smoothstep(0.0, px * 1.5, abs(p.y - midY));
    col += vec3(0.18, 0.25, 0.38) * zLine;

    float k = u_freq * 2.4;
    float tAnim = u_time * 2.6;
    float y1 = u_amp * 0.45 * sin(k * p.x - tAnim);
    float dy1 = u_amp * 0.45 * k * cos(k * p.x - tAnim);
    float y2 = u_amp * 0.45 * sin(k * p.x - tAnim + u_phase);
    float dy2 = u_amp * 0.45 * k * cos(k * p.x - tAnim + u_phase);
    float ySum = y1 + y2;
    float dySum = dy1 + dy2;

    float s1 = dy1 * stripH;
    float s2 = dy2 * stripH;
    float sS = dySum * stripH;
    float d1 = abs((p.y - midY) - y1 * stripH) / sqrt(1.0 + s1 * s1);
    float d2 = abs((p.y - midY) - y2 * stripH) / sqrt(1.0 + s2 * s2);
    float dS = abs((p.y - midY) - ySum * stripH) / sqrt(1.0 + sS * sS);

    col += vec3(0.22, 0.78, 0.98) * (1.0 - smoothstep(0.0, px * 2.0, d1)) * 0.55;
    col += vec3(0.98, 0.68, 0.22) * (1.0 - smoothstep(0.0, px * 2.0, d2)) * 0.55;
    col += vec3(0.95, 0.98, 1.0) * (exp(-dS / (px * 7.0)) * 0.5 + (1.0 - smoothstep(0.0, px * 2.6, dS)));
    return col;
  }

  // 2D interference field in upper region
  float d1 = length(p - u_src1);
  float d2 = length(p - u_src2);
  float k = u_freq * 4.8;
  float omega = u_time * 3.8;

  float atten1 = 1.0 / (1.0 + 0.38 * d1);
  float atten2 = 1.0 / (1.0 + 0.38 * d2);
  float w1 = sin(k * d1 - omega) * atten1;
  float w2 = sin(k * d2 - omega + u_phase) * atten2;
  float w = clamp((w1 + w2) * 0.62 * u_amp, -1.2, 1.2);

  // Rich glowing interference palette
  vec3 deepBg = vec3(0.025, 0.04, 0.09);
  vec3 crestCol = vec3(0.14, 0.85, 0.99);
  vec3 troughCol = vec3(0.96, 0.30, 0.56);
  vec3 col = deepBg;

  float pos = max(w, 0.0);
  float neg = max(-w, 0.0);
  col += crestCol * (pos * sqrt(pos + 0.0001)) * 0.95;
  col += troughCol * (neg * sqrt(neg + 0.0001)) * 0.85;

  // Highlight constructive energy envelope softly
  float env = abs(cos(0.5 * (k * (d1 - d2) - u_phase)));
  col += vec3(0.18, 0.14, 0.36) * (1.0 - env) * 0.25;

  // Crisp glowing wavefront rings near max crests
  float ring = smoothstep(0.82, 0.98, abs(w));
  col += vec3(0.85, 0.96, 1.0) * ring * 0.28;

  // Render draggable source handles S1 (cyan) & S2 (amber)
  float s1Ring = abs(d1 - 0.11);
  col += vec3(0.22, 0.88, 1.0) * (exp(-d1 / 0.14) * 0.85 + (1.0 - smoothstep(0.0, px * 3.0, s1Ring)));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(0.045, 0.06, d1));

  float s2Ring = abs(d2 - 0.11);
  col += vec3(1.0, 0.72, 0.22) * (exp(-d2 / 0.14) * 0.85 + (1.0 - smoothstep(0.0, px * 3.0, s2Ring)));
  col = mix(col, vec3(1.0), 1.0 - smoothstep(0.045, 0.06, d2));

  return col;
}

// Mode 2: Polar Roses & Lissajous Curves
vec3 renderPolarAndLissajous(vec2 uv, float aspect) {
  vec3 col = bgGradient(uv);
  float halfH = 1.45;
  float halfW = halfH * aspect;
  vec2 p = vec2((uv.x * 2.0 - 1.0) * halfW, (uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  float r = length(p);
  float a = atan(p.y, p.x);

  // Polar coordinate rings & spokes
  float ringGrid = abs(fract(r * 2.0 + 0.5) - 0.5) / 2.0;
  col += vec3(0.10, 0.17, 0.28) * (1.0 - smoothstep(0.0, px * 1.6, ringGrid)) * 0.65;
  float spoke = abs(sin(a * 6.0)) * r;
  col += vec3(0.09, 0.15, 0.26) * (1.0 - smoothstep(0.0, px * 1.5, spoke)) * 0.45;

  // Axes
  col = mix(col, vec3(0.24, 0.34, 0.50), (1.0 - smoothstep(0.0, px * 1.8, abs(p.x))) * 0.55);
  col = mix(col, vec3(0.24, 0.34, 0.50), (1.0 - smoothstep(0.0, px * 1.8, abs(p.y))) * 0.55);

  float R = 1.05 * clamp(u_amp, 0.4, 1.25);

  if (u_subMode < 0.5) {
    // Polar Rose: r = R * cos(k * theta + phase)
    // Evaluate multi-branch angles to capture negative-r reflections cleanly
    float k = u_freq;
    float minDist = 1e5;
    float bestAng = a;

    for (int i = -1; i <= 2; i++) {
      float th = a + float(i) * PI;
      float sgn = (mod(float(i + 4), 2.0) < 0.5) ? 1.0 : -1.0;
      float rCurve = sgn * R * cos(k * th + u_phase);
      if (rCurve >= -0.02) {
        float drdth = -sgn * R * k * sin(k * th + u_phase);
        float slopeRatio = drdth / max(r, 0.08);
        float grad = sqrt(1.0 + slopeRatio * slopeRatio);
        float d = abs(r - rCurve) / grad;
        if (d < minDist) {
          minDist = d;
          bestAng = th;
        }
      }
    }

    // Subtle glowing interior fill
    float rMain = abs(R * cos(k * a + u_phase));
    if (r < rMain) {
      float f = 1.0 - smoothstep(0.0, rMain, r);
      col += vec3(0.22, 0.45, 0.92) * (0.09 + 0.12 * f);
    }

    // Iridescent petal stroke
    vec3 petalCol = 0.58 + 0.42 * cos(bestAng * 2.0 + vec3(0.0, 1.9, 3.8) + u_time * 0.4);
    float core = 1.0 - smoothstep(0.0, px * 2.8, minDist);
    float halo = exp(-minDist / (px * 11.0)) * 0.65;
    col += petalCol * (core + halo);

    // Animated tracer dot moving along the rose
    float tDot = mod(u_time * 0.9, TAU);
    float rDot = R * cos(k * tDot + u_phase);
    vec2 dotPos = vec2(rDot * cos(tDot), rDot * sin(tDot));
    float dDot = length(p - dotPos);
    col += vec3(1.0, 0.95, 0.78) * (exp(-dDot / (px * 14.0)) * 0.85 + (1.0 - smoothstep(px * 5.0, px * 7.5, dDot)));
  } else {
    // Lissajous Curve: x = R * sin(k * t + phase), y = R * sin(2.0 * t)
    float fx = max(1.0, round(u_freq));
    float fy = 2.0;
    if (abs(fx - 2.0) < 0.1) fy = 3.0;
    if (abs(fx - 4.0) < 0.1) fy = 3.0;
    if (abs(fx - 6.0) < 0.1) fy = 5.0;

    float minDist = 1e5;
    float bestT = 0.0;
    const int STEPS = 180;
    vec2 prevPt = vec2(R * sin(u_phase), 0.0);
    for (int i = 1; i <= STEPS; i++) {
      float t = (float(i) / float(STEPS)) * TAU;
      vec2 curPt = vec2(R * sin(fx * t + u_phase), R * sin(fy * t));
      float d = sdSegment(p, prevPt, curPt);
      if (d < minDist) {
        minDist = d;
        bestT = t;
      }
      prevPt = curPt;
    }

    vec3 curveCol = 0.58 + 0.42 * cos(bestT * 1.5 + vec3(0.5, 2.2, 4.1));
    float core = 1.0 - smoothstep(0.0, px * 2.8, minDist);
    float halo = exp(-minDist / (px * 11.0)) * 0.65;
    col += curveCol * (core + halo);

    // Animated tracer particle
    float tDot = mod(u_time * 0.75, TAU);
    vec2 dotPos = vec2(R * sin(fx * tDot + u_phase), R * sin(fy * tDot));
    float dDot = length(p - dotPos);
    col += vec3(1.0, 0.95, 0.80) * (exp(-dDot / (px * 14.0)) * 0.9 + (1.0 - smoothstep(px * 5.5, px * 8.0, dDot)));
  }

  return col;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec3 col;
  if (u_mode < 0.5) {
    col = renderUnitCircleWave(v_uv, aspect);
  } else if (u_mode < 1.5) {
    col = renderInterference(v_uv, aspect);
  } else {
    col = renderPolarAndLissajous(v_uv, aspect);
  }

  // Subtle tonemapping
  col = 1.0 - exp(-col * 1.25);
  fragColor = vec4(col, 1.0);
}
`;

const ANGLE_PRESETS: Array<{ label: string; rad: number }> = [
  { label: '0', rad: 0 },
  { label: 'π/6', rad: Math.PI / 6 },
  { label: 'π/4', rad: Math.PI / 4 },
  { label: 'π/3', rad: Math.PI / 3 },
  { label: 'π/2', rad: Math.PI / 2 },
  { label: 'π', rad: Math.PI },
  { label: '3π/2', rad: (3 * Math.PI) / 2 },
];

export const TrigWaveLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const [mode, setMode] = useState<TrigMode>(0);
  const [theta, setTheta] = useState<number>(Math.PI / 4);
  const [amp, setAmp] = useState<number>(1.0);
  const [freq, setFreq] = useState<number>(1.0);
  const [phase, setPhase] = useState<number>(0.0);
  const [subMode, setSubMode] = useState<number>(0); // 0 = Polar Rose, 1 = Lissajous
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  const [src1, setSrc1] = useState<[number, number]>([-0.85, 0.35]);
  const [src2, setSrc2] = useState<[number, number]>([0.85, 0.35]);

  const dragTargetRef = useRef<'none' | 'circle' | 'wave' | 'src1' | 'src2' | 'polar'>('none');
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const milestonesFiredRef = useRef<Set<number>>(new Set());

  const fireMilestone = useCallback(
    (idx: number) => {
      if (!onMilestone || milestonesFiredRef.current.has(idx)) return;
      milestonesFiredRef.current.add(idx);
      onMilestone(idx);
    },
    [onMilestone]
  );

  // Apply external skill presets cleanly
  useEffect(() => {
    if (!preset) return;
    if (typeof preset.mode === 'number') {
      setMode(Math.max(0, Math.min(2, Math.round(preset.mode))) as TrigMode);
    }
    if (typeof preset.theta === 'number') {
      setTheta(preset.theta);
      setIsPlaying(false);
    }
    if (typeof preset.amp === 'number') setAmp(preset.amp);
    if (typeof preset.freq === 'number') setFreq(preset.freq);
    if (typeof preset.phase === 'number') setPhase(preset.phase);
    if (typeof preset.subMode === 'number') setSubMode(preset.subMode);
  }, [preset, skillId]);

  // Smooth auto-play animation for unit circle mode
  useEffect(() => {
    if (mode !== 0 || !isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;
      setTheta((prev) => (prev + dt * 0.85) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, isPlaying]);

  const getAspect = () => {
    const el = stageWrapRef.current;
    if (!el) return 1.6;
    const rect = el.getBoundingClientRect();
    return rect.width / Math.max(1, rect.height);
  };

  const handlePointerDown = useCallback(
    (nx: number, ny: number) => {
      const aspect = getAspect();
      if (mode === 0) {
        const halfH = 1.55;
        const halfW = halfH * aspect;
        const wx = (nx * 2 - 1) * halfW;
        const wy = (ny * 2 - 1) * halfH;
        const circleX = -halfW * 0.46;
        if (wx < -halfW * 0.04) {
          dragTargetRef.current = 'circle';
          setIsPlaying(false);
          const ang = Math.atan2(wy, wx - circleX);
          setTheta(ang < 0 ? ang + Math.PI * 2 : ang);
          fireMilestone(0);
        } else {
          dragTargetRef.current = 'wave';
          setIsPlaying(false);
        }
      } else if (mode === 1) {
        const halfH = 1.6;
        const halfW = halfH * aspect;
        const wx = (nx * 2 - 1) * halfW;
        const wy = (ny * 2 - 1) * halfH;
        const d1 = Math.hypot(wx - src1[0], wy - src1[1]);
        const d2 = Math.hypot(wx - src2[0], wy - src2[1]);
        dragTargetRef.current = d1 <= d2 ? 'src1' : 'src2';
        fireMilestone(1);
      } else {
        dragTargetRef.current = 'polar';
        fireMilestone(2);
      }
    },
    [mode, src1, src2, fireMilestone]
  );

  const handlePointerMove = useCallback(
    (nx: number, ny: number, isDown: boolean) => {
      if (!isDown || dragTargetRef.current === 'none') return;
      const aspect = getAspect();
      if (dragTargetRef.current === 'circle') {
        const halfH = 1.55;
        const halfW = halfH * aspect;
        const wx = (nx * 2 - 1) * halfW;
        const wy = (ny * 2 - 1) * halfH;
        const circleX = -halfW * 0.46;
        const ang = Math.atan2(wy, wx - circleX);
        setTheta(ang < 0 ? ang + Math.PI * 2 : ang);
      } else if (dragTargetRef.current === 'wave') {
        const clampedX = Math.max(0, Math.min(1, (nx - 0.48) / 0.5));
        setTheta(clampedX * Math.PI * 2);
      } else if (dragTargetRef.current === 'src1' || dragTargetRef.current === 'src2') {
        const halfH = 1.6;
        const halfW = halfH * aspect;
        const wx = Math.max(-halfW * 0.9, Math.min(halfW * 0.9, (nx * 2 - 1) * halfW));
        const splitY = -halfH + 2 * halfH * 0.3;
        const wy = Math.max(splitY, Math.min(halfH * 0.9, (ny * 2 - 1) * halfH));
        if (dragTargetRef.current === 'src1') {
          setSrc1([wx, wy]);
        } else {
          setSrc2([wx, wy]);
        }
      } else if (dragTargetRef.current === 'polar') {
        const newK = Math.round((1 + nx * 7) * 2) / 2;
        setFreq(Math.max(1, Math.min(8, newK)));
        setPhase(ny * Math.PI * 2);
      }
    },
    []
  );

  const handlePointerUp = useCallback(() => {
    dragTargetRef.current = 'none';
  }, []);

  const uniforms = useMemo<Record<string, UniformValue>>(
    () => ({
      u_mode: mode,
      u_theta: theta,
      u_amp: amp,
      u_freq: freq,
      u_phase: phase,
      u_subMode: subMode,
      u_src1: src1,
      u_src2: src2,
    }),
    [mode, theta, amp, freq, phase, subMode, src1, src2]
  );

  const deg = ((theta * 180) / Math.PI + 360) % 360;
  const sinVal = Math.sin(theta);
  const cosVal = Math.cos(theta);
  const tanDisplay = Math.abs(cosVal) < 0.008 ? '∞' : (sinVal / cosVal).toFixed(2);
  const phaseDeg = Math.round((phase * 180) / Math.PI) % 360;
  const srcSeparation = Math.hypot(src1[0] - src2[0], src1[1] - src2[1]);

  const lissajousY = useMemo(() => {
    const fx = Math.max(1, Math.round(freq));
    if (fx === 2) return 3;
    if (fx === 4) return 3;
    if (fx === 6) return 5;
    return 2;
  }, [freq]);

  const switchMode = (next: TrigMode) => {
    setMode(next);
    if (next === 1) {
      setFreq(3.0);
      setAmp(1.0);
      setPhase(0.0);
      fireMilestone(1);
    } else if (next === 2) {
      setFreq(3.0);
      setAmp(1.0);
      setPhase(0.0);
      setSubMode(0);
      fireMilestone(2);
    } else {
      setFreq(1.0);
      setAmp(1.0);
    }
  };

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={TRIG_FRAGMENT_SHADER}
          uniforms={uniforms}
          ariaLabel="Interactive WebGL2 Trigonometry and Wave Laboratory"
          onPointerDownNormalized={handlePointerDown}
          onPointerMoveNormalized={handlePointerMove}
          onPointerUp={handlePointerUp}
          overlay={
            <div className="shader-hud">
              {mode === 0 && (
                <>
                  <div className="shader-pill">
                    <span>θ = {deg.toFixed(0)}° ({(theta / Math.PI).toFixed(2)}π)</span>
                    <span style={{ color: '#fb7185' }}>sin = {sinVal.toFixed(3)}</span>
                    <span style={{ color: '#38bdf8' }}>cos = {cosVal.toFixed(3)}</span>
                    <span style={{ color: '#fbbf24' }}>tan = {tanDisplay}</span>
                  </div>
                  <button
                    type="button"
                    className="shader-pill"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause rotation' : 'Play rotation'}
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    <span>{isPlaying ? 'Pause' : 'Animate'}</span>
                  </button>
                </>
              )}

              {mode === 1 && (
                <>
                  <div className="shader-pill">
                    <span>f = {freq.toFixed(1)} Hz</span>
                    <span style={{ color: '#38bdf8' }}>Δφ = {phaseDeg}°</span>
                    <span style={{ color: '#fbbf24' }}>d = {srcSeparation.toFixed(2)}</span>
                  </div>
                  <div className="shader-pill">
                    {Math.abs(Math.cos(phase / 2)) > 0.88
                      ? 'Constructive Peak'
                      : Math.abs(Math.cos(phase / 2)) < 0.2
                        ? 'Destructive Cancel'
                        : 'Drag Sources S₁ / S₂'}
                  </div>
                </>
              )}

              {mode === 2 && (
                <>
                  <div className="shader-pill">
                    {subMode < 0.5 ? (
                      <>
                        <span style={{ color: '#38bdf8' }}>
                          r = {amp.toFixed(1)}·cos({freq.toFixed(1)}θ + {phaseDeg}°)
                        </span>
                        <span style={{ color: '#fbbf24' }}>
                          {Number.isInteger(freq)
                            ? `${Math.round(freq) % 2 === 0 ? Math.round(freq) * 2 : Math.round(freq)} petals`
                            : 'Fractional rose'}
                        </span>
                      </>
                    ) : (
                      <span style={{ color: '#a78bfa' }}>
                        Lissajous ({Math.max(1, Math.round(freq))} : {lissajousY}), δ = {phaseDeg}°
                      </span>
                    )}
                  </div>
                  <div className="shader-pill">Drag canvas: k &amp; φ</div>
                </>
              )}
            </div>
          }
        />
      </div>

      {/* Mode Selector */}
      <div className="preset-strip" role="tablist" aria-label="Trigonometry lab modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => switchMode(0)}
        >
          Unit Circle ↔ Sine &amp; Cosine
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => switchMode(1)}
        >
          Wave Interference &amp; Harmonics
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 2 ? 'active' : ''}`}
          onClick={() => switchMode(2)}
        >
          Polar Roses &amp; Lissajous
        </button>
      </div>

      {/* Mode-specific Presets */}
      {mode === 0 && (
        <div className="preset-strip">
          {ANGLE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`preset-chip ${Math.abs(theta - p.rad) < 0.06 ? 'active' : ''}`}
              onClick={() => {
                setIsPlaying(false);
                setTheta(p.rad);
                fireMilestone(0);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {mode === 1 && (
        <div className="preset-strip">
          <button
            type="button"
            className={`preset-chip ${Math.abs(phase) < 0.1 ? 'active' : ''}`}
            onClick={() => {
              setPhase(0);
              setSrc1([-0.85, 0.35]);
              setSrc2([0.85, 0.35]);
            }}
          >
            In-Phase (Constructive)
          </button>
          <button
            type="button"
            className={`preset-chip ${Math.abs(phase - Math.PI) < 0.1 ? 'active' : ''}`}
            onClick={() => setPhase(Math.PI)}
          >
            Out-of-Phase (180° Cancel)
          </button>
          <button
            type="button"
            className="preset-chip"
            onClick={() => {
              setFreq(5.0);
              setPhase(Math.PI / 2);
              setSrc1([-0.45, 0.45]);
              setSrc2([0.45, 0.45]);
            }}
          >
            Tight Double-Slit
          </button>
        </div>
      )}

      {mode === 2 && (
        <div className="preset-strip">
          <button
            type="button"
            className={`preset-chip ${subMode === 0 && freq === 3 ? 'active' : ''}`}
            onClick={() => {
              setSubMode(0);
              setFreq(3);
              setPhase(0);
            }}
          >
            3-Petal Rose (k=3)
          </button>
          <button
            type="button"
            className={`preset-chip ${subMode === 0 && freq === 2 ? 'active' : ''}`}
            onClick={() => {
              setSubMode(0);
              setFreq(2);
              setPhase(0);
            }}
          >
            4-Petal Rose (k=2)
          </button>
          <button
            type="button"
            className={`preset-chip ${subMode === 0 && freq === 4 ? 'active' : ''}`}
            onClick={() => {
              setSubMode(0);
              setFreq(4);
              setPhase(0);
            }}
          >
            8-Petal Rose (k=4)
          </button>
          <button
            type="button"
            className={`preset-chip ${subMode === 1 && Math.round(freq) === 3 ? 'active' : ''}`}
            onClick={() => {
              setSubMode(1);
              setFreq(3);
              setPhase(Math.PI / 2);
            }}
          >
            Lissajous 3:2
          </button>
          <button
            type="button"
            className={`preset-chip ${subMode === 1 && Math.round(freq) === 5 ? 'active' : ''}`}
            onClick={() => {
              setSubMode(1);
              setFreq(5);
              setPhase(Math.PI / 4);
            }}
          >
            Lissajous 5:2
          </button>
        </div>
      )}

      {/* Sliders */}
      <div className="lab-controls">
        {mode === 0 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Angle θ</span>
                <span className="slider-val">{deg.toFixed(0)}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={Math.round(deg)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setTheta((Number(e.target.value) * Math.PI) / 180);
                }}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Amplitude A</span>
                <span className="slider-val">{amp.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.35}
                step={0.05}
                value={amp}
                onChange={(e) => setAmp(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Wave Frequency f</span>
                <span className="slider-val">{freq.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={freq}
                onChange={(e) => setFreq(Number(e.target.value))}
              />
            </label>
          </>
        )}

        {mode === 1 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Frequency f</span>
                <span className="slider-val">{freq.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={7.0}
                step={0.1}
                value={freq}
                onChange={(e) => setFreq(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Phase Shift φ</span>
                <span className="slider-val">{phaseDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={phaseDeg}
                onChange={(e) => setPhase((Number(e.target.value) * Math.PI) / 180)}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Amplitude A</span>
                <span className="slider-val">{amp.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.4}
                step={0.05}
                value={amp}
                onChange={(e) => setAmp(Number(e.target.value))}
              />
            </label>
          </>
        )}

        {mode === 2 && (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>{subMode === 0 ? 'Petal Frequency k' : 'X-Frequency a'}</span>
                <span className="slider-val">{freq.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={subMode === 0 ? 0.5 : 1}
                value={freq}
                onChange={(e) => setFreq(Number(e.target.value))}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Phase / Rotation φ</span>
                <span className="slider-val">{phaseDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={3}
                value={phaseDeg}
                onChange={(e) => setPhase((Number(e.target.value) * Math.PI) / 180)}
              />
            </label>
            <label className="slider-control">
              <div className="slider-header">
                <span>Scale R</span>
                <span className="slider-val">{amp.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.45}
                max={1.25}
                step={0.05}
                value={amp}
                onChange={(e) => setAmp(Number(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};
