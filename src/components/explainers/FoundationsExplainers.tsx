import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { gcd } from '../../utils/mathEval';

/* ============================================================================
   Tier Foundations — Interactive Multiplication & Division Array Explainer
   ============================================================================ */
export const ArrayExplainer: React.FC = () => {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const total = rows * cols;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Resize the array &amp; watch × and ÷ stay linked
        </span>
        <span className="explainer-eq tabular">
          {rows} × {cols} = {total}  ·  {total} ÷ {rows} = {cols}
        </span>
      </div>

      <div
        className="arith-array-grid arith-array-grid--mini"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          maxWidth: `${Math.min(340, cols * 38)}px`,
        }}
        role="img"
        aria-label={`${rows} by ${cols} array of ${total} tiles`}
      >
        {Array.from({ length: total }, (_, idx) => {
          const r = Math.floor(idx / cols);
          return <div key={idx} className={`arith-dot arith-dot--sm ${r % 2 === 1 ? 'alt' : ''}`} />;
        })}
      </div>

      <p className="explainer-caption">
        {rows} equal rows of {cols} make {total} tiles—and splitting {total} tiles into {rows} equal rows always puts {cols} in each row!
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Rows ({rows})</span>
          <input type="range" min={1} max={5} step={1} value={rows} onChange={(e) => setRows(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Columns ({cols})</span>
          <input type="range" min={1} max={7} step={1} value={cols} onChange={(e) => setCols(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 0 — Signed Walk & Half-Turn Explorer
   ============================================================================ */
export const NumberLineExplainer: React.FC = () => {
  const [start, setStart] = useState(-3);
  const [step, setStep] = useState(5);
  const [flipped, setFlipped] = useState(false);

  const rawEnd = start + step;
  const end = flipped ? -rawEnd : rawEnd;

  const toX = (n: number) => 220 + n * 16;
  const sx = toX(start);
  const rx = toX(rawEnd);
  const ex = toX(end);
  const midX = (sx + rx) / 2;
  const arcY = 74 - Math.min(46, Math.abs(step) * 6 + 14);

  const sentence = flipped
    ? `Start at ${start}, move ${step >= 0 ? `+${step}` : step} to ${rawEnd}, then multiply by −1 (a 180° half-turn around 0) → land on ${end}.`
    : `Start at ${start}, then step ${Math.abs(step)} ${step >= 0 ? 'east (+)' : 'west (−)'} → land directly on ${rawEnd}.`;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Try it right here
        </span>
        <span className="explainer-eq tabular">
          {flipped ? `−(${start} ${step >= 0 ? '+' : '−'} ${Math.abs(step)}) = ${end}` : `${start} ${step >= 0 ? '+' : '−'} ${Math.abs(step)} = ${rawEnd}`}
        </span>
      </div>

      <svg viewBox="0 0 440 112" className="explainer-svg" role="img" aria-label="Interactive signed number line">
        {/* Zero beacon */}
        <line x1={toX(0)} y1="16" x2={toX(0)} y2="96" stroke="#fbbf24" strokeOpacity="0.32" strokeWidth="1.5" strokeDasharray="3 3" />
        {/* Main axis */}
        <line x1="20" y1="74" x2="420" y2="74" stroke="#64748b" strokeWidth="1.5" />
        {/* Integer ticks (-12 to +12 so start+step never clips) */}
        {Array.from({ length: 25 }, (_, i) => i - 12).map((n) => {
          const x = toX(n);
          const isMajor = n % 3 === 0;
          return (
            <g key={n}>
              <line
                x1={x}
                y1={n === 0 ? 64 : isMajor ? 69 : 71}
                x2={x}
                y2={n === 0 ? 84 : isMajor ? 79 : 77}
                stroke={n === 0 ? '#fbbf24' : n > 0 ? '#38bdf8' : '#fb7185'}
                strokeWidth={n === 0 ? 2 : 1.2}
              />
              {isMajor && (
                <text
                  x={x}
                  y="98"
                  textAnchor="middle"
                  fill={n === 0 ? '#fbbf24' : '#94a3b8'}
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {n}
                </text>
              )}
            </g>
          );
        })}

        {/* Parabolic jump arc */}
        <path
          d={`M ${sx} 74 Q ${midX} ${arcY} ${rx} 74`}
          fill="none"
          stroke={step >= 0 ? '#38bdf8' : '#fb7185'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Optional ×(-1) half-turn reflection arc */}
        {flipped && (
          <path
            d={`M ${rx} 74 Q ${toX(0)} 14 ${ex} 74`}
            fill="none"
            stroke="#c084fc"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}

        {/* Start and End dots */}
        <circle cx={sx} cy="74" r="5.5" fill="#fbbf24" />
        <circle cx={ex} cy="74" r="6.5" fill="#34d399" stroke="#ffffff" strokeWidth="1.8" />
      </svg>

      <p className="explainer-caption">{sentence}</p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Start ({start})</span>
          <input type="range" min={-6} max={6} step={1} value={start} onChange={(e) => setStart(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Move ({step >= 0 ? `+${step}` : step})</span>
          <input type="range" min={-6} max={6} step={1} value={step} onChange={(e) => setStep(Number(e.target.value))} />
        </label>
        <button
          type="button"
          className={`preset-chip ${flipped ? 'active' : ''}`}
          onClick={() => setFlipped((v) => !v)}
        >
          × (−1) Half-turn
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   Skill-Specific: Fraction Slicer & Equivalent Percent / Decimal Bar
   (t0-fractions, t0-percentages, tf-intro-fractions, tf-fractions)
   ============================================================================ */
export const FractionSlicerExplainer: React.FC = () => {
  const [den, setDen] = useState(4);
  const [num, setNum] = useState(3);

  const clampedNum = Math.min(num, den);
  const ratio = clampedNum / den;
  const pct = ratio * 100;
  const g = gcd(clampedNum, den);
  const simpNum = clampedNum / g;
  const simpDen = den / g;
  const simplifiedLabel =
    clampedNum === 0
      ? '0'
      : simpDen === 1
        ? `${simpNum}`
        : `${simpNum}/${simpDen}`;

  const barX = 28;
  const barY = 24;
  const barW = 384;
  const barH = 44;
  const sliceW = barW / den;
  const fillW = barW * ratio;

  const applyPreset = (n: number, d: number) => {
    setDen(d);
    setNum(n);
  };

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Slice the whole &amp; compare fraction, decimal &amp; percent
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: 'var(--chart-green, #047857)' }}
        >
          {clampedNum}/{den}
          {g > 1 && clampedNum > 0 ? ` = ${simplifiedLabel}` : ''} = {ratio.toFixed(2)} = {pct.toFixed(pct % 1 === 0 ? 0 : 1)}%
        </span>
      </div>

      <svg
        viewBox="0 0 440 108"
        className="explainer-svg"
        role="img"
        aria-label={`Fraction bar showing ${clampedNum} out of ${den} equal slices shaded (${pct.toFixed(1)}%)`}
      >
        {/* Background bar */}
        <rect
          x={barX}
          y={barY}
          width={barW}
          height={barH}
          rx="6"
          fill="#111827"
          stroke="#475569"
          strokeWidth="1.2"
        />

        {/* Shaded slices */}
        {Array.from({ length: den }, (_, i) => {
          const isFilled = i < clampedNum;
          const x = barX + i * sliceW;
          return (
            <rect
              key={i}
              x={x + 1.5}
              y={barY + 1.5}
              width={Math.max(0, sliceW - 3)}
              height={barH - 3}
              rx="4"
              fill={isFilled ? '#34d399' : '#1e293b'}
              fillOpacity={isFilled ? 0.78 : 0.65}
              stroke={isFilled ? '#6ee7b7' : '#334155'}
              strokeWidth="1"
            />
          );
        })}

        {/* Percentage ruler below */}
        <line x1={barX} y1={82} x2={barX + barW} y2={82} stroke="#475569" strokeWidth="1.2" />
        {[0, 25, 50, 75, 100].map((mark) => {
          const mx = barX + (mark / 100) * barW;
          return (
            <g key={mark}>
              <line x1={mx} y1={78} x2={mx} y2={86} stroke="#64748b" strokeWidth="1.2" />
              <text
                x={mx}
                y={99}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                {mark}%
              </text>
            </g>
          );
        })}

        {/* Live marker triangle on ruler */}
        <polygon
          points={`${barX + fillW},75 ${barX + fillW - 4.5},83 ${barX + fillW + 4.5},83`}
          fill="#fbbf24"
        />
      </svg>

      <p className="explainer-caption">
        Splitting 1 whole into {den} equal slices and shading {clampedNum} covers {pct.toFixed(pct % 1 === 0 ? 0 : 1)}% of the bar
        {g > 1 && clampedNum > 0
          ? `—which simplifies cleanly to ${simplifiedLabel} because both ${clampedNum} and ${den} divide by ${g}.`
          : `—the exact same quantity whether written as ${clampedNum}/${den}, ${ratio.toFixed(2)}, or ${pct.toFixed(pct % 1 === 0 ? 0 : 1)}%.`}
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Numerator ({clampedNum})</span>
          <input
            type="range"
            min={0}
            max={den}
            step={1}
            value={clampedNum}
            onChange={(e) => setNum(Number(e.target.value))}
          />
        </label>
        <label className="explainer-slider">
          <span>Denominator ({den})</span>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={den}
            onChange={(e) => {
              const nextDen = Number(e.target.value);
              setDen(nextDen);
              setNum((prev) => Math.min(prev, nextDen));
            }}
          />
        </label>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            [1, 2],
            [3, 4],
            [2, 5],
            [5, 8],
          ].map(([n, d]) => (
            <button
              key={`${n}/${d}`}
              type="button"
              className={`preset-chip ${clampedNum === n && den === d ? 'active' : ''}`}
              onClick={() => applyPreset(n, d)}
            >
              {n}/{d}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
