import React, { useEffect, useState } from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { SVG_SURFACE_STYLE, VIS } from './visualTheme';

type FractionGridSpec = Extract<QuestionVisualSpec, { type: 'fraction-grid' }>;
type AreaModelSpec = Extract<QuestionVisualSpec, { type: 'area-model' }>;
type BalanceScaleSpec = Extract<QuestionVisualSpec, { type: 'balance-scale' }>;

interface FractionGridVisualProps {
  visual: FractionGridSpec;
  isInteractive: boolean;
  disabled: boolean;
  value: string;
  onChangeValue?: (val: string) => void;
}

export const FractionGridVisual: React.FC<FractionGridVisualProps> = ({
  visual,
  isInteractive,
  disabled,
  value,
  onChangeValue,
}) => {
  const [shadedTiles, setShadedTiles] = useState<number[]>([]);

  useEffect(() => {
    if (!value) {
      setShadedTiles([]);
    }
  }, [value, visual]);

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
        {isInteractive && (
          <span className="q-visual-readout tabular">
            {count} / {total} tiles shaded
          </span>
        )}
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
          const r = Math.floor(idx / cols) + 1;
          const c = (idx % cols) + 1;
          return (
            <button
              key={idx}
              type="button"
              disabled={!isInteractive || disabled}
              className={`q-grid-tile ${active ? 'shaded' : ''} ${overlap ? 'overlap' : ''} ${isInteractive ? 'clickable' : ''}`}
              aria-pressed={isInteractive ? active : undefined}
              aria-label={isInteractive ? `Tile ${idx + 1} of ${total}` : `Row ${r}, Column ${c}`}
              onClick={() => toggleTile(idx)}
            />
          );
        })}
      </div>
    </div>
  );
};

