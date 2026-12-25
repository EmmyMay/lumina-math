import { describe, expect, it } from 'vitest';
import {
  computeEqualCircleRadius,
  DEFAULT_CANVAS_PAD,
  findNonOverlappingPos,
  formatTick,
  generateTicks,
  hexToRgba,
  MAX_TICKS,
  niceStep,
  resolveCoordExpr,
  toCanvasXY,
  toMathXY,
  type LabelBox,
} from './canvasMath';
import { evaluateMathExpr, parseTutorSegments } from '../tutorProtocol';

describe('canvasMath pure utilities', () => {
  it('round-trips math <-> canvas coordinates accurately', () => {
    const xRange: [number, number] = [-6, 6];
    const yRange: [number, number] = [-4, 4];
    const w = 420;
    const h = 280;

    for (const [mx, my] of [
      [0, 0],
      [-6, -4],
      [6, 4],
      [2.5, -1.75],
    ] as [number, number][]) {
      const [px, py] = toCanvasXY(mx, my, w, h, xRange, yRange, DEFAULT_CANVAS_PAD);
      const [rx, ry] = toMathXY(px, py, w, h, xRange, yRange, DEFAULT_CANVAS_PAD);
      expect(rx).toBeCloseTo(mx, 6);
      expect(ry).toBeCloseTo(my, 6);
    }
  });

  it('computes equal-radius pixel scale for circles and arcs without ellipse distortion', () => {
    // Narrow inline container: width=260, height=240, xRange=[-6,6] (span 12), yRange=[-2,2] (span 4)
    const rNarrow = computeEqualCircleRadius(1, 260, 240, [-6, 6], [-2, 2], DEFAULT_CANVAS_PAD);
    const plotW = 260 - DEFAULT_CANVAS_PAD.left - DEFAULT_CANVAS_PAD.right; // 214
    const plotH = 240 - DEFAULT_CANVAS_PAD.top - DEFAULT_CANVAS_PAD.bottom; // 196
    const expected = Math.min(plotW / 12, plotH / 4);
    expect(rNarrow).toBeCloseTo(expected, 6);

    // Wide split container: xRange=[-2,2], yRange=[-6,6]
    const rWide = computeEqualCircleRadius(2, 600, 260, [-2, 2], [-6, 6], DEFAULT_CANVAS_PAD);
    const plotH2 = 260 - DEFAULT_CANVAS_PAD.top - DEFAULT_CANVAS_PAD.bottom;
    expect(rWide).toBeCloseTo(2 * (plotH2 / 12), 6);

    expect(computeEqualCircleRadius(-3, 400, 300, [-5, 5], [-5, 5])).toBe(0);
  });

  it('guards niceStep and generateTicks against huge ranges (1e16) and degenerate spans', () => {
    const hugeTicks = generateTicks(0, 1e16);
    expect(hugeTicks.length).toBeGreaterThan(0);
    expect(hugeTicks.length).toBeLessThanOrEqual(MAX_TICKS);

    const symmetricHuge = generateTicks(-1e16, 1e16);
    expect(symmetricHuge.length).toBeGreaterThan(0);
    expect(symmetricHuge.length).toBeLessThanOrEqual(MAX_TICKS);

    // Tiny span near very large offset (floating-point precision boundary)
    const offsetTicks = generateTicks(1e16, 1e16 + 10);
    expect(offsetTicks.length).toBeLessThanOrEqual(MAX_TICKS);

    expect(generateTicks(5, 5)).toEqual([]);
    expect(generateTicks(10, -10)).toEqual([]);
    expect(generateTicks(Number.NaN, 10)).toEqual([]);
    expect(niceStep(0)).toBe(1);
    expect(niceStep(-5)).toBe(1);
    expect(niceStep(12)).toBe(2);
  });

  it('formats tick labels cleanly across integers, decimals, zero, and huge numbers', () => {
    expect(formatTick(0)).toBe('0');
    expect(formatTick(-1e-12)).toBe('0');
    expect(formatTick(3)).toBe('3');
    expect(formatTick(2.5)).toBe('2.5');
    expect(formatTick(1e15)).toBe('1e15');
    expect(formatTick(0.0002)).toBe('2e-4');
  });

  it('converts 3-char and 6-char hex colors to rgba with safe fallback', () => {
    expect(hexToRgba('#0a84ff', 0.5)).toBe('rgba(10, 132, 255, 0.5)');
    expect(hexToRgba('#f0a', 0.25)).toBe('rgba(255, 0, 170, 0.25)');
    expect(hexToRgba('invalid', 0.4)).toBe('rgba(10, 132, 255, 0.4)');
  });

  it('resolves overlapping labels without colliding and clamps within canvas bounds', () => {
    const placed: LabelBox[] = [];
    const p1 = findNonOverlappingPos(100, 100, 60, 18, 360, 240, placed);
    const p2 = findNonOverlappingPos(100, 100, 60, 18, 360, 240, placed);

    expect(p1).toEqual([100, 100]);
    expect(p2[0] !== p1[0] || p2[1] !== p1[1]).toBe(true);

    // Verify bounding boxes of p1 and p2 do not overlap
    const [b1, b2] = placed;
    const overlaps = b1.x1 < b2.x2 && b1.x2 > b2.x1 && b1.y1 < b2.y2 && b1.y2 > b2.y1;
    expect(overlaps).toBe(false);

    // Clamping near edge
    const edgePlaced: LabelBox[] = [];
    const edge = findNonOverlappingPos(2, 2, 60, 18, 360, 240, edgePlaced);
    expect(edge[0]).toBeGreaterThanOrEqual(36);
    expect(edge[1]).toBeGreaterThanOrEqual(13);
  });

  it('evaluates expressions with arbitrary parameter slider variables and parses params in CANVAS', () => {
    expect(evaluateMathExpr('a*x^2 + b*x + c', 2, { a: 3, b: -1, c: 5 })).toBeCloseTo(15, 6);
    expect(evaluateMathExpr('2ax', 3, { a: 4 })).toBeCloseTo(24, 6);
    expect(evaluateMathExpr('a*sin(k*x + theta)', 0, { a: 2, k: 3, theta: Math.PI / 2 })).toBeCloseTo(2, 6);
    expect(evaluateMathExpr('oops', 0)).toBeNaN();
    expect(evaluateMathExpr('2*oops + 1', 0)).toBeNaN();
    expect(resolveCoordExpr('r*cos(theta)', { r: 5, theta: 0 })).toBeCloseTo(5, 6);

    // Fenced <<<CANVAS>>> with interactive params & parameterized point
    const fencedReply = [
      'Try dragging the sliders:',
      '```json',
      '<<<CANVAS',
      JSON.stringify({
        title: 'Wave Explorer',
        params: [
          { name: 'a', label: 'Amplitude', min: -3, max: 3, step: 0.25, default: 1.5 },
          { name: 'k', label: 'Frequency', min: 0.5, max: 4, step: 0.25, default: 1 },
        ],
        steps: [
          {
            caption: 'Drag a and k',
            elements: [
              { kind: 'function', expr: 'a*sin(k*x)', color: '#0a84ff', label: 'a·sin(kx)' },
              { kind: 'point', x: 'pi/(2*k)', y: 'a', label: 'Peak', color: '#ff9f0a' },
            ],
          },
        ],
      }),
      '>>>',
      '```',
    ].join('\n');

    const segs = parseTutorSegments(fencedReply);
    expect(segs).toHaveLength(2);
    expect(segs[1].type).toBe('canvas');
    if (segs[1].type === 'canvas') {
      expect(segs[1].canvas.params).toHaveLength(2);
      expect(segs[1].canvas.params?.[0].name).toBe('a');
      expect(segs[1].canvas.steps[0].elements).toHaveLength(2);
    }
  });
});
