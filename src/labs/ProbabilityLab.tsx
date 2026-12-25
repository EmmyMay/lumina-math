import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

type ProbMode = 0 | 1;

const BIN_COUNT = 24;
const MAX_SAMPLES = 5000;
const X_MIN = -5.0;
const X_MAX = 5.0;
const BIN_WIDTH = (X_MAX - X_MIN) / BIN_COUNT;

const PROBABILITY_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform float u_mode;       // 0 = Bell Curve + CLT, 1 = Bayes Area Partition
uniform float u_mu;
uniform float u_sigma;
uniform float u_z1;
uniform float u_z2;
uniform float u_yMax;
uniform float u_hasSamples;

// 24 histogram bins packed into 6 vec4 uniforms
uniform vec4 u_h0;
uniform vec4 u_h1;
uniform vec4 u_h2;
uniform vec4 u_h3;
uniform vec4 u_h4;
uniform vec4 u_h5;

// Bayes uniforms
uniform float u_prior;      // P(H) in (0, 1)
uniform float u_sens;       // P(E | H) True Positive Rate
uniform float u_fpr;        // P(E | ~H) False Positive Rate

const float INV_SQRT_2PI = 0.3989422804;

float getBinHeight(int idx) {
  int g = idx / 4;
  int c = idx - g * 4;
  vec4 v = vec4(0.0);
  if (g == 0) v = u_h0;
  else if (g == 1) v = u_h1;
  else if (g == 2) v = u_h2;
  else if (g == 3) v = u_h3;
  else if (g == 4) v = u_h4;
  else v = u_h5;

  if (c == 0) return v.x;
  if (c == 1) return v.y;
  if (c == 2) return v.z;
  return v.w;
}

float normalPdf(float x, float mu, float sigma) {
  float z = (x - mu) / max(sigma, 0.05);
  return (INV_SQRT_2PI / max(sigma, 0.05)) * exp(-0.5 * z * z);
}

float normalPdfDeriv(float x, float mu, float sigma) {
  float s = max(sigma, 0.05);
  return normalPdf(x, mu, s) * (-(x - mu) / (s * s));
}

