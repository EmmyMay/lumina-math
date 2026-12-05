import React, { useEffect, useState } from 'react';
import type { LabProps } from '../types/math';

type ArithMode = 0 | 1 | 2; // 0 = Arrays & Fact Families, 1 = Rounding & Estimation, 2 = Letter-Number Grid

const GRID_COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const GRID_ROWS = 5;

const LANDMARKS = [
  { col: 'B', row: 4, label: 'Park', color: '#34d399' },
  { col: 'E', row: 4, label: 'Library', color: '#38bdf8' },
  { col: 'C', row: 2, label: 'School', color: '#fbbf24' },
  { col: 'F', row: 1, label: 'Station', color: '#c084fc' },
];

export const ArithmeticStudioLab: React.FC<LabProps> = ({ preset, skillId, onMilestone }) => {
  const initialMode = (): ArithMode => {
    if (preset?.mode !== undefined && [0, 1, 2].includes(preset.mode)) {
      return preset.mode as ArithMode;
    }
    if (skillId === 'tf-place-rounding') return 1;
    if (skillId === 'tf-grids') return 2;
    return 0;
  };

  const [mode, setMode] = useState<ArithMode>(initialMode);

  // Mode 0: Arrays & Fact Families
  const [rows, setRows] = useState(preset?.rows ?? 3);
  const [cols, setCols] = useState(preset?.cols ?? 4);
  const [groupBy, setGroupBy] = useState<'rows' | 'cols'>('rows');

  // Mode 1: Rounding & Estimation
  const [place, setPlace] = useState<10 | 100>(preset?.place === 100 ? 100 : 10);
  const [valA, setValA] = useState(
    preset?.value !== undefined
      ? preset.value
      : preset?.place === 100
        ? 349
        : 67
  );
  const [valB, setValB] = useState(preset?.place === 100 ? 180 : 24);

  // Mode 2: Letter-Number Map Grid
  const [activeCell, setActiveCell] = useState<{ col: string; row: number }>({ col: 'C', row: 2 });

  useEffect(() => {
    if (preset?.mode !== undefined && [0, 1, 2].includes(preset.mode)) {
      setMode(preset.mode as ArithMode);
    } else if (skillId === 'tf-place-rounding') {
      setMode(1);
    } else if (skillId === 'tf-grids') {
      setMode(2);
    } else if (skillId === 'tf-mult-arrays' || skillId === 'tf-intro-fractions') {
      setMode(0);
    }
    if (preset?.rows) setRows(preset.rows);
    if (preset?.cols) setCols(preset.cols);
    if (preset?.value !== undefined) setValA(preset.value);
    if (preset?.place === 10 || preset?.place === 100) setPlace(preset.place);
  }, [preset, skillId]);

  const total = rows * cols;

  // Rounding math (direct integer values so Nearest 100 can dial 349 vs 350!)
  const maxVal = place === 100 ? 999 : 99;
  const scaledA = Math.min(maxVal, Math.max(1, valA));
  const scaledB = Math.min(maxVal, Math.max(1, valB));
  const lowMark = Math.floor(scaledA / place) * place;
  const highMark = lowMark + place;
  const midMark = lowMark + place / 2;
  const roundedA = Math.round(scaledA / place) * place;
  const roundedB = Math.round(scaledB / place) * place;
  const fracPos = (scaledA - lowMark) / place;

  const activeLandmark = LANDMARKS.find(
    (l) => l.col === activeCell.col && l.row === activeCell.row
  );

  return (
    <div className="lab-3d-wrap">
      {/* Main Interactive Instrument Stage */}
      <div className="arith-stage" role="region" aria-label="Arithmetic Foundations Interactive Stage">
        {mode === 0 && (
          <div className="arith-panel">
            <div className="arith-hud-row">
              <div className="shader-pill">
                <span style={{ color: '#2dd4bf' }}>{rows} rows</span>
                <span>×</span>
                <span style={{ color: '#38bdf8' }}>{cols} cols</span>
                <span>=</span>
                <strong>{total}</strong>
              </div>
              <div className="shader-pill">
                <span style={{ color: '#fbbf24' }}>
                  {total} ÷ {groupBy === 'rows' ? rows : cols} = {groupBy === 'rows' ? cols : rows}
                </span>
              </div>
            </div>

            <div
              className="arith-array-grid"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                maxWidth: `${Math.min(440, cols * 46)}px`,
              }}
            >
              {Array.from({ length: total }, (_, idx) => {
                const r = Math.floor(idx / cols);
                const c = idx % cols;
                const band = groupBy === 'rows' ? r : c;
                const isAlt = band % 2 === 1;
                return (
                  <div
                    key={idx}
                    className={`arith-dot ${isAlt ? 'alt' : ''}`}
                    title={`Row ${r + 1}, Col ${c + 1}`}
                  />
                );
              })}
            </div>

            <div className="arith-fact-family tabular">
              <span>{rows} × {cols} = {total}</span>
              <span>{cols} × {rows} = {total}</span>
              <span>{total} ÷ {rows} = {cols}</span>
              <span>{total} ÷ {cols} = {rows}</span>
            </div>
          </div>
        )}

        {mode === 1 && (
          <div className="arith-panel">
            <div className="arith-hud-row">
              <div className="shader-pill">
                <span>Value: <strong>{scaledA}</strong></span>
                <span>→</span>
                <span style={{ color: '#34d399' }}>Rounds to {roundedA}</span>
              </div>
              <div className="shader-pill">
                <span style={{ color: '#fbbf24' }}>
                  Est. {scaledA} − {scaledB} ≈ {roundedA - roundedB}
                </span>
              </div>
            </div>

            <svg viewBox="0 0 460 150" className="q-visual-svg" role="img" aria-label="Interactive rounding number line">
              {/* Main segment between lowMark and highMark */}
              <line x1="44" y1="86" x2="416" y2="86" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
              {/* Halfway beacon */}
              <line x1="230" y1="36" x2="230" y2="108" stroke="#fbbf24" strokeDasharray="4 3" strokeWidth="1.8" />
              <text x="230" y="26" textAnchor="middle" fill="#fbbf24" fontSize="11" fontFamily="var(--font-mono)">
                Midpoint ({midMark})
              </text>

              {/* Low & High Landmarks */}
              <circle cx="44" cy="86" r="8" fill={roundedA === lowMark ? '#34d399' : '#334155'} stroke="#34d399" strokeWidth="2" />
              <text x="44" y="120" textAnchor="middle" fill={roundedA === lowMark ? '#34d399' : '#94a3b8'} fontSize="13" fontWeight="600" fontFamily="var(--font-mono)">
                {lowMark}
              </text>

              <circle cx="416" cy="86" r="8" fill={roundedA === highMark ? '#34d399' : '#334155'} stroke="#34d399" strokeWidth="2" />
              <text x="416" y="120" textAnchor="middle" fill={roundedA === highMark ? '#34d399' : '#94a3b8'} fontSize="13" fontWeight="600" fontFamily="var(--font-mono)">
                {highMark}
              </text>

              {/* Snap curve toward closer landmark */}
              {(() => {
                const px = 44 + fracPos * 372;
                const targetX = roundedA === highMark ? 416 : 44;
                const midX = (px + targetX) / 2;
                return (
                  <g>
                    <path
                      d={`M ${px} 86 Q ${midX} 44 ${targetX} 86`}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                    />
                    <circle cx={px} cy="86" r="7" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
                    <text x={px} y="68" textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="600" fontFamily="var(--font-mono)">
                      {scaledA}
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>
        )}

        {mode === 2 && (
          <div className="arith-panel">
            <div className="arith-hud-row">
              <div className="shader-pill">
                <span>Selected Square:</span>
                <strong style={{ color: '#2dd4bf' }}>({activeCell.col}, {activeCell.row})</strong>
              </div>
              <div className="shader-pill">
                <span style={{ color: activeLandmark?.color ?? '#94a3b8' }}>
                  {activeLandmark ? `Landmark: ${activeLandmark.label}` : 'Empty map square'}
                </span>
              </div>
            </div>

            <div
              className="letter-grid-shell"
              style={{
                gridTemplateColumns: `28px repeat(${GRID_COLS.length}, minmax(0, 1fr))`,
                maxWidth: '420px',
              }}
            >
              {Array.from({ length: GRID_ROWS }, (_, rIdx) => {
                const rowNum = GRID_ROWS - rIdx;
                return (
                  <React.Fragment key={rowNum}>
                    <div className="letter-grid-axis tabular">{rowNum}</div>
                    {GRID_COLS.map((col) => {
                      const lm = LANDMARKS.find((l) => l.col === col && l.row === rowNum);
                      const isSel = activeCell.col === col && activeCell.row === rowNum;
                      return (
                        <button
                          key={`${col}${rowNum}`}
                          type="button"
                          className={`letter-grid-cell clickable ${isSel ? 'selected' : ''}`}
                          onClick={() => {
                            setActiveCell({ col, row: rowNum });
                            onMilestone?.(0);
                          }}
                        >
                          {lm ? (
                            <span className="letter-grid-marker" style={{ color: lm.color }}>
                              {lm.label}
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
              <div className="letter-grid-axis" />
              {GRID_COLS.map((col) => (
                <div key={col} className="letter-grid-axis">
                  {col}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Dynamic Explanation */}
      <div className="lab-live-insight">
        <span className="lab-insight-dot" style={{ background: '#2dd4bf' }} />
        <p>
          {mode === 0
            ? `${rows} rows of ${cols} tiles make ${total} total tiles. Read backwards, splitting ${total} tiles into ${rows} equal rows puts ${cols} in every row (${total} ÷ ${rows} = ${cols}).`
            : mode === 1
              ? `${scaledA} sits ${scaledA - lowMark} steps past ${lowMark} and ${highMark - scaledA} steps below ${highMark} — ${scaledA >= midMark ? `at or past the midpoint ${midMark}, so it rounds up to ${highMark}` : `below the midpoint ${midMark}, so it rounds down to ${lowMark}`}.`
              : `To reach (${activeCell.col}, ${activeCell.row}), walk across to column ${activeCell.col} first, then climb up to row ${activeCell.row} — the exact same habit used for (x, y) graphs.`}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="preset-strip" aria-label="Arithmetic lab modes">
        <button
          type="button"
          className={`preset-chip ${mode === 0 ? 'active' : ''}`}
          onClick={() => setMode(0)}
        >
          Multiplication & Division Arrays
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 1 ? 'active' : ''}`}
          onClick={() => setMode(1)}
        >
          Rounding & Estimation
        </button>
        <button
          type="button"
          className={`preset-chip ${mode === 2 ? 'active' : ''}`}
          onClick={() => setMode(2)}
        >
          Letter-Number Map Grid
        </button>

        {mode === 0 && (
          <button
            type="button"
            className="preset-chip"
            onClick={() => {
              const r = rows;
              setRows(cols);
              setCols(r);
              onMilestone?.(0);
            }}
          >
            Swap ({cols} × {rows})
          </button>
        )}

        {mode === 1 && (
          <>
            <button
              type="button"
              className={`preset-chip ${place === 10 ? 'active' : ''}`}
              onClick={() => {
                if (place !== 10) {
                  setPlace(10);
                  setValA((v) => Math.max(1, Math.min(99, Math.round(v / 10))));
                  setValB((v) => Math.max(1, Math.min(95, Math.round(v / 10))));
                }
              }}
            >
              Nearest 10
            </button>
            <button
              type="button"
              className={`preset-chip ${place === 100 ? 'active' : ''}`}
              onClick={() => {
                if (place !== 100) {
                  setPlace(100);
                  setValA((v) => Math.max(10, Math.min(999, v < 100 ? v * 10 : v)));
                  setValB((v) => Math.max(10, Math.min(950, v < 100 ? v * 10 : v)));
                }
              }}
            >
              Nearest 100
            </button>
          </>
        )}
      </div>

      {/* Controls */}
      {mode === 0 && (
        <div className="lab-controls">
          <label className="slider-control">
            <div className="slider-header">
              <span style={{ color: '#2dd4bf' }}>Rows</span>
              <span className="slider-val">{rows}</span>
            </div>
            <input
              type="range"
              min={1}
              max={9}
              step={1}
              value={rows}
              onChange={(e) => setRows(Number(e.target.value))}
            />
          </label>
          <label className="slider-control">
            <div className="slider-header">
              <span style={{ color: '#38bdf8' }}>Columns</span>
              <span className="slider-val">{cols}</span>
            </div>
            <input
              type="range"
              min={1}
              max={9}
              step={1}
              value={cols}
              onChange={(e) => setCols(Number(e.target.value))}
            />
          </label>
          <div className="slider-control" style={{ justifyContent: 'center' }}>
            <div className="slider-header">
              <span>Highlight Groups By</span>
              <button
                type="button"
                className="btn-link"
                style={{ padding: 0, fontSize: '12.5px' }}
                onClick={() => setGroupBy((g) => (g === 'rows' ? 'cols' : 'rows'))}
              >
                {groupBy === 'rows' ? 'Rows → Columns' : 'Columns → Rows'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 1 && (
        <div className="lab-controls">
          <label className="slider-control">
            <div className="slider-header">
              <span>First Number ({scaledA})</span>
              <span className="slider-val">≈ {roundedA}</span>
            </div>
            <input
              type="range"
              min={1}
              max={place === 100 ? 999 : 99}
              step={1}
              value={scaledA}
              onChange={(e) => {
                setValA(Number(e.target.value));
                onMilestone?.(0);
              }}
            />
          </label>
          <label className="slider-control">
            <div className="slider-header">
              <span>Subtract Second ({scaledB})</span>
              <span className="slider-val">≈ {roundedB}</span>
            </div>
            <input
              type="range"
              min={1}
              max={place === 100 ? 950 : 95}
              step={1}
              value={scaledB}
              onChange={(e) => setValB(Number(e.target.value))}
            />
          </label>
        </div>
      )}
    </div>
  );
};
