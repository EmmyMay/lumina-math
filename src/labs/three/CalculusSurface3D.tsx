import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeStage, type CameraPreset } from '../../components/ThreeStage';
import type { LabProps } from '../../types/math';

type SurfaceKind = 'bowl' | 'saddle' | 'ripple' | 'peak';
type Calc3DMode = 'tangent' | 'riemann';

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Orbit', position: [5.2, 4.4, 5.4], target: [0, 0.3, 0] },
  { id: 'side', label: 'Profile', position: [6.4, 1.4, 0.01], target: [0, 0.3, 0] },
  { id: 'top', label: 'Top Map', position: [0.01, 7.6, 0.01], target: [0, 0, 0] },
];

function evalSurface(kind: SurfaceKind, x: number, y: number): number {
  switch (kind) {
    case 'bowl':
      return 0.24 * (x * x + y * y) - 0.55;
    case 'saddle':
      return 0.28 * (x * x - y * y);
    case 'ripple': {
      const r = Math.sqrt(x * x + y * y) * 1.85;
      return r < 0.001 ? 1.45 : (Math.sin(r) / r) * 1.45;
    }
    case 'peak':
      return 1.65 * Math.exp(-0.34 * (x * x + y * y)) - 0.15;
  }
}

function evalGrad(kind: SurfaceKind, x: number, y: number): [number, number] {
  const eps = 1e-3;
  const dx = (evalSurface(kind, x + eps, y) - evalSurface(kind, x - eps, y)) / (2 * eps);
  const dy = (evalSurface(kind, x, y + eps) - evalSurface(kind, x, y - eps)) / (2 * eps);
  return [dx, dy];
}

const SURFACE_LABELS: { id: SurfaceKind; label: string; formula: string }[] = [
  { id: 'peak', label: 'Gaussian Peak', formula: 'z = 1.65·e^(-0.34(x²+y²)) − 0.15' },
  { id: 'saddle', label: 'Saddle Point', formula: 'z = 0.28(x² − y²)' },
  { id: 'bowl', label: 'Paraboloid Bowl', formula: 'z = 0.24(x² + y²) − 0.55' },
  { id: 'ripple', label: 'Wave Ripple', formula: 'z = 1.45·sin(1.85r)/(1.85r)' },
];

export const CalculusSurface3D: React.FC<
  LabProps & { externalPresetId?: string; externalCameraPreset?: string; externalPresetSeq?: number }
