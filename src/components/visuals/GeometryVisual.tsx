import React from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { SVG_SURFACE_STYLE, VIS } from './visualTheme';

type RightTriangleSpec = Extract<QuestionVisualSpec, { type: 'right-triangle' }>;
type UnitCircleSpec = Extract<QuestionVisualSpec, { type: 'unit-circle' }>;

export const RightTriangleVisual: React.FC<{ visual: RightTriangleSpec }> = ({ visual }) => {
  const {
    aLabel,
    bLabel,
    cLabel,
    angleLabel,
    aRatio = 4,
    bRatio = 3,
    hideRightAngle = false,
  } = visual;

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
          <path
            d={`M ${blX + 24} ${blY} A 24 24 0 0 0 ${blX + 13} ${blY - 20}`}
            fill="none"
            stroke={VIS.blue}
            strokeWidth="1.8"
          />
          <text
            x={blX + 34}
            y={blY - 8}
            textAnchor="start"
            fill={VIS.blue}
            fontSize="12"
            fontFamily="var(--font-mono)"
            fontWeight="600"
          >
            {aLabel}
          </text>

          {/* Interior arc at bottom-right vertex */}
          <path
            d={`M ${brX - 24} ${brY} A 24 24 0 0 1 ${brX - 18} ${blY - 16}`}
            fill="none"
            stroke={VIS.amber}
            strokeWidth="1.8"
          />
          <text
            x={brX - 34}
            y={brY - 8}
            textAnchor="end"
            fill={VIS.amber}
            fontSize="12"
            fontFamily="var(--font-mono)"
            fontWeight="600"
          >
            {bLabel}
          </text>

          {/* Interior arc at top apex vertex */}
          <path
            d={`M ${topX - 13} ${topY + 20} A 22 22 0 0 0 ${topX + 16} ${topY + 15}`}
            fill="none"
            stroke={VIS.rose}
            strokeWidth="1.8"
          />
          <text
            x={topX + 3}
            y={topY + 38}
            textAnchor="middle"
            fill={VIS.rose}
            fontSize="12.5"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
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
      <svg
        viewBox="0 0 380 156"
        className="q-visual-svg"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label="Right triangle diagram"
      >
        <polygon
          points={`${x0},${y0} ${xA},${y0} ${x0},${yB}`}
          fill={VIS.green}
          fillOpacity="0.14"
          stroke={VIS.green}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Right angle square */}
        <rect x={x0} y={y0 - 12} width="12" height="12" fill="none" stroke={VIS.tick} strokeWidth="1.4" />

        {/* Optional angle arc at bottom-right vertex */}
        {angleLabel && (
          <g>
            <path
              d={`M ${xA - 24} ${y0} A 24 24 0 0 0 ${xA - 20} ${y0 - 14}`}
              fill="none"
              stroke={VIS.amber}
              strokeWidth="1.8"
            />
            <text
              x={xA - 42}
              y={y0 - 8}
              fill={VIS.amber}
              fontSize="11.5"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {angleLabel}
            </text>
          </g>
        )}

        {/* Side labels */}
        <text
          x={(x0 + xA) / 2}
          y={y0 + 18}
          textAnchor="middle"
          fill={VIS.blue}
          fontSize="12.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          {aLabel}
        </text>
        <text
          x={x0 - 12}
          y={(y0 + yB) / 2 + 4}
          textAnchor="end"
          fill={VIS.amber}
          fontSize="12.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          {bLabel}
        </text>
        <text
          x={(x0 + xA) / 2 + 16}
          y={(y0 + yB) / 2 - 8}
          textAnchor="start"
          fill={VIS.green}
          fontSize="12.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          {cLabel}
        </text>
      </svg>
    </div>
  );
};

export const UnitCircleVisual: React.FC<{ visual: UnitCircleSpec }> = ({ visual }) => {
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
        aria-label={
          isCircleGeo
            ? 'Circle radius and circumference diagram'
            : `Unit circle at ${angleDeg} degrees`
        }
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
        <line
          x1={cx}
          y1={cy}
          x2={px}
          y2={py}
          stroke={isCircleGeo ? VIS.amber : VIS.ink}
          strokeWidth="2.4"
        />
        <circle cx={cx} cy={cy} r="3.5" fill={VIS.amber} />
        <circle
          cx={px}
          cy={py}
          r="5"
          fill={VIS.pinStroke}
          stroke={isCircleGeo ? VIS.blue : VIS.rose}
          strokeWidth="2"
        />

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
};
