import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { AgentCanvasParam, AgentCanvasSpec, UserStroke } from '../utils/tutorProtocol';
import type { TutorImageAttachment } from '../utils/tutorClient';
import {
  DEFAULT_CANVAS_PAD,
  DEFAULT_X_RANGE,
  DEFAULT_Y_RANGE,
  toMathXY,
} from '../utils/canvas/canvasMath';
import { captureCanvasDataUrl, exportCanvasPng } from '../utils/canvas/canvasExport';
import { useCanvasPlayback } from '../hooks/useCanvasPlayback';
import { useColorScheme } from '../hooks/useColorScheme';

export interface AgentCanvasProps {
  spec: AgentCanvasSpec | null;
  /** Stable identifier so re-renders with equivalent parsed specs never wipe strokes or restart playback */
  specKey?: string;
  variant?: 'inline' | 'split';
  expanded?: boolean;
  initialStrokes?: UserStroke[];
  onStrokesChange?: (strokes: UserStroke[]) => void;
  onToggleExpand?: () => void;
  onClose?: () => void;
  onRequestIllustration?: () => void;
  onAskAboutSketch?: (prompt: string, snapshot?: TutorImageAttachment) => void;
}

const DARK_PEN_COLORS = ['#38bdf8', '#ff9f0a', '#ff375f', '#30d158', '#f5f5f7'];
const LIGHT_PEN_COLORS = ['#0284c7', '#d97706', '#e11d48', '#059669', '#0f172a'];

function buildDefaultParamValues(params?: AgentCanvasParam[]): Record<string, number> {
  if (!params || params.length === 0) return {};
  const map: Record<string, number> = {};
  for (const p of params) {
    map[p.name] = p.default;
  }
  return map;
}

function resolveSliderStep(p: AgentCanvasParam): number {
  if (p.step && p.step > 0) return p.step;
  const span = p.max - p.min;
  if (span <= 2) return 0.05;
  if (span <= 10) return 0.1;
  if (span <= 50) return 0.5;
  return 1;
}

