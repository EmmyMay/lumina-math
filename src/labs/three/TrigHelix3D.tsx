import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeStage, type CameraPreset } from '../../components/ThreeStage';
import type { LabProps } from '../../types/math';

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Helix', position: [4.8, 3.3, 4.9], target: [0, 0, 0] },
  { id: 'circle', label: 'Circle View', position: [0.01, 0.01, 7.2], target: [0, 0, 0] },
  { id: 'sine', label: 'Sine Side', position: [7.2, 0.01, 0.01], target: [0, 0, 0] },
  { id: 'cosine', label: 'Cosine Top', position: [0.01, 7.2, 0.01], target: [0, 0, 0] },
];

const HELIX_SAMPLES = 150;
const Z_SPAN = 5.4;

/** Helper: orient an InstancedMesh of unit-height cylinders along polyline segments */
function makeTubeChain(count: number, radius: number, color: number, opacity = 1): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 8, 1, false);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

const _up = new THREE.Vector3(0, 1, 0);
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();

function setSegmentInstance(
  mesh: THREE.InstancedMesh,
  idx: number,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number
) {
  _p0.set(x0, y0, z0);
  _p1.set(x1, y1, z1);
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
  _scale.set(1, len + 0.012, 1);
  _mat.compose(_mid, _quat, _scale);
  mesh.setMatrixAt(idx, _mat);
}

export const TrigHelix3D: React.FC<
  LabProps & { externalPresetId?: string; externalCameraPreset?: string; externalPresetSeq?: number }
