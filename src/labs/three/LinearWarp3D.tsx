import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeStage, type CameraPreset } from '../../components/ThreeStage';
import type { LabProps } from '../../types/math';

interface Mat3 {
  // Columns: i = (ix, iy, iz), j = (jx, jy, jz), k = (kx, ky, kz)
  ix: number; iy: number; iz: number;
  jx: number; jy: number; jz: number;
  kx: number; ky: number; kz: number;
}

const IDENTITY_M3: Mat3 = {
  ix: 1, iy: 0, iz: 0,
  jx: 0, jy: 1, jz: 0,
  kx: 0, ky: 0, kz: 1,
};

interface Preset3D {
  id: string;
  label: string;
  note: string;
  mat: Mat3;
}

const PRESETS_3D: Preset3D[] = [
  {
    id: 'identity',
    label: 'Identity Cube',
    note: 'Every basis vector stays at length 1 and perpendicular. The unit cube has volume det(A) = 1.00.',
    mat: IDENTITY_M3,
  },
  {
    id: 'shear',
    label: '3D Shear (det = 1)',
    note: 'Sliding layers sideways tilts the cube into a slanted box, yet the base and height never change — volume stays exactly 1.00.',
    mat: { ix: 1, iy: 0, iz: 0, jx: 0.75, jy: 1, jz: 0, kx: 0.4, ky: 0.35, kz: 1 },
  },
  {
    id: 'stretch',
    label: 'Anisotropic Stretch',
    note: 'Space stretches 1.6× along x, compresses 0.7× along y, and lifts 1.25× along z. Notice the three axes are eigenvectors!',
    mat: { ix: 1.6, iy: 0, iz: 0, jx: 0, jy: 0.7, jz: 0, kx: 0, ky: 0, kz: 1.25 },
  },
  {
    id: 'rotate',
    label: 'Rotation (45° Y)',
    note: 'Pure rotation spins every point around the vertical y-axis (the sole real eigenvector). Distance and volume stay strictly invariant.',
    mat: { ix: 0.707, iy: 0, iz: -0.707, jx: 0, jy: 1, jz: 0, kx: 0.707, ky: 0, kz: 0.707 },
  },
  {
    id: 'flatten',
    label: 'Collapse to Plane (det = 0)',
    note: 'All three basis vectors now lie in a single flat plane! 3D space loses a dimension — volume vanishes to 0 and the matrix cannot be inverted.',
    mat: { ix: 1.2, iy: 0.25, iz: 0, jx: 0.35, jy: 1.1, jz: 0, kx: 0.8, ky: 0.75, kz: 0 },
  },
  {
    id: 'mirror',
    label: 'Mirror Inversion (det < 0)',
    note: 'Flipping î across the origin turns the cube inside-out like a left glove turning into a right glove. A negative determinant means orientation reversed.',
    mat: { ix: -1.1, iy: 0, iz: 0, jx: 0.2, jy: 1.05, jz: 0, kx: 0, ky: 0, kz: 1.0 },
  },
];

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Orbit', position: [3.3, 2.5, 3.7], target: [0.45, 0.45, 0.45] },
  { id: 'xy', label: 'XY Front', position: [0.5, 0.5, 5.2], target: [0.5, 0.5, 0] },
  { id: 'top', label: 'XZ Top', position: [0.5, 5.2, 0.6], target: [0.5, 0, 0.5] },
];

function det3(m: Mat3): number {
  return (
    m.ix * (m.jy * m.kz - m.jz * m.ky) -
    m.jx * (m.iy * m.kz - m.iz * m.ky) +
    m.kx * (m.iy * m.jz - m.iz * m.jy)
  );
}

function buildLatticeSegments(range: number): Float32Array {
  const pts: number[] = [];
  for (let a = -range; a <= range; a++) {
    for (let b = -range; b <= range; b++) {
      pts.push(-range, a, b, range, a, b);
      pts.push(a, -range, b, a, range, b);
      pts.push(a, b, -range, a, b, range);
    }
  }
  return new Float32Array(pts);
}

export const LinearWarp3D: React.FC<
  LabProps & { externalPresetId?: string; externalCameraPreset?: string; externalPresetSeq?: number }