export const AreaModelVisual: React.FC<{ visual: AreaModelSpec }> = ({ visual }) => {
  const { rowParts, colParts, totalLabel, hideColLabels = false, label } = visual;
  const totalRows = Math.max(1, rowParts.reduce((s, n) => s + n, 0));
  const totalCols = Math.max(1, colParts.reduce((s, n) => s + n, 0));

  const boxX = 76;
  const boxY = 34;
  const boxW = 310;
  const boxH = rowParts.length > 1 ? 104 : 76;
  const svgH = boxY + boxH + 18;

  // Keep thin strips readable (minimum 24% width / 30% height when split)
  const normWeights = (parts: number[], minShare: number) => {
    if (parts.length <= 1) return [1];
    const sum = parts.reduce((s, v) => s + Math.max(1, v), 0);
    const raw = parts.map((v) => Math.max(minShare, Math.max(1, v) / sum));
    const rawSum = raw.reduce((s, v) => s + v, 0);
    return raw.map((v) => v / rawSum);
  };

  const colShares = normWeights(colParts, 0.26);
  const rowShares = normWeights(rowParts, 0.32);

  const colOffsets: number[] = [];
  let accX = boxX;
  for (const share of colShares) {
    colOffsets.push(accX);
    accX += share * boxW;
  }

  const rowOffsets: number[] = [];
  let accY = boxY;
  for (const share of rowShares) {
    rowOffsets.push(accY);
    accY += share * boxH;
  }

  const cellFills = [
    { fill: VIS.blue, stroke: VIS.blue },
    { fill: VIS.green, stroke: VIS.green },
    { fill: VIS.amber, stroke: VIS.amber },
    { fill: VIS.purple, stroke: VIS.purple },
  ];

  return (
    <div className="q-visual-card">
      <div className="q-visual-top">
        <span className="q-visual-badge">{label || 'Area model'}</span>
        <span className="q-visual-readout tabular">
          {hideColLabels ? `${totalRows} × ?` : `${totalRows} × ${totalCols}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 420 ${svgH}`}
        className="q-visual-svg"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label={label || `Area model diagram`}
      >
        {/* Top column labels */}
        {hideColLabels ? (
          <text
            x={boxX + boxW / 2}
            y={boxY - 12}
            textAnchor="middle"
            fill={VIS.amber}
            fontSize="13.5"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            ?
          </text>
        ) : (
          colParts.map((part, ci) => {
            const cx = colOffsets[ci] + (colShares[ci] * boxW) / 2;
            return (
              <text
                key={`col-${ci}`}
                x={cx}
                y={boxY - 11}
                textAnchor="middle"
                fill={VIS.blueText}
                fontSize="12.5"
                fontFamily="var(--font-mono)"
                fontWeight="600"
              >
                {part}
              </text>
            );
          })
        )}

        {/* Left row labels */}
        {rowParts.map((part, ri) => {
          const cy = rowOffsets[ri] + (rowShares[ri] * boxH) / 2 + 4;
          return (
            <text
              key={`row-${ri}`}
              x={boxX - 14}
              y={cy}
              textAnchor="end"
              fill={VIS.green}
              fontSize="12.5"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {part}
            </text>
          );
        })}

        {/* Area model chambers */}
        {rowParts.map((_, ri) =>
          colParts.map((__, ci) => {
            const x = colOffsets[ci];
            const y = rowOffsets[ri];
            const w = colShares[ci] * boxW;
            const h = rowShares[ri] * boxH;
            const palette = cellFills[(ri * 2 + ci) % cellFills.length];
            return (
              <g key={`cell-${ri}-${ci}`}>
                <rect
                  x={x + 2}
                  y={y + 2}
                  width={Math.max(0, w - 4)}
                  height={Math.max(0, h - 4)}
                  rx="6"
                  fill={palette.fill}
                  fillOpacity="0.16"
                  stroke={palette.stroke}
                  strokeOpacity="0.72"
                  strokeWidth="1.5"
                />
                <text
                  x={x + w / 2}
                  y={y + h / 2 + 5}
                  textAnchor="middle"
                  fill={VIS.ink}
                  fontSize={totalLabel ? '14' : '13'}
                  fontFamily="var(--font-mono)"
                  fontWeight="600"
                  opacity={totalLabel ? 0.95 : 0.72}
                >
                  {totalLabel ?? '?'}
                </text>
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
};

export const BalanceScaleVisual: React.FC<{ visual: BalanceScaleSpec }> = ({ visual }) => {
  const { leftX, leftUnits, rightX, rightUnits, rightLabel, label } = visual;

  const renderXGroup = (
    count: number,
    startX: number,
    panEndX: number,
    hasUnits: boolean,
    keyPrefix: string
  ) => {
    if (count <= 0) return null;
    const availW = hasUnits ? panEndX - startX - 42 : panEndX - startX - 4;
    const compact = count > 3 && count * 22 > availW;
    if (compact) {
      return (
        <g key={`${keyPrefix}-compact`}>
          <rect
            x={startX}
            y={44}
            width="46"
            height="26"
            rx="5"
            fill={VIS.blue}
            fillOpacity="0.22"
            stroke={VIS.blue}
            strokeWidth="1.5"
          />
          <text
            x={startX + 23}
            y={61}
            textAnchor="middle"
            fill={VIS.blueText}
            fontSize="11.5"
            fontFamily="var(--font-mono)"
            fontWeight="600"
          >
            {count}x
          </text>
        </g>
      );
    }
    const step = Math.min(24, Math.floor(availW / Math.max(1, count)));
    const boxW = Math.min(20, Math.max(15, step - 3));
    return Array.from({ length: count }, (_, i) => (
      <g key={`${keyPrefix}-${i}`}>
        <rect
          x={startX + i * step}
          y={44}
          width={boxW}
          height="26"
          rx="4"
          fill={VIS.blue}
          fillOpacity="0.22"
          stroke={VIS.blue}
          strokeWidth="1.5"
        />
        <text
          x={startX + i * step + boxW / 2}
          y={61}
          textAnchor="middle"
          fill={VIS.blueText}
          fontSize="11"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          x
        </text>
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
      <svg
        viewBox="0 0 440 112"
        className="q-visual-svg"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label="Equation balance scale"
      >
        <polygon
          points="220,82 204,104 236,104"
          fill={VIS.amber}
          fillOpacity="0.24"
          stroke={VIS.amber}
          strokeWidth="1.6"
        />
        <line x1="64" y1="80" x2="376" y2="80" stroke={VIS.tick} strokeWidth="3" strokeLinecap="round" />
        <line x1="54" y1="74" x2="188" y2="74" stroke={VIS.blue} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="252" y1="74" x2="386" y2="74" stroke={VIS.green} strokeWidth="2.4" strokeLinecap="round" />

        {/* Left x blocks */}
        {renderXGroup(leftX, 60, 184, leftUnits > 0, 'lx')}
        {leftUnits > 0 && (
          <g>
            <rect
              x="148"
              y="48"
              width="36"
              height="22"
              rx="5"
              fill={VIS.amber}
              fillOpacity="0.22"
              stroke={VIS.amber}
              strokeWidth="1.4"
            />
            <text
              x="166"
              y="63"
              textAnchor="middle"
              fill={VIS.amberText}
              fontSize="11.5"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              +{leftUnits}
            </text>
          </g>
        )}

        {/* Right x blocks */}
        {renderXGroup(rightX, 258, 382, showRightBadge, 'rx')}
        {showRightBadge && (
          <g>
            <rect
              x={rightX > 0 ? 338 : 292}
              y="46"
              width="44"
              height="24"
              rx="5"
              fill={VIS.green}
              fillOpacity="0.22"
              stroke={VIS.green}
              strokeWidth="1.5"
            />
            <text
              x={rightX > 0 ? 360 : 314}
              y="62"
              textAnchor="middle"
              fill={VIS.greenText}
              fontSize="12"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {rightBadgeText}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