// Mode 0: Bell Curve & Central Limit Theorem
vec3 renderBellCurve(vec2 uv) {
  vec3 col = mix(vec3(0.024, 0.038, 0.078), vec3(0.048, 0.068, 0.132), uv.y);

  // Map uv to data coordinates: x in [-5, 5], y in [-0.14*u_yMax, u_yMax]
  float xMin = -5.0;
  float xMax = 5.0;
  float yMin = -0.14 * u_yMax;
  float yMax = u_yMax;
  float x = mix(xMin, xMax, uv.x);
  float y = mix(yMin, yMax, uv.y);

  float pxX = (xMax - xMin) / max(u_resolution.x, 1.0);
  float pxY = (yMax - yMin) / max(u_resolution.y, 1.0);

  // Subtle vertical integer grid lines & horizontal density grid lines
  float gX = abs(fract(x - 0.5) - 0.5);
  col += vec3(0.10, 0.16, 0.28) * (1.0 - smoothstep(0.0, pxX * 1.4, gX)) * 0.5;
  float gY = abs(fract(y * 5.0 - 0.5) - 0.5) / 5.0;
  col += vec3(0.09, 0.14, 0.25) * (1.0 - smoothstep(0.0, pxY * 1.4, gY)) * 0.45;

  // Baseline y = 0
  float baseLine = 1.0 - smoothstep(0.0, pxY * 2.2, abs(y));
  col = mix(col, vec3(0.36, 0.48, 0.68), baseLine * 0.85);

  // Mean vertical dashed guide at x = u_mu
  float dMu = abs(x - u_mu);
  float muDash = smoothstep(0.0, 0.45, sin(uv.y * 55.0));
  if (y > 0.0) {
    col += vec3(0.65, 0.78, 0.96) * (1.0 - smoothstep(0.0, pxX * 1.6, dMu)) * muDash * 0.45;
  }

  // Empirical CLT Sample Histogram Bars (24 bins across [-5, 5])
  if (u_hasSamples > 0.5 && y >= 0.0) {
    float binPos = (x - xMin) / (xMax - xMin) * 24.0;
    int bIdx = clamp(int(floor(binPos)), 0, 23);
    float bLocal = fract(binPos);
    float h = getBinHeight(bIdx);

    if (y <= h && bLocal > 0.07 && bLocal < 0.93) {
      float fillGrad = 0.28 + 0.25 * smoothstep(0.0, max(h, 0.01), y);
      col = mix(col, vec3(0.98, 0.68, 0.22), fillGrad);

      float dTop = abs(y - h) / pxY;
      float dSide = min(bLocal - 0.07, 0.93 - bLocal) * (u_resolution.x / 24.0);
      float edge = 1.0 - smoothstep(0.0, 1.8, min(dTop, dSide));
      col += vec3(1.0, 0.84, 0.36) * edge * 0.55;
    }
  }

  // Normal PDF & Shaded Probability Region [lo, hi]
  float lo = min(u_z1, u_z2);
  float hi = max(u_z1, u_z2);
  float pdf = normalPdf(x, u_mu, u_sigma);
  float dPdf = normalPdfDeriv(x, u_mu, u_sigma);

  if (y >= 0.0 && y <= pdf) {
    if (x >= lo && x <= hi) {
      float tGlow = smoothstep(0.0, max(pdf, 1e-4), y);
      vec3 shade = mix(vec3(0.08, 0.48, 0.64), vec3(0.16, 0.90, 0.72), tGlow);
      col = mix(col, shade, 0.48);
    } else {
      col += vec3(0.10, 0.26, 0.44) * 0.16;
    }
  }

  // Smooth glowing Normal PDF Curve (pixel-normalized gradient)
  float dyPx = (y - pdf) / pxY;
  float slopePx = dPdf * (pxX / pxY);
  float distPx = abs(dyPx) / sqrt(1.0 + slopePx * slopePx);
  col += vec3(0.22, 0.88, 1.0) * (exp(-distPx / 8.0) * 0.55 + (1.0 - smoothstep(0.0, 2.6, distPx)));

  // Draggable vertical interval bounds z1 & z2
  float pdfLo = normalPdf(lo, u_mu, u_sigma);
  float pdfHi = normalPdf(hi, u_mu, u_sigma);
  if (y >= 0.0 && y <= pdfLo) {
    col += vec3(0.26, 0.96, 0.72) * (1.0 - smoothstep(0.0, pxX * 2.4, abs(x - lo))) * 0.9;
  }
  if (y >= 0.0 && y <= pdfHi) {
    col += vec3(0.26, 0.96, 0.72) * (1.0 - smoothstep(0.0, pxX * 2.4, abs(x - hi))) * 0.9;
  }

  // Handle knobs on baseline for z1, z2, and peak knob for mu
  vec2 res = u_resolution;
  vec2 pxPos = uv * res;
  vec2 pLo = vec2((lo - xMin) / (xMax - xMin), (0.0 - yMin) / (yMax - yMin)) * res;
  vec2 pHi = vec2((hi - xMin) / (xMax - xMin), (0.0 - yMin) / (yMax - yMin)) * res;
  vec2 pMu = vec2((u_mu - xMin) / (xMax - xMin), (normalPdf(u_mu, u_mu, u_sigma) - yMin) / (yMax - yMin)) * res;

  float dKnobLo = length(pxPos - pLo);
  col += vec3(0.22, 0.96, 0.72) * exp(-dKnobLo / 14.0) * 0.8;
  col = mix(col, vec3(0.96, 1.0, 0.98), 1.0 - smoothstep(6.0, 8.5, dKnobLo));

  float dKnobHi = length(pxPos - pHi);
  col += vec3(0.22, 0.96, 0.72) * exp(-dKnobHi / 14.0) * 0.8;
  col = mix(col, vec3(0.96, 1.0, 0.98), 1.0 - smoothstep(6.0, 8.5, dKnobHi));

  float dKnobMu = length(pxPos - pMu);
  col += vec3(0.24, 0.88, 1.0) * exp(-dKnobMu / 14.0) * 0.8;
  col = mix(col, vec3(1.0, 0.98, 0.90), 1.0 - smoothstep(5.5, 8.0, dKnobMu));

  return col;
}

