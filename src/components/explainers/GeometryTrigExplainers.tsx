import React, { useEffect, useState } from 'react';
import { Pause, Play, Sparkles } from 'lucide-react';

/* ============================================================================
   Tier 3 — Live Pythagorean Squares Proof (with rotated c² hypotenuse square!)
   ============================================================================ */
export const GeometryExplainer: React.FC = () => {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const c = Math.hypot(a, b);

  const scale = 7.5;
  const ox = 112;
  const oy = 112;
  const aLen = a * scale;
  const bLen = b * scale;

  // Triangle vertices: O (right angle), A (along leg a), B (along leg b)
  const ax = ox + aLen;
  const by = oy - bLen;

  // Rotated c² square built outward on hypotenuse B -> A:
  // Hypotenuse vector: (aLen, bLen); outward perpendicular normal: (bLen, -aLen)
  const aPrimeX = ax + bLen;
  const aPrimeY = oy - aLen;
  const bPrimeX = ox + bLen;
  const bPrimeY = by - aLen;

  const cCenterX = ox + (aLen + bLen) / 2;
  const cCenterY = oy - (aLen + bLen) / 2;

  return (
    <div className="explainer-box">
      <div className="explainer-head">
        <span className="explainer-eyebrow">
          <Sparkles size={13} strokeWidth={1.7} />
          Resize the triangle &amp; watch all three squares
        </span>
        <span
          className="explainer-eq tabular"
          style={{ color: 'var(--chart-green, #047857)' }}
        >
          {(a * a).toFixed(1)} + {(b * b).toFixed(1)} = {(c * c).toFixed(1)}
        </span>
      </div>

      <svg
        viewBox="0 0 440 168"
        className="explainer-svg"
        role="img"
        aria-label={`Interactive Pythagorean area proof with squares a²=${(a * a).toFixed(1)}, b²=${(b * b).toFixed(1)}, and rotated c²=${(c * c).toFixed(1)}`}
      >
        {/* Square a² built below leg a */}
        <rect
          x={ox}
          y={oy}
          width={aLen}
          height={aLen}
          fill="#38bdf8"
          fillOpacity="0.22"
          stroke="#38bdf8"
          strokeWidth="1.4"
        />
        <text
          x={ox + aLen / 2}
          y={oy + aLen / 2 + 4}
          textAnchor="middle"
          fill="#38bdf8"
          fontSize="10"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          a²
        </text>

        {/* Square b² built left of leg b */}
        <rect
          x={ox - bLen}
          y={by}
          width={bLen}
          height={bLen}
          fill="#fbbf24"
          fillOpacity="0.22"
          stroke="#fbbf24"
          strokeWidth="1.4"
        />
        <text
          x={ox - bLen / 2}
          y={by + bLen / 2 + 4}
          textAnchor="middle"
          fill="#fbbf24"
          fontSize="10"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          b²
        </text>

        {/* Rotated Square c² built outward on hypotenuse */}
        <polygon
          points={`${ox},${by} ${ax},${oy} ${aPrimeX},${aPrimeY} ${bPrimeX},${bPrimeY}`}
          fill="#34d399"
          fillOpacity="0.22"
          stroke="#34d399"
          strokeWidth="1.6"
        />
        <text
          x={cCenterX}
          y={cCenterY + 4}
          textAnchor="middle"
          fill="#34d399"
          fontSize="11"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          c²
        </text>

        {/* Right triangle */}
        <polygon
          points={`${ox},${oy} ${ax},${oy} ${ox},${by}`}
          fill="#f8fafc"
          fillOpacity="0.1"
          stroke="#f8fafc"
          strokeWidth="2"
        />
        {/* Right angle box */}
        <rect x={ox} y={oy - 8} width="8" height="8" fill="none" stroke="#94a3b8" strokeWidth="1.2" />

        {/* Live area readouts on right side */}
        <g fontFamily="var(--font-mono)" fontSize="11.5">
          <text x="248" y="54" fill="#38bdf8">a² = {(a * a).toFixed(1)}</text>
          <text x="248" y="76" fill="#fbbf24">b² = {(b * b).toFixed(1)}</text>
          <line x1="248" y1="86" x2="416" y2="86" stroke="#334155" strokeWidth="1.2" />
          <text x="248" y="106" fill="#34d399" fontWeight="600">
            c² = {(c * c).toFixed(1)}  (c ≈ {c.toFixed(2)})
          </text>
        </g>
      </svg>

      <p className="explainer-caption">
        No matter how you stretch legs a and b, the cyan a² square plus the gold b² square ALWAYS equals the green c² square built on the diagonal hypotenuse.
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
export const TrigExplainer: React.FC = () => {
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
          <Sparkles size={13} strokeWidth={1.7} />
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
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={deg}
            onChange={(e) => {
              setPlaying(false);
              setDeg(Number(e.target.value));
            }}
          />
        </label>
        <button type="button" className={`preset-chip ${playing ? 'active' : ''}`} onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={12} strokeWidth={1.8} /> : <Play size={12} strokeWidth={1.8} />}
          {playing ? 'Pause' : 'Spin'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   Tier 5 — Mini Basis-Vector Space Warp
   ============================================================================ */
export const MatrixExplainer: React.FC = () => {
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
          <Sparkles size={13} strokeWidth={1.7} />
          Warp the unit square live
        </span>
        <span
          className="explainer-eq tabular"
          style={{
            color:
              Math.abs(det) < 0.05
                ? 'var(--chart-amber, #b45309)'
                : det < 0
                  ? 'var(--chart-rose, #be123c)'
                  : 'var(--chart-green, #047857)',
          }}
        >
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
