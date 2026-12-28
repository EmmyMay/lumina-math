import React from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { computeNumberLineSteps, SVG_SURFACE_STYLE, VIS } from './visualTheme';

type NumberLineSpec = Extract<QuestionVisualSpec, { type: 'number-line' }>;

interface NumberLineVisualProps {
  visual: NumberLineSpec;
  isInteractive: boolean;
  disabled: boolean;
  value: string;
  correctAnswer?: string;
  showSolution: boolean;
  onChangeValue?: (val: string) => void;
}

export const NumberLineVisual: React.FC<NumberLineVisualProps> = ({
  visual,
  isInteractive,
  disabled,
  value,
  correctAnswer,
  showSolution,
  onChangeValue,
}) => {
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
        {start !== undefined && jump !== undefined && !isInteractive &&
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
          })()}

        {/* Start pin when interactive & start provided */}
        {isInteractive && start !== undefined && (
          <g>
            <circle cx={toX(start)} cy={axisY} r="5" fill={VIS.amber} />
            <text
              x={toX(start)}
              y={axisY - 14}
              textAnchor="middle"
              fill={VIS.amber}
              fontSize="10.5"
              fontFamily="var(--font-mono)"
            >
              start ({start})
            </text>
          </g>
        )}

        {/* Static reference point when start is provided without a jump arc */}
        {start !== undefined && jump === undefined && !isInteractive && (
          <g>
            <circle
              cx={toX(start)}
              cy={axisY}
              r="5.5"
              fill={VIS.amber}
              stroke={VIS.pinStroke}
              strokeWidth="1.6"
            />
            <text
              x={toX(start)}
              y={axisY - 14}
              textAnchor="middle"
              fill={VIS.amber}
              fontSize="10.5"
              fontFamily="var(--font-mono)"
            >
              {start}
            </text>
          </g>
        )}

        {/* Static highlight dot */}
        {highlight !== undefined && !isInteractive && (
          <g>
            <circle
              cx={toX(highlight)}
              cy={axisY}
              r="6.5"
              fill={VIS.green}
              stroke={VIS.pinStroke}
              strokeWidth="1.8"
            />
            {start !== undefined && jump === undefined && (
              <text
                x={toX(highlight)}
                y={axisY - 14}
                textAnchor="middle"
                fill={VIS.green}
                fontSize="10.5"
                fontFamily="var(--font-mono)"
              >
                {highlight}
              </text>
            )}
          </g>
        )}

        {/* Ticks */}
        {ticks.map((n) => {
          const x = toX(n);
          const showLbl =
            n === 0 || n === min || n === max || Math.abs(n % labelStep) < 1e-6;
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
                <circle
                  cx={x}
                  cy={axisY}
                  r="8"
                  fill={VIS.green}
                  fillOpacity="0.28"
                  stroke={VIS.green}
                  strokeWidth="2"
                />
              )}
              {isSel && (
                <circle
                  cx={x}
                  cy={axisY}
                  r="6.5"
                  fill={VIS.accent}
                  stroke={VIS.pinStroke}
                  strokeWidth="2"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
