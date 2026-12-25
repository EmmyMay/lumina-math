import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeStage, type CameraPreset } from '../../components/ThreeStage';
import type { LabProps } from '../../types/math';

type Geom3DMode = 'pythagoras3d' | 'conics';

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Orbit', position: [4.8, 3.4, 5.1], target: [0, 0.15, 0] },
  { id: 'front', label: 'Front', position: [0.01, 0.3, 6.8], target: [0, 0.15, 0] },
  { id: 'top', label: 'Top', position: [0.01, 6.8, 0.01], target: [0, 0, 0] },
];

const _up = new THREE.Vector3(0, 1, 0);
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();

function setCylinderBetween(
  mesh: THREE.InstancedMesh,
  idx: number,
  a: [number, number, number],
  b: [number, number, number]
) {
  _p0.set(a[0], a[1], a[2]);
  _p1.set(b[0], b[1], b[2]);
  _dir.subVectors(_p1, _p0);
  const len = _dir.length();
  if (len < 1e-5) {
    _scale.set(0, 0, 0);
    _mat.compose(_p0, _quat.identity(), _scale);
    mesh.setMatrixAt(idx, _mat);
    return;
  }
  _mid.addVectors(_p0, _p1).multiplyScalar(0.5);
  _dir.divideScalar(len);
  _quat.setFromUnitVectors(_up, _dir);
  _scale.set(1, len + 0.015, 1);
  _mat.compose(_mid, _quat, _scale);
  mesh.setMatrixAt(idx, _mat);
}

export const GeometrySolids3D: React.FC<
  LabProps & { externalPresetId?: string; externalCameraPreset?: string; externalPresetSeq?: number }
