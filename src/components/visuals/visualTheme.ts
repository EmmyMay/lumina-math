import type React from 'react';
import type { QuestionKind, QuestionVisual as QuestionVisualSpec } from '../../types/math';

export interface QuestionVisualProps {
  visual: QuestionVisualSpec;
  kind?: QuestionKind;
  disabled?: boolean;
  value?: string;
  correctAnswer?: string;
  showSolution?: boolean;
  onChangeValue?: (val: string) => void;
}

/**
 * Theme-aware palette for QuestionVisual SVGs using CSS custom properties & light-dark()
 * so diagrams read cleanly in both Light and Dark modes.
 */
export const VIS = {
  bg: 'var(--vis-bg, light-dark(#ffffff, #0b0d13))',
  border: 'var(--border-control, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.09)))',
  grid: 'var(--vis-grid, light-dark(#e2e8f0, #1e293b))',
  axis: 'var(--vis-axis, light-dark(#64748b, #64748b))',
  tick: 'var(--vis-tick, light-dark(#475569, #94a3b8))',
  ink: 'var(--text-primary, light-dark(#1d1d1f, #f5f5f7))',
  muted: 'var(--text-secondary, light-dark(#475569, #94a3b8))',
  blue: 'var(--vis-blue, light-dark(#0284c7, #38bdf8))',
  blueText: 'var(--vis-blue-text, light-dark(#0369a1, #e0f2fe))',
  green: 'var(--vis-green, light-dark(#059669, #34d399))',
  greenText: 'var(--vis-green-text, light-dark(#065f46, #a7f3d0))',
  amber: 'var(--vis-amber, light-dark(#d97706, #fbbf24))',
  amberText: 'var(--vis-amber-text, light-dark(#92400e, #fde68a))',
  rose: 'var(--vis-rose, light-dark(#e11d48, #fb7185))',
  purple: 'var(--vis-purple, light-dark(#7c3aed, #c084fc))',
  accent: 'var(--accent-primary, light-dark(#007aff, #0a84ff))',
  pinStroke: 'var(--vis-pin-stroke, light-dark(#ffffff, #ffffff))',
  panelA: 'var(--vis-panel-a, light-dark(#e2e8f0, #1e293b))',
  panelB: 'var(--vis-panel-b, light-dark(#f1f5f9, #111827))',
} as const;

export const SVG_SURFACE_STYLE: React.CSSProperties = {
  background: VIS.bg,
  borderColor: VIS.border,
};

export function createPlaneMappers(min: number, max: number, size: number, pad: number) {
  const inner = size - pad * 2;
  const span = Math.max(1e-6, max - min);
  return {
    inner,
    span,
    toX: (x: number) => pad + ((x - min) / span) * inner,
    toY: (y: number) => pad + ((max - y) / span) * inner,
  };
}

export function computeNumberLineSteps(
  span: number,
  isInteractive: boolean
): { tickStep: number; labelStep: number } {
  if (isInteractive || span <= 16) {
    return { tickStep: 1, labelStep: 1 };
  }
  if (span <= 20) {
    return { tickStep: 1, labelStep: 2 };
  }
  if (span <= 40) {
    return { tickStep: 2, labelStep: 5 };
  }
  if (span <= 100) {
    return { tickStep: 5, labelStep: 10 };
  }
  if (span <= 200) {
    // e.g. 0..180 degrees -> ticks every 15°, labels at 0, 30, 60, 90, 120, 150, 180 (zero overlap)
    return { tickStep: 15, labelStep: 30 };
  }
  const rawStep = span / 10;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const nice = norm <= 1.5 ? 1 : norm <= 3.5 ? 2 : norm <= 7.5 ? 5 : 10;
  const tickStep = nice * mag;
  return { tickStep, labelStep: tickStep * 2 };
}