> = ({
  onMilestone,
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const [surface, setSurface] = useState<SurfaceKind>('peak');
  const [mode, setMode] = useState<Calc3DMode>('tangent');
  const [x0, setX0] = useState(0.75);
  const [y0, setY0] = useState(-0.55);
  const [gridN, setGridN] = useState(8);
  const [camPreset, setCamPreset] = useState('iso');

  const stateRef = useRef({ surface, mode, x0, y0, gridN });
  stateRef.current = { surface, mode, x0, y0, gridN };

  useEffect(() => {
    if (!externalPresetId) return;
    if (externalPresetId === 'saddle') {
      setMode('tangent');
      setSurface('saddle');
      setX0(0);
      setY0(0);
    } else if (externalPresetId === 'riemann') {
      setMode('riemann');
      setSurface('peak');
      setGridN(10);
    } else if (externalPresetId === 'gradient') {
      setMode('tangent');
      setSurface('peak');
      setX0(0.85);
      setY0(-0.6);
    } else {
      setMode('tangent');
      setSurface('bowl');
      setX0(0.7);
      setY0(0.5);
    }
  }, [externalPresetId, externalPresetSeq]);

  useEffect(() => {
    if (externalCameraPreset && CAMERA_PRESETS.some((p) => p.id === externalCameraPreset)) {
      setCamPreset(externalCameraPreset);
    }
  }, [externalCameraPreset, externalPresetSeq]);

  const z0 = evalSurface(surface, x0, y0);
  const [fx, fy] = evalGrad(surface, x0, y0);
  const gradMag = Math.hypot(fx, fy);

  // Compute Riemann double-sum volume on [-2, 2]^2
  const riemannVol = useMemo(() => {
    const span = 4;
    const step = span / gridN;
    let total = 0;
    for (let i = 0; i < gridN; i++) {
      for (let j = 0; j < gridN; j++) {
        const cx = -2 + (i + 0.5) * step;
        const cy = -2 + (j + 0.5) * step;
        const h = evalSurface(surface, cx, cy);
        total += h * step * step;
      }
    }
    return total;
  }, [surface, gridN]);

  const insight = useMemo(() => {
    if (mode === 'riemann') {
      return `Chopping the 3D volume into ${gridN}×${gridN} = ${gridN * gridN} vertical pillars gives approximate volume ${riemannVol.toFixed(2)}. Slide N higher and watch the blocky steps melt into the smooth integral.`;
    }
    if (gradMag < 0.08) {
      return `Critical point reached (|∇f| ≈ 0)! The tangent plane lies completely flat — here it's a ${surface === 'saddle' ? 'saddle point (curving up one way, down the other)' : 'local peak or valley'}.`;
    }
    return `At (${x0.toFixed(1)}, ${y0.toFixed(1)}), the tangent plane tilts with slopes ∂z/∂x = ${fx.toFixed(2)} and ∂z/∂y = ${fy.toFixed(2)}. The gold arrow ∇f points straight uphill.`;
  }, [mode, gridN, riemannVol, gradMag, surface, x0, y0, fx, fy]);

  return (
    <div className="lab-3d-wrap">
      <ThreeStage
        ariaLabel="Interactive 3D Calculus Surface, Tangent Plane, Gradient and Riemann Volume Studio"
        initialCamera={[5.2, 4.4, 5.4]}
        initialTarget={[0, 0.3, 0]}
        cameraPresets={CAMERA_PRESETS}
        activeCameraPresetId={camPreset}
        onSelectCameraPreset={setCamPreset}
        topOverlay={
          <>
            <div className="shader-pill">
              <span>{SURFACE_LABELS.find((s) => s.id === surface)?.formula}</span>
            </div>
            <div className="shader-pill">
              {mode === 'tangent' ? (
                <span style={{ color: '#fbbf24' }}>
                  ∇f = ({fx.toFixed(2)}, {fy.toFixed(2)})
                </span>
              ) : (
                <span style={{ color: '#34d399' }}>
                  ∬ f dA ≈ {riemannVol.toFixed(2)} ({gridN * gridN} cols)
                </span>
              )}
            </div>
          </>
        }
        onSetup={({ scene }) => {
          const SEG = 52;
          const SPAN = 4.4;

          // Subtle ground reference grid at y = -0.8
          const grid = new THREE.GridHelper(5, 10, 0x263248, 0x151c29);
          grid.position.y = -0.85;
          scene.add(grid);

          // Parametric height-field mesh (XZ horizontal, Y vertical)
          const surfGeo = new THREE.PlaneGeometry(SPAN, SPAN, SEG, SEG);
          surfGeo.rotateX(-Math.PI / 2);
          const count = surfGeo.attributes.position.count;
          const colors = new Float32Array(count * 3);
          surfGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

          const surfMat = new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            roughness: 0.35,
            metalness: 0.08,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.88,
          });
          const surfMesh = new THREE.Mesh(surfGeo, surfMat);
          scene.add(surfMesh);

          const wireMat = new THREE.MeshBasicMaterial({
            color: 0x93c5fd,
            wireframe: true,
            transparent: true,
            opacity: 0.14,
          });
          const surfWire = new THREE.Mesh(surfGeo, wireMat);
          scene.add(surfWire);

          // Tangent plane group
          const tangentGroup = new THREE.Group();
          const planeMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(1.55, 1.55),
            new THREE.MeshPhysicalMaterial({
              color: 0xfbbf24,
              emissive: 0x78350f,
              emissiveIntensity: 0.25,
              transparent: true,
              opacity: 0.42,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          planeMesh.rotation.x = -Math.PI / 2;
          const tmpPlaneGeo = new THREE.PlaneGeometry(1.55, 1.55);
          const planeBorder = new THREE.LineSegments(
            new THREE.EdgesGeometry(tmpPlaneGeo),
            new THREE.LineBasicMaterial({ color: 0xfde68a })
          );
          tmpPlaneGeo.dispose();
          planeBorder.rotation.x = -Math.PI / 2;
          tangentGroup.add(planeMesh, planeBorder);

          const contactOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 22, 22),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          tangentGroup.add(contactOrb);
          scene.add(tangentGroup);

          // Gradient steepest-ascent arrow
          const gradArrow = new THREE.ArrowHelper(
            new THREE.Vector3(1, 0, 0),
            new THREE.Vector3(0, 0, 0),
            1,
            0xfbbf24,
            0.22,
            0.12
          );
          scene.add(gradArrow);

          // 3D Riemann columns via InstancedMesh (max 14*14 = 196)
          // Material color must be white so instanceColor tints cleanly without multiplying against green
          const MAX_INST = 14 * 14;
          const boxGeo = new THREE.BoxGeometry(1, 1, 1);
          const boxMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.28,
            metalness: 0.06,
            transparent: true,
            opacity: 0.72,
          });
          const riemannInst = new THREE.InstancedMesh(boxGeo, boxMat, MAX_INST);
          riemannInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          scene.add(riemannInst);

          let prevSurface: SurfaceKind | null = null;
          let prevRiemannKey = '';
          const dummy = new THREE.Object3D();
          const lowCol = new THREE.Color(0x1d4ed8);
          const midCol = new THREE.Color(0x38bdf8);
          const highCol = new THREE.Color(0xa855f7);
          const posCol = new THREE.Color(0x34d399);
          const negCol = new THREE.Color(0xfb7185);
          const tmpCol = new THREE.Color();

          const rebuildSurface = (kind: SurfaceKind) => {
            const pos = surfGeo.attributes.position as THREE.BufferAttribute;
            const col = surfGeo.attributes.color as THREE.BufferAttribute;
            for (let i = 0; i < pos.count; i++) {
              const x = pos.getX(i);
              const zCoord = pos.getZ(i); // mathematical y
              const h = evalSurface(kind, x, zCoord);
              pos.setY(i, h);

              const t = THREE.MathUtils.clamp((h + 0.9) / 2.4, 0, 1);
              if (t < 0.5) {
                tmpCol.lerpColors(lowCol, midCol, t * 2);
              } else {
                tmpCol.lerpColors(midCol, highCol, (t - 0.5) * 2);
              }
              col.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
            }
            pos.needsUpdate = true;
            col.needsUpdate = true;
            surfGeo.computeVertexNormals();
          };

          const rebuildRiemann = (kind: SurfaceKind, n: number) => {
            const span = 4.0;
            const step = span / n;
            const gap = step * 0.88;
            let idx = 0;
            for (let i = 0; i < n; i++) {
              for (let j = 0; j < n; j++) {
                const cx = -2 + (i + 0.5) * step;
                const cy = -2 + (j + 0.5) * step;
                const h = evalSurface(kind, cx, cy);
                const absH = Math.max(Math.abs(h), 0.02);
                dummy.position.set(cx, h / 2, cy);
                dummy.scale.set(gap, absH, gap);
                dummy.updateMatrix();
                riemannInst.setMatrixAt(idx, dummy.matrix);
                riemannInst.setColorAt(idx, h >= 0 ? posCol : negCol);
                idx++;
              }
            }
            riemannInst.count = idx;
            riemannInst.instanceMatrix.needsUpdate = true;
            if (riemannInst.instanceColor) riemannInst.instanceColor.needsUpdate = true;
          };

          const up = new THREE.Vector3(0, 1, 0);
          const normal = new THREE.Vector3();
          const gradDir = new THREE.Vector3();
          const quat = new THREE.Quaternion();

          return {
            update: () => {
              const s = stateRef.current;
              if (s.surface !== prevSurface) {
                rebuildSurface(s.surface);
                prevSurface = s.surface;
              }

              const isRiemann = s.mode === 'riemann';
              surfMat.opacity = isRiemann ? 0.34 : 0.88;
              tangentGroup.visible = !isRiemann;
              gradArrow.visible = !isRiemann;
              riemannInst.visible = isRiemann;

              if (isRiemann) {
                const key = `${s.surface}-${s.gridN}`;
                if (key !== prevRiemannKey) {
                  rebuildRiemann(s.surface, s.gridN);
                  prevRiemannKey = key;
                }
              } else {
                const h = evalSurface(s.surface, s.x0, s.y0);
                const [gx, gy] = evalGrad(s.surface, s.x0, s.y0);
                tangentGroup.position.set(s.x0, h, s.y0);
                // Surface normal in Three.js (x, h(x,z), z) is (-gx, 1, -gy)
                normal.set(-gx, 1, -gy).normalize();
                quat.setFromUnitVectors(up, normal);
                tangentGroup.quaternion.copy(quat);

                // Steepest ascent vector tangent to surface: (gx, gx^2+gy^2, gy)
                const gMag = Math.hypot(gx, gy);
                if (gMag < 0.04) {
                  gradArrow.visible = false;
                } else {
                  gradArrow.visible = true;
                  gradArrow.position.set(s.x0, h + 0.03, s.y0);
                  gradDir.set(gx, gx * gx + gy * gy, gy).normalize();
                  gradArrow.setDirection(gradDir);
                  gradArrow.setLength(Math.min(1.35, 0.35 + gMag * 0.55), 0.2, 0.11);
                }
              }
            },
          };
        }}
      />

      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: mode === 'riemann' ? '#34d399' : '#fbbf24' }} />
        <p>{insight}</p>
      </div>

      <div className="preset-strip" aria-label="3D calculus mode and surface">
        <button
          type="button"
          className={`preset-chip ${mode === 'tangent' ? 'active' : ''}`}
          onClick={() => setMode('tangent')}
        >
          Tangent Plane & ∇f
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 'riemann' ? 'active' : ''}`}
          onClick={() => {
            setMode('riemann');
            onMilestone?.(1);
          }}
        >
          3D Riemann Volume
        </button>

        {SURFACE_LABELS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`preset-chip ${surface === s.id ? 'active' : ''}`}
            onClick={() => setSurface(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="lab-controls">
        {mode === 'tangent' ? (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Position x₀</span>
                <span className="slider-val">{x0.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-1.7}
                max={1.7}
                step={0.05}
                value={x0}
                onChange={(e) => setX0(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Position y₀</span>
                <span className="slider-val">{y0.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-1.7}
                max={1.7}
                step={0.05}
                value={y0}
                onChange={(e) => setY0(Number(e.target.value))}
              />
            </label>

            <div className="slider-control" style={{ justifyContent: 'center' }}>
              <div className="slider-header">
                <span>Height z(x₀, y₀)</span>
                <span className="slider-val">{z0.toFixed(2)}</span>
              </div>
              <div className="slider-header" style={{ marginTop: '2px' }}>
                <span>Steepness |∇f|</span>
                <span className="slider-val" style={{ color: 'var(--chart-amber, light-dark(#b45309, #fbbf24))' }}>
                  {gradMag.toFixed(2)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <label className="slider-control">
            <div className="slider-header">
              <span>Grid Resolution (N × N)</span>
              <span className="slider-val">
                {gridN}×{gridN} ({gridN * gridN} blocks)
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={14}
              step={1}
              value={gridN}
              onChange={(e) => setGridN(Number(e.target.value))}
            />
          </label>
        )}
      </div>
    </div>
  );
};