> = ({
  onMilestone,
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const [mode, setMode] = useState<Geom3DMode>('conics');
  const [camPreset, setCamPreset] = useState('iso');

  const [a, setA] = useState(2.4);
  const [b, setB] = useState(1.8);
  const [c, setC] = useState(1.6);

  const [tiltDeg, setTiltDeg] = useState(24);
  const [planeY, setPlaneY] = useState(0.9);

  const stateRef = useRef({ mode, a, b, c, tiltDeg, planeY });
  stateRef.current = { mode, a, b, c, tiltDeg, planeY };

  useEffect(() => {
    if (!externalPresetId) return;
    if (externalPresetId === 'pythagoras3d') {
      setMode('pythagoras3d');
      setA(2.4); setB(1.8); setC(1.6);
    } else if (externalPresetId === 'circle') {
      setMode('conics'); setTiltDeg(0); setPlaneY(1.0);
    } else if (externalPresetId === 'ellipse') {
      setMode('conics'); setTiltDeg(24); setPlaneY(0.9);
    } else if (externalPresetId === 'parabola') {
      setMode('conics'); setTiltDeg(45); setPlaneY(0.75);
    } else if (externalPresetId === 'hyperbola') {
      setMode('conics'); setTiltDeg(70); setPlaneY(0.45);
    }
  }, [externalPresetId, externalPresetSeq]);

  useEffect(() => {
    if (externalCameraPreset && CAMERA_PRESETS.some((p) => p.id === externalCameraPreset)) {
      setCamPreset(externalCameraPreset);
    }
  }, [externalCameraPreset, externalPresetSeq]);

  const floorDiag = Math.hypot(a, b);
  const spaceDiag = Math.hypot(floorDiag, c);

  const conicKind = useMemo(() => {
    const absTilt = Math.abs(tiltDeg);
    if (absTilt < 2) return 'Circle';
    if (absTilt < 43) return 'Ellipse';
    if (absTilt <= 47) return 'Parabola';
    return 'Hyperbola';
  }, [tiltDeg]);

  const insight = useMemo(() => {
    if (mode === 'pythagoras3d') {
      return `3D distance is just Pythagoras applied twice: first across the floor (√(${a.toFixed(1)}²+${b.toFixed(1)}²) = ${floorDiag.toFixed(2)}), then upward to the corner (√(${floorDiag.toFixed(2)}²+${c.toFixed(1)}²) = ${spaceDiag.toFixed(2)}).`;
    }
    if (conicKind === 'Circle') {
      return 'Plane tilt = 0° (flat horizontal slice): every point on the glowing emerald cut is the exact same distance from the center — a Circle.';
    }
    if (conicKind === 'Ellipse') {
      return `Plane tilt = ${tiltDeg}° (< 45° cone slope): the slice cuts completely across one nappe at an angle, stretching the circle into an Ellipse (planetary orbits!).`;
    }
    if (conicKind === 'Parabola') {
      return `Plane tilt ≈ 45° (parallel to the cone's side!): the slice can never close on one end, opening to infinity as a Parabola (satellite dishes & projectile arcs).`;
    }
    return `Plane tilt = ${tiltDeg}° (> 45° steeper than the cone): the laser plane pierces BOTH the top and bottom cones, carving out a two-branch Hyperbola.`;
  }, [mode, a, b, c, floorDiag, spaceDiag, conicKind, tiltDeg]);

  return (
    <div className="lab-3d-wrap">
      <ThreeStage
        ariaLabel="Interactive 3D Geometry: Conic Sections Slicer and 3D Pythagorean Distance Studio"
        initialCamera={[4.8, 3.4, 5.1]}
        initialTarget={[0, 0.15, 0]}
        cameraPresets={CAMERA_PRESETS}
        activeCameraPresetId={camPreset}
        onSelectCameraPreset={setCamPreset}
        topOverlay={
          mode === 'conics' ? (
            <>
              <div className="shader-pill">
                <span style={{ color: '#34d399' }}>Conic Section:</span>
                <strong>{conicKind}</strong>
              </div>
              <div className="shader-pill">
                <span>Tilt {tiltDeg}°</span>
                <span>·</span>
                <span>Cone Slope 45°</span>
              </div>
            </>
          ) : (
            <>
              <div className="shader-pill">
                <span style={{ color: '#38bdf8' }}>Floor = {floorDiag.toFixed(2)}</span>
              </div>
              <div className="shader-pill">
                <span style={{ color: '#34d399' }}>3D Space Diagonal d = {spaceDiag.toFixed(2)}</span>
              </div>
            </>
          )
        }
        onSetup={({ scene }) => {
          const grid = new THREE.GridHelper(6, 12, 0x263248, 0x151c29);
          grid.position.y = -2.05;
          scene.add(grid);

          // === GROUP A: CONIC SECTIONS DOUBLE CONE ===
          const conicGroup = new THREE.Group();
          const coneH = 2.0;
          const coneR = 2.0;

          const coneMat = new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            roughness: 0.3,
            metalness: 0.05,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const coneWireMat = new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            wireframe: true,
            transparent: true,
            opacity: 0.18,
          });

          const topConeGeo = new THREE.ConeGeometry(coneR, coneH, 48, 1, true);
          topConeGeo.rotateX(Math.PI);
          topConeGeo.translate(0, coneH / 2, 0);
          conicGroup.add(new THREE.Mesh(topConeGeo, coneMat));
          conicGroup.add(new THREE.Mesh(topConeGeo, coneWireMat));

          const botConeGeo = new THREE.ConeGeometry(coneR, coneH, 48, 1, true);
          botConeGeo.translate(0, -coneH / 2, 0);
          conicGroup.add(new THREE.Mesh(botConeGeo, coneMat));
          conicGroup.add(new THREE.Mesh(botConeGeo, coneWireMat));

          // Laser slicing plane
          const slicePlaneGroup = new THREE.Group();
          const slicePlaneMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(4.4, 4.4),
            new THREE.MeshPhysicalMaterial({
              color: 0xfbbf24,
              emissive: 0x78350f,
              emissiveIntensity: 0.22,
              transparent: true,
              opacity: 0.22,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          slicePlaneMesh.rotation.x = -Math.PI / 2;
          const tmpSlicePlaneGeo = new THREE.PlaneGeometry(4.4, 4.4);
          const sliceBorder = new THREE.LineSegments(
            new THREE.EdgesGeometry(tmpSlicePlaneGeo),
            new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.8 })
          );
          tmpSlicePlaneGeo.dispose();
          sliceBorder.rotation.x = -Math.PI / 2;
          slicePlaneGroup.add(slicePlaneMesh, sliceBorder);
          conicGroup.add(slicePlaneGroup);

          // Thick glowing emerald 3D laser tubes for the conic cut!
          const CURVE_SEGS = 180;
          const tubeGeo = new THREE.CylinderGeometry(0.042, 0.042, 1, 8, 1, false);
          const laserMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
          const topTubeInst = new THREE.InstancedMesh(tubeGeo, laserMat, CURVE_SEGS);
          const botTubeInst = new THREE.InstancedMesh(tubeGeo, laserMat, CURVE_SEGS);
          topTubeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          botTubeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          conicGroup.add(topTubeInst, botTubeInst);
          scene.add(conicGroup);

          // === GROUP B: 3D PYTHAGORAS BOX & RIGHT TRIANGLES ===
          const pythGroup = new THREE.Group();
          const boxMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1, 1, 1),
            new THREE.MeshPhysicalMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.14,
              roughness: 0.25,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          const tmpBoxGeo = new THREE.BoxGeometry(1, 1, 1);
          const boxEdges = new THREE.LineSegments(
            new THREE.EdgesGeometry(tmpBoxGeo),
            new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.7 })
          );
          tmpBoxGeo.dispose();
          pythGroup.add(boxMesh, boxEdges);

          const floorTriGeo = new THREE.BufferGeometry();
          floorTriGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
          pythGroup.add(
            new THREE.Mesh(
              floorTriGeo,
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.32,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            )
          );

          const vertTriGeo = new THREE.BufferGeometry();
          vertTriGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
          pythGroup.add(
            new THREE.Mesh(
              vertTriGeo,
              new THREE.MeshBasicMaterial({
                color: 0x34d399,
                transparent: true,
                opacity: 0.36,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            )
          );

          // Thick glowing 3D edge tubes for a, b, floorDiag, c, spaceDiag
          const makeEdgeTube = (hex: number, r = 0.032) => {
            const inst = new THREE.InstancedMesh(
              new THREE.CylinderGeometry(r, r, 1, 10, 1, false),
              new THREE.MeshBasicMaterial({ color: hex }),
              1
            );
            inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            return inst;
          };
          const tubeA = makeEdgeTube(0x38bdf8);
          const tubeB = makeEdgeTube(0xfbbf24);
          const tubeFloor = makeEdgeTube(0x93c5fd, 0.028);
          const tubeC = makeEdgeTube(0xc084fc);
          const tubeSpace = makeEdgeTube(0x34d399, 0.04);
          pythGroup.add(tubeA, tubeB, tubeFloor, tubeC, tubeSpace);

          const cornerDotO = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 18, 18),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          const cornerDotEnd = new THREE.Mesh(
            new THREE.SphereGeometry(0.105, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0x34d399 })
          );
          pythGroup.add(cornerDotO, cornerDotEnd);
          scene.add(pythGroup);

          const updateConicBranch = (
            inst: THREE.InstancedMesh,
            sign: 1 | -1,
            y0: number,
            m: number
          ) => {
            let segCount = 0;
            const evalDenom = (phi: number) => sign - Math.cos(phi) * m;
            const evalPt = (phi: number): [number, number, number] | null => {
              const denom = evalDenom(phi);
              if (Math.abs(denom) < 0.015) return null;
              const r = y0 / denom;
              if (r <= 0.001 || r > coneH) return null;
              return [r * Math.cos(phi), sign * r, r * Math.sin(phi)];
            };

            for (let i = 0; i < CURVE_SEGS; i++) {
              const phi0 = (i / CURVE_SEGS) * Math.PI * 2;
              const phi1 = ((i + 1) / CURVE_SEGS) * Math.PI * 2;
              const d0 = evalDenom(phi0);
              const d1 = evalDenom(phi1);
              // Do not bridge across an asymptote where denom changes sign
              if (d0 * d1 <= 0) continue;
              const p0 = evalPt(phi0);
              const p1 = evalPt(phi1);
              if (p0 && p1 && Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) < 2.2) {
                setCylinderBetween(inst, segCount, p0, p1);
                segCount++;
              }
            }
            inst.count = segCount;
            inst.instanceMatrix.needsUpdate = true;
          };

          let prevKey = '';

          return {
            update: () => {
              const s = stateRef.current;
              const key = `${s.mode}|${s.a}|${s.b}|${s.c}|${s.tiltDeg}|${s.planeY}`;
              if (key === prevKey) return;
              prevKey = key;

              conicGroup.visible = s.mode === 'conics';
              pythGroup.visible = s.mode === 'pythagoras3d';

              if (s.mode === 'conics') {
                const rad = (s.tiltDeg * Math.PI) / 180;
                const m = Math.tan(rad);
                slicePlaneGroup.position.set(0, s.planeY, 0);
                slicePlaneGroup.rotation.set(0, 0, rad);
                updateConicBranch(topTubeInst, 1, s.planeY, m);
                updateConicBranch(botTubeInst, -1, s.planeY, m);
              } else {
                const ox = -s.a / 2;
                const oy = -s.c / 2;
                const oz = -s.b / 2;
                boxMesh.scale.set(s.a, s.c, s.b);
                boxEdges.scale.set(s.a, s.c, s.b);

                const pO: [number, number, number] = [ox, oy, oz];
                const pA: [number, number, number] = [ox + s.a, oy, oz];
                const pAB: [number, number, number] = [ox + s.a, oy, oz + s.b];
                const pABC: [number, number, number] = [ox + s.a, oy + s.c, oz + s.b];

                setCylinderBetween(tubeA, 0, pO, pA); tubeA.instanceMatrix.needsUpdate = true;
                setCylinderBetween(tubeB, 0, pA, pAB); tubeB.instanceMatrix.needsUpdate = true;
                setCylinderBetween(tubeFloor, 0, pO, pAB); tubeFloor.instanceMatrix.needsUpdate = true;
                setCylinderBetween(tubeC, 0, pAB, pABC); tubeC.instanceMatrix.needsUpdate = true;
                setCylinderBetween(tubeSpace, 0, pO, pABC); tubeSpace.instanceMatrix.needsUpdate = true;

                const fArr = floorTriGeo.attributes.position.array as Float32Array;
                fArr.set([...pO, ...pA, ...pAB]);
                floorTriGeo.attributes.position.needsUpdate = true;

                const vArr = vertTriGeo.attributes.position.array as Float32Array;
                vArr.set([...pO, ...pAB, ...pABC]);
                vertTriGeo.attributes.position.needsUpdate = true;

                cornerDotO.position.set(...pO);
                cornerDotEnd.position.set(...pABC);
              }
            },
          };
        }}
      />

      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: '#34d399' }} />
        <p>{insight}</p>
      </div>

      <div className="preset-strip" aria-label="3D geometry modes and presets">
        <button
          type="button"
          className={`preset-chip ${mode === 'conics' ? 'active' : ''}`}
          onClick={() => setMode('conics')}
        >
          Conic Sections Slicer
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 'pythagoras3d' ? 'active' : ''}`}
          onClick={() => {
            setMode('pythagoras3d');
            onMilestone?.(0);
          }}
        >
          3D Pythagoras Box
        </button>

        {mode === 'conics' && (
          <>
            <button
              type="button"
              className={`preset-chip ${conicKind === 'Circle' ? 'active' : ''}`}
              onClick={() => { setTiltDeg(0); setPlaneY(1.0); }}
            >
              Circle (0°)
            </button>
            <button
              type="button"
              className={`preset-chip ${conicKind === 'Ellipse' ? 'active' : ''}`}
              onClick={() => { setTiltDeg(24); setPlaneY(0.95); }}
            >
              Ellipse (24°)
            </button>
            <button
              type="button"
              className={`preset-chip ${conicKind === 'Parabola' ? 'active' : ''}`}
              onClick={() => { setTiltDeg(45); setPlaneY(0.75); }}
            >
              Parabola (45°)
            </button>
            <button
              type="button"
              className={`preset-chip ${conicKind === 'Hyperbola' ? 'active' : ''}`}
              onClick={() => { setTiltDeg(70); setPlaneY(0.45); }}
            >
              Hyperbola (70°)
            </button>
          </>
        )}
      </div>

      <div className="lab-controls">
        {mode === 'conics' ? (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span>Slicing Plane Tilt</span>
                <span className="slider-val">{tiltDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={1}
                value={tiltDeg}
                onChange={(e) => setTiltDeg(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span>Slice Height</span>
                <span className="slider-val">{planeY.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={1.45}
                step={0.05}
                value={planeY}
                onChange={(e) => setPlaneY(Number(e.target.value))}
              />
            </label>
          </>
        ) : (
          <>
            <label className="slider-control">
              <div className="slider-header">
                <span style={{ color: 'var(--chart-blue, light-dark(#0284c7, #38bdf8))' }}>Width a</span>
                <span className="slider-val">{a.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={3.4}
                step={0.1}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span style={{ color: 'var(--chart-amber, light-dark(#b45309, #fbbf24))' }}>Depth b</span>
                <span className="slider-val">{b.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={3.4}
                step={0.1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
              />
            </label>

            <label className="slider-control">
              <div className="slider-header">
                <span style={{ color: 'var(--chart-purple, light-dark(#7e22ce, #c084fc))' }}>Height c</span>
                <span className="slider-val">{c.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={3.2}
                step={0.1}
                value={c}
                onChange={(e) => setC(Number(e.target.value))}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};
