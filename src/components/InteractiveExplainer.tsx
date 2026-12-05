import React, { useEffect, useState } from 'react';
import { ArrowsClockwise, Pause, Play, Sparkle } from '@phosphor-icons/react';
import type { TierId } from '../types/math';

interface InteractiveExplainerProps {
  tierId: TierId;
}

/* ============================================================================
   Tier Foundations — Interactive Multiplication & Division Array Explainer
   ============================================================================ */
const ArrayExplainer: React.FC = () => {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const total = rows * cols;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="#2dd4bf" />
          Resize the array & watch × and ÷ stay linked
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
const NumberLineExplainer: React.FC = () => {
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
          <Sparkle size={13} weight="duotone" color="var(--accent-primary)" />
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
   Tier 1 — Interactive Balance Scale Step-Solver
   ============================================================================ */
const BalanceExplainer: React.FC = () => {
  const [a, setA] = useState(2);
  const [b, setB] = useState(4);
  const [d, setD] = useState(12);

  const solved = a === 1 && b === 0;
  const reset = () => { setA(2); setB(4); setD(12); };

  const eqText = `${a === 1 ? '' : a}x${b > 0 ? ` + ${b}` : ''} = ${d}`;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="var(--accent-orange)" />
          Do the same to both sides
        </span>
        <span className="explainer-eq tabular" style={{ color: solved ? '#34d399' : undefined }}>
          {eqText} {solved ? ' ✓' : ''}
        </span>
      </div>

      <svg viewBox="0 0 440 116" className="explainer-svg" role="img" aria-label="Interactive equation balance beam">
        {/* Fulcrum */}
        <polygon points="220,82 204,104 236,104" fill="#fbbf24" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="1.6" />
        {/* Level beam */}
        <line x1="72" y1="80" x2="368" y2="80" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        {/* Left & Right pans */}
        <line x1="62" y1="74" x2="188" y2="74" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="252" y1="74" x2="378" y2="74" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />

        {/* Left x-blocks */}
        {Array.from({ length: a }, (_, i) => (
          <g key={`x-${i}`}>
            <rect x={72 + i * 32} y={40} width="26" height="30" rx="5" fill="#0ea5e9" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="1.6" />
            <text x={85 + i * 32} y={59} textAnchor="middle" fill="#e0f2fe" fontSize="12" fontFamily="var(--font-mono)" fontWeight="600">x</text>
          </g>
        ))}

        {/* Left unit pebbles */}
        {Array.from({ length: b }, (_, i) => (
          <rect
            key={`b-${i}`}
            x={142 + (i % 3) * 14}
            y={58 - Math.floor(i / 3) * 14}
            width="11"
            height="11"
            rx="3"
            fill="#fbbf24"
            fillOpacity="0.85"
          />
        ))}

        {/* Right unit pebbles */}
        {Array.from({ length: d }, (_, i) => (
          <rect
            key={`d-${i}`}
            x={262 + (i % 6) * 17}
            y={58 - Math.floor(i / 6) * 15}
            width="12"
            height="12"
            rx="3"
            fill="#34d399"
            fillOpacity="0.85"
          />
        ))}
      </svg>

      <p className="explainer-caption">
        {solved
          ? 'Isolated! Because every move kept both pans level, one x-block weighs exactly 4 units.'
          : b > 0
            ? 'First strip the loose unit blocks off both pans together so only x-blocks remain on the left.'
            : 'Now divide both sides equally into 2 matching halves to reveal a single x.'}
      </p>

      <div className="explainer-controls">
        <button
          type="button"
          className="preset-chip"
          disabled={b === 0}
          onClick={() => { setB(0); setD((prev) => prev - b); }}
        >
          − {b || 4} both sides
        </button>
        <button
          type="button"
          className="preset-chip"
          disabled={a === 1 || b !== 0}
          onClick={() => { setA(1); setD((prev) => prev / a); }}
        >
          ÷ 2 both sides
        </button>
        <button type="button" className="preset-chip" onClick={reset}>
          <ArrowsClockwise size={13} weight="bold" /> Reset
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 2 — Live Slope & Rise/Run Sculptor
   ============================================================================ */
const FunctionSlopeExplainer: React.FC = () => {
  const [m, setM] = useState(1.2);
  const [b, setB] = useState(-0.5);

  const cx = 220;
  const cy = 62;
  const scale = 22;
  const toSvg = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

  const [x1, y1] = toSvg(-8, m * -8 + b);
  const [x2, y2] = toSvg(8, m * 8 + b);
  const [p0x, p0y] = toSvg(0, b);
  const [p1x, p1y] = toSvg(2, b);
  const [p2x, p2y] = toSvg(2, m * 2 + b);

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="#818cf8" />
          Sculpt the equation live
        </span>
        <span className="explainer-eq tabular">
          y = {m.toFixed(1)}x {b >= 0 ? `+ ${b.toFixed(1)}` : `− ${Math.abs(b).toFixed(1)}`}
        </span>
      </div>

      <svg viewBox="0 0 440 124" className="explainer-svg" role="img" aria-label="Interactive line slope and intercept graph">
        <line x1="20" y1={cy} x2="420" y2={cy} stroke="#334155" strokeWidth="1.2" />
        <line x1={cx} y1="8" x2={cx} y2="116" stroke="#334155" strokeWidth="1.2" />

        {/* Rise/run triangle */}
        <line x1={p0x} y1={p0y} x2={p1x} y2={p1y} stroke="#fbbf24" strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} stroke="#34d399" strokeWidth="1.8" strokeDasharray="3 3" />

        {/* Main line */}
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#818cf8" strokeWidth="2.8" />
        <circle cx={p0x} cy={p0y} r="5" fill="#fbbf24" />
        <circle cx={p2x} cy={p2y} r="5" fill="#34d399" />
      </svg>

      <p className="explainer-caption">
        Every +1 step right changes y by {m >= 0 ? `+${m.toFixed(1)}` : m.toFixed(1)} (slope m), starting at height {b.toFixed(1)} on the y-axis (intercept b).
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Slope m ({m.toFixed(1)})</span>
          <input type="range" min={-2} max={2} step={0.1} value={m} onChange={(e) => setM(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Intercept b ({b.toFixed(1)})</span>
          <input type="range" min={-2} max={2} step={0.2} value={b} onChange={(e) => setB(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 3 — Live Pythagorean Squares Proof
   ============================================================================ */
const GeometryExplainer: React.FC = () => {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const c = Math.hypot(a, b);
  const scale = 10;
  const ox = 165;
  const oy = 76;
  const ax = ox + a * scale;
  const by = oy - b * scale;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="var(--accent-green)" />
          Resize the triangle & watch the areas
        </span>
        <span className="explainer-eq tabular" style={{ color: '#34d399' }}>
          {(a * a).toFixed(1)} + {(b * b).toFixed(1)} = {(c * c).toFixed(1)}
        </span>
      </div>

      <svg viewBox="0 0 440 144" className="explainer-svg" role="img" aria-label="Interactive Pythagorean area squares">
        {/* Square a^2 (true square, height === width) */}
        <rect x={ox} y={oy} width={a * scale} height={a * scale} fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.4" />
        {/* Square b^2 */}
        <rect x={ox - b * scale} y={by} width={b * scale} height={b * scale} fill="#fbbf24" fillOpacity="0.22" stroke="#fbbf24" strokeWidth="1.4" />
        {/* Right triangle */}
        <polygon points={`${ox},${oy} ${ax},${oy} ${ox},${by}`} fill="#34d399" fillOpacity="0.24" stroke="#34d399" strokeWidth="2.2" />
        {/* Right angle box */}
        <rect x={ox} y={oy - 9} width="9" height="9" fill="none" stroke="#94a3b8" strokeWidth="1.2" />

        {/* Live area readouts on right side */}
        <g fontFamily="var(--font-mono)" fontSize="11.5">
          <text x="265" y="46" fill="#38bdf8">a² = {(a * a).toFixed(1)}</text>
          <text x="265" y="68" fill="#fbbf24">b² = {(b * b).toFixed(1)}</text>
          <line x1="265" y1="78" x2="395" y2="78" stroke="#334155" strokeWidth="1.2" />
          <text x="265" y="98" fill="#34d399" fontWeight="600">c² = {(c * c).toFixed(1)}  (c ≈ {c.toFixed(2)})</text>
        </g>
      </svg>

      <p className="explainer-caption">
        No matter how you stretch legs a and b, the cyan area plus the gold area ALWAYS equals the square built on the diagonal c.
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Leg a ({a.toFixed(1)})</span>
          <input type="range" min={1.5} max={5.5} step={0.5} value={a} onChange={(e) => setA(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Leg b ({b.toFixed(1)})</span>
          <input type="range" min={1.5} max={5.5} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 4 — Unit Circle ↔ Sine Wave Unroller
   ============================================================================ */
const TrigExplainer: React.FC = () => {
  const [deg, setDeg] = useState(55);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setDeg((d) => (d + dt * 70) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const rad = (deg * Math.PI) / 180;
  const cx = 86;
  const cy = 62;
  const r = 42;
  const px = cx + Math.cos(rad) * r;
  const py = cy - Math.sin(rad) * r;

  const waveStart = 170;
  const waveW = 240;
  const waveX = waveStart + (deg / 360) * waveW;

  const wavePath = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    const x = waveStart + t * waveW;
    const y = cy - Math.sin(t * Math.PI * 2) * r;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="#fb7185" />
          Spin the circle to trace the wave
        </span>
        <span className="explainer-eq tabular">
          sin({Math.round(deg)}°) = {Math.sin(rad).toFixed(2)}
        </span>
      </div>

      <svg viewBox="0 0 440 124" className="explainer-svg" role="img" aria-label="Unit circle projecting onto sine wave">
        {/* Circle */}
        <line x1={cx - r - 10} y1={cy} x2={cx + r + 10} y2={cy} stroke="#334155" strokeWidth="1" />
        <line x1={cx} y1={cy - r - 10} x2={cx} y2={cy + r + 10} stroke="#334155" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#64748b" strokeWidth="1.6" />
        {/* Cosine (blue) & Sine (pink) segments */}
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#38bdf8" strokeWidth="2.4" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke="#fb7185" strokeWidth="2.6" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#f8fafc" strokeWidth="1.8" />

        {/* Horizontal projection bridge */}
        <line x1={px} y1={py} x2={waveX} y2={py} stroke="#fb7185" strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="3 3" />

        {/* Wave axis & curve */}
        <line x1={waveStart} y1={cy} x2={waveStart + waveW} y2={cy} stroke="#334155" strokeWidth="1.2" />
        <path d={wavePath} fill="none" stroke="#fb7185" strokeWidth="2.2" />

        <circle cx={px} cy={py} r="5" fill="#ffffff" />
        <circle cx={waveX} cy={py} r="5" fill="#fb7185" stroke="#ffffff" strokeWidth="1.5" />
      </svg>

      <p className="explainer-caption">
        The pink vertical height on the spinning circle is carried straight across to draw the Sine wave—no mystery button, just circular height!
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Angle θ ({Math.round(deg)}°)</span>
          <input type="range" min={0} max={360} step={1} value={deg} onChange={(e) => { setPlaying(false); setDeg(Number(e.target.value)); }} />
        </label>
        <button type="button" className={`preset-chip ${playing ? 'active' : ''}`} onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={12} weight="fill" /> : <Play size={12} weight="fill" />}
          {playing ? 'Pause' : 'Spin'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 5 — Mini Basis-Vector Space Warp
   ============================================================================ */
const MatrixExplainer: React.FC = () => {
  const [shear, setShear] = useState(0.6);
  const [scaleX, setScaleX] = useState(1.2);
  const det = scaleX; // [scaleX, shear; 0, 1] => det = scaleX

  const cx = 200;
  const cy = 94;
  const u = 42;
  const mapPt = (x: number, y: number): [number, number] => [
    cx + (scaleX * x + shear * y) * u,
    cy - y * u,
  ];

  const [p00x, p00y] = mapPt(0, 0);
  const [p10x, p10y] = mapPt(1, 0);
  const [p11x, p11y] = mapPt(1, 1);
  const [p01x, p01y] = mapPt(0, 1);

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="#38bdf8" />
          Warp the unit square live
        </span>
        <span className="explainer-eq tabular" style={{ color: Math.abs(det) < 0.05 ? '#fbbf24' : det < 0 ? '#fb7185' : '#34d399' }}>
          det(A) = {det.toFixed(2)}
        </span>
      </div>

      <svg viewBox="0 0 440 122" className="explainer-svg" role="img" aria-label="Mini 2D matrix transformation of unit square">
        {/* Ghost unit square */}
        <rect x={cx} y={cy - u} width={u} height={u} fill="none" stroke="#475569" strokeDasharray="3 3" strokeWidth="1.2" />
        {/* Transformed parallelogram */}
        <polygon
          points={`${p00x},${p00y} ${p10x},${p10y} ${p11x},${p11y} ${p01x},${p01y}`}
          fill={det < 0 ? '#fb7185' : '#34d399'}
          fillOpacity="0.26"
          stroke={det < 0 ? '#fb7185' : '#34d399'}
          strokeWidth="1.8"
        />
        {/* Basis vectors i and j */}
        <line x1={p00x} y1={p00y} x2={p10x} y2={p10y} stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
        <line x1={p00x} y1={p00y} x2={p01x} y2={p01y} stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx={p10x} cy={p10y} r="4.5" fill="#38bdf8" />
        <circle cx={p01x} cy={p01y} r="4.5" fill="#fbbf24" />
        <circle cx={p00x} cy={p00y} r="3.5" fill="#ffffff" />
      </svg>

      <p className="explainer-caption">
        Notice: sliding Shear tilts the square sideways without changing det(A) at all! Only stretching or flipping X changes the shaded area.
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Shear ({shear.toFixed(1)})</span>
          <input type="range" min={-1.4} max={1.4} step={0.1} value={shear} onChange={(e) => setShear(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>X Scale ({scaleX.toFixed(1)})</span>
          <input type="range" min={-1.5} max={1.8} step={0.1} value={scaleX} onChange={(e) => setScaleX(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 6 — Local-Linearity Curve Microscope
   ============================================================================ */
const CalculusExplainer: React.FC = () => {
  const [zoom, setZoom] = useState(1);
  const cx = 220;
  const cy = 62;
  const x0 = 1;
  const y0 = 1; // f(x) = x^2 at x=1 -> slope = 2
  const span = 2.4 / zoom;

  const toSvg = (x: number, y: number): [number, number] => [
    cx + ((x - x0) / span) * 180,
    cy - ((y - y0) / (span * 0.55)) * 48,
  ];

  const curvePts = Array.from({ length: 61 }, (_, i) => {
    const x = x0 - span + (i / 60) * span * 2;
    const [sx, sy] = toSvg(x, x * x);
    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
  }).join(' ');

  const [tx1, ty1] = toSvg(x0 - span, y0 + 2 * -span);
  const [tx2, ty2] = toSvg(x0 + span, y0 + 2 * span);

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="#c084fc" />
          Zoom into y = x² at x = 1
        </span>
        <span className="explainer-eq tabular" style={{ color: '#c084fc' }}>
          Zoom {zoom.toFixed(1)}× · slope = 2
        </span>
      </div>

      <svg viewBox="0 0 440 124" className="explainer-svg" role="img" aria-label="Zooming into a parabola until it matches its tangent line">
        <line x1="20" y1={cy} x2="420" y2={cy} stroke="#263248" strokeWidth="1" />
        <line x1={cx} y1="8" x2={cx} y2="116" stroke="#263248" strokeWidth="1" />
        {/* Tangent line */}
        <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke="#fbbf24" strokeWidth="2.2" strokeDasharray="5 4" />
        {/* Parabola */}
        <path d={curvePts} fill="none" stroke="#38bdf8" strokeWidth="2.6" />
        <circle cx={cx} cy={cy} r="5" fill="#ffffff" stroke="#c084fc" strokeWidth="2" />
      </svg>

      <p className="explainer-caption">
        {zoom > 12
          ? 'Look! At high magnification, the curved parabola and the straight gold tangent line are visually indistinguishable. That straight line’s slope IS the derivative.'
          : 'Slide the microscope zoom up: watch the curved blue parabola gradually flatten right onto its straight gold tangent line.'}
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider" style={{ flex: 1 }}>
          <span>Microscope Magnification ({zoom.toFixed(1)}×)</span>
          <input type="range" min={1} max={30} step={0.5} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 7 — Visual Bayes Area Square
   ============================================================================ */
const BayesExplainer: React.FC = () => {
  const [prev, setPrev] = useState(5); // % prevalence (1..40)
  const [acc, setAcc] = useState(90); // % sensitivity & specificity (70..99)

  const p = prev / 100;
  const a = acc / 100;
  const tp = p * a;
  const fp = (1 - p) * (1 - a);
  const posterior = (tp / Math.max(tp + fp, 1e-6)) * 100;

  const totalW = 360;
  const posX = 40;
  const sickW = Math.max(12, totalW * p);
  const healthyW = totalW - sickW;
  const tpH = 82 * a;
  const fpH = 82 * (1 - a);

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkle size={13} weight="duotone" color="var(--accent-orange)" />
          See why base rates matter (Bayes’ rule)
        </span>
        <span className="explainer-eq tabular" style={{ color: '#34d399' }}>
          P(Real | +) = {posterior.toFixed(0)}%
        </span>
      </div>

      <svg viewBox="0 0 440 112" className="explainer-svg" role="img" aria-label="Visual Bayes area square">
        {/* Sick column */}
        <rect x={posX} y="14" width={sickW} height="82" fill="#1e293b" stroke="#475569" strokeWidth="1" />
        {/* True Positives */}
        <rect x={posX} y={14 + (82 - tpH)} width={sickW} height={tpH} fill="#34d399" fillOpacity="0.82" />
        {/* Healthy column */}
        <rect x={posX + sickW} y="14" width={healthyW} height="82" fill="#111827" stroke="#475569" strokeWidth="1" />
        {/* False Positives */}
        <rect x={posX + sickW} y={14 + (82 - fpH)} width={healthyW} height={fpH} fill="#fb7185" fillOpacity="0.72" />
      </svg>

      <p className="explainer-caption">
        Green = true positives, pink = false alarms. Even with a {acc}% accurate test, when a condition is rare ({prev}%), false alarms from the huge healthy group can outnumber real cases!
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Base rate ({prev}%)</span>
          <input type="range" min={1} max={40} step={1} value={prev} onChange={(e) => setPrev(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Test accuracy ({acc}%)</span>
          <input type="range" min={70} max={99} step={1} value={acc} onChange={(e) => setAcc(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};

export const InteractiveExplainer: React.FC<InteractiveExplainerProps> = ({ tierId }) => {
  switch (tierId) {
    case 'tier-foundations':
      return <ArrayExplainer />;
    case 'tier-0':
      return <NumberLineExplainer />;
    case 'tier-1':
      return <BalanceExplainer />;
    case 'tier-2':
      return <FunctionSlopeExplainer />;
    case 'tier-3':
      return <GeometryExplainer />;
    case 'tier-4':
      return <TrigExplainer />;
    case 'tier-5':
      return <MatrixExplainer />;
    case 'tier-6':
      return <CalculusExplainer />;
    case 'tier-7':
      return <BayesExplainer />;
  }
};
