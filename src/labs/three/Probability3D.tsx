import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeStage, type CameraPreset } from '../../components/ThreeStage';
import type { LabProps } from '../../types/math';

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Bell', position: [5.4, 4.1, 5.4], target: [0, 0.4, 0] },
  { id: 'slice', label: 'Slice View', position: [6.5, 1.3, 0.01], target: [0, 0.4, 0] },
  { id: 'top', label: 'Correlation Map', position: [0.01, 7.6, 0.01], target: [0, 0, 0] },
];

function bivariatePdf(x: number, y: number, rho: number, sigma: number): number {
  const s2 = sigma * sigma;
  const oneMinusR2 = Math.max(1 - rho * rho, 0.05);
  const zx = x / sigma;
  const zy = y / sigma;
  const exponent = -(zx * zx - 2 * rho * zx * zy + zy * zy) / (2 * oneMinusR2);
  const norm = 1 / (2 * Math.PI * s2 * Math.sqrt(oneMinusR2));
  return norm * Math.exp(exponent) * 11.5; // visually scaled height
}

export const Probability3D: React.FC<
  LabProps & { externalPresetId?: string; externalCameraPreset?: string; externalPresetSeq?: number }
> = ({
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const [rho, setRho] = useState(0.6);
  const [sigma, setSigma] = useState(1.0);
  const [sliceX, setSliceX] = useState(0.8);
  const [camPreset, setCamPreset] = useState('iso');

  const stateRef = useRef({ rho, sigma, sliceX });
  stateRef.current = { rho, sigma, sliceX };

  useEffect(() => {
    if (!externalPresetId) return;
    if (externalPresetId === 'independent') {
      setRho(0); setSliceX(0.8); setSigma(1.0);
    } else if (externalPresetId === 'correlated') {
      setRho(0.8); setSliceX(1.1); setSigma(1.0);
    } else if (externalPresetId === 'negative') {
      setRho(-0.75); setSliceX(1.0); setSigma(1.0);
    }
  }, [externalPresetId, externalPresetSeq]);

  useEffect(() => {
    if (externalCameraPreset && CAMERA_PRESETS.some((p) => p.id === externalCameraPreset)) {
      setCamPreset(externalCameraPreset);
    }
  }, [externalCameraPreset, externalPresetSeq]);

  const condMeanY = rho * sliceX;
  const condStdY = sigma * Math.sqrt(Math.max(1 - rho * rho, 0.05));

  const insight = useMemo(() => {
    if (Math.abs(rho) < 0.06) {
      return `With correlation ρ ≈ 0, X and Y are independent: sliding the glass slice X = ${sliceX.toFixed(1)} changes the height of the cut, but the expected value of Y stays right at 0.`;
    }
    const dir = rho > 0 ? 'positively' : 'negatively';
    return `Because X and Y are ${dir} correlated (ρ = ${rho.toFixed(2)}), knowing X = ${sliceX.toFixed(1)} shifts the conditional peak E[Y | X] to ${condMeanY.toFixed(2)} and narrows uncertainty σ_Y|X to ${condStdY.toFixed(2)}!`;
  }, [rho, sliceX, condMeanY, condStdY]);

  return (
    <div className="lab-3d-wrap">
      <ThreeStage
        ariaLabel="Interactive 3D Bivariate Normal Distribution and Conditional Probability Slice"
        initialCamera={[5.4, 4.1, 5.4]}
        initialTarget={[0, 0.4, 0]}
        cameraPresets={CAMERA_PRESETS}
        activeCameraPresetId={camPreset}
        onSelectCameraPreset={setCamPreset}
        topOverlay={
          <>
            <div className="shader-pill">
              <span style={{ color: '#fbbf24' }}>ρ = {rho.toFixed(2)}</span>
              <span>·</span>
              <span>σ = {sigma.toFixed(2)}</span>
            </div>
            <div className="shader-pill">
              <span style={{ color: '#38bdf8' }}>
                E[Y | X={sliceX.toFixed(1)}] = {condMeanY.toFixed(2)}
              </span>
            </div>
          </>
        }
        onSetup={({ scene }) => {
          const SEG = 56;
          const SPAN = 5.4;

          const grid = new THREE.GridHelper(5.6, 14, 0x263248, 0x151c29);
          grid.position.y = -0.01;
          scene.add(grid);

          const surfGeo = new THREE.PlaneGeometry(SPAN, SPAN, SEG, SEG);
          surfGeo.rotateX(-Math.PI / 2);
          const colors = new Float32Array(surfGeo.attributes.position.count * 3);
          surfGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

          const surfMat = new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            roughness: 0.32,
            metalness: 0.06,
            transparent: true,
            opacity: 0.84,
            side: THREE.DoubleSide,
          });
          const surfMesh = new THREE.Mesh(surfGeo, surfMat);
          scene.add(surfMesh);

          const surfWire = new THREE.Mesh(
            surfGeo,
            new THREE.MeshBasicMaterial({
              color: 0xfde68a,
              wireframe: true,
              transparent: true,
              opacity: 0.11,
            })
          );
          scene.add(surfWire);

          // Translucent vertical conditioning plane at X = sliceX
          const slicePlane = new THREE.Mesh(
            new THREE.PlaneGeometry(SPAN, 2.8),
            new THREE.MeshPhysicalMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          slicePlane.rotation.y = Math.PI / 2;
          slicePlane.position.y = 1.4;
          scene.add(slicePlane);

          // Glowing 1D conditional bell curve right along X = sliceX
          const CURVE_PTS = 90;
          const curveGeo = new THREE.BufferGeometry();
          curveGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CURVE_PTS * 3), 3));
          const curveLine = new THREE.Line(
            curveGeo,
            new THREE.LineBasicMaterial({ color: 0x38bdf8 })
          );
          scene.add(curveLine);

          // Peak dot on conditional slice
          const peakDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          scene.add(peakDot);

          const cLow = new THREE.Color(0x1e293b);
          const cMid = new THREE.Color(0xf59e0b);
          const cHigh = new THREE.Color(0xfef08a);
          const tmp = new THREE.Color();

          let prevSurfKey = '';
          let prevSliceKey = '';

          return {
            update: () => {
              const s = stateRef.current;
              const surfKey = `${s.rho}|${s.sigma}`;
              if (surfKey !== prevSurfKey) {
                prevSurfKey = surfKey;
                const pos = surfGeo.attributes.position as THREE.BufferAttribute;
                const col = surfGeo.attributes.color as THREE.BufferAttribute;
                for (let i = 0; i < pos.count; i++) {
                  const x = pos.getX(i);
                  const y = pos.getZ(i);
                  const h = bivariatePdf(x, y, s.rho, s.sigma);
                  pos.setY(i, h);

                  const t = THREE.MathUtils.clamp(h / 2.2, 0, 1);
                  if (t < 0.45) {
                    tmp.lerpColors(cLow, cMid, t / 0.45);
                  } else {
                    tmp.lerpColors(cMid, cHigh, (t - 0.45) / 0.55);
                  }
                  col.setXYZ(i, tmp.r, tmp.g, tmp.b);
                }
                pos.needsUpdate = true;
                col.needsUpdate = true;
                surfGeo.computeVertexNormals();
              }

              const sliceKey = `${surfKey}|${s.sliceX}`;
              if (sliceKey !== prevSliceKey) {
                prevSliceKey = sliceKey;
                // Update slice plane & glowing conditional curve
                const meanY = s.rho * s.sliceX;
                const peakH = bivariatePdf(s.sliceX, meanY, s.rho, s.sigma);
                const globalPeakH = bivariatePdf(0, 0, s.rho, s.sigma);
                const desiredPlaneH = Math.max(2.8, Math.max(peakH, globalPeakH) + 0.5);
                slicePlane.scale.y = desiredPlaneH / 2.8;
                slicePlane.position.set(s.sliceX, desiredPlaneH / 2, 0);

                const cArr = curveGeo.attributes.position.array as Float32Array;
                for (let i = 0; i < CURVE_PTS; i++) {
                  const y = -SPAN / 2 + (i / (CURVE_PTS - 1)) * SPAN;
                  const h = bivariatePdf(s.sliceX, y, s.rho, s.sigma);
                  cArr[i * 3] = s.sliceX;
                  cArr[i * 3 + 1] = h + 0.02;
                  cArr[i * 3 + 2] = y;
                }
                curveGeo.attributes.position.needsUpdate = true;

                peakDot.position.set(s.sliceX, peakH + 0.04, meanY);
              }
            },
          };
        }}
      />

      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: '#38bdf8' }} />
        <p>{insight}</p>
      </div>

      <div className="preset-strip" aria-label="Correlation presets">
        <button
          type="button"
          className={`preset-chip ${Math.abs(rho) < 0.05 ? 'active' : ''}`}
          onClick={() => setRho(0)}
        >
          Independent (ρ = 0)
        </button>
        <button
          type="button"
          className={`preset-chip ${rho > 0.65 ? 'active' : ''}`}
          onClick={() => setRho(0.8)}
        >
          Strong Positive (ρ = +0.8)
        </button>
        <button
          type="button"
          className={`preset-chip ${rho < -0.65 ? 'active' : ''}`}
          onClick={() => setRho(-0.75)}
        >
          Strong Negative (ρ = −0.75)
        </button>
      </div>

      <div className="lab-controls">
        <label className="slider-control">
          <div className="slider-header">
            <span>Correlation (ρ)</span>
            <span className="slider-val">{rho.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-0.88}
            max={0.88}
            step={0.02}
            value={rho}
            onChange={(e) => setRho(Number(e.target.value))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span style={{ color: 'var(--chart-blue, light-dark(#0284c7, #38bdf8))' }}>Condition Slice (X = x₀)</span>
            <span className="slider-val">{sliceX.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1.8}
            max={1.8}
            step={0.05}
            value={sliceX}
            onChange={(e) => setSliceX(Number(e.target.value))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span>Spread (σ)</span>
            <span className="slider-val">{sigma.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.65}
            max={1.45}
            step={0.05}
            value={sigma}
            onChange={(e) => setSigma(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
};
