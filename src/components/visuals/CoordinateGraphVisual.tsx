import React, { useId, useState } from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { parsePointPair } from '../../utils/mathEval';
import { createPlaneMappers, SVG_SURFACE_STYLE, VIS } from './visualTheme';

type CoordinateGraphSpec = Extract<QuestionVisualSpec, { type: 'coordinate-graph' }>;
type VectorGridSpec = Extract<QuestionVisualSpec, { type: 'vector-grid' }>;

interface CoordinateGraphVisualProps {
  visual: CoordinateGraphSpec;
  isInteractive: boolean;
  disabled: boolean;
  value: string;
  correctAnswer?: string;
  showSolution: boolean;
  onChangeValue?: (val: string) => void;
}

export const CoordinateGraphVisual: React.FC<CoordinateGraphVisualProps> = ({
  visual,
  isInteractive,
  disabled,
  value,
  correctAnswer,
  showSolution,
  onChangeValue,
}) => {
  // Unique per-instance clipPath ID so multiple coordinate graphs never collide
  const graphClipId = useId();
  const [hoverPt, setHoverPt] = useState<[number, number] | null>(null);

  const { min, max, lines, parabola, expCurve, points, riseRun, shadeArea, caption } = visual;
  const size = 280;
  const pad = 28;
  const { inner, span, toX, toY } = createPlaneMappers(min, max, size, pad);

  const selectedPt = isInteractive ? parsePointPair(value) : null;
  const targetPt =
    isInteractive && showSolution && correctAnswer ? parsePointPair(correctAnswer) : null;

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
            <line
              x1={toX(k)}
              y1={pad}
              x2={toX(k)}
              y2={size - pad}
              stroke={k === 0 ? VIS.axis : VIS.grid}
              strokeWidth={k === 0 ? 1.6 : 1}
            />
            <line
              x1={pad}
              y1={toY(k)}
              x2={size - pad}
              y2={toY(k)}
              stroke={k === 0 ? VIS.axis : VIS.grid}
              strokeWidth={k === 0 ? 1.6 : 1}
            />
            {k !== 0 && k % labelEvery === 0 && (
              <>
                <text
                  x={toX(k)}
                  y={toY(0) + 12}
                  textAnchor="middle"
                  fill={VIS.muted}
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                >
                  {k}
                </text>
                <text
                  x={toX(0) - 7}
                  y={toY(k) + 3}
                  textAnchor="end"
                  fill={VIS.muted}
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                >
                  {k}
                </text>
              </>
            )}
          </g>
        ))}

        {/* Clipped mathematical objects */}
        <g clipPath={`url(#${graphClipId})`}>
          {shadeArea && (
            <polygon
              points={buildShadePoly()}
              fill={VIS.green}
              fillOpacity="0.26"
              stroke={VIS.green}
              strokeWidth="1.2"
            />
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
            <circle
              cx={toX(pt.x)}
              cy={toY(pt.y)}
              r="4.8"
              fill={pt.color || VIS.amber}
              stroke={VIS.pinStroke}
              strokeWidth="1.4"
            />
            {pt.label && (
              <text
                x={toX(pt.x) + 8}
                y={toY(pt.y) - 6}
                fill={VIS.ink}
                fontSize="10"
                fontFamily="var(--font-mono)"
                fontWeight="500"
              >
                {pt.label}
              </text>
            )}
          </g>
        ))}

        {/* Interactive hover ghost & selected / target pins */}
        {isInteractive && hoverPt && !disabled && (
          <circle
            cx={toX(hoverPt[0])}
            cy={toY(hoverPt[1])}
            r="6"
            fill={VIS.accent}
            fillOpacity="0.28"
            stroke={VIS.blue}
            strokeWidth="1.2"
          />
        )}
        {targetPt && (
          <circle
            cx={toX(targetPt[0])}
            cy={toY(targetPt[1])}
            r="8"
            fill={VIS.green}
            fillOpacity="0.3"
            stroke={VIS.green}
            strokeWidth="2"
          />
        )}
        {selectedPt && (
          <circle
            cx={toX(selectedPt[0])}
            cy={toY(selectedPt[1])}
            r="5.5"
            fill={VIS.accent}
            stroke={VIS.pinStroke}
            strokeWidth="1.8"
          />
        )}
      </svg>
    </div>
  );
};

export const VectorGridVisual: React.FC<{ visual: VectorGridSpec }> = ({ visual }) => {
  const { vectors, showParallelogram } = visual;
  const size = 240;
  const pad = 26;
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
  const { toX, toY } = createPlaneMappers(min, max, size, pad);

  return (
    <div className="q-visual-card">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="q-visual-svg q-visual-svg--square"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label="2D vector diagram"
      >
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((k) => (
          <g key={k}>
            <line
              x1={toX(k)}
              y1={pad}
              x2={toX(k)}
              y2={size - pad}
              stroke={k === 0 ? VIS.axis : VIS.grid}
              strokeWidth={k === 0 ? 1.5 : 1}
            />
            <line
              x1={pad}
              y1={toY(k)}
              x2={size - pad}
              y2={toY(k)}
              stroke={k === 0 ? VIS.axis : VIS.grid}
              strokeWidth={k === 0 ? 1.5 : 1}
            />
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
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={vx}
                y2={vy}
                stroke={v.color}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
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
};
