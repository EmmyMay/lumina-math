import React from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { VIS } from './visualTheme';

type LetterGridSpec = Extract<QuestionVisualSpec, { type: 'letter-grid' }>;

interface LetterGridVisualProps {
  visual: LetterGridSpec;
  isInteractive: boolean;
  disabled: boolean;
  value: string;
  correctAnswer?: string;
  showSolution: boolean;
  onChangeValue?: (val: string) => void;
}

const cleanCell = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const LetterGridVisual: React.FC<LetterGridVisualProps> = ({
  visual,
  isInteractive,
  disabled,
  value,
  correctAnswer,
  showSolution,
  onChangeValue,
}) => {
  const { cols, rows, markers = [], highlight, caption } = visual;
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
};
