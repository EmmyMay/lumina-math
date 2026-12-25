import React from 'react';
import type { QuestionVisual as QuestionVisualSpec } from '../../types/math';
import { SVG_SURFACE_STYLE, VIS } from './visualTheme';

type BellCurveSpec = Extract<QuestionVisualSpec, { type: 'bell-curve' }>;
type BayesAreaSpec = Extract<QuestionVisualSpec, { type: 'bayes-area' }>;

export const BellCurveVisual: React.FC<{ visual: BellCurveSpec }> = ({ visual }) => {
  const { mean, std, shadeFromZ, shadeToZ, caption } = visual;
  const toX = (z: number) => 220 + z * 54;
  const bellY = (z: number) => 114 - Math.exp(-0.5 * z * z) * 86;

  const curvePath = Array.from({ length: 81 }, (_, i) => {
    const z = -3.4 + (i / 80) * 6.8;
    return `${i === 0 ? 'M' : 'L'} ${toX(z).toFixed(1)} ${bellY(z).toFixed(1)}`;
  }).join(' ');

  const zA = Math.max(-3.4, shadeFromZ);
  const zB = Math.min(3.4, shadeToZ);
  const shadePts = [`${toX(zA).toFixed(1)},114`];
  for (let i = 0; i <= 40; i += 1) {
    const z = zA + (i / 40) * (zB - zA);
    shadePts.push(`${toX(z).toFixed(1)},${bellY(z).toFixed(1)}`);
  }
  shadePts.push(`${toX(zB).toFixed(1)},114`);

  return (
    <div className="q-visual-card">
      <div className="q-visual-top">
        <span className="q-visual-badge">{caption || 'Normal distribution'}</span>
        <span className="q-visual-readout tabular">
          μ = {mean}, σ = {std}
        </span>
      </div>
      <svg
        viewBox="0 0 440 138"
        className="q-visual-svg"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label="Normal bell curve diagram"
      >
        <line x1="26" y1="114" x2="414" y2="114" stroke={VIS.axis} strokeWidth="1.4" />
        <polygon points={shadePts.join(' ')} fill={VIS.amber} fillOpacity="0.28" />
        <path d={curvePath} fill="none" stroke={VIS.amber} strokeWidth="2.4" />
        {[-2, -1, 0, 1, 2].map((z) => (
          <g key={z}>
            <line x1={toX(z)} y1="110" x2={toX(z)} y2="118" stroke={VIS.axis} strokeWidth="1.2" />
            <text
              x={toX(z)}
              y="131"
              textAnchor="middle"
              fill={z === 0 ? VIS.amber : VIS.muted}
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {mean + z * std}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const BayesAreaVisual: React.FC<{ visual: BayesAreaSpec }> = ({ visual }) => {
  const { baseRate, sensitivity, falsePositiveRate, caption } = visual;
  const totalW = 360;
  const ox = 40;
  const sickW = Math.max(24, totalW * baseRate);
  const healthyW = totalW - sickW;
  const tpH = 76 * sensitivity;
  const fpH = 76 * falsePositiveRate;

  return (
    <div className="q-visual-card">
      <div className="q-visual-top">
        <span className="q-visual-badge">{caption || 'Probability area model'}</span>
        <span className="q-visual-readout tabular">Green = True +, Pink = False +</span>
      </div>
      <svg
        viewBox="0 0 440 112"
        className="q-visual-svg"
        style={SVG_SURFACE_STYLE}
        role="img"
        aria-label="Bayes probability area partition"
      >
        <rect x={ox} y="16" width={sickW} height="76" fill={VIS.panelA} stroke={VIS.axis} strokeWidth="1" />
        <rect x={ox} y={16 + (76 - tpH)} width={sickW} height={tpH} fill={VIS.green} fillOpacity="0.82" />
        <rect
          x={ox + sickW}
          y="16"
          width={healthyW}
          height="76"
          fill={VIS.panelB}
          stroke={VIS.axis}
          strokeWidth="1"
        />
        <rect
          x={ox + sickW}
          y={16 + (76 - fpH)}
          width={healthyW}
          height={fpH}
          fill={VIS.rose}
          fillOpacity="0.72"
        />
        <text
          x={ox + sickW / 2}
          y="106"
          textAnchor="middle"
          fill={VIS.green}
          fontSize="10"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          {(baseRate * 100).toFixed(0)}% Base
        </text>
        <text
          x={ox + sickW + healthyW / 2}
          y="106"
          textAnchor="middle"
          fill={VIS.muted}
          fontSize="10"
          fontFamily="var(--font-mono)"
        >
          {((1 - baseRate) * 100).toFixed(0)}% Other
        </text>
      </svg>
    </div>
  );
};
