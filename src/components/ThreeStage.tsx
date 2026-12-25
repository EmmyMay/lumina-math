import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, Pause, Play, RotateCw } from 'lucide-react';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target?: [number, number, number];
}

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  flyTo: (position: [number, number, number], target?: [number, number, number]) => void;
}

interface ThreeStageProps {
  ariaLabel: string;
  initialCamera?: [number, number, number];
  initialTarget?: [number, number, number];
  fov?: number;
  cameraPresets?: CameraPreset[];
  activeCameraPresetId?: string;
  onSelectCameraPreset?: (id: string) => void;
  playing?: boolean;
  onTogglePlay?: () => void;
  topOverlay?: React.ReactNode;
  bottomOverlay?: React.ReactNode;
  className?: string;
  /**
   * Called once on mount to populate the scene.
   * Return an object with optional `update(dt, elapsed)` and `dispose()` hooks.
   */
  onSetup: (ctx: ThreeSceneContext) => {
    update?: (dt: number, elapsed: number) => void;
    dispose?: () => void;
  } | void;
}

export const ThreeStage: React.FC<ThreeStageProps> = ({
  ariaLabel,
  initialCamera = [4.6, 3.6, 5.4],
  initialTarget = [0, 0, 0],
  fov = 40,
  cameraPresets,
  activeCameraPresetId,
  onSelectCameraPreset,
  playing,
  onTogglePlay,
  topOverlay,
  bottomOverlay,
  className,
  onSetup,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const flyToRef = useRef<
    ((pos: [number, number, number], target?: [number, number, number]) => void) | null
  >(null);
  const onSetupRef = useRef(onSetup);
  onSetupRef.current = onSetup;

  // Imperatively fly camera when activeCameraPresetId changes
  useEffect(() => {
    if (!activeCameraPresetId || !cameraPresets || !flyToRef.current) return;
    const preset = cameraPresets.find((p) => p.id === activeCameraPresetId);
    if (preset) {
      flyToRef.current(preset.position, preset.target ?? [0, 0, 0]);
    }
  }, [activeCameraPresetId, cameraPresets]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x090b10, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.className = 'three-canvas';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', ariaLabel);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090b10, 0.022);

    const rect = host.getBoundingClientRect();
    const width = Math.max(rect.width, 300);
    const height = Math.max(rect.height, 260);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 120);
    camera.position.set(initialCamera[0], initialCamera[1], initialCamera[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 2.2;
    controls.maxDistance = 24;
    controls.target.set(initialTarget[0], initialTarget[1], initialTarget[2]);
    controls.update();

    // Studio lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x111827, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    fillLight.position.set(-7, 4, -5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.35);
    rimLight.position.set(2, -6, -8);
    scene.add(rimLight);

    // Smooth camera fly-to tween state
    let flyActive = false;
    const flyGoalPos = new THREE.Vector3();
    const flyGoalTarget = new THREE.Vector3();

    const flyTo = (pos: [number, number, number], target: [number, number, number] = [0, 0, 0]) => {
      flyGoalPos.set(pos[0], pos[1], pos[2]);
      flyGoalTarget.set(target[0], target[1], target[2]);
      flyActive = true;
    };
    flyToRef.current = flyTo;

    const onControlStart = () => {
      flyActive = false;
      setHasInteracted(true);
    };
    controls.addEventListener('start', onControlStart);

    const hooks = onSetupRef.current({ scene, camera, renderer, controls, flyTo }) || {};

    // ResizeObserver for crisp layout adaptation (refresh pixelRatio for Retina <-> external displays)
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let isVisible = true;
    let isPageVisible = !document.hidden;
    let disposed = false;

    const animate = (now: number) => {
      rafId = 0;
      if (disposed || !isVisible || !isPageVisible) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += reducedMotion ? 0 : dt;

      if (flyActive) {
        const alpha = reducedMotion ? 1 : 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(flyGoalPos, alpha);
        controls.target.lerp(flyGoalTarget, alpha);
        if (
          camera.position.distanceTo(flyGoalPos) < 0.015 &&
          controls.target.distanceTo(flyGoalTarget) < 0.015
        ) {
          camera.position.copy(flyGoalPos);
          controls.target.copy(flyGoalTarget);
          flyActive = false;
        }
      }

      controls.update();
      hooks.update?.(dt, elapsed);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (!disposed && isVisible && isPageVisible && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry ? entry.isIntersecting : true;
        if (isVisible) startLoop();
        else stopLoop();
      },
      { rootMargin: '60px' }
    );
    intersectionObserver.observe(host);

    const onVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      startLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      hooks.dispose?.();

      const disposeMaterial = (material: THREE.Material) => {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        material.dispose();
      };

      // Dispose remaining scene resources safely (including InstancedMesh, textures & Sprites)
      scene.traverse((obj) => {
        if (obj instanceof THREE.InstancedMesh) {
          obj.dispose();
        }
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach(disposeMaterial);
          } else if (obj.material) {
            disposeMaterial(obj.material);
          }
        } else if (obj instanceof THREE.Sprite) {
          if (obj.material) {
            disposeMaterial(obj.material);
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      flyToRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResetView = () => {
    if (cameraPresets && cameraPresets.length > 0) {
      onSelectCameraPreset?.(cameraPresets[0].id);
      flyToRef.current?.(cameraPresets[0].position, cameraPresets[0].target ?? [0, 0, 0]);
    } else {
      flyToRef.current?.(initialCamera, initialTarget);
    }
  };

  return (
    <div className={`three-stage ${className ?? ''}`}>
      <div ref={hostRef} className="three-host" />

      {webglError && (
        <div className="shader-fallback">
          <p className="type-title-3">3D WebGL viewport unavailable</p>
          <p className="type-footnote" style={{ color: 'rgba(255,255,255,0.68)', marginTop: '6px' }}>
            Switch to 2D Plane mode above to continue exploring interactively.
          </p>
        </div>
      )}

      {topOverlay && <div className="shader-hud">{topOverlay}</div>}

      <div className="three-bottom-hud">
        <div className="three-cam-strip">
          {cameraPresets && cameraPresets.length > 0 ? (
            cameraPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`three-cam-chip ${activeCameraPresetId === preset.id ? 'active' : ''}`}
                onClick={() => {
                  setHasInteracted(true);
                  onSelectCameraPreset?.(preset.id);
                  flyToRef.current?.(preset.position, preset.target ?? [0, 0, 0]);
                }}
              >
                {preset.label}
              </button>
            ))
          ) : (
            <span className="three-hint-pill">
              <Box size={13} strokeWidth={1.7} />
              {hasInteracted ? '3D Orbit Active' : 'Drag to orbit · Scroll to zoom'}
            </span>
          )}
        </div>

        <div className="three-action-strip">
          {bottomOverlay}
          {onTogglePlay && (
            <button
              type="button"
              className="three-icon-chip"
              aria-label={playing ? 'Pause animation' : 'Play animation'}
              title={playing ? 'Pause animation' : 'Play animation'}
              onClick={onTogglePlay}
            >
              {playing ? <Pause size={13} strokeWidth={1.8} /> : <Play size={13} strokeWidth={1.8} />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
          )}
          <button
            type="button"
            className="three-icon-chip"
            aria-label="Reset 3D camera"
            title="Reset 3D camera"
            onClick={handleResetView}
          >
            <RotateCw size={13} strokeWidth={1.8} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