// Mode 1: Visual Bayes' Theorem Area Partition
vec3 renderBayesArea(vec2 uv) {
  vec3 col = mix(vec3(0.024, 0.036, 0.075), vec3(0.045, 0.062, 0.118), uv.y);
  vec2 res = u_resolution;
  vec2 pxPos = uv * res;

  // Main Unit-Square Probability Field
  vec2 sqMin = vec2(0.10, 0.24);
  vec2 sqMax = vec2(0.90, 0.85);
  vec2 sqSize = sqMax - sqMin;

  if (uv.x >= sqMin.x && uv.x <= sqMax.x && uv.y >= sqMin.y && uv.y <= sqMax.y) {
    vec2 q = (uv - sqMin) / sqSize; // (u, v) in [0, 1]^2
    bool isH = q.x < u_prior;
    bool isPos = isH ? (q.y < u_sens) : (q.y < u_fpr);

    vec3 regionCol;
    if (isH && isPos) {
      // True Positive: vivid glowing emerald
      regionCol = mix(vec3(0.06, 0.54, 0.42), vec3(0.14, 0.84, 0.60), 0.35 + 0.65 * q.y);
    } else if (isH && !isPos) {
      // False Negative: muted slate teal
      regionCol = vec3(0.07, 0.16, 0.24);
    } else if (!isH && isPos) {
      // False Positive: vivid glowing rose
      regionCol = mix(vec3(0.62, 0.14, 0.28), vec3(0.95, 0.30, 0.48), 0.35 + 0.65 * q.y);
    } else {
      // True Negative: calm dark slate
      regionCol = vec3(0.055, 0.082, 0.145);
    }

    col = regionCol;

    // 20x20 population dot lattice inside unit square so counts feel tangible
    vec2 cell = fract(q * 20.0) - 0.5;
    float dDot = length(cell);
    float dotMask = 1.0 - smoothstep(0.16, 0.26, dDot);
    vec3 dotTint = isPos ? vec3(1.0, 0.98, 0.94) : vec3(0.42, 0.54, 0.72);
    col = mix(col, dotTint, dotMask * (isPos ? 0.32 : 0.18));

    // Crisp internal partition lines
    float dPriorPx = abs((q.x - u_prior) * sqSize.x * res.x);
    col = mix(col, vec3(0.95, 0.98, 1.0), (1.0 - smoothstep(0.0, 2.6, dPriorPx)) * 0.95);

    if (isH) {
      float dSensPx = abs((q.y - u_sens) * sqSize.y * res.y);
      col = mix(col, vec3(0.32, 1.0, 0.76), (1.0 - smoothstep(0.0, 2.4, dSensPx)) * 0.95);
    } else {
      float dFprPx = abs((q.y - u_fpr) * sqSize.y * res.y);
      col = mix(col, vec3(1.0, 0.48, 0.62), (1.0 - smoothstep(0.0, 2.4, dFprPx)) * 0.95);
    }
  }

  // Outer frame border around unit square
  vec2 frameMinPx = sqMin * res;
  vec2 frameMaxPx = sqMax * res;
  vec2 frameCenter = 0.5 * (frameMinPx + frameMaxPx);
  vec2 frameHalf = 0.5 * (frameMaxPx - frameMinPx);
  vec2 dBox = abs(pxPos - frameCenter) - frameHalf;
  float boxDist = abs(length(max(dBox, 0.0)) + min(max(dBox.x, dBox.y), 0.0));
  col += vec3(0.45, 0.58, 0.78) * (1.0 - smoothstep(0.0, 2.0, boxDist)) * 0.85;

  // Draggable handles on the 3 partition lines
  vec2 hPrior = (sqMin + vec2(u_prior, 0.5) * sqSize) * res;
  vec2 hSens = (sqMin + vec2(u_prior * 0.5, u_sens) * sqSize) * res;
  vec2 hFpr = (sqMin + vec2(u_prior + (1.0 - u_prior) * 0.5, u_fpr) * sqSize) * res;

  float dHP = length(pxPos - hPrior);
  col += vec3(0.45, 0.85, 1.0) * exp(-dHP / 14.0) * 0.75;
  col = mix(col, vec3(1.0), 1.0 - smoothstep(6.0, 8.5, dHP));

  float dHS = length(pxPos - hSens);
  col += vec3(0.24, 0.98, 0.72) * exp(-dHS / 12.0) * 0.75;
  col = mix(col, vec3(0.95, 1.0, 0.96), 1.0 - smoothstep(5.0, 7.5, dHS));

  float dHF = length(pxPos - hFpr);
  col += vec3(1.0, 0.42, 0.58) * exp(-dHF / 12.0) * 0.75;
  col = mix(col, vec3(1.0, 0.94, 0.96), 1.0 - smoothstep(5.0, 7.5, dHF));

  // Bottom Posterior Proportion Bar: TP / (TP + FP) vs FP / (TP + FP)
  vec2 barMin = vec2(0.10, 0.08);
  vec2 barMax = vec2(0.90, 0.16);
  if (uv.x >= barMin.x && uv.x <= barMax.x && uv.y >= barMin.y && uv.y <= barMax.y) {
    float tp = u_prior * u_sens;
    float fp = (1.0 - u_prior) * u_fpr;
    float post = tp / max(tp + fp, 1e-6);
    float bx = (uv.x - barMin.x) / (barMax.x - barMin.x);

    vec3 barCol = bx < post
      ? vec3(0.14, 0.84, 0.58)
      : vec3(0.96, 0.32, 0.50);
    float sheen = 0.82 + 0.18 * smoothstep(barMin.y, barMax.y, uv.y);
    col = barCol * sheen;

    float dSplit = abs((bx - post) * (barMax.x - barMin.x) * res.x);
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0, 2.2, dSplit));
  }

  vec2 bMinPx = barMin * res;
  vec2 bMaxPx = barMax * res;
  vec2 bCenter = 0.5 * (bMinPx + bMaxPx);
  vec2 bHalf = 0.5 * (bMaxPx - bMinPx);
  vec2 dBar = abs(pxPos - bCenter) - bHalf;
  float barBorder = abs(length(max(dBar, 0.0)) + min(max(dBar.x, dBar.y), 0.0));
  col += vec3(0.45, 0.58, 0.78) * (1.0 - smoothstep(0.0, 1.8, barBorder)) * 0.8;

  return col;
}

