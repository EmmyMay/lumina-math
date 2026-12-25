import React, { useEffect, useId, useState } from 'react';
import type { QuestionKind, QuestionVisual as QuestionVisualSpec } from '../types/math';
import { parsePointPair } from '../utils/mathEval';

interface QuestionVisualProps {
  visual: QuestionVisualSpec;
  kind?: QuestionKind;
  disabled?: boolean;
  value?: string;
  correctAnswer?: string;
  showSolution?: boolean;
  onChangeValue?: (val: string) => void;
}

/**
 * Theme-aware palette for QuestionVisual SVGs using CSS custom properties & light-dark()
 * so diagrams read cleanly in both Light and Dark modes.
 */
const VIS = {
  bg: 'var(--vis-bg, light-dark(#ffffff, #0b0d13))',
  border: 'var(--border-control, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.09)))',
  grid: 'var(--vis-grid, light-dark(#e2e8f0, #1e293b))',
  axis: 'var(--vis-axis, light-dark(#64748b, #64748b))',
  tick: 'var(--vis-tick, light-dark(#475569, #94a3b8))',
  ink: 'var(--text-primary, light-dark(#1d1d1f, #f5f5f7))',
  muted: 'var(--text-secondary, light-dark(#475569, #94a3b8))',
  blue: 'var(--vis-blue, light-dark(#0284c7, #38bdf8))',
  blueText: 'var(--vis-blue-text, light-dark(#0369a1, #e0f2fe))',
  green: 'var(--vis-green, light-dark(#059669, #34d399))',
  greenText: 'var(--vis-green-text, light-dark(#065f46, #a7f3d0))',
  amber: 'var(--vis-amber, light-dark(#d97706, #fbbf24))',
  amberText: 'var(--vis-amber-text, light-dark(#92400e, #fde68a))',
  rose: 'var(--vis-rose, light-dark(#e11d48, #fb7185))',
  purple: 'var(--vis-purple, light-dark(#7c3aed, #c084fc))',
  accent: 'var(--accent-primary, light-dark(#007aff, #0a84ff))',
  pinStroke: 'var(--vis-pin-stroke, light-dark(#ffffff, #ffffff))',
  panelA: 'var(--vis-panel-a, light-dark(#e2e8f0, #1e293b))',
  panelB: 'var(--vis-panel-b, light-dark(#f1f5f9, #111827))',
} as const;

const SVG_SURFACE_STYLE: React.CSSProperties = {
  background: VIS.bg,
  borderColor: VIS.border,
};

function computeNumberLineSteps(span: number, isInteractive: boolean): { tickStep: number; labelStep: number } {
  if (isInteractive || span <= 16) {
    return { tickStep: 1, labelStep: 1 };
  }
  if (span <= 20) {
    return { tickStep: 1, labelStep: 2 };
  }
  if (span <= 40) {
    return { tickStep: 2, labelStep: 5 };
  }
  if (span <= 100) {
    return { tickStep: 5, labelStep: 10 };
  }
  if (span <= 200) {
    // e.g. 0..180 degrees -> ticks every 15°, labels at 0, 30, 60, 90, 120, 150, 180 (zero overlap!)
    return { tickStep: 15, labelStep: 30 };
  }
  const rawStep = span / 10;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const nice = norm <= 1.5 ? 1 : norm <= 3.5 ? 2 : norm <= 7.5 ? 5 : 10;
  const tickStep = nice * mag;
  return { tickStep, labelStep: tickStep * 2 };
}

