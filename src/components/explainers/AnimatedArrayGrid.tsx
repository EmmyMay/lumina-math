import React, { useEffect, useRef } from 'react';

export interface AnimatedArrayGridProps {
  rows: number;
  cols: number;
  maxRows: number;
  maxCols: number;
  groupBy?: 'rows' | 'cols';
  variant?: 'mini' | 'full';
  ariaLabel?: string;
}

/**
 * Smoothly animated multiplication/division array rectangle.
 * Keeps every (row, col) tile at its true 2D coordinate via GPU `translate3d`,
 * smoothly animates the bounding frame width/height, and ripples newly added
 * rows/columns in with a spring curve while shrinking removed tiles out cleanly.
 */
export const AnimatedArrayGrid: React.FC<AnimatedArrayGridProps> = ({
  rows,
  cols,
  maxRows,
  maxCols,
  groupBy = 'rows',
  variant = 'full',
  ariaLabel,
}) => {
  const prevRef = useRef({ rows, cols });
  const prev = prevRef.current;

  useEffect(() => {
    prevRef.current = { rows, cols };
  }, [rows, cols]);

  const isMini = variant === 'mini';
  const tileSize = isMini ? 30 : cols > 7 || rows > 7 ? 32 : 38;
  const gap = isMini ? 6 : 7;
  const pad = isMini ? 10 : 14;

  const frameW = pad * 2 + cols * tileSize + Math.max(0, cols - 1) * gap;
  const frameH = pad * 2 + rows * tileSize + Math.max(0, rows - 1) * gap;

  const rowsGrew = rows > prev.rows;
  const colsGrew = cols > prev.cols;

  return (
    <div className="arith-array-stage">
      <div
        className={`arith-array-frame ${isMini ? 'arith-array-frame--mini' : ''}`}
        style={{
          width: `${frameW}px`,
          height: `${frameH}px`,
        }}
        role="img"
        aria-label={ariaLabel ?? `${rows} by ${cols} array of ${rows * cols} tiles`}
      >
        {Array.from({ length: maxRows }, (_, r) =>
          Array.from({ length: maxCols }, (_, c) => {
            const isActive = r < rows && c < cols;
            const wasActive = r < prev.rows && c < prev.cols;
            const band = groupBy === 'rows' ? r : c;
            const isAlt = band % 2 === 1;

            const x = pad + c * (tileSize + gap);
            const y = pad + r * (tileSize + gap);

            // Subtle directional ripple only for tiles newly entering the rectangle
            let enterDelay = 0;
            if (isActive && !wasActive) {
              if (rowsGrew && !colsGrew) enterDelay = c * 18;
              else if (colsGrew && !rowsGrew) enterDelay = r * 18;
              else enterDelay = Math.min(120, (r + c) * 14);
            }

            return (
              <div
                key={`${r}-${c}`}
                className={`arith-tile ${isMini ? 'arith-tile--sm' : ''} ${isAlt ? 'alt' : ''} ${
                  isActive ? 'is-active' : 'is-inactive'
                }`}
                style={{
                  width: `${tileSize}px`,
                  height: `${tileSize}px`,
                  transform: `translate3d(${x}px, ${y}px, 0) scale(${isActive ? 1 : 0.45})`,
                  transitionDelay: isActive ? `${enterDelay}ms` : '0ms',
                }}
                title={isActive ? `Row ${r + 1}, Col ${c + 1}` : undefined}
                aria-hidden={!isActive}
              />
            );
          })
        )}
      </div>
    </div>
  );
};
