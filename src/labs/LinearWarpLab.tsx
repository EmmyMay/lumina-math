import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShaderCanvas, type UniformValue } from '../components/ShaderCanvas';
import type { LabProps } from '../types/math';

interface Matrix2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

interface EigenInfo {
  kind: 'two-real' | 'repeated' | 'all-directions' | 'complex';
  v1: [number, number];
  v2: [number, number];
  has1: number;
  has2: number;
  l1: number;
  l2: number;
  label: string;
}

const WORLD_HALF_H = 3.2;

const LINEAR_WARP_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_pointer;

uniform vec4 u_mat;     // (a, b, c, d) -> i_hat = (a, c), j_hat = (b, d)
uniform vec4 u_eigen1;  // (vx, vy, active, lambda)
uniform vec4 u_eigen2;  // (vx, vy, active, lambda)
uniform float u_activeHandle; // 0 = none, 1 = i_hat, 2 = j_hat

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float drawArrow(vec2 p, vec2 start, vec2 end, float px) {
  vec2 dir = end - start;
  float len = length(dir);
  if (len < 1e-4) return 0.0;
  vec2 u = dir / len;
  vec2 n = vec2(-u.y, u.x);

  float headLen = min(0.24, len * 0.35);
  vec2 shaftEnd = end - u * headLen * 0.7;

  float dShaft = sdSegment(p, start, shaftEnd);
  float shaft = 1.0 - smoothstep(px * 1.4, px * 3.0, dShaft);

  // Triangle arrowhead via 2 side segments + fill check
  vec2 wing1 = end - u * headLen + n * (headLen * 0.45);
  vec2 wing2 = end - u * headLen - n * (headLen * 0.45);
  float dH1 = sdSegment(p, end, wing1);
  float dH2 = sdSegment(p, end, wing2);
  float dH3 = sdSegment(p, wing1, wing2);
  float headEdge = 1.0 - smoothstep(0.0, px * 2.2, min(min(dH1, dH2), dH3));

  // Signed half-plane fill for arrowhead
  vec2 q = p - end;
  float along = dot(q, -u);
  float across = abs(dot(q, n));
  float inHead = step(0.0, along) * step(along, headLen) *
                 (1.0 - smoothstep(0.45 * along - px, 0.45 * along + px, across));

  float glow = exp(-dShaft / (px * 9.0)) * 0.35;
  return clamp(max(max(shaft, headEdge), inHead) + glow, 0.0, 1.35);
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float halfH = 3.2;
  float halfW = halfH * aspect;
  vec2 p = vec2((v_uv.x * 2.0 - 1.0) * halfW, (v_uv.y * 2.0 - 1.0) * halfH);
  float px = (2.0 * halfH) / max(u_resolution.y, 1.0);

  // Deep studio midnight gradient
  vec3 col = mix(vec3(0.024, 0.036, 0.072), vec3(0.044, 0.062, 0.118), v_uv.y);

  // 1. Subtle Ghost Reference Grid (untransformed space)
  vec2 ghostSub = abs(fract(p * 2.0 - 0.5) - 0.5) / 2.0;
  float ghostSubLine = 1.0 - smoothstep(0.0, px * 1.2, min(ghostSub.x, ghostSub.y));
  col += vec3(0.08, 0.11, 0.18) * ghostSubLine * 0.32;

  vec2 ghostMajor = abs(fract(p - 0.5) - 0.5);
  float ghostMajorLine = 1.0 - smoothstep(0.0, px * 1.5, min(ghostMajor.x, ghostMajor.y));
  col += vec3(0.14, 0.19, 0.30) * ghostMajorLine * 0.48;

  // Ghost axes
  float ghostAxis = 1.0 - smoothstep(0.0, px * 1.8, min(abs(p.x), abs(p.y)));
  col += vec3(0.18, 0.24, 0.36) * ghostAxis * 0.55;

  // Matrix columns
  float a = u_mat.x;
  float b = u_mat.y;
  float c = u_mat.z;
  float d = u_mat.w;
  vec2 iHat = vec2(a, c);
  vec2 jHat = vec2(b, d);
  float det = a * d - b * c;
  float absDet = abs(det);

  // 2. Transformed Grid & Unit Square via Inverse-Matrix Pullback
  if (absDet > 0.018) {
    float invDet = 1.0 / det;
    // q = A^{-1} p
    vec2 q = vec2(
      (d * p.x - b * p.y) * invDet,
      (-c * p.x + a * p.y) * invDet
    );

    // Exact analytic gradients |grad(q.x)| and |grad(q.y)| for razor-sharp constant-width lines!
    float gradQx = length(vec2(d, -b)) / absDet;
    float gradQy = length(vec2(-c, a)) / absDet;

    // Transformed unit square [0, 1] x [0, 1]
    vec2 sqDist = max(vec2(-q.x, -q.y), vec2(q.x - 1.0, q.y - 1.0));
    float dSqX = sqDist.x / max(gradQx, 1e-4);
    float dSqY = sqDist.y / max(gradQy, 1e-4);
    float dSq = max(dSqX, dSqY);
    float inSq = 1.0 - smoothstep(-px * 1.2, px * 1.2, dSq);
    float sqEdge = 1.0 - smoothstep(0.0, px * 2.2, abs(dSq));

    vec3 sqCol = det > 0.0 ? vec3(0.14, 0.85, 0.58) : vec3(0.98, 0.32, 0.48);
    col = mix(col, col + sqCol * 0.28, inSq);
    col += sqCol * sqEdge * 0.55;

    // Transformed sub-grid (0.5 spacing)
    float subX = abs(fract(q.x * 2.0 - 0.5) - 0.5) / max(2.0 * gradQx, 1e-4);
    float subY = abs(fract(q.y * 2.0 - 0.5) - 0.5) / max(2.0 * gradQy, 1e-4);
    col += vec3(0.10, 0.32, 0.48) * (1.0 - smoothstep(0.0, px * 1.3, subX)) * 0.32;
    col += vec3(0.28, 0.22, 0.46) * (1.0 - smoothstep(0.0, px * 1.3, subY)) * 0.32;

    // Transformed major integer grid lines
    float majX = abs(fract(q.x - 0.5) - 0.5) / max(gradQx, 1e-4);
    float majY = abs(fract(q.y - 0.5) - 0.5) / max(gradQy, 1e-4);
    float lineX = 1.0 - smoothstep(0.0, px * 1.8, majX);
    float lineY = 1.0 - smoothstep(0.0, px * 1.8, majY);
    col += vec3(0.16, 0.62, 0.88) * lineX * 0.58;
    col += vec3(0.68, 0.48, 0.92) * lineY * 0.52;

    // Transformed axes (q.y = 0 is i-axis, q.x = 0 is j-axis)
    float tAxisI = 1.0 - smoothstep(0.0, px * 2.4, abs(q.y) / max(gradQy, 1e-4));
    float tAxisJ = 1.0 - smoothstep(0.0, px * 2.4, abs(q.x) / max(gradQx, 1e-4));
    col += vec3(0.22, 0.80, 0.98) * tAxisI * 0.55;
    col += vec3(0.98, 0.72, 0.25) * tAxisJ * 0.55;
  } else {
    // Singular collapse (det ~= 0): 2D space collapses to a bright glowing 1D line (or origin)!
    vec2 spanDir = length(iHat) >= length(jHat) ? iHat : jHat;
    float sLen = length(spanDir);
    if (sLen > 0.02) {
      vec2 uSpan = spanDir / sLen;
      float dLine = abs(p.x * uSpan.y - p.y * uSpan.x);
      float pulse = 0.82 + 0.18 * sin(u_time * 4.0);
      col += vec3(1.0, 0.52, 0.36) * (exp(-dLine / (px * 16.0)) * 0.65 + (1.0 - smoothstep(0.0, px * 3.2, dLine))) * pulse;

      // Collapsed unit square image segment
      float dColSeg = min(sdSegment(p, vec2(0.0), iHat + jHat), min(sdSegment(p, vec2(0.0), iHat), sdSegment(p, vec2(0.0), jHat)));
      col += vec3(1.0, 0.86, 0.45) * (1.0 - smoothstep(0.0, px * 4.5, dColSeg)) * 0.85;
    } else {
      float d0 = length(p);
      col += vec3(1.0, 0.45, 0.45) * exp(-d0 / (px * 22.0));
    }
  }

  // 3. Invariant Eigen-lines (glowing dashed violet/magenta lines through origin)
  if (u_eigen1.z > 0.5) {
    vec2 v1 = normalize(u_eigen1.xy);
    float dE1 = abs(p.x * v1.y - p.y * v1.x);
    float proj1 = dot(p, v1);
    float dash1 = smoothstep(0.05, 0.45, sin(proj1 * 12.0 - u_time * 1.8));
    float mask1 = (1.0 - smoothstep(0.0, px * 2.2, dE1)) * (0.35 + 0.65 * dash1) + exp(-dE1 / (px * 9.0)) * 0.22;
    col += vec3(0.84, 0.46, 1.0) * mask1;
  }
  if (u_eigen2.z > 0.5) {
    vec2 v2 = normalize(u_eigen2.xy);
    float dE2 = abs(p.x * v2.y - p.y * v2.x);
    float proj2 = dot(p, v2);
    float dash2 = smoothstep(0.05, 0.45, sin(proj2 * 12.0 + u_time * 1.8));
    float mask2 = (1.0 - smoothstep(0.0, px * 2.2, dE2)) * (0.35 + 0.65 * dash2) + exp(-dE2 / (px * 9.0)) * 0.22;
    col += vec3(0.98, 0.48, 0.84) * mask2;
  }

  // 4. Basis Vectors: i_hat (cyan) & j_hat (amber)
  float iArrow = drawArrow(p, vec2(0.0), iHat, px);
  col += vec3(0.18, 0.84, 1.0) * iArrow;

  float jArrow = drawArrow(p, vec2(0.0), jHat, px);
  col += vec3(1.0, 0.74, 0.22) * jArrow;

  // Draggable Tip Handles
  float di = length(p - iHat);
  float iHalo = (u_activeHandle > 0.5 && u_activeHandle < 1.5) ? 1.0 : 0.45;
  col += vec3(0.22, 0.88, 1.0) * (1.0 - smoothstep(0.09, 0.135, abs(di - 0.04))) * iHalo;
  col = mix(col, vec3(0.92, 0.99, 1.0), 1.0 - smoothstep(0.055, 0.078, di));

  float dj = length(p - jHat);
  float jHalo = (u_activeHandle > 1.5) ? 1.0 : 0.45;
  col += vec3(1.0, 0.78, 0.25) * (1.0 - smoothstep(0.09, 0.135, abs(dj - 0.04))) * jHalo;
  col = mix(col, vec3(1.0, 0.97, 0.88), 1.0 - smoothstep(0.055, 0.078, dj));

  // Origin dot
  float dOrg = length(p);
  col = mix(col, vec3(0.95, 0.97, 1.0), 1.0 - smoothstep(0.045, 0.068, dOrg));

  col = 1.0 - exp(-col * 1.18);
  fragColor = vec4(col, 1.0);
}
`;

function computeEigen(m: Matrix2): EigenInfo {
  const { a, b, c, d } = m;
  const eps = 1e-4;

  // Scalar multiple of identity: every direction is an eigenvector
  if (Math.abs(b) < eps && Math.abs(c) < eps && Math.abs(a - d) < eps) {
    return {
      kind: 'all-directions',
      v1: [1, 0],
      v2: [0, 1],
      has1: 0,
      has2: 0,
      l1: a,
      l2: a,
      label: `All dirs (λ = ${a.toFixed(2)})`,
    };
  }

  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;

  if (disc < -1e-4) {
    const re = tr / 2;
    const im = Math.sqrt(-disc) / 2;
    return {
      kind: 'complex',
      v1: [1, 0],
      v2: [0, 1],
      has1: 0,
      has2: 0,
      l1: re,
      l2: im,
      label: `Complex (${re.toFixed(1)} ± ${im.toFixed(1)}i)`,
    };
  }

  const findUnitVec = (lambda: number): [number, number] => {
    // Solve (A - λI)v = 0
    const r1x = a - lambda;
    const r1y = b;
    const r2x = c;
    const r2y = d - lambda;
    const n1 = Math.hypot(r1x, r1y);
    const n2 = Math.hypot(r2x, r2y);
    if (n1 >= n2 && n1 > 1e-6) {
      return [-r1y / n1, r1x / n1];
    }
    if (n2 > 1e-6) {
      return [-r2y / n2, r2x / n2];
    }
    return [1, 0];
  };

  if (disc <= 1e-4) {
    const lam = tr / 2;
    const v1 = findUnitVec(lam);
    return {
      kind: 'repeated',
      v1,
      v2: v1,
      has1: 1,
      has2: 0,
      l1: lam,
      l2: lam,
      label: `λ = ${lam.toFixed(2)} (repeated)`,
    };
  }

  const sqrtD = Math.sqrt(disc);
  const l1 = (tr + sqrtD) / 2;
  const l2 = (tr - sqrtD) / 2;
  const v1 = findUnitVec(l1);
  const v2 = findUnitVec(l2);
  return {
    kind: 'two-real',
    v1,
    v2,
    has1: 1,
    has2: 1,
    l1,
    l2,
    label: `λ₁=${l1.toFixed(2)}, λ₂=${l2.toFixed(2)}`,
  };
}

const MATRIX_PRESETS: Array<{ label: string; mat: Matrix2 }> = [
  { label: 'Identity', mat: { a: 1, b: 0, c: 0, d: 1 } },
  { label: '90° Rotation', mat: { a: 0, b: -1, c: 1, d: 0 } },
  { label: 'Horizontal Shear', mat: { a: 1, b: 1, c: 0, d: 1 } },
  { label: 'Collapse (det=0)', mat: { a: 1.5, b: 1.5, c: 1, d: 1 } },
  { label: 'Mirror Reflection', mat: { a: -1, b: 0, c: 0, d: 1 } },
  { label: 'Stretch', mat: { a: 1.8, b: 0, c: 0, d: 0.6 } },
];

export const LinearWarpLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const [mat, setMat] = useState<Matrix2>({ a: 1.2, b: 0.6, c: 0.2, d: 1.0 });
  const [activeHandle, setActiveHandle] = useState<0 | 1 | 2>(0);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const matRef = useRef<Matrix2>(mat);
  matRef.current = mat;
  const cachedAspectRef = useRef<number>(1.6);
  const dragHandleRef = useRef<0 | 1 | 2>(0);
  const animRafRef = useRef<number>(0);
  const milestonesFiredRef = useRef<Set<number>>(new Set());

  const fireMilestone = useCallback(
    (idx: number) => {
      if (!onMilestone || milestonesFiredRef.current.has(idx)) return;
      milestonesFiredRef.current.add(idx);
      onMilestone(idx);
    },
    [onMilestone]
  );

  // Sync external skill preset
  useEffect(() => {
    if (!preset) return;
    setMat((prev) => ({
      a: typeof preset.a === 'number' ? preset.a : prev.a,
      b: typeof preset.b === 'number' ? preset.b : prev.b,
      c: typeof preset.c === 'number' ? preset.c : prev.c,
      d: typeof preset.d === 'number' ? preset.d : prev.d,
    }));
  }, [preset, skillId]);

  useEffect(() => {
    return () => cancelAnimationFrame(animRafRef.current);
  }, []);

  const animateToMatrix = useCallback((target: Matrix2) => {
    cancelAnimationFrame(animRafRef.current);
    const startTime = performance.now();
    const duration = 360;
    const startMat: Matrix2 = { ...matRef.current };

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);
      setMat({
        a: startMat.a + (target.a - startMat.a) * ease,
        b: startMat.b + (target.b - startMat.b) * ease,
        c: startMat.c + (target.c - startMat.c) * ease,
        d: startMat.d + (target.d - startMat.d) * ease,
      });
      if (t < 1) {
        animRafRef.current = requestAnimationFrame(step);
      } else {
        setMat(target);
      }
    };
    animRafRef.current = requestAnimationFrame(step);
  }, []);

  const toWorld = (nx: number, ny: number): [number, number] => {
    const halfW = WORLD_HALF_H * cachedAspectRef.current;
    return [(nx * 2 - 1) * halfW, (ny * 2 - 1) * WORLD_HALF_H];
  };

  const clampSnap = (v: number) => {
    const clamped = Math.max(-2.8, Math.min(2.8, v));
    return Math.round(clamped * 20) / 20;
  };

  const handlePointerDown = useCallback(
    (nx: number, ny: number) => {
      cancelAnimationFrame(animRafRef.current);
      const el = stageWrapRef.current?.querySelector('canvas') ?? stageWrapRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          cachedAspectRef.current = rect.width / Math.max(1, rect.height);
        }
      }
      const [wx, wy] = toWorld(nx, ny);
      const curr = matRef.current;
      const di = Math.hypot(wx - curr.a, wy - curr.c);
      const dj = Math.hypot(wx - curr.b, wy - curr.d);
      const chosen: 1 | 2 = di <= dj ? 1 : 2;
      dragHandleRef.current = chosen;
      setActiveHandle(chosen);
      fireMilestone(0);
    },
    [fireMilestone]
  );

  const handlePointerMove = useCallback(
    (nx: number, ny: number, isDown: boolean) => {
      if (!isDown || dragHandleRef.current === 0) return;
      const [wx, wy] = toWorld(nx, ny);
      const sx = clampSnap(wx);
      const sy = clampSnap(wy);
      setMat((prev) => {
        const next =
          dragHandleRef.current === 1
            ? { ...prev, a: sx, c: sy }
            : { ...prev, b: sx, d: sy };
        const nextDet = next.a * next.d - next.b * next.c;
        if (nextDet < -0.1) fireMilestone(1);
        if (Math.abs(nextDet) < 0.08) fireMilestone(2);
        return next;
      });
    },
    [fireMilestone]
  );

  const handlePointerUp = useCallback(() => {
    dragHandleRef.current = 0;
    setActiveHandle(0);
  }, []);

  const det = mat.a * mat.d - mat.b * mat.c;
  const eigen = useMemo(() => computeEigen(mat), [mat]);

  const uniforms = useMemo<Record<string, UniformValue>>(
    () => ({
      u_mat: [mat.a, mat.b, mat.c, mat.d],
      u_eigen1: [eigen.v1[0], eigen.v1[1], eigen.has1, eigen.l1],
      u_eigen2: [eigen.v2[0], eigen.v2[1], eigen.has2, eigen.l2],
      u_activeHandle: activeHandle,
    }),
    [mat, eigen, activeHandle]
  );

  const detColor = Math.abs(det) < 0.02 ? '#fbbf24' : det > 0 ? '#34d399' : '#fb7185';
  const detStatus =
    Math.abs(det) < 0.02 ? 'Collapsed!' : det > 0 ? `Area ×${det.toFixed(2)}` : `Flipped ×${Math.abs(det).toFixed(2)}`;

  const isPresetActive = (p: Matrix2) =>
    Math.abs(mat.a - p.a) < 0.03 &&
    Math.abs(mat.b - p.b) < 0.03 &&
    Math.abs(mat.c - p.c) < 0.03 &&
    Math.abs(mat.d - p.d) < 0.03;

  return (
    <div>
      <div ref={stageWrapRef}>
        <ShaderCanvas
          fragmentShader={LINEAR_WARP_SHADER}
          uniforms={uniforms}
          ariaLabel="Interactive WebGL2 2x2 Matrix Space-Warp and Eigenvector Laboratory"
          onPointerDownNormalized={handlePointerDown}
          onPointerMoveNormalized={handlePointerMove}
          onPointerUp={handlePointerUp}
          overlay={
            <div className="shader-hud">
              <div className="shader-pill">
                <span>
                  A = [[<strong style={{ color: '#38bdf8' }}>{mat.a.toFixed(2)}</strong>,{' '}
                  <strong style={{ color: '#fbbf24' }}>{mat.b.toFixed(2)}</strong>], [
                  <strong style={{ color: '#38bdf8' }}>{mat.c.toFixed(2)}</strong>,{' '}
                  <strong style={{ color: '#fbbf24' }}>{mat.d.toFixed(2)}</strong>]]
                </span>
              </div>
              <div className="shader-pill">
                <span style={{ color: detColor }}>
                  det(A) = {det.toFixed(2)} ({detStatus})
                </span>
                <span style={{ color: '#c084fc' }}>{eigen.label}</span>
              </div>
            </div>
          }
        />
      </div>

      {/* One-Click Presets */}
      <div className="preset-strip" aria-label="Matrix transformation presets">
        {MATRIX_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`preset-chip ${isPresetActive(p.mat) ? 'active' : ''}`}
            onClick={() => {
              animateToMatrix(p.mat);
              const pd = p.mat.a * p.mat.d - p.mat.b * p.mat.c;
              if (pd < -0.1) fireMilestone(1);
              if (Math.abs(pd) < 0.05) fireMilestone(2);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Sliders for Matrix Columns */}
      <div className="lab-controls">
        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--accent-primary)' }}>îₓ (a)</span>
            <span className="slider-val">{mat.a.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.05}
            value={mat.a}
            onChange={(e) => setMat((m) => ({ ...m, a: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--accent-primary)' }}>îᵧ (c)</span>
            <span className="slider-val">{mat.c.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.05}
            value={mat.c}
            onChange={(e) => setMat((m) => ({ ...m, c: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--accent-orange)' }}>ĵₓ (b)</span>
            <span className="slider-val">{mat.b.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.05}
            value={mat.b}
            onChange={(e) => setMat((m) => ({ ...m, b: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--accent-orange)' }}>ĵᵧ (d)</span>
            <span className="slider-val">{mat.d.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.05}
            value={mat.d}
            onChange={(e) => setMat((m) => ({ ...m, d: Number(e.target.value) }))}
          />
        </label>
      </div>
    </div>
  );
};
