import React, { useState } from 'react';
import { RotateCw, Sparkles } from 'lucide-react';

/* ============================================================================
   Tier 6 — Local-Linearity Curve Microscope
   ============================================================================ */
export const CalculusExplainer: React.FC = () => {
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
          <Sparkles size={13} strokeWidth={1.7} />
          Zoom into y = x² at x = 1
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: 'var(--chart-purple, #7e22ce)' }}
        >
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
   Skill-Specific: Riemann Sum Area Convergence (t6-integrals)
   ∫₀² x² dx = 8/3 ≈ 2.667
   ============================================================================ */
export const RiemannAreaExplainer: React.FC = () => {
  const [n, setN] = useState(6);
  const [mode, setMode] = useState<'left' | 'mid' | 'right'>('mid');

  const exact = 8 / 3;
  const dx = 2 / n;

  const rects = Array.from({ length: n }, (_, i) => {
    const xLeft = i * dx;
    const xSample =
      mode === 'left' ? xLeft : mode === 'right' ? xLeft + dx : xLeft + dx / 2;
    const height = xSample * xSample;
    return { xLeft, height };
  });

  const approxArea = rects.reduce((sum, r) => sum + r.height * dx, 0);
  const err = Math.abs(approxArea - exact);

  const padL = 42;
  const padR = 26;
  const padT = 16;
  const padB = 26;
  const plotW = 440 - padL - padR;
  const plotH = 132 - padT - padB;
  const toX = (x: number) => padL + (x / 2) * plotW;
  const toY = (y: number) => padT + plotH - (y / 4.2) * plotH;

  const curvePts = Array.from({ length: 65 }, (_, i) => {
    const x = (i / 64) * 2;
    return `${i === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(x * x).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Add rectangles under y = x² on [0, 2]
        </span>
        <span
          className="explainer-eq tabular"
          style={{
            color:
              err < 0.05
                ? 'var(--chart-green, #047857)'
                : 'var(--chart-purple, #7e22ce)',
          }}
        >
          Area ≈ {approxArea.toFixed(3)} · Exact 8/3 ≈ 2.667
        </span>
      </div>

      <svg
        viewBox="0 0 440 132"
        className="explainer-svg"
        role="img"
        aria-label={`Riemann sum with ${n} ${mode} rectangles approximating the integral of x squared from 0 to 2`}
      >
        {/* Axes */}
        <line x1={padL} y1={toY(0)} x2={440 - padR} y2={toY(0)} stroke="#475569" strokeWidth="1.2" />
        <line x1={padL} y1={padT} x2={padL} y2={toY(0)} stroke="#475569" strokeWidth="1.2" />

        {/* Riemann rectangles */}
        {rects.map((r, i) => {
          const rx = toX(r.xLeft);
          const rw = (dx / 2) * plotW;
          const ry = toY(r.height);
          const rh = Math.max(0, toY(0) - ry);
          return (
            <rect
              key={i}
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              fill="#a78bfa"
              fillOpacity="0.34"
              stroke="#c084fc"
              strokeWidth="1"
            />
          );
        })}

        {/* True curve y = x² */}
        <path d={curvePts} fill="none" stroke="#38bdf8" strokeWidth="2.5" />

        {/* Axis labels */}
        <g fontFamily="var(--font-mono)" fontSize="9.5" fill="#94a3b8">
          <text x={toX(0)} y={124} textAnchor="middle">0</text>
          <text x={toX(1)} y={124} textAnchor="middle">1</text>
          <text x={toX(2)} y={124} textAnchor="middle">2</text>
          <text x={padL - 8} y={toY(4) + 3} textAnchor="end">4</text>
        </g>
      </svg>

      <p className="explainer-caption">
        With n = {n} {mode} rectangles, the sum is {approxArea.toFixed(3)} (error {err.toFixed(3)}). Slide n higher to watch the jagged corners vanish into the exact integral ∫₀² x² dx = 8/3.
      </p>

      <div className="explainer-controls">
        <label className="explainer-slider">
          <span>Rectangles n ({n})</span>
          <input
            type="range"
            min={2}
            max={24}
            step={1}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
          />
        </label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {(['left', 'mid', 'right'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`preset-chip ${mode === m ? 'active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m === 'left' ? 'Left' : m === 'mid' ? 'Midpoint' : 'Right'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 7 — Visual Bayes Area Square
   ============================================================================ */
export const BayesExplainer: React.FC = () => {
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
          <Sparkles size={13} strokeWidth={1.7} />
          See why base rates matter (Bayes’ rule)
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: 'var(--chart-green, #047857)' }}
        >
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

/* ============================================================================
   Skill-Specific: Law of Large Numbers Interactive Flipper / Roller
   (t7-expected-val, t7-distributions, t7-combinatorics)
   ============================================================================ */
function sampleTrial(kind: 'coin' | 'die'): number {
  return kind === 'coin'
    ? Math.random() < 0.5
      ? 1
      : 0
    : Math.floor(Math.random() * 6) + 1;
}

function buildInitialHistory(kind: 'coin' | 'die'): number[] {
  const seed = kind === 'coin' ? [1, 0, 1, 1, 0, 1, 0, 0] : [6, 2, 5, 1, 4, 6, 3, 2];
  let sum = 0;
  return seed.map((v, i) => {
    sum += v;
    return sum / (i + 1);
  });
}

export const LawOfLargeNumbersExplainer: React.FC = () => {
  const [kind, setKind] = useState<'coin' | 'die'>('die');
  const [means, setMeans] = useState<number[]>(() => buildInitialHistory('die'));
  const [totalSum, setTotalSum] = useState<number>(29); // sum of initial die seed
  const [count, setCount] = useState<number>(8);

  const expected = kind === 'coin' ? 0.5 : 3.5;
  const minVal = kind === 'coin' ? 0 : 1;
  const maxVal = kind === 'coin' ? 1 : 6;

  const switchKind = (next: 'coin' | 'die') => {
    setKind(next);
    const hist = buildInitialHistory(next);
    const initSum = next === 'coin' ? 4 : 29;
    setMeans(hist);
    setTotalSum(initSum);
    setCount(8);
  };

  const addTrials = (k: number) => {
    let runningSum = totalSum;
    let runningCount = count;
    const nextMeans = [...means];
    for (let i = 0; i < k; i++) {
      runningSum += sampleTrial(kind);
      runningCount += 1;
      // Keep chart lightweight by recording every point up to 160, then downsampling evenly
      if (runningCount <= 160 || runningCount % Math.max(1, Math.floor(runningCount / 120)) === 0 || i === k - 1) {
        nextMeans.push(runningSum / runningCount);
      }
    }
    setTotalSum(runningSum);
    setCount(runningCount);
    setMeans(nextMeans.slice(-180));
  };

  const reset = () => {
    setMeans([]);
    setTotalSum(0);
    setCount(0);
  };

  const empirical = count > 0 ? totalSum / count : null;
  const closeToExpected =
    empirical !== null && Math.abs(empirical - expected) <= (kind === 'coin' ? 0.05 : 0.2);

  const padL = 38;
  const padR = 18;
  const padT = 16;
  const padB = 22;
  const plotW = 440 - padL - padR;
  const plotH = 122 - padT - padB;
  const toY = (v: number) =>
    padT + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;
  const toX = (idx: number, len: number) =>
    padL + (len <= 1 ? plotW / 2 : (idx / (len - 1)) * plotW);

  const tracePath = means
    .map((m, i) => `${i === 0 ? 'M' : 'L'} ${toX(i, means.length).toFixed(1)} ${toY(m).toFixed(1)}`)
    .join(' ');
  const expY = toY(expected);

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Watch the sample average settle onto E[X]
        </span>
        <span
          className="explainer-eq tabular"
          style={{
            color: closeToExpected
              ? 'var(--chart-green, #047857)'
              : 'var(--chart-amber, #b45309)',
          }}
        >
          N = {count} · x̄ = {empirical !== null ? empirical.toFixed(2) : '—'} (E = {expected.toFixed(2)})
        </span>
      </div>

      <svg
        viewBox="0 0 440 122"
        className="explainer-svg"
        role="img"
        aria-label={`Running average over ${count} ${kind} trials converging toward expected value ${expected}`}
      >
        {/* Bounds */}
        <line x1={padL} y1={padT} x2={440 - padR} y2={padT} stroke="#1e293b" strokeWidth="1" />
        <line x1={padL} y1={padT + plotH} x2={440 - padR} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />

        {/* Theoretical Expected Value dashed gold line */}
        <line
          x1={padL}
          y1={expY}
          x2={440 - padR}
          y2={expY}
          stroke="#fbbf24"
          strokeWidth="1.6"
          strokeDasharray="5 4"
        />

        {/* Running empirical mean path */}
        {means.length > 1 && (
          <path d={tracePath} fill="none" stroke="#34d399" strokeWidth="2.2" />
        )}
        {means.length > 0 && (
          <circle
            cx={toX(means.length - 1, means.length)}
            cy={toY(means[means.length - 1])}
            r="4.5"
            fill="#34d399"
            stroke="#ffffff"
            strokeWidth="1.4"
          />
        )}

        {/* Y labels */}
        <g fontFamily="var(--font-mono)" fontSize="9.5" fill="#94a3b8">
          <text x={padL - 6} y={padT + 3} textAnchor="end">{maxVal}</text>
          <text x={padL - 6} y={expY + 3} textAnchor="end" fill="#fbbf24">E</text>
          <text x={padL - 6} y={padT + plotH + 3} textAnchor="end">{minVal}</text>
          <text x={440 - padR} y={115} textAnchor="end">Trials: {count}</text>
        </g>
      </svg>

      <p className="explainer-caption">
        {count < 25
          ? `Early on, random streaks swing the average wildly around the dashed gold expected value (${expected.toFixed(2)}). Click +10 or +100 to watch randomness smooth out!`
          : `After ${count} ${kind === 'coin' ? 'coin flips' : 'die rolls'}, the running average (${empirical?.toFixed(2)}) hugs the theoretical expected value E[X] = ${expected.toFixed(2)}.`}
      </p>

      <div className="explainer-controls">
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className={`preset-chip ${kind === 'die' ? 'active' : ''}`}
            onClick={() => switchKind('die')}
          >
            6-Sided Die
          </button>
          <button
            type="button"
            className={`preset-chip ${kind === 'coin' ? 'active' : ''}`}
            onClick={() => switchKind('coin')}
          >
            Fair Coin
          </button>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button type="button" className="preset-chip" onClick={() => addTrials(1)}>
            +1
          </button>
          <button type="button" className="preset-chip" onClick={() => addTrials(10)}>
            +10
          </button>
          <button type="button" className="preset-chip" onClick={() => addTrials(100)}>
            +100
          </button>
          <button type="button" className="preset-chip" onClick={reset}>
            <RotateCw size={12} strokeWidth={1.9} /> Reset
          </button>
        </div>
      </div>
    </div>
  );
};