> = ({
  onMilestone,
  externalPresetId,
  externalCameraPreset,
  externalPresetSeq,
}) => {
  const [freq, setFreq] = useState(1.5);
  const [amp, setAmp] = useState(1.15);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [camPreset, setCamPreset] = useState('iso');

  const freqRef = useRef(freq);
  freqRef.current = freq;
  const ampRef = useRef(amp);
  ampRef.current = amp;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    if (!externalPresetId) return;
    if (externalPresetId === 'circle') {
      setCamPreset('circle');
    } else if (externalPresetId === 'sine') {
      setCamPreset('sine');
    } else if (externalPresetId === 'cosine') {
      setCamPreset('cosine');
    } else if (externalPresetId === 'fast') {
      setCamPreset('iso');
      setFreq(2.6);
      setAmp(1.15);
    } else {
      setCamPreset('iso');
      setFreq(1.5);
      setAmp(1.15);
    }
  }, [externalPresetId, externalPresetSeq]);

  useEffect(() => {
    if (externalCameraPreset && CAMERA_PRESETS.some((p) => p.id === externalCameraPreset)) {
      setCamPreset(externalCameraPreset);
    }
  }, [externalCameraPreset, externalPresetSeq]);

  const insight = useMemo(() => {
    if (camPreset === 'circle') {
      return 'Looking straight down the time axis, the 3D corkscrew collapses into a pure Unit Circle! Cosine is horizontal, Sine is vertical.';
    }
    if (camPreset === 'sine') {
      return 'From the side, you only see the vertical shadow of the spinning dot — that shadow IS the Sine wave y = A·sin(ωt + φ).';
    }
    if (camPreset === 'cosine') {
      return 'From above, you only see the horizontal shadow — that shadow IS the Cosine wave x = A·cos(ωt + φ), identical to Sine shifted by 90°.';
    }
    return 'A wave is just a circle moving forward through time. Click "Circle View", "Sine Side", or "Cosine Top" below to watch one 3D helix become all three.';
  }, [camPreset]);

  return (
    <div className="lab-3d-wrap">
      <ThreeStage
        ariaLabel="Interactive 3D Euler Helix showing Unit Circle, Sine, and Cosine projections"
        initialCamera={[4.8, 3.3, 4.9]}
        initialTarget={[0, 0, 0]}
        cameraPresets={CAMERA_PRESETS}
        activeCameraPresetId={camPreset}
        onSelectCameraPreset={(id) => {
          setCamPreset(id);
          if (id === 'sine' || id === 'cosine') onMilestone?.(0);
        }}
        playing={playing}
        onTogglePlay={() => setPlaying((p) => !p)}
        topOverlay={
          <>
            <div className="shader-pill">
              <span style={{ color: '#c084fc' }}>e^(iωt)</span>
              <span>=</span>
              <span style={{ color: '#38bdf8' }}>cos</span>
              <span>+ i·</span>
              <span style={{ color: '#fb7185' }}>sin</span>
            </div>
            <div className="shader-pill">
              <span>ω = {freq.toFixed(1)}</span>
              <span>·</span>
              <span>A = {amp.toFixed(2)}</span>
            </div>
          </>
        }
        onSetup={({ scene }) => {
          const wallX = -2.2;
          const floorY = -1.9;
          const frontZ = Z_SPAN / 2;

          // Subtle translucent projection planes with crisp grid lines
          const floorPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(4.4, Z_SPAN),
            new THREE.MeshBasicMaterial({
              color: 0x0f172a,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          floorPlane.rotation.x = -Math.PI / 2;
          floorPlane.position.set(0, floorY, 0);
          scene.add(floorPlane);

          const sidePlane = new THREE.Mesh(
            new THREE.PlaneGeometry(Z_SPAN, 3.8),
            new THREE.MeshBasicMaterial({
              color: 0x131826,
              transparent: true,
              opacity: 0.52,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          sidePlane.rotation.y = Math.PI / 2;
          sidePlane.position.set(wallX, 0, 0);
          scene.add(sidePlane);

          // Central time axis & wall centerlines
          const makeAxis = (p1: [number, number, number], p2: [number, number, number], hex: number) =>
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]),
              new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.5 })
            );
          scene.add(
            makeAxis([0, 0, -frontZ - 0.25], [0, 0, frontZ + 0.25], 0x64748b),
            makeAxis([wallX, 0, -frontZ], [wallX, 0, frontZ], 0xfb7185),
            makeAxis([0, floorY, -frontZ], [0, floorY, frontZ], 0x38bdf8)
          );

          // Thick glowing 3D tube chains (zero 1px hairline artifacts!)
          const segs = HELIX_SAMPLES - 1;
          const helixTube = makeTubeChain(segs, 0.036, 0xc084fc);
          const sinTube = makeTubeChain(segs, 0.028, 0xfb7185);
          const cosTube = makeTubeChain(segs, 0.028, 0x38bdf8);
          scene.add(helixTube, sinTube, cosTube);

          // Front unit circle torus ring (scaled dynamically by Amplitude A)
          const circleTorus = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.024, 12, 84),
            new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 })
          );
          circleTorus.position.z = frontZ;
          scene.add(circleTorus);

          // Thick rotating radius arm + projection rays
          const armTube = makeTubeChain(1, 0.026, 0xf8fafc);
          const raySinTube = makeTubeChain(1, 0.015, 0xfb7185, 0.72);
          const rayCosTube = makeTubeChain(1, 0.015, 0x38bdf8, 0.72);
          scene.add(armTube, raySinTube, rayCosTube);

          // Glowing head orbs
          const mainOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.115, 24, 24),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          const sinOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0xfb7185 })
          );
          const cosOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          scene.add(mainOrb, sinOrb, cosOrb);

          let simTime = 0;
          let prevSignature = '';

          return {
            update: (dt) => {
              if (playingRef.current) simTime += dt * 1.45;
              const w = freqRef.current;
              const A = ampRef.current;
              const ph = phaseRef.current;

              const signature = `${simTime}|${w}|${A}|${ph}`;
              if (signature === prevSignature) return;
              prevSignature = signature;

              circleTorus.scale.set(A, A, 1);

              let px = 0;
              let py = 0;
              let pz = -frontZ;

              for (let i = 0; i < HELIX_SAMPLES; i++) {
                const u = i / (HELIX_SAMPLES - 1);
                const z = -frontZ + u * Z_SPAN;
                const theta = (u - 1) * Math.PI * 2 * w + simTime + ph;
                const x = Math.cos(theta) * A;
                const y = Math.sin(theta) * A;

                if (i > 0) {
                  setSegmentInstance(helixTube, i - 1, px, py, pz, x, y, z);
                  setSegmentInstance(sinTube, i - 1, wallX, py, pz, wallX, y, z);
                  setSegmentInstance(cosTube, i - 1, px, floorY, pz, x, floorY, z);
                }
                px = x; py = y; pz = z;
              }
              helixTube.instanceMatrix.needsUpdate = true;
              sinTube.instanceMatrix.needsUpdate = true;
              cosTube.instanceMatrix.needsUpdate = true;

              const headAngle = simTime + ph;
              const hx = Math.cos(headAngle) * A;
              const hy = Math.sin(headAngle) * A;

              mainOrb.position.set(hx, hy, frontZ);
              sinOrb.position.set(wallX, hy, frontZ);
              cosOrb.position.set(hx, floorY, frontZ);

              setSegmentInstance(armTube, 0, 0, 0, frontZ, hx, hy, frontZ);
              setSegmentInstance(raySinTube, 0, hx, hy, frontZ, wallX, hy, frontZ);
              setSegmentInstance(rayCosTube, 0, hx, hy, frontZ, hx, floorY, frontZ);
              armTube.instanceMatrix.needsUpdate = true;
              raySinTube.instanceMatrix.needsUpdate = true;
              rayCosTube.instanceMatrix.needsUpdate = true;
            },
          };
        }}
      />

      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: '#c084fc' }} />
        <p>{insight}</p>
      </div>

      <div className="lab-controls">
        <label className="slider-control">
          <div className="slider-header">
            <span>Frequency (ω)</span>
            <span className="slider-val">{freq.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={3.5}
            step={0.1}
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span>Amplitude (A)</span>
            <span className="slider-val">{amp.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={1.55}
            step={0.05}
            value={amp}
            onChange={(e) => setAmp(Number(e.target.value))}
          />
        </label>

        <label className="slider-control">
          <div className="slider-header">
            <span>Phase Shift (φ)</span>
            <span className="slider-val">{Math.round((phase * 180) / Math.PI)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.PI * 2}
            step={0.05}
            value={phase}
            onChange={(e) => setPhase(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
};
