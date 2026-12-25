import React, { useState } from 'react';
import { RotateCw, Sparkles } from 'lucide-react';

/* ============================================================================
   Tier 1 — Interactive Balance Scale Step-Solver
   ============================================================================ */
export const BalanceExplainer: React.FC = () => {
  const [a, setA] = useState(2);
  const [b, setB] = useState(4);
  const [d, setD] = useState(12);

  const solved = a === 1 && b === 0;
  const reset = () => {
    setA(2);
    setB(4);
    setD(12);
  };

  const eqText = `${a === 1 ? '' : a}x${b > 0 ? ` + ${b}` : ''} = ${d}`;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Do the same to both sides
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: solved ? 'var(--chart-green, #047857)' : undefined }}
        >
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
          onClick={() => {
            setB(0);
            setD((prev) => prev - b);
          }}
        >
          − {b || 4} both sides
        </button>
        <button
          type="button"
          className="preset-chip"
          disabled={a === 1 || b !== 0}
          onClick={() => {
            setA(1);
            setD((prev) => prev / a);
          }}
        >
          ÷ 2 both sides
        </button>
        <button type="button" className="preset-chip" onClick={reset}>
          <RotateCw size={12} strokeWidth={1.9} /> Reset
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 2 — Live Slope & Rise/Run Sculptor
   ============================================================================ */
export const FunctionSlopeExplainer: React.FC = () => {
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
          <Sparkles size={13} strokeWidth={1.7} />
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
   Skill-Specific: Quadratic Vertex & Roots Sculptor (t2-quadratics)
   y = a(x - h)² + k
   ============================================================================ */
export const QuadraticVertexExplainer: React.FC = () => {
  const [a, setA] = useState(1);
  const [h, setH] = useState(1);
  const [k, setK] = useState(-2);

  const cx = 220;
  const cy = 68;
  const scaleX = 28;
  const scaleY = 14;
  const toSvg = (x: number, y: number): [number, number] => [
    cx + x * scaleX,
    cy - y * scaleY,
  ];

  const curvePts = Array.from({ length: 81 }, (_, i) => {
    const x = -7 + (i / 80) * 14;
    const y = a * (x - h) * (x - h) + k;
    const [sx, sy] = toSvg(x, y);
    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${Math.max(-30, Math.min(170, sy)).toFixed(1)}`;
  }).join(' ');

  const [vx, vy] = toSvg(h, k);

  // Real x-intercepts: a(x - h)^2 + k = 0 => (x - h)^2 = -k / a
  const rhs = Math.abs(a) > 1e-6 ? -k / a : -1;
  const roots: number[] = [];
  if (Math.abs(a) > 1e-6) {
    if (Math.abs(rhs) < 1e-6) {
      roots.push(h);
    } else if (rhs > 0) {
      const d = Math.sqrt(rhs);
      roots.push(h - d, h + d);
    }
  }

  const fmtSigned = (n: number, flip = false) => {
    const v = flip ? -n : n;
    if (Math.abs(v) < 1e-6) return '';
    return v > 0 ? ` + ${v.toFixed(1).replace(/\.0$/, '')}` : ` − ${Math.abs(v).toFixed(1).replace(/\.0$/, '')}`;
  };
  const aLabel = a === 1 ? '' : a === -1 ? '−' : `${a.toFixed(2).replace(/\.?0+$/, '')}`;
  const xPart = Math.abs(h) < 1e-6 ? 'x²' : `(x${fmtSigned(h, true)})²`;
  const eqText =
    Math.abs(a) < 1e-6
      ? `y = ${k.toFixed(1).replace(/\.0$/, '')}`
      : `y = ${aLabel}${xPart}${fmtSigned(k)}`;

  const rootSummary =
    Math.abs(a) < 1e-6
      ? 'When a = 0 the parabola flattens into a horizontal line.'
      : roots.length === 0
        ? `Opens ${a > 0 ? 'upward' : 'downward'} from vertex (${h}, ${k}) without touching the x-axis (0 real roots).`
        : roots.length === 1
          ? `Vertex (${h}, ${k}) sits right on the x-axis—giving 1 repeated root at x = ${roots[0].toFixed(2).replace(/\.?0+$/, '')}.`
          : `Vertex (${h}, ${k}) opens ${a > 0 ? 'upward' : 'downward'} and crosses the x-axis symmetrically at x ≈ ${roots[0].toFixed(2)} and ${roots[1].toFixed(2)}.`;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Sculpt y = a(x − h)² + k live
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: 'var(--chart-purple, #7e22ce)' }}
        >
          {eqText}
        </span>
      </div>

      <svg
        viewBox="0 0 440 136"
        className="explainer-svg"
        role="img"
        aria-label={`Interactive parabola ${eqText} with vertex at (${h}, ${k})`}
      >
        {/* Subtle axes */}
        <line x1="20" y1={cy} x2="420" y2={cy} stroke="#334155" strokeWidth="1.2" />
        <line x1={cx} y1="8" x2={cx} y2="128" stroke="#334155" strokeWidth="1.2" />

        {/* Axis of symmetry x = h */}
        <line
          x1={vx}
          y1="8"
          x2={vx}
          y2="128"
          stroke="#fbbf24"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />

        {/* Parabola */}
        <path d={curvePts} fill="none" stroke="#818cf8" strokeWidth="2.6" />

        {/* Real roots on x-axis */}
        {roots.map((r, i) => {
          const [rx, ry] = toSvg(r, 0);
          if (rx < 16 || rx > 424) return null;
          return (
            <circle
              key={i}
              cx={rx}
              cy={ry}
              r="5"
              fill="#34d399"
              stroke="#ffffff"
              strokeWidth="1.4"
            />
          );
        })}

        {/* Vertex marker */}
        <circle cx={vx} cy={Math.max(10, Math.min(126, vy))} r="5.5" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.5" />
        <text
          x={Math.min(360, Math.max(24, vx + 10))}
          y={Math.max(20, Math.min(122, vy - 8))}
          fill="#fbbf24"
          fontSize="10.5"
          fontFamily="var(--font-mono)"
        >
          V({h}, {k})
        </text>
      </svg>

      <p className="explainer-caption">{rootSummary}</p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Stretch a ({a.toFixed(2).replace(/\.?0+$/, '')})</span>
          <input type="range" min={-2} max={2} step={0.25} value={a} onChange={(e) => setA(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Vertex x = h ({h})</span>
          <input type="range" min={-3} max={3} step={0.5} value={h} onChange={(e) => setH(Number(e.target.value))} />
        </label>
        <label className="explainer-slider">
          <span>Vertex y = k ({k})</span>
          <input type="range" min={-3} max={3} step={0.5} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
};