void main() {
  vec3 col = u_mode < 0.5 ? renderBellCurve(v_uv) : renderBayesArea(v_uv);
  col = 1.0 - exp(-col * 1.18);
  fragColor = vec4(col, 1.0);
}
`;

// Abramowitz & Stegun 7.1.26 error function approximation (accuracy ~1.5e-7)
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1.0 / (1.0 + 0.3275911 * ax);
  const y =
    1.0 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number, mu: number, sigma: number): number {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
}

// Central Limit Theorem sample: average of 6 independent Uniform(0,1) variables
// Var(sum of 6 U(0,1)) = 6 * (1/12) = 0.5 -> std = sqrt(0.5)
function sampleCltNormal(mu: number, sigma: number): number {
  let uSum = 0;
  for (let i = 0; i < 6; i++) {
    uSum += Math.random();
  }
  const z = (uSum - 3.0) / Math.SQRT1_2;
  return mu + z * sigma;
}

export const ProbabilityLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const [mode, setMode] = useState<ProbMode>(0);

  // Bell curve & CLT state
  const [mu, setMu] = useState<number>(0.0);
  const [sigma, setSigma] = useState<number>(1.0);
  const [z1, setZ1] = useState<number>(-1.0);
  const [z2, setZ2] = useState<number>(1.0);
  const [binCounts, setBinCounts] = useState<number[]>(() => new Array<number>(BIN_COUNT).fill(0));
  const [sampleTotal, setSampleTotal] = useState<number>(0);
  const [sampleVersion, setSampleVersion] = useState<number>(0);
  const [samplesInInterval, setSamplesInInterval] = useState<number>(0);
  const rawSamplesRef = useRef<number[]>([]);

  // Bayes state
  const [prior, setPrior] = useState<number>(0.05); // 5% prior
  const [sens, setSens] = useState<number>(0.95);   // 95% sensitivity P(E|H)
  const [fpr, setFpr] = useState<number>(0.05);     // 5% false positive rate P(E|~H)

  const dragTargetRef = useRef<'none' | 'z1' | 'z2' | 'mu' | 'prior' | 'sens' | 'fpr'>('none');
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
      setMode(preset.mode >= 0.5 ? 1 : 0);
    }
    if (typeof preset.mu === 'number') setMu(preset.mu);
    if (typeof preset.sigma === 'number') setSigma(preset.sigma);
    if (typeof preset.z1 === 'number') setZ1(preset.z1);
    if (typeof preset.z2 === 'number') setZ2(preset.z2);
    if (typeof preset.prior === 'number') setPrior(preset.prior);
    if (typeof preset.sens === 'number') setSens(preset.sens);
    if (typeof preset.fpr === 'number') setFpr(preset.fpr);
  }, [preset, skillId]);

  // Recompute empirical count inside [z1, z2] whenever interval or samples change
  useEffect(() => {
    const lo = Math.min(z1, z2);
    const hi = Math.max(z1, z2);
    let inside = 0;
    const arr = rawSamplesRef.current;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] >= lo && arr[i] <= hi) inside++;
    }
    setSamplesInInterval(inside);
  }, [z1, z2, sampleVersion]);

  const dropSamples = useCallback(
    (count: number) => {
      const arr = rawSamplesRef.current;
      for (let i = 0; i < count; i++) {
        arr.push(sampleCltNormal(mu, sigma));
      }
      if (arr.length > MAX_SAMPLES) {
        arr.splice(0, arr.length - MAX_SAMPLES);
      }
      const nextBins = new Array<number>(BIN_COUNT).fill(0);
      for (let i = 0; i < arr.length; i++) {
        const idx = Math.floor((arr[i] - X_MIN) / BIN_WIDTH);
        if (idx >= 0 && idx < BIN_COUNT) {
          nextBins[idx] += 1;
        }
      }
      setBinCounts(nextBins);
      setSampleTotal(arr.length);
      setSampleVersion((v) => v + 1);
      fireMilestone(0);
    },
    [mu, sigma, fireMilestone]
  );

  const resetSamples = useCallback(() => {
    rawSamplesRef.current = [];
    setBinCounts(new Array<number>(BIN_COUNT).fill(0));
    setSampleTotal(0);
    setSampleVersion((v) => v + 1);
    setSamplesInInterval(0);
  }, []);

  const handlePointerDown = useCallback(
    (nx: number, ny: number) => {
      if (mode === 0) {
        const wx = X_MIN + nx * (X_MAX - X_MIN);
        const d1 = Math.abs(wx - z1);
        const d2 = Math.abs(wx - z2);
        const dMu = Math.abs(wx - mu);
        if (ny > 0.55 && dMu < 0.75) {
          dragTargetRef.current = 'mu';
        } else {
          dragTargetRef.current = d1 <= d2 ? 'z1' : 'z2';
        }
      } else {
        // Bayes unit square [0.10..0.90] x [0.24..0.85]
        const qx = (nx - 0.1) / 0.8;
        const qy = (ny - 0.24) / 0.61;
        if (qx >= -0.05 && qx <= 1.05 && qy >= -0.05 && qy <= 1.05) {
          const dPrior = Math.abs(qx - prior);
          const dHoriz = qx < prior ? Math.abs(qy - sens) : Math.abs(qy - fpr);
          if (dPrior < 0.09 || dPrior < dHoriz) {
            dragTargetRef.current = 'prior';
          } else {
            dragTargetRef.current = qx < prior ? 'sens' : 'fpr';
          }
          fireMilestone(1);
        }
      }
    },
    [mode, z1, z2, mu, prior, sens, fpr, fireMilestone]
  );

  const handlePointerMove = useCallback(
    (nx: number, ny: number, isDown: boolean) => {
      if (!isDown || dragTargetRef.current === 'none') return;
      if (mode === 0) {
        const wx = Math.max(-4.8, Math.min(4.8, X_MIN + nx * (X_MAX - X_MIN)));
        const snapped = Math.round(wx * 20) / 20;
        if (dragTargetRef.current === 'z1') {
          setZ1(snapped);
        } else if (dragTargetRef.current === 'z2') {
          setZ2(snapped);
        } else if (dragTargetRef.current === 'mu') {
          setMu(Math.max(-2.5, Math.min(2.5, snapped)));
          if (rawSamplesRef.current.length > 0) {
            resetSamples();
          }
        }
      } else {
        const qx = Math.max(0.01, Math.min(0.85, (nx - 0.1) / 0.8));
        const qy = Math.max(0.01, Math.min(0.99, (ny - 0.24) / 0.61));
        if (dragTargetRef.current === 'prior') {
          setPrior(Math.round(qx * 200) / 200);
        } else if (dragTargetRef.current === 'sens') {
          setSens(Math.max(0.1, Math.min(0.999, Math.round(qy * 200) / 200)));
        } else if (dragTargetRef.current === 'fpr') {
          setFpr(Math.max(0.005, Math.min(0.6, Math.round(qy * 200) / 200)));
        }
      }
    },
    [mode, resetSamples]
  );

  const handlePointerUp = useCallback(() => {
    dragTargetRef.current = 'none';
  }, []);

  const yMax = useMemo(() => {
    const peak = 1 / (sigma * Math.sqrt(2 * Math.PI));
    return Math.max(0.55, peak * 1.24);
  }, [sigma]);

  // Pack 24 normalized histogram density values into 6 vec4 uniforms
  const packedHist = useMemo(() => {
    const dens = binCounts.map((c) => (sampleTotal > 0 ? c / (sampleTotal * BIN_WIDTH) : 0));
    const pack = (start: number): [number, number, number, number] => [
      dens[start] ?? 0,
      dens[start + 1] ?? 0,
      dens[start + 2] ?? 0,
      dens[start + 3] ?? 0,
    ];
    return {
      u_h0: pack(0),
      u_h1: pack(4),
      u_h2: pack(8),
      u_h3: pack(12),
      u_h4: pack(16),
      u_h5: pack(20),
    };
  }, [binCounts, sampleTotal]);

  const uniforms = useMemo<Record<string, UniformValue>>(
    () => ({
      u_mode: mode,
      u_mu: mu,
      u_sigma: sigma,
      u_z1: z1,
      u_z2: z2,
      u_yMax: yMax,
      u_hasSamples: sampleTotal > 0 ? 1 : 0,
      ...packedHist,
      u_prior: prior,
      u_sens: sens,
      u_fpr: fpr,
    }),
    [mode, mu, sigma, z1, z2, yMax, sampleTotal, packedHist, prior, sens, fpr]
  );

  // Exact normal probability
  const lo = Math.min(z1, z2);
  const hi = Math.max(z1, z2);
  const exactProb = Math.max(0, normalCdf(hi, mu, sigma) - normalCdf(lo, mu, sigma));

  // Bayes calculations
  const tp = prior * sens;
  const fp = (1 - prior) * fpr;
  const posterior = tp / Math.max(tp + fp, 1e-9);

  return (
    <div>
      <ShaderCanvas
        fragmentShader={PROBABILITY_SHADER}
        uniforms={uniforms}
        ariaLabel="Interactive WebGL2 Bell Curve, Central Limit Theorem, and Visual Bayes Theorem Laboratory"
        onPointerDownNormalized={handlePointerDown}
        onPointerMoveNormalized={handlePointerMove}
        onPointerUp={handlePointerUp}
        overlay={
          <div className="shader-hud">
            {mode === 0 ? (
              <>
                <div className="shader-pill">
                  <span>
                    μ={mu.toFixed(2)}, σ={sigma.toFixed(2)}
                  </span>
                  <span style={{ color: '#34d399' }}>
                    P({lo.toFixed(1)} ≤ X ≤ {hi.toFixed(1)}) = {(exactProb * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="shader-pill">
                  {sampleTotal > 0 ? (
                    <span style={{ color: '#fbbf24' }}>
                      N={sampleTotal} · Emp: {((samplesInInterval / sampleTotal) * 100).toFixed(1)}%
                    </span>
                  ) : (
                    <span>Drag handles or drop samples</span>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="shader-pill">
                  <span>P(H)={(prior * 100).toFixed(1)}%</span>
                  <span style={{ color: '#34d399' }}>TP={(tp * 100).toFixed(2)}%</span>
                  <span style={{ color: '#fb7185' }}>FP={(fp * 100).toFixed(2)}%</span>
                </div>
                <div className="shader-pill">
                  <span style={{ color: '#34d399', fontWeight: 700 }}>
                    Posterior P(H|E) = {(posterior * 100).toFixed(1)}%
                  </span>
                </div>
              </>
            )}
          </div>
        }
      />

      {/* Mode Selector */}
      <div className="preset-strip" role="tablist" aria-label="Probability lab modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Bell Curve &amp; Central Limit Theorem
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => {
            setMode(1);
            fireMilestone(1);
          }}
        >
          Visual Bayes&apos; Theorem Area
        </button>
      </div>

      {/* Mode 0 Actions & Interval Presets */}
      {mode === 0 && (
        <div className="preset-strip">
          <button
            type="button"
            className="preset-chip active"
            onClick={() => dropSamples(100)}
          >
            + Drop 100 Samples
          </button>
          <button
            type="button"
            className="preset-chip active"
            onClick={() => dropSamples(500)}
          >
            + Drop 500 Samples
          </button>
          {sampleTotal > 0 && (
            <button type="button" className="preset-chip" onClick={resetSamples}>
              Clear ({sampleTotal})
            </button>
          )}
          <button
            type="button"
            className="preset-chip"
            onClick={() => {
              setZ1(Number((mu - sigma).toFixed(2)));
              setZ2(Number((mu + sigma).toFixed(2)));
            }}
          >
            ±1σ (68.3%)
          </button>
          <button
            type="button"
            className="preset-chip"
            onClick={() => {
              setZ1(Number((mu - 2 * sigma).toFixed(2)));
              setZ2(Number((mu + 2 * sigma).toFixed(2)));
            }}
          >
            ±2σ (95.4%)
          </button>
          <button
            type="button"
            className="preset-chip"
            onClick={() => {
              setZ1(Number((mu + 1.65 * sigma).toFixed(2)));
              setZ2(4.8);
            }}
          >
            Right Tail
          </button>
        </div>
      )}

      {/* Mode 1 Scenario Presets */}
      {mode === 1 && (
        <div className="preset-strip">
          <button
            type="button"
            className={`preset-chip ${Math.abs(prior - 0.01) < 0.005 ? 'active' : ''}`}
            onClick={() => {
              setPrior(0.01);
              setSens(0.95);
              setFpr(0.05);
            }}
          >
            Rare Disease (1% prior, 5% FPR)
          </button>
          <button
            type="button"
            className={`preset-chip ${Math.abs(prior - 0.05) < 0.005 ? 'active' : ''}`}
            onClick={() => {
              setPrior(0.05);
              setSens(0.95);
              setFpr(0.05);
            }}
          >
            5% Prior, 5% FPR
          </button>
          <button
            type="button"
            className={`preset-chip ${Math.abs(prior - 0.3) < 0.02 ? 'active' : ''}`}
            onClick={() => {
              setPrior(0.3);
              setSens(0.9);
              setFpr(0.1);
            }}
          >
            Common (30% prior)
          </button>
          <button
            type="button"
            className={`preset-chip ${Math.abs(prior - 0.2) < 0.02 && fpr <= 0.015 ? 'active' : ''}`}
            onClick={() => {
              setPrior(0.2);
              setSens(0.96);
              setFpr(0.01);
            }}
          >
            Spam Filter (1% FPR)
          </button>
        </div>
      )}

      {/* Sliders */}
      <div className="lab-controls">
        {mode === 0 ? (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Mean μ</span>
                <span className="slider-val">{mu.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-2.5}
                max={2.5}
                step={0.1}
                value={mu}
                onChange={(e) => {
                  setMu(Number(e.target.value));
                  resetSamples();
                }}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Std Dev σ</span>
                <span className="slider-val">{sigma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.45}
                max={2.2}
                step={0.05}
                value={sigma}
                onChange={(e) => {
                  setSigma(Number(e.target.value));
                  resetSamples();
                }}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Bound z₁</span>
                <span className="slider-val">{z1.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-4.5}
                max={4.5}
                step={0.05}
                value={z1}
                onChange={(e) => setZ1(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Bound z₂</span>
                <span className="slider-val">{z2.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-4.5}
                max={4.5}
                step={0.05}
                value={z2}
                onChange={(e) => setZ2(Number(e.target.value))}
              />
            </label>
          </>
        ) : (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Prior P(H)</span>
                <span className="slider-val">{(prior * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={0.005}
                max={0.8}
                step={0.005}
                value={prior}
                onChange={(e) => setPrior(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>True Positive P(E|H)</span>
                <span className="slider-val">{(sens * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={0.995}
                step={0.005}
                value={sens}
                onChange={(e) => setSens(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>False Positive P(E|¬H)</span>
                <span className="slider-val">{(fpr * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={0.005}
                max={0.4}
                step={0.005}
                value={fpr}
                onChange={(e) => setFpr(Number(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};