export const QuestionVisual: React.FC<QuestionVisualProps> = ({
  visual,
  kind,
  disabled = false,
  value = '',
  correctAnswer,
  showSolution = false,
  onChangeValue,
}) => {
  // Unique per-instance clipPath ID so multiple coordinate graphs never collide
  const graphClipId = useId();

  // Interactive tile state for shade-grid questions
  const [shadedTiles, setShadedTiles] = useState<number[]>([]);
  const [hoverPt, setHoverPt] = useState<[number, number] | null>(null);

  // Reset tile selection when visual dimensions or value reset
  useEffect(() => {
    if (!value) {
      setShadedTiles([]);
    }
  }, [value, visual]);

  /* -------------------------------------------------------------------------
     1. NUMBER LINE (read-only OR interactive click-to-plot)
     ------------------------------------------------------------------------- */
  if (visual.type === 'number-line') {
    const isInteractive = kind === 'plot-number-line';
    const { min, max, start, jump, highlight, label } = visual;
    const span = Math.max(1, max - min);
    const padX = 28;
    const width = 460;
    const innerW = width - padX * 2;
    const toX = (n: number) => padX + ((n - min) / span) * innerW;
    const axisY = 66;

    const selectedNum = value.trim() !== '' && !Number.isNaN(Number(value)) ? Number(value) : null;
    const targetNum =
      showSolution && correctAnswer && !Number.isNaN(Number(correctAnswer))
        ? Number(correctAnswer)
        : null;

    const { tickStep, labelStep } = computeNumberLineSteps(span, isInteractive);
    const ticks: number[] = [];
    const firstTick = Math.ceil(min / tickStep) * tickStep;
    for (let n = firstTick; n <= max + 1e-9; n += tickStep) {
      ticks.push(Math.round(n * 1e6) / 1e6);
    }
    if (ticks[0] !== min) ticks.unshift(min);
    if (ticks[ticks.length - 1] !== max) ticks.push(max);

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">
            {isInteractive ? 'Click a tick on the number line to plot' : label || 'Number line'}
          </span>
          {isInteractive && (
            <span className="q-visual-readout tabular">
              {selectedNum !== null ? `Selected: ${selectedNum}` : 'No point plotted yet'}
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 460 106"
          className="q-visual-svg"
          style={SVG_SURFACE_STYLE}
          role="img"
          aria-label={label || 'Number line diagram'}
        >
          {/* Zero reference guide */}
          {min <= 0 && max >= 0 && (
            <line
              x1={toX(0)}
              y1="14"
              x2={toX(0)}
              y2="92"
              stroke={VIS.amber}
              strokeOpacity="0.32"
              strokeDasharray="3 3"
              strokeWidth="1.4"
            />
          )}

          {/* Main axis */}
          <line x1="14" y1={axisY} x2="446" y2={axisY} stroke={VIS.axis} strokeWidth="1.8" />

          {/* Optional directed jump arc */}
          {start !== undefined && jump !== undefined && !isInteractive && (
            (() => {
              const sx = toX(start);
              const ex = toX(start + jump);
              const midX = (sx + ex) / 2;
              const peakY = axisY - Math.min(44, Math.abs(ex - sx) * 0.25 + 16);
              return (
                <g>
                  <path
                    d={`M ${sx} ${axisY} Q ${midX} ${peakY} ${ex} ${axisY}`}
                    fill="none"
                    stroke={jump >= 0 ? VIS.blue : VIS.rose}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle cx={sx} cy={axisY} r="5" fill={VIS.amber} />
                  <circle
                    cx={ex}
                    cy={axisY}
                    r="5.5"
                    fill={jump >= 0 ? VIS.blue : VIS.rose}
                    stroke={VIS.pinStroke}
                    strokeWidth="1.5"
                  />
                </g>
              );
            })()
          )}

          {/* Start pin when interactive & start provided */}
          {isInteractive && start !== undefined && (
            <g>
              <circle cx={toX(start)} cy={axisY} r="5" fill={VIS.amber} />
              <text x={toX(start)} y={axisY - 14} textAnchor="middle" fill={VIS.amber} fontSize="10.5" fontFamily="var(--font-mono)">
                start ({start})
              </text>
            </g>
          )}

          {/* Static highlight dot */}
          {highlight !== undefined && !isInteractive && (
            <circle cx={toX(highlight)} cy={axisY} r="6.5" fill={VIS.green} stroke={VIS.pinStroke} strokeWidth="1.8" />
          )}

          {/* Ticks */}
          {ticks.map((n) => {
            const x = toX(n);
            const showLbl =
              n === 0 ||
              n === min ||
              n === max ||
              Math.abs(n % labelStep) < 1e-6;
            const isSel = isInteractive && selectedNum === n;
            const isTarget = isInteractive && targetNum === n;
            return (
              <g
                key={n}
                className={isInteractive && !disabled ? 'q-tick-hit' : undefined}
                onClick={() => {
                  if (isInteractive && !disabled) onChangeValue?.(`${n}`);
                }}
              >
                {isInteractive && !disabled && (
                  <rect x={x - 10} y={axisY - 22} width="20" height="44" fill="transparent" />
                )}
                <line
                  x1={x}
                  y1={n === 0 ? axisY - 9 : axisY - 5}
                  x2={x}
                  y2={n === 0 ? axisY + 9 : axisY + 5}
                  stroke={n === 0 ? VIS.amber : VIS.tick}
                  strokeWidth={n === 0 ? 2 : 1.3}
                />
                {showLbl && (
                  <text
                    x={x}
                    y={axisY + 24}
                    textAnchor="middle"
                    fill={isSel ? VIS.blue : n === 0 ? VIS.amber : VIS.muted}
                    fontSize="10.5"
                    fontWeight={isSel || n === 0 ? 600 : 400}
                    fontFamily="var(--font-mono)"
                  >
                    {n}
                  </text>
                )}
                {isTarget && (
                  <circle cx={x} cy={axisY} r="8" fill={VIS.green} fillOpacity="0.28" stroke={VIS.green} strokeWidth="2" />
                )}
                {isSel && (
                  <circle cx={x} cy={axisY} r="6.5" fill={VIS.accent} stroke={VIS.pinStroke} strokeWidth="2" />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     2. FRACTION / AREA GRID (read-only OR interactive click-to-shade)
     ------------------------------------------------------------------------- */
  if (visual.type === 'fraction-grid') {
    const isInteractive = kind === 'shade-grid';
    const { rows, cols, shaded = 0, secondaryShaded = 0, label } = visual;
    const total = rows * cols;

    const toggleTile = (idx: number) => {
      if (!isInteractive || disabled) return;
      const next = shadedTiles.includes(idx)
        ? shadedTiles.filter((i) => i !== idx)
        : [...shadedTiles, idx];
      setShadedTiles(next);
      onChangeValue?.(next.length > 0 ? `${next.length}/${total}` : '');
    };

    const count = isInteractive ? shadedTiles.length : shaded;

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">
            {isInteractive ? 'Click tiles to shade the target fraction' : label || 'Area model'}
          </span>
          <span className="q-visual-readout tabular">
            {count} / {total} tiles shaded
          </span>
        </div>

        <div
          className="q-fraction-grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            maxWidth: `${Math.min(360, cols * 56)}px`,
          }}
          role="group"
          aria-label={label || 'Fraction grid'}
        >
          {Array.from({ length: total }, (_, idx) => {
            const active = isInteractive ? shadedTiles.includes(idx) : idx < shaded;
            const overlap = !isInteractive && secondaryShaded > 0 && idx < secondaryShaded;
            return (
              <button
                key={idx}
                type="button"
                disabled={!isInteractive || disabled}
                className={`q-grid-tile ${active ? 'shaded' : ''} ${overlap ? 'overlap' : ''} ${isInteractive ? 'clickable' : ''}`}
                aria-pressed={isInteractive ? active : undefined}
                aria-label={`Tile ${idx + 1} of ${total}`}
                onClick={() => toggleTile(idx)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     3. BALANCE SCALE (Algebra Equations)
     ------------------------------------------------------------------------- */
  if (visual.type === 'balance-scale') {
    const { leftX, leftUnits, rightX, rightUnits, rightLabel, label } = visual;
    const renderXGroup = (count: number, startX: number, panEndX: number, hasUnits: boolean, keyPrefix: string) => {
      if (count <= 0) return null;
      const availW = hasUnits ? panEndX - startX - 42 : panEndX - startX - 4;
      const compact = count > 3 && count * 22 > availW;
      if (compact) {
        return (
          <g key={`${keyPrefix}-compact`}>
            <rect x={startX} y={44} width="46" height="26" rx="5" fill={VIS.blue} fillOpacity="0.22" stroke={VIS.blue} strokeWidth="1.5" />
            <text x={startX + 23} y={61} textAnchor="middle" fill={VIS.blueText} fontSize="11.5" fontFamily="var(--font-mono)" fontWeight="600">
              {count}x
            </text>
          </g>
        );
      }
      const step = Math.min(24, Math.floor(availW / Math.max(1, count)));
      const boxW = Math.min(20, Math.max(15, step - 3));
      return Array.from({ length: count }, (_, i) => (
        <g key={`${keyPrefix}-${i}`}>
          <rect x={startX + i * step} y={44} width={boxW} height="26" rx="4" fill={VIS.blue} fillOpacity="0.22" stroke={VIS.blue} strokeWidth="1.5" />
          <text x={startX + i * step + boxW / 2} y={61} textAnchor="middle" fill={VIS.blueText} fontSize="11" fontFamily="var(--font-mono)" fontWeight="600">x</text>
        </g>
      ));
    };
    const rightBadgeText = rightLabel ?? (rightUnits > 0 ? `${rightUnits}` : '');
    const showRightBadge = rightBadgeText.length > 0;

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">{label || 'Balanced equation scale'}</span>
          <span className="q-visual-readout tabular">Both pans are equal</span>
        </div>
        <svg viewBox="0 0 440 112" className="q-visual-svg" style={SVG_SURFACE_STYLE} role="img" aria-label="Equation balance scale">
          <polygon points="220,82 204,104 236,104" fill={VIS.amber} fillOpacity="0.24" stroke={VIS.amber} strokeWidth="1.6" />
          <line x1="64" y1="80" x2="376" y2="80" stroke={VIS.tick} strokeWidth="3" strokeLinecap="round" />
          <line x1="54" y1="74" x2="188" y2="74" stroke={VIS.blue} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="252" y1="74" x2="386" y2="74" stroke={VIS.green} strokeWidth="2.4" strokeLinecap="round" />

          {/* Left x blocks */}
          {renderXGroup(leftX, 60, 184, leftUnits > 0, 'lx')}
          {leftUnits > 0 && (
            <g>
              <rect x="148" y="48" width="36" height="22" rx="5" fill={VIS.amber} fillOpacity="0.22" stroke={VIS.amber} strokeWidth="1.4" />
              <text x="166" y="63" textAnchor="middle" fill={VIS.amberText} fontSize="11.5" fontFamily="var(--font-mono)" fontWeight="600">+{leftUnits}</text>
            </g>
          )}

          {/* Right x blocks */}
          {renderXGroup(rightX, 258, 382, showRightBadge, 'rx')}
          {showRightBadge && (
            <g>
              <rect x={rightX > 0 ? 338 : 292} y="46" width="44" height="24" rx="5" fill={VIS.green} fillOpacity="0.22" stroke={VIS.green} strokeWidth="1.5" />
              <text x={rightX > 0 ? 360 : 314} y="62" textAnchor="middle" fill={VIS.greenText} fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">{rightBadgeText}</text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     4. COORDINATE GRAPH (read-only OR interactive click-to-plot point)
     ------------------------------------------------------------------------- */
  if (visual.type === 'coordinate-graph') {
    const isInteractive = kind === 'plot-point';
    const { min, max, lines, parabola, expCurve, points, riseRun, shadeArea, caption } = visual;
    const size = 280;
    const pad = 28;
    const inner = size - pad * 2;
    const span = max - min;
    const toX = (x: number) => pad + ((x - min) / span) * inner;
    const toY = (y: number) => pad + ((max - y) / span) * inner;

    const selectedPt = isInteractive ? parsePointPair(value) : null;
    const targetPt = isInteractive && showSolution && correctAnswer ? parsePointPair(correctAnswer) : null;

    const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!isInteractive || disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * size;
      const sy = ((e.clientY - rect.top) / rect.height) * size;
      const gx = Math.round(min + ((sx - pad) / inner) * span);
      const gy = Math.round(max - ((sy - pad) / inner) * span);
      const cx = Math.max(min, Math.min(max, gx));
      const cy = Math.max(min, Math.min(max, gy));
      onChangeValue?.(`(${cx}, ${cy})`);
    };

    const handleSvgMove = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!isInteractive || disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * size;
      const sy = ((e.clientY - rect.top) / rect.height) * size;
      const gx = Math.round(min + ((sx - pad) / inner) * span);
      const gy = Math.round(max - ((sy - pad) / inner) * span);
      if (gx >= min && gx <= max && gy >= min && gy <= max) {
        setHoverPt([gx, gy]);
      } else {
        setHoverPt(null);
      }
    };

    const gridTicks: number[] = [];
    for (let k = min; k <= max; k += 1) gridTicks.push(k);
    const labelEvery = span > 16 ? 4 : span > 10 ? 2 : 1;

    const buildParabolaPath = (a: number, b: number, c: number) => {
      const segs: string[] = [];
      let started = false;
      for (let i = 0; i <= 80; i += 1) {
        const x = min + (i / 80) * span;
        const y = a * x * x + b * x + c;
        if (y >= min - 0.5 && y <= max + 0.5) {
          segs.push(`${started ? 'L' : 'M'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          started = true;
        } else {
          started = false;
        }
      }
      return segs.join(' ');
    };

    const buildExpPath = (base: number, scale = 1) => {
      const segs: string[] = [];
      let started = false;
      for (let i = 0; i <= 80; i += 1) {
        const x = min + (i / 80) * span;
        const y = scale * Math.pow(base, x);
        if (y >= min - 0.5 && y <= max + 0.5) {
          segs.push(`${started ? 'L' : 'M'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          started = true;
        } else {
          started = false;
        }
      }
      return segs.join(' ');
    };

    const buildShadePoly = () => {
      if (!shadeArea) return '';
      const pts: string[] = [`${toX(shadeArea.from).toFixed(1)},${toY(0).toFixed(1)}`];
      for (let i = 0; i <= 40; i += 1) {
        const x = shadeArea.from + (i / 40) * (shadeArea.to - shadeArea.from);
        const y =
          shadeArea.fn === 'parabola'
            ? (shadeArea.a ?? 1) * x * x
            : (shadeArea.m ?? 1) * x + (shadeArea.b ?? 0);
        pts.push(`${toX(x).toFixed(1)},${toY(y).toFixed(1)}`);
      }
      pts.push(`${toX(shadeArea.to).toFixed(1)},${toY(0).toFixed(1)}`);
      return pts.join(' ');
    };

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">
            {isInteractive ? 'Click the coordinate grid to plot (x, y)' : caption || 'Coordinate plane'}
          </span>
          {isInteractive && (
            <span className="q-visual-readout tabular">
              {selectedPt
                ? `Plotted: (${selectedPt[0]}, ${selectedPt[1]})`
                : hoverPt
                  ? `Hover: (${hoverPt[0]}, ${hoverPt[1]})`
                  : 'Click a grid point'}
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${size} ${size}`}
          className={`q-visual-svg q-visual-svg--square ${isInteractive && !disabled ? 'clickable' : ''}`}
          style={SVG_SURFACE_STYLE}
          role="img"
          aria-label={caption || 'Coordinate plane graph'}
          onClick={handleSvgClick}
          onMouseMove={handleSvgMove}
          onMouseLeave={() => setHoverPt(null)}
        >
          <defs>
            <clipPath id={graphClipId}>
              <rect x={pad} y={pad} width={inner} height={inner} />
            </clipPath>
          </defs>

          {/* Grid lines */}
          {gridTicks.map((k) => (
            <g key={k}>
              <line x1={toX(k)} y1={pad} x2={toX(k)} y2={size - pad} stroke={k === 0 ? VIS.axis : VIS.grid} strokeWidth={k === 0 ? 1.6 : 1} />
              <line x1={pad} y1={toY(k)} x2={size - pad} y2={toY(k)} stroke={k === 0 ? VIS.axis : VIS.grid} strokeWidth={k === 0 ? 1.6 : 1} />
              {k !== 0 && k % labelEvery === 0 && (
                <>
                  <text x={toX(k)} y={toY(0) + 12} textAnchor="middle" fill={VIS.muted} fontSize="8.5" fontFamily="var(--font-mono)">{k}</text>
                  <text x={toX(0) - 7} y={toY(k) + 3} textAnchor="end" fill={VIS.muted} fontSize="8.5" fontFamily="var(--font-mono)">{k}</text>
                </>
              )}
            </g>
          ))}

          {/* Clipped mathematical objects */}
          <g clipPath={`url(#${graphClipId})`}>
            {shadeArea && (
              <polygon points={buildShadePoly()} fill={VIS.green} fillOpacity="0.26" stroke={VIS.green} strokeWidth="1.2" />
            )}

            {lines?.map((ln, idx) => (
              <line
                key={idx}
                x1={toX(min)}
                y1={toY(ln.m * min + ln.b)}
                x2={toX(max)}
                y2={toY(ln.m * max + ln.b)}
                stroke={ln.color || (idx === 0 ? VIS.blue : VIS.amber)}
                strokeWidth="2.4"
              />
            ))}

            {parabola && (
              <path
                d={buildParabolaPath(parabola.a, parabola.b, parabola.c)}
                fill="none"
                stroke={parabola.color || VIS.purple}
                strokeWidth="2.4"
              />
            )}

            {expCurve && (
              <path
                d={buildExpPath(expCurve.base, expCurve.scale ?? 1)}
                fill="none"
                stroke={expCurve.color || VIS.green}
                strokeWidth="2.4"
              />
            )}

            {riseRun && (
              <g>
                <line
                  x1={toX(riseRun.x1)}
                  y1={toY(riseRun.y1)}
                  x2={toX(riseRun.x2)}
                  y2={toY(riseRun.y1)}
                  stroke={VIS.amber}
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                />
                <line
                  x1={toX(riseRun.x2)}
                  y1={toY(riseRun.y1)}
                  x2={toX(riseRun.x2)}
                  y2={toY(riseRun.y2)}
                  stroke={VIS.green}
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                />
              </g>
            )}
          </g>

          {/* Static points */}
          {points?.map((pt, idx) => (
            <g key={idx}>
              <circle cx={toX(pt.x)} cy={toY(pt.y)} r="4.8" fill={pt.color || VIS.amber} stroke={VIS.pinStroke} strokeWidth="1.4" />
              {pt.label && (
                <text x={toX(pt.x) + 8} y={toY(pt.y) - 6} fill={VIS.ink} fontSize="10" fontFamily="var(--font-mono)" fontWeight="500">
                  {pt.label}
                </text>
              )}
            </g>
          ))}

          {/* Interactive hover ghost & selected / target pins */}
          {isInteractive && hoverPt && !disabled && (
            <circle cx={toX(hoverPt[0])} cy={toY(hoverPt[1])} r="6" fill={VIS.accent} fillOpacity="0.28" stroke={VIS.blue} strokeWidth="1.2" />
          )}
          {targetPt && (
            <circle cx={toX(targetPt[0])} cy={toY(targetPt[1])} r="8" fill={VIS.green} fillOpacity="0.3" stroke={VIS.green} strokeWidth="2" />
          )}
          {selectedPt && (
            <circle cx={toX(selectedPt[0])} cy={toY(selectedPt[1])} r="5.5" fill={VIS.accent} stroke={VIS.pinStroke} strokeWidth="1.8" />
          )}
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     5. TRIANGLE (Right triangle OR oblique interior-angles triangle)
     ------------------------------------------------------------------------- */
  if (visual.type === 'right-triangle') {
    const { aLabel, bLabel, cLabel, angleLabel, aRatio = 4, bRatio = 3, hideRightAngle = false } = visual;

    // When hideRightAngle is set (e.g. interior-angle sum questions), draw a true
    // non-right oblique triangle with interior vertex angle arcs and labels rather
    // than placing degree measures on the sides of a 90° triangle.
    if (hideRightAngle) {
      const blX = 92;
      const blY = 132;
      const brX = 292;
      const brY = 132;
      const topX = 166;
      const topY = 24;

      return (
        <div className="q-visual-card">
          <svg
            viewBox="0 0 380 156"
            className="q-visual-svg"
            style={SVG_SURFACE_STYLE}
            role="img"
            aria-label="Triangle interior angles diagram"
          >
            <polygon
              points={`${blX},${blY} ${brX},${brY} ${topX},${topY}`}
              fill={VIS.green}
              fillOpacity="0.14"
              stroke={VIS.green}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Interior arc at bottom-left vertex */}
            <path d={`M ${blX + 24} ${blY} A 24 24 0 0 0 ${blX + 13} ${blY - 20}`} fill="none" stroke={VIS.blue} strokeWidth="1.8" />
            <text x={blX + 34} y={blY - 8} textAnchor="start" fill={VIS.blue} fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">
              {aLabel}
            </text>

            {/* Interior arc at bottom-right vertex */}
            <path d={`M ${brX - 24} ${brY} A 24 24 0 0 1 ${brX - 18} ${blY - 16}`} fill="none" stroke={VIS.amber} strokeWidth="1.8" />
            <text x={brX - 34} y={brY - 8} textAnchor="end" fill={VIS.amber} fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">
              {bLabel}
            </text>

            {/* Interior arc at top apex vertex */}
            <path d={`M ${topX - 13} ${topY + 20} A 22 22 0 0 0 ${topX + 16} ${topY + 15}`} fill="none" stroke={VIS.rose} strokeWidth="1.8" />
            <text x={topX + 3} y={topY + 38} textAnchor="middle" fill={VIS.rose} fontSize="12.5" fontFamily="var(--font-mono)" fontWeight="700">
              {cLabel}
            </text>
          </svg>
        </div>
      );
    }

    const scale = 135 / Math.max(aRatio, bRatio, 1);
    const w = Math.max(70, Math.min(185, aRatio * scale));
    const h = Math.max(60, Math.min(110, bRatio * scale));
    const x0 = (380 - w) / 2;
    const y0 = 132;
    const xA = x0 + w;
    const yB = y0 - h;

    return (
      <div className="q-visual-card">
        <svg viewBox="0 0 380 156" className="q-visual-svg" style={SVG_SURFACE_STYLE} role="img" aria-label="Right triangle diagram">
          <polygon points={`${x0},${y0} ${xA},${y0} ${x0},${yB}`} fill={VIS.green} fillOpacity="0.14" stroke={VIS.green} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Right angle square */}
          <rect x={x0} y={y0 - 12} width="12" height="12" fill="none" stroke={VIS.tick} strokeWidth="1.4" />

          {/* Optional angle arc at bottom-right vertex */}
          {angleLabel && (
            <g>
              <path d={`M ${xA - 24} ${y0} A 24 24 0 0 0 ${xA - 20} ${y0 - 14}`} fill="none" stroke={VIS.amber} strokeWidth="1.8" />
              <text x={xA - 42} y={y0 - 8} fill={VIS.amber} fontSize="11.5" fontFamily="var(--font-mono)" fontWeight="600">
                {angleLabel}
              </text>
            </g>
          )}

          {/* Side labels */}
          <text x={(x0 + xA) / 2} y={y0 + 18} textAnchor="middle" fill={VIS.blue} fontSize="12.5" fontFamily="var(--font-mono)" fontWeight="600">
            {aLabel}
          </text>
          <text x={x0 - 12} y={(y0 + yB) / 2 + 4} textAnchor="end" fill={VIS.amber} fontSize="12.5" fontFamily="var(--font-mono)" fontWeight="600">
            {bLabel}
          </text>
          <text x={(x0 + xA) / 2 + 16} y={(y0 + yB) / 2 - 8} textAnchor="start" fill={VIS.green} fontSize="12.5" fontFamily="var(--font-mono)" fontWeight="600">
            {cLabel}
          </text>
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     6. UNIT CIRCLE (Trigonometry & Circle Geometry)
     ------------------------------------------------------------------------- */
  if (visual.type === 'unit-circle') {
    const { angleDeg, highlight = 'both', radiusLabel } = visual;
    const rad = (angleDeg * Math.PI) / 180;
    const cx = 190;
    const cy = 84;
    const r = 60;
    const px = cx + Math.cos(rad) * r;
    const py = cy - Math.sin(rad) * r;
    const isCircleGeo = highlight === 'radian';

    return (
      <div className="q-visual-card">
        <svg
          viewBox="0 0 380 168"
          className="q-visual-svg"
          style={SVG_SURFACE_STYLE}
          role="img"
          aria-label={isCircleGeo ? 'Circle radius and circumference diagram' : `Unit circle at ${angleDeg} degrees`}
        >
          <line x1={cx - r - 24} y1={cy} x2={cx + r + 24} y2={cy} stroke={VIS.grid} strokeWidth="1.2" />
          <line x1={cx} y1={cy - r - 18} x2={cx} y2={cy + r + 18} stroke={VIS.grid} strokeWidth="1.2" />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={isCircleGeo ? VIS.blue : 'none'}
            fillOpacity={isCircleGeo ? 0.12 : 0}
            stroke={isCircleGeo ? VIS.blue : VIS.axis}
            strokeWidth={isCircleGeo ? 2.2 : 1.8}
          />

          {!isCircleGeo && (
            <>
              {/* Cosine horizontal leg */}
              <line
                x1={cx}
                y1={cy}
                x2={px}
                y2={cy}
                stroke={VIS.blue}
                strokeWidth={highlight === 'cos' || highlight === 'both' ? 3 : 1.6}
                strokeOpacity={highlight === 'sin' ? 0.45 : 1}
              />
              {/* Sine vertical leg */}
              <line
                x1={px}
                y1={cy}
                x2={px}
                y2={py}
                stroke={VIS.rose}
                strokeWidth={highlight === 'sin' || highlight === 'both' ? 3 : 1.6}
                strokeOpacity={highlight === 'cos' ? 0.45 : 1}
              />
            </>
          )}
          {/* Radius arm */}
          <line x1={cx} y1={cy} x2={px} y2={py} stroke={isCircleGeo ? VIS.amber : VIS.ink} strokeWidth="2.4" />
          <circle cx={cx} cy={cy} r="3.5" fill={VIS.amber} />
          <circle cx={px} cy={py} r="5" fill={VIS.pinStroke} stroke={isCircleGeo ? VIS.blue : VIS.rose} strokeWidth="2" />

          {isCircleGeo ? (
            <>
              <text x="275" y="72" fill={VIS.amber} fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">
                {radiusLabel || 'r = radius'}
              </text>
              <text x="275" y="92" fill={VIS.blue} fontSize="11" fontFamily="var(--font-mono)">
                C = 2πr
              </text>
              <text x="275" y="110" fill={VIS.green} fontSize="11" fontFamily="var(--font-mono)">
                A = πr²
              </text>
            </>
          ) : (
            <>
              <text x="275" y="64" fill={VIS.amber} fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">
                θ = {angleDeg}°
              </text>
              <text x="275" y="84" fill={VIS.blue} fontSize="11" fontFamily="var(--font-mono)">
                x = cos(θ)
              </text>
              <text x="275" y="102" fill={VIS.rose} fontSize="11" fontFamily="var(--font-mono)">
                y = sin(θ)
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     7. VECTOR GRID (Linear Algebra)
     ------------------------------------------------------------------------- */
  if (visual.type === 'vector-grid') {
    const { vectors, showParallelogram } = visual;
    const size = 240;
    const pad = 26;
    const inner = size - pad * 2;
    let maxAbs = 4;
    for (const v of vectors) {
      maxAbs = Math.max(maxAbs, Math.abs(v.x), Math.abs(v.y));
    }
    if (showParallelogram && vectors.length >= 2) {
      maxAbs = Math.max(
        maxAbs,
        Math.abs(vectors[0].x + vectors[1].x),
        Math.abs(vectors[0].y + vectors[1].y)
      );
    }
    const bound = Math.ceil(maxAbs) + 1;
    const min = -bound;
    const max = bound;
    const toX = (x: number) => pad + ((x - min) / (max - min)) * inner;
    const toY = (y: number) => pad + ((max - y) / (max - min)) * inner;

    return (
      <div className="q-visual-card">
        <svg viewBox={`0 0 ${size} ${size}`} className="q-visual-svg q-visual-svg--square" style={SVG_SURFACE_STYLE} role="img" aria-label="2D vector diagram">
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((k) => (
            <g key={k}>
              <line x1={toX(k)} y1={pad} x2={toX(k)} y2={size - pad} stroke={k === 0 ? VIS.axis : VIS.grid} strokeWidth={k === 0 ? 1.5 : 1} />
              <line x1={pad} y1={toY(k)} x2={size - pad} y2={toY(k)} stroke={k === 0 ? VIS.axis : VIS.grid} strokeWidth={k === 0 ? 1.5 : 1} />
            </g>
          ))}

          {showParallelogram && vectors.length >= 2 && (
            <polygon
              points={`${toX(0)},${toY(0)} ${toX(vectors[0].x)},${toY(vectors[0].y)} ${toX(vectors[0].x + vectors[1].x)},${toY(vectors[0].y + vectors[1].y)} ${toX(vectors[1].x)},${toY(vectors[1].y)}`}
              fill={VIS.green}
              fillOpacity="0.22"
              stroke={VIS.green}
              strokeWidth="1.4"
            />
          )}

          {vectors.map((v, i) => {
            const vx = toX(v.x);
            const vy = toY(v.y);
            const placeLeft = v.x > max * 0.45;
            const placeBelow = v.y > max * 0.65;
            return (
              <g key={i}>
                <line x1={toX(0)} y1={toY(0)} x2={vx} y2={vy} stroke={v.color} strokeWidth="2.6" strokeLinecap="round" />
                <circle cx={vx} cy={vy} r="4.5" fill={v.color} />
                <text
                  x={placeLeft ? vx - 7 : vx + 7}
                  y={placeBelow ? vy + 14 : vy - 6}
                  textAnchor={placeLeft ? 'end' : 'start'}
                  fill={v.color}
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                  fontWeight="600"
                >
                  {v.label}
                </text>
              </g>
            );
          })}
          <circle cx={toX(0)} cy={toY(0)} r="3.5" fill={VIS.ink} />
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     8. NORMAL BELL CURVE (Statistics & CLT)
     ------------------------------------------------------------------------- */
  if (visual.type === 'bell-curve') {
    const { mean, std, shadeFromZ, shadeToZ, caption } = visual;
    const toX = (z: number) => 220 + z * 54;
    const bellY = (z: number) => 114 - Math.exp(-0.5 * z * z) * 86;

    const curvePath = Array.from({ length: 81 }, (_, i) => {
      const z = -3.4 + (i / 80) * 6.8;
      return `${i === 0 ? 'M' : 'L'} ${toX(z).toFixed(1)} ${bellY(z).toFixed(1)}`;
    }).join(' ');

    const zA = Math.max(-3.4, shadeFromZ);
    const zB = Math.min(3.4, shadeToZ);
    const shadePts = [`${toX(zA).toFixed(1)},114`];
    for (let i = 0; i <= 40; i += 1) {
      const z = zA + (i / 40) * (zB - zA);
      shadePts.push(`${toX(z).toFixed(1)},${bellY(z).toFixed(1)}`);
    }
    shadePts.push(`${toX(zB).toFixed(1)},114`);

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">{caption || 'Normal distribution'}</span>
          <span className="q-visual-readout tabular">μ = {mean}, σ = {std}</span>
        </div>
        <svg viewBox="0 0 440 138" className="q-visual-svg" style={SVG_SURFACE_STYLE} role="img" aria-label="Normal bell curve diagram">
          <line x1="26" y1="114" x2="414" y2="114" stroke={VIS.axis} strokeWidth="1.4" />
          <polygon points={shadePts.join(' ')} fill={VIS.amber} fillOpacity="0.28" />
          <path d={curvePath} fill="none" stroke={VIS.amber} strokeWidth="2.4" />
          {[-2, -1, 0, 1, 2].map((z) => (
            <g key={z}>
              <line x1={toX(z)} y1="110" x2={toX(z)} y2="118" stroke={VIS.axis} strokeWidth="1.2" />
              <text x={toX(z)} y="131" textAnchor="middle" fill={z === 0 ? VIS.amber : VIS.muted} fontSize="10" fontFamily="var(--font-mono)">
                {mean + z * std}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     9. LETTER-NUMBER MAP GRID (read-only OR interactive click-to-select cell)
     ------------------------------------------------------------------------- */
  if (visual.type === 'letter-grid') {
    const isInteractive = kind === 'plot-letter-grid';
    const { cols, rows, markers = [], highlight, caption } = visual;
    const cleanCell = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const selectedCode = isInteractive && value ? cleanCell(value) : '';
    const targetCode = isInteractive && showSolution && correctAnswer ? cleanCell(correctAnswer) : '';

    return (
      <div className="q-visual-card">
        <div className="q-visual-top">
          <span className="q-visual-badge">
            {isInteractive ? 'Click the matching letter-number square' : caption || 'Letter-number grid'}
          </span>
          {isInteractive && (
            <span className="q-visual-readout tabular">
              {value ? `Selected: ${value}` : 'No square selected'}
            </span>
          )}
        </div>

        <div
          className="letter-grid-shell"
          style={{ gridTemplateColumns: `28px repeat(${cols.length}, minmax(0, 1fr))` }}
          role="grid"
          aria-label={caption || 'Letter-number coordinate grid'}
        >
          {/* Rows rendered top-to-bottom (rows .. 1) like standard maps */}
          {Array.from({ length: rows }, (_, rIdx) => {
            const rowNum = rows - rIdx;
            return (
              <React.Fragment key={`r-${rowNum}`}>
                <div className="letter-grid-axis tabular">{rowNum}</div>
                {cols.map((col) => {
                  const code = `${col}${rowNum}`;
                  const marker = markers.find((m) => m.col === col && m.row === rowNum);
                  const isSel = selectedCode === code;
                  const isTarget = targetCode === code;
                  const isHi = !isInteractive && highlight?.col === col && highlight?.row === rowNum;
                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={!isInteractive || disabled}
                      className={`letter-grid-cell ${isInteractive ? 'clickable' : ''} ${isSel ? 'selected' : ''} ${isTarget ? 'target' : ''} ${isHi ? 'highlighted' : ''}`}
                      onClick={() => {
                        if (isInteractive && !disabled) {
                          onChangeValue?.(`(${col}, ${rowNum})`);
                        }
                      }}
                      aria-label={`Column ${col}, Row ${rowNum}${marker ? `, ${marker.label}` : ''}`}
                    >
                      {marker ? (
                        <span
                          className="letter-grid-marker"
                          style={{ color: marker.color || VIS.amber }}
                        >
                          {marker.label}
                        </span>
                      ) : isSel ? (
                        <span className="letter-grid-pin" />
                      ) : null}
                    </button>
                  );
                })}
              </React.Fragment>
            );
          })}

          {/* Bottom column letters */}
          <div className="letter-grid-axis" />
          {cols.map((col) => (
            <div key={`c-${col}`} className="letter-grid-axis">
              {col}
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     10. BAYES AREA PARTITION (Conditional Probability)
     ------------------------------------------------------------------------- */
  const { baseRate, sensitivity, falsePositiveRate, caption } = visual;
  const totalW = 360;
  const ox = 40;
  const sickW = Math.max(24, totalW * baseRate);
  const healthyW = totalW - sickW;
  const tpH = 76 * sensitivity;
  const fpH = 76 * falsePositiveRate;

  return (
    <div className="q-visual-card">
      <div className="q-visual-top">
        <span className="q-visual-badge">{caption || 'Probability area model'}</span>
        <span className="q-visual-readout tabular">Green = True +, Pink = False +</span>
      </div>
      <svg viewBox="0 0 440 112" className="q-visual-svg" style={SVG_SURFACE_STYLE} role="img" aria-label="Bayes probability area partition">
        <rect x={ox} y="16" width={sickW} height="76" fill={VIS.panelA} stroke={VIS.axis} strokeWidth="1" />
        <rect x={ox} y={16 + (76 - tpH)} width={sickW} height={tpH} fill={VIS.green} fillOpacity="0.82" />
        <rect x={ox + sickW} y="16" width={healthyW} height="76" fill={VIS.panelB} stroke={VIS.axis} strokeWidth="1" />
        <rect x={ox + sickW} y={16 + (76 - fpH)} width={healthyW} height={fpH} fill={VIS.rose} fillOpacity="0.72" />
        <text x={ox + sickW / 2} y="106" textAnchor="middle" fill={VIS.green} fontSize="10" fontFamily="var(--font-mono)" fontWeight="600">
          {(baseRate * 100).toFixed(0)}% Base
        </text>
        <text x={ox + sickW + healthyW / 2} y="106" textAnchor="middle" fill={VIS.muted} fontSize="10" fontFamily="var(--font-mono)">
          {((1 - baseRate) * 100).toFixed(0)}% Other
        </text>
      </svg>
    </div>
  );
};