export const AgentCanvas: React.FC<AgentCanvasProps> = ({
  spec,
  specKey,
  variant = 'split',
  expanded = false,
  initialStrokes,
  onStrokesChange,
  onToggleExpand,
  onClose,
  onRequestIllustration,
  onAskAboutSketch,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { resolvedTheme } = useColorScheme();
  const isLight = resolvedTheme === 'light';
  const isLightRef = useRef<boolean>(isLight);
  isLightRef.current = isLight;

  const penColors = isLight ? LIGHT_PEN_COLORS : DARK_PEN_COLORS;

  const resolvedSpecKey = specKey ?? (spec ? JSON.stringify(spec) : '__blank__');
  const totalSteps = spec?.steps.length ?? 0;

  const [sketchMode, setSketchMode] = useState(false);
  const [penColor, setPenColor] = useState(penColors[0]);
  const [strokes, setStrokes] = useState<UserStroke[]>(() => initialStrokes ?? []);
  const [hoverCoord, setHoverCoord] = useState<[number, number] | null>(null);
  const [paramValues, setParamValues] = useState<Record<string, number>>(() =>
    buildDefaultParamValues(spec?.params)
  );

  const strokesRef = useRef<UserStroke[]>(strokes);
  strokesRef.current = strokes;
  const activeStrokeRef = useRef<UserStroke | null>(null);
  const hoverCoordRef = useRef<[number, number] | null>(null);
  const paramValuesRef = useRef<Record<string, number>>(paramValues);
  paramValuesRef.current = paramValues;

  const xRange: [number, number] = spec?.xRange ?? DEFAULT_X_RANGE;
  const yRange: [number, number] = spec?.yRange ?? DEFAULT_Y_RANGE;
  const showAxes = spec ? spec.showAxes !== false : true;
  const rangeRef = useRef({ xRange, yRange });
  rangeRef.current = { xRange, yRange };

  const { activeStep, playing, sizeRef, kickPaint, handleReplay, handleTogglePlay, goToStep } =
    useCanvasPlayback({
      spec,
      resolvedSpecKey,
      canvasRef,
      hostRef,
      strokesRef,
      activeStrokeRef,
      hoverCoordRef,
      paramValuesRef,
      isLightRef,
    });

  // Sync strokes and parameter defaults when switching to a different illustration
  const initialStrokesRef = useRef(initialStrokes);
  initialStrokesRef.current = initialStrokes;
  useEffect(() => {
    setStrokes(initialStrokesRef.current ?? []);
    setParamValues(buildDefaultParamValues(spec?.params));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSpecKey]);

  // Repaint on strokes, paramValues, spec, or Light/Dark theme change
  useEffect(() => {
    kickPaint();
  }, [strokes, paramValues, spec, isLight, kickPaint]);

  const updateStrokes = useCallback(
    (updater: (prev: UserStroke[]) => UserStroke[]) => {
      setStrokes((prev) => {
        const next = updater(prev);
        onStrokesChange?.(next);
        return next;
      });
    },
    [onStrokesChange]
  );

  const clientToMathXY = useCallback((clientX: number, clientY: number): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const { xRange: xr, yRange: yr } = rangeRef.current;
    return toMathXY(px, py, rect.width, rect.height, xr, yr, DEFAULT_CANVAS_PAD);
  }, []);

  const handleExportPng = () => {
    void exportCanvasPng({
      spec,
      activeStep,
      strokes,
      paramValues,
      isLight,
      stageWidth: sizeRef.current.w,
      stageHeight: sizeRef.current.h,
    });
  };

  const handleSendSketchToAgent = () => {
    if (!onAskAboutSketch || strokes.length === 0) return;
    const summary = strokes
      .map((s, idx) => {
        const first = s.points[0];
        const last = s.points[s.points.length - 1];
        const xs = s.points.map((p) => p[0]);
        const ys = s.points.map((p) => p[1]);
        const minX = Math.min(...xs).toFixed(1);
        const maxX = Math.max(...xs).toFixed(1);
        const minY = Math.min(...ys).toFixed(1);
        const maxY = Math.max(...ys).toFixed(1);
        return `Stroke ${idx + 1}: (${first[0].toFixed(1)}, ${first[1].toFixed(1)})→(${last[0].toFixed(1)}, ${last[1].toFixed(1)}), x∈[${minX},${maxX}], y∈[${minY},${maxY}]`;
      })
      .join('; ');

    const dataUrl = captureCanvasDataUrl({
      spec,
      activeStep,
      strokes,
      paramValues,
      isLight,
      stageWidth: sizeRef.current.w,
      stageHeight: sizeRef.current.h,
    });

    const snapshot: TutorImageAttachment | undefined = dataUrl
      ? {
          name: `${(spec?.title || 'whiteboard-sketch').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
          mimeType: 'image/png',
          dataUrl,
        }
      : undefined;

    const prompt = `Look at the region I just sketched on "${spec?.title || 'Math Whiteboard'}" (${summary}). Explain what is happening where I marked!`;
    onAskAboutSketch(prompt, snapshot);
  };

  const hasCustomParams = useMemo(() => {
    if (!spec?.params?.length) return false;
    return spec.params.some((p) => Math.abs((paramValues[p.name] ?? p.default) - p.default) > 1e-6);
  }, [paramValues, spec?.params]);

  const currentCaption = spec?.steps[Math.min(activeStep, Math.max(0, totalSteps - 1))]?.caption;

  return (
    <section
      className={`agent-canvas-dock agent-canvas-dock--${variant}`}
      aria-label="Interactive Agent Math Whiteboard"
    >
      <div className="agent-canvas-head">
        <div className="agent-canvas-title-wrap">
          <span className="agent-canvas-live-dot" aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <h3 className="agent-canvas-title">{spec ? spec.title : 'Math Whiteboard'}</h3>
            {spec?.subtitle && <p className="agent-canvas-sub">{spec.subtitle}</p>}
          </div>
        </div>

        <div className="agent-canvas-actions">
          <button
            type="button"
            className={`canvas-tool-btn ${sketchMode ? 'active' : ''}`}
            onClick={() => setSketchMode((v) => !v)}
            title="Sketch / annotate on whiteboard"
          >
            <Pencil size={13} strokeWidth={1.7} />
            <span>Draw</span>
          </button>
          <button
            type="button"
            className="canvas-icon-btn"
            onClick={handleExportPng}
            title="Save whiteboard as high-res PNG"
            aria-label="Save whiteboard as PNG"
          >
            <Download size={14} strokeWidth={1.7} />
          </button>
          {onToggleExpand && (
            <button
              type="button"
              className="canvas-icon-btn"
              onClick={onToggleExpand}
              title={expanded ? 'Return to inline flow' : 'Pop out side-by-side whiteboard'}
              aria-label={expanded ? 'Return to inline flow' : 'Pop out side-by-side whiteboard'}
            >
              {expanded ? <Minimize2 size={14} strokeWidth={1.8} /> : <Maximize2 size={14} strokeWidth={1.8} />}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="canvas-icon-btn"
              onClick={onClose}
              title="Close split whiteboard"
              aria-label="Close split whiteboard"
            >
              <X size={14} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Canvas Surface */}
      <div
        ref={hostRef}
        className={`agent-canvas-stage ${sketchMode ? 'is-sketching' : ''}`}
      >
        <canvas
          ref={canvasRef}
          className="agent-canvas-el"
          onPointerDown={(e) => {
            if (!sketchMode) return;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore pointer capture failures
            }
            const pt = clientToMathXY(e.clientX, e.clientY);
            if (!pt) return;
            activeStrokeRef.current = { color: penColor, points: [pt] };
            kickPaint();
          }}
          onPointerMove={(e) => {
            const pt = clientToMathXY(e.clientX, e.clientY);
            if (!pt) return;
            hoverCoordRef.current = pt;
            if (showAxes) {
              setHoverCoord([Number(pt[0].toFixed(1)), Number(pt[1].toFixed(1))]);
            }
            if (sketchMode && activeStrokeRef.current) {
              activeStrokeRef.current.points.push(pt);
            }
            kickPaint();
          }}
          onPointerUp={(e) => {
            if (activeStrokeRef.current) {
              const finished = activeStrokeRef.current;
              activeStrokeRef.current = null;
              if (finished.points.length > 1) {
                updateStrokes((prev) => [...prev, finished]);
              }
            }
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
          }}
          onPointerCancel={() => {
            activeStrokeRef.current = null;
            hoverCoordRef.current = null;
            setHoverCoord(null);
            kickPaint();
          }}
          onPointerLeave={() => {
            hoverCoordRef.current = null;
            setHoverCoord(null);
            kickPaint();
          }}
        />

        {/* Floating coordinate readout */}
        {showAxes && hoverCoord && (
          <div className="agent-canvas-coord" aria-hidden="true">
            ({hoverCoord[0].toFixed(1)}, {hoverCoord[1].toFixed(1)})
          </div>
        )}

        {/* Blank canvas empty CTA */}
        {!spec && strokes.length === 0 && onRequestIllustration && (
          <div className="agent-canvas-blank-cta">
            <button
              type="button"
              className="canvas-cta-pill"
              onClick={onRequestIllustration}
            >
              <Sparkles size={14} strokeWidth={1.7} />
              <span>Ask Agent to illustrate this screen</span>
            </button>
          </div>
        )}
      </div>

      {/* Interactive Parameter Sliders Bar (when spec.params is provided) */}
      {spec?.params && spec.params.length > 0 && (
        <div
          className="agent-canvas-params-bar"
          aria-label="Interactive diagram parameters"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '8px 12px',
            borderTop: '1px solid var(--separator)',
            background: 'var(--bg-surface-secondary)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 650,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: 'var(--text-tertiary)',
              }}
            >
              Interactive Parameters
            </span>
            {hasCustomParams && (
              <button
                type="button"
                className="canvas-mini-btn"
                onClick={() => setParamValues(buildDefaultParamValues(spec.params))}
                title="Reset parameters to default values"
              >
                <RotateCcw size={11} strokeWidth={1.8} /> Reset
              </button>
            )}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                spec.params.length > 1 ? 'repeat(auto-fit, minmax(150px, 1fr))' : '1fr',
              gap: '8px 14px',
            }}
          >
            {spec.params.map((p) => {
              const curVal = paramValues[p.name] ?? p.default;
              const step = resolveSliderStep(p);
              return (
                <label
                  key={p.name}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px',
                    fontSize: '11.5px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                    }}
                  >
                    <span style={{ fontWeight: 550, color: 'var(--text-primary)' }}>
                      {p.label || p.name}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontVariantNumeric: 'tabular-nums',
                        color: 'var(--accent-primary)',
                        fontWeight: 600,
                      }}
                    >
                      {Number(curVal.toFixed(2))}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={p.min}
                    max={p.max}
                    step={step}
                    value={curVal}
                    aria-label={p.label || p.name}
                    style={{
                      width: '100%',
                      accentColor: 'var(--accent-primary)',
                      cursor: 'pointer',
                      margin: 0,
                    }}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      if (Number.isFinite(nextVal)) {
                        setParamValues((prev) => ({ ...prev, [p.name]: nextVal }));
                      }
                    }}
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Sketch toolbar when Draw mode is active */}
      {sketchMode && (
        <div className="agent-canvas-sketch-bar">
          <div className="canvas-swatches">
            {penColors.map((col) => (
              <button
                key={col}
                type="button"
                className={`canvas-swatch ${penColor === col ? 'active' : ''}`}
                style={{ backgroundColor: col }}
                onClick={() => setPenColor(col)}
                aria-label={`Select ink color ${col}`}
              />
            ))}
          </div>
          <div className="canvas-sketch-actions">
            {strokes.length > 0 && (
              <>
                <button
                  type="button"
                  className="canvas-mini-btn"
                  onClick={() => updateStrokes((prev) => prev.slice(0, -1))}
                  title="Undo last stroke"
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="canvas-mini-btn"
                  onClick={() => updateStrokes(() => [])}
                  title="Clear sketch"
                >
                  <Eraser size={12} strokeWidth={1.75} /> Clear
                </button>
                {onAskAboutSketch && (
                  <button
                    type="button"
                    className="canvas-mini-btn canvas-mini-btn--primary"
                    onClick={handleSendSketchToAgent}
                  >
                    <Sparkles size={12} strokeWidth={1.75} /> Ask about sketch
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Playback controls + step caption */}
      {spec && totalSteps > 0 && (
        <div className="agent-canvas-footer">
          {currentCaption && <p className="agent-canvas-caption">{currentCaption}</p>}
          <div className="agent-canvas-controls">
            <div className="canvas-play-group">
              <button
                type="button"
                className="canvas-icon-btn"
                onClick={handleTogglePlay}
                title={playing ? 'Pause' : 'Play animation'}
                aria-label={playing ? 'Pause' : 'Play animation'}
              >
                {playing ? <Pause size={13} strokeWidth={1.8} /> : <Play size={13} strokeWidth={1.8} />}
              </button>
              <button
                type="button"
                className="canvas-icon-btn"
                onClick={handleReplay}
                title="Replay from step 1"
                aria-label="Replay from step 1"
              >
                <RotateCcw size={13} strokeWidth={1.8} />
              </button>
            </div>

            {totalSteps > 1 && (
              <div className="canvas-step-nav">
                <button
                  type="button"
                  className="canvas-icon-btn"
                  disabled={activeStep <= 0}
                  onClick={() => goToStep(Math.max(0, activeStep - 1))}
                  aria-label="Previous drawing step"
                >
                  <ChevronLeft size={13} strokeWidth={1.8} />
                </button>
                <div className="canvas-step-dots">
                  {spec.steps.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`canvas-step-dot ${idx === activeStep ? 'active' : idx < activeStep ? 'done' : ''}`}
                      onClick={() => goToStep(idx)}
                      aria-label={`Jump to step ${idx + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="canvas-icon-btn"
                  disabled={activeStep >= totalSteps - 1}
                  onClick={() => goToStep(Math.min(totalSteps - 1, activeStep + 1))}
                  aria-label="Next drawing step"
                >
                  <ChevronRight size={13} strokeWidth={1.8} />
                </button>
              </div>
            )}

            <span className="canvas-step-counter">
              {activeStep + 1}/{totalSteps}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
