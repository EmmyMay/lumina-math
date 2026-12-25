import React, { useEffect, useState } from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { SVG_SURFACE_STYLE, VIS } from './visualTheme';

type FractionGridSpec = Extract<QuestionVisualSpec, { type: 'fraction-grid' }>;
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