> = ({
  onMilestone,
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const [targetMat, setTargetMat] = useState<Mat3>(PRESETS_3D[1].mat);
  const [activePresetId, setActivePresetId] = useState<string>('shear');
  const [camPreset, setCamPreset] = useState<string>('iso');
  const [showGhost, setShowGhost] = useState(true);
  const [blend, setBlend] = useState(1); // 0 = original space, 1 = fully transformed

  const targetRef = useRef(targetMat);
  targetRef.current = targetMat;
  const blendRef = useRef(blend);
  blendRef.current = blend;
  const ghostRef = useRef(showGhost);
  ghostRef.current = showGhost;

  // Apply external guided walkthrough preset if changed
  useEffect(() => {
    if (!externalPresetId) return;
    const found = PRESETS_3D.find((p) => p.id === externalPresetId);
    if (found) {
      setTargetMat(found.mat);
      setActivePresetId(found.id);
      setBlend(1);
    }
  }, [externalPresetId, externalPresetSeq]);

  useEffect(() => {
    if (externalCameraPreset && CAMERA_PRESETS.some((p) => p.id === externalCameraPreset)) {
      setCamPreset(externalCameraPreset);
    }
  }, [externalCameraPreset, externalPresetSeq]);

  const effectiveMat = useMemo<Mat3>(() => {
    const t = blend;
    const lerp = (a: number, b: number) => a + (b - a) * t;
    return {
      ix: lerp(1, targetMat.ix), iy: lerp(0, targetMat.iy), iz: lerp(0, targetMat.iz),
      jx: lerp(0, targetMat.jx), jy: lerp(1, targetMat.jy), jz: lerp(0, targetMat.jz),
      kx: lerp(0, targetMat.kx), ky: lerp(0, targetMat.ky), kz: lerp(1, targetMat.kz),
    };
  }, [targetMat, blend]);

  const det = det3(effectiveMat);

  const liveInsight = useMemo(() => {
    const matched = PRESETS_3D.find((p) => p.id === activePresetId);
    if (Math.abs(det) < 0.04) {
      return 'Space collapsed onto a lower dimension (det ≈ 0). Volume vanished — infinitely many points landed on the same spot, so you cannot reverse this transform.';
    }
    if (det < 0) {
      return `Orientation flipped inside-out! Every 3D volume is scaled by ${Math.abs(det).toFixed(2)}× and mirrored like a reflection.`;
    }
    if (matched && blend > 0.95) return matched.note;
    if (blend < 0.05) {
      return 'At t = 0, space is untransformed. Drag the Transform Progress slider to watch every grid line move smoothly from Identity to A.';
    }
    return `Every unit cube in space is now a parallelepiped with volume ${det.toFixed(2)}× its original size. Parallel lines stay parallel and the origin stays fixed.`;
  }, [activePresetId, det, blend]);

  const detColor =
    Math.abs(det) < 0.04 ? '#fbbf24' : det > 0 ? '#34d399' : '#fb7185';

  return (
    <div className="lab-3d-wrap">
      <ThreeStage
        ariaLabel="Interactive 3D Linear Transformation and Matrix Determinant Studio"
        initialCamera={[3.3, 2.5, 3.7]}
        initialTarget={[0.45, 0.45, 0.45]}
        cameraPresets={CAMERA_PRESETS}
        activeCameraPresetId={camPreset}
        onSelectCameraPreset={setCamPreset}
        topOverlay={
          <>
            <div className="shader-pill">
              <span style={{ color: '#38bdf8' }}>î</span>
              <span style={{ color: '#fbbf24' }}>ĵ</span>
              <span style={{ color: '#34d399' }}>k̂</span>
              <span>3×3 Linear Map</span>
            </div>
            <div className="shader-pill">
              <span style={{ color: detColor }}>
                det(A) = {det.toFixed(2)}
                {Math.abs(det) < 0.04
                  ? ' (Collapsed)'
                  : det < 0
                    ? ' (Inverted)'
                    : ` (Vol ×${det.toFixed(2)})`}
              </span>
            </div>
          </>
        }
        onSetup={({ scene }) => {
          // 1. Subtle ghost floor & reference axes
          const ghostGroup = new THREE.Group();
          const floorGrid = new THREE.GridHelper(6, 12, 0x263248, 0x161d2b);
          floorGrid.position.y = -0.002;
          ghostGroup.add(floorGrid);

          // Ghost unit cube outline [0,1]^3
          const tmpGhostBoxGeo = new THREE.BoxGeometry(1, 1, 1);
          const ghostCubeGeo = new THREE.EdgesGeometry(tmpGhostBoxGeo);
          tmpGhostBoxGeo.dispose();
          const ghostCubeMat = new THREE.LineBasicMaterial({
            color: 0x475569,
            transparent: true,
            opacity: 0.4,
          });
          const ghostCube = new THREE.LineSegments(ghostCubeGeo, ghostCubeMat);
          ghostCube.position.set(0.5, 0.5, 0.5);
          ghostGroup.add(ghostCube);
          scene.add(ghostGroup);

          // 2. Transformed space root (we apply matrix directly!)
          const spaceGroup = new THREE.Group();
          spaceGroup.matrixAutoUpdate = false;
          scene.add(spaceGroup);

          // Transformed 3D lattice (range 1 -> 3x3x3 clean lattice)
          const latticePos = buildLatticeSegments(1);
          const latticeGeo = new THREE.BufferGeometry();
          latticeGeo.setAttribute('position', new THREE.BufferAttribute(latticePos, 3));
          const latticeMat = new THREE.LineBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.36,
          });
          const latticeLines = new THREE.LineSegments(latticeGeo, latticeMat);
          spaceGroup.add(latticeLines);

          // Translucent transformed unit cube [0,1]^3
          const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
          cubeGeo.translate(0.5, 0.5, 0.5);
          const cubeMat = new THREE.MeshPhysicalMaterial({
            color: 0x34d399,
            emissive: 0x064e3b,
            emissiveIntensity: 0.35,
            roughness: 0.22,
            metalness: 0.05,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const unitCube = new THREE.Mesh(cubeGeo, cubeMat);
          spaceGroup.add(unitCube);

          const cubeEdgesGeo = new THREE.EdgesGeometry(cubeGeo);
          const cubeEdgesMat = new THREE.LineBasicMaterial({
            color: 0x6ee7b7,
            transparent: true,
            opacity: 0.85,
          });
          const unitCubeEdges = new THREE.LineSegments(cubeEdgesGeo, cubeEdgesMat);
          spaceGroup.add(unitCubeEdges);

          // 3. Basis vector arrows (updated each frame so arrowheads don't distort!)
          const origin = new THREE.Vector3(0, 0, 0);
          const arrowI = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 1, 0x38bdf8, 0.22, 0.11);
          const arrowJ = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, 1, 0xfbbf24, 0.22, 0.11);
          const arrowK = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), origin, 1, 0x34d399, 0.22, 0.11);
          scene.add(arrowI, arrowJ, arrowK);

          // Origin glowing bead
          const originDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0xf8fafc })
          );
          scene.add(originDot);

          // Smoothly interpolated current matrix
          const cur: Mat3 = { ...targetRef.current };
          const mat4 = new THREE.Matrix4();
          const tmpVec = new THREE.Vector3();

          const updateArrow = (arrow: THREE.ArrowHelper, x: number, y: number, z: number) => {
            tmpVec.set(x, y, z);
            const len = tmpVec.length();
            if (len < 0.001) {
              arrow.visible = false;
              return;
            }
            arrow.visible = true;
            tmpVec.divideScalar(len);
            arrow.setDirection(tmpVec);
            arrow.setLength(len, Math.min(0.24, len * 0.32), Math.min(0.11, len * 0.16));
          };

          return {
            update: (dt) => {
              const goal = targetRef.current;
              const b = blendRef.current;
              const a = 1 - Math.exp(-9 * dt);
              const l = (c: number, g: number) => c + (g - c) * a;

              const gx = 1 + (goal.ix - 1) * b;
              const gy = 0 + goal.iy * b;
              const gz = 0 + goal.iz * b;
              const jx = 0 + goal.jx * b;
              const jy = 1 + (goal.jy - 1) * b;
              const jz = 0 + goal.jz * b;
              const kx = 0 + goal.kx * b;
              const ky = 0 + goal.ky * b;
              const kz = 1 + (goal.kz - 1) * b;

              cur.ix = l(cur.ix, gx); cur.iy = l(cur.iy, gy); cur.iz = l(cur.iz, gz);
              cur.jx = l(cur.jx, jx); cur.jy = l(cur.jy, jy); cur.jz = l(cur.jz, jz);
              cur.kx = l(cur.kx, kx); cur.ky = l(cur.ky, ky); cur.kz = l(cur.kz, kz);

              // Three.js Matrix4.set takes row-major arguments!
              mat4.set(
                cur.ix, cur.jx, cur.kx, 0,
                cur.iy, cur.jy, cur.ky, 0,
                cur.iz, cur.jz, cur.kz, 0,
                0, 0, 0, 1
              );
              spaceGroup.matrix.copy(mat4);
              spaceGroup.matrixWorldNeedsUpdate = true;

              const d = det3(cur);
              if (Math.abs(d) < 0.04) {
                cubeMat.color.setHex(0xfbbf24);
                cubeEdgesMat.color.setHex(0xfde68a);
              } else if (d < 0) {
                cubeMat.color.setHex(0xfb7185);
                cubeEdgesMat.color.setHex(0xfda4af);
              } else {
                cubeMat.color.setHex(0x34d399);
                cubeEdgesMat.color.setHex(0x6ee7b7);
              }

              updateArrow(arrowI, cur.ix, cur.iy, cur.iz);
              updateArrow(arrowJ, cur.jx, cur.jy, cur.jz);
              updateArrow(arrowK, cur.kx, cur.ky, cur.kz);

              ghostGroup.visible = ghostRef.current;
            },
          };
        }}
      />

      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: detColor }} />
        <p>{liveInsight}</p>
      </div>

      <div className="preset-strip" aria-label="3D matrix presets">
        {PRESETS_3D.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`preset-chip ${activePresetId === p.id ? 'active' : ''}`}
            onClick={() => {
              setTargetMat(p.mat);
              setActivePresetId(p.id);
              setBlend(1);
              if (p.id === 'mirror') onMilestone?.(1);
              if (p.id === 'flatten') onMilestone?.(2);
            }}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          className={`preset-chip ${showGhost ? 'active' : ''}`}
          onClick={() => setShowGhost((v) => !v)}
        >
          {showGhost ? 'Ghost Cube: On' : 'Ghost Cube: Off'}
        </button>
      </div>

      <div className="lab-controls">
        <label className="slider-control">
          <div className="slider-header">
            <span>Transform Progress (t)</span>
            <span className="slider-val">{Math.round(blend * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={blend}
            onChange={(e) => setBlend(Number(e.target.value))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--chart-blue, light-dark(#0284c7, #38bdf8))' }}>îₓ (X Stretch / Flip)</span>
            <span className="slider-val">{targetMat.ix.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-2}
            max={2}
            step={0.05}
            value={targetMat.ix}
            onChange={(e) => {
              setActivePresetId('custom');
              setTargetMat((m) => ({ ...m, ix: Number(e.target.value) }));
            }}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--chart-amber, light-dark(#b45309, #fbbf24))' }}>ĵₓ (XY Shear)</span>
            <span className="slider-val">{targetMat.jx.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1.8}
            max={1.8}
            step={0.05}
            value={targetMat.jx}
            onChange={(e) => {
              setActivePresetId('custom');
              setTargetMat((m) => ({ ...m, jx: Number(e.target.value) }));
            }}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--chart-green, light-dark(#047857, #34d399))' }}>k̂ (Z Depth Scale)</span>
            <span className="slider-val">{targetMat.kz.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1.5}
            max={2}
            step={0.05}
            value={targetMat.kz}
            onChange={(e) => {
              setActivePresetId('custom');
              setTargetMat((m) => ({ ...m, kz: Number(e.target.value) }));
            }}
          />
        </label>
      </div>
    </div>
  );
};
