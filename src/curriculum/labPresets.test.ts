import { describe, expect, it } from 'vitest';
import type { LabId } from '../types/math';
import { LAB_GUIDES } from '../labs/labGuideData';
import { ALL_SKILLS, ROADMAP } from './roadmap';

interface LabPresetSchema {
  validModes: number[] | null; // null means lab has no `mode` preset param
  allowedKeys: Set<string>;
}

/**
 * Ground-truth preset schemas directly matching the `preset?.<key>` reads inside
 * each `src/labs/*Lab.tsx` component.
 */
const LAB_PRESET_SCHEMAS: Record<LabId, LabPresetSchema> = {
  'arithmetic-studio': {
    validModes: [0, 1, 2],
    allowedKeys: new Set(['mode', 'rows', 'cols', 'value', 'place']),
  },
  'number-sense': {
    validModes: [0, 1, 2, 3],
    allowedKeys: new Set([
      'mode',
      'start',
      'step',
      'num',
      'den',
      'scale',
      'multiply',
      'num2',
      'den2',
      'modulus',
      'multiplier',
      'probeN',
      'spiralMax',
    ]),
  },
  'balance-scale': {
    validModes: [0, 1],
    allowedKeys: new Set(['mode', 'a', 'b', 'c', 'd', 'x', 'base', 'exp']),
  },
  'algebra-field': {
    validModes: [0, 1, 2, 3],
    allowedKeys: new Set([
      'mode',
      'zoom',
      'm',
      'b',
      'ineq',
      'a',
      'h',
      'k',
      'm1',
      'b1',
      'm2',
      'b2',
      'base',
    ]),
  },
  'geometry-sdf': {
    validModes: [0, 1],
    allowedKeys: new Set(['mode', 'a', 'b', 'contours', 'radius', 'angle']),
  },
  'trig-wave': {
    validModes: [0, 1, 2],
    allowedKeys: new Set(['mode', 'theta', 'amp', 'freq', 'phase', 'subMode']),
  },
  'linear-warp': {
    validModes: null,
    allowedKeys: new Set(['a', 'b', 'c', 'd']),
  },
  'calculus-zoom': {
    validModes: [0, 1, 2],
    allowedKeys: new Set(['mode', 'fn', 'x0', 'zoom', 'h', 'a', 'b', 'n', 'degree']),
  },
  'probability-lab': {
    validModes: [0, 1],
    allowedKeys: new Set(['mode', 'mu', 'sigma', 'z1', 'z2', 'prior', 'sens', 'fpr']),
  },
};

function assertValidPresetForLab(
  labId: LabId,
  preset: Record<string, number>,
  contextLabel: string
) {
  const schema = LAB_PRESET_SCHEMAS[labId];
  expect(schema, `Missing schema for ${labId}`).toBeDefined();

  for (const [key, val] of Object.entries(preset)) {
    expect(
      schema.allowedKeys.has(key),
      `${contextLabel} (${labId}) uses unknown preset key "${key}"`
    ).toBe(true);
    expect(
      typeof val === 'number' && Number.isFinite(val),
      `${contextLabel} (${labId}) key "${key}" must be a finite number`
    ).toBe(true);
  }

  if (schema.validModes === null) {
    expect(
      'mode' in preset,
      `${contextLabel} (${labId}) should not specify unused "mode" key`
    ).toBe(false);
  } else if ('mode' in preset) {
    expect(
      schema.validModes.includes(preset.mode),
      `${contextLabel} (${labId}) has invalid mode ${preset.mode}; valid modes: ${schema.validModes.join(', ')}`
    ).toBe(true);
  }

  // Lab-specific range sanity checks
  if (labId === 'geometry-sdf' && 'angle' in preset) {
    expect(preset.angle).toBeGreaterThanOrEqual(0);
    expect(preset.angle).toBeLessThanOrEqual(Math.PI * 2 + 1e-6);
  }
  if (labId === 'geometry-sdf' && 'radius' in preset) {
    expect(preset.radius).toBeGreaterThanOrEqual(0.5);
    expect(preset.radius).toBeLessThanOrEqual(1.35);
  }
  if (labId === 'trig-wave' && 'theta' in preset) {
    expect(preset.theta).toBeGreaterThanOrEqual(0);
    expect(preset.theta).toBeLessThanOrEqual(Math.PI * 2 + 1e-6);
  }
  if (labId === 'arithmetic-studio' && 'place' in preset) {
    expect([10, 100]).toContain(preset.place);
  }
}

describe('Lab preset integrity across ROADMAP and LAB_GUIDES', () => {
  it('validates every skill labPreset across all 36 skills in ROADMAP', () => {
    expect(ALL_SKILLS).toHaveLength(36);
    for (const tier of ROADMAP) {
      for (const skill of tier.skills) {
        expect(skill.labPreset, `Skill ${skill.id} should define a labPreset`).toBeDefined();
        assertValidPresetForLab(skill.labId, skill.labPreset!, `ROADMAP skill ${skill.id}`);
      }
    }
  });

  it('validates every walkthrough step preset2D across all 9 labs in LAB_GUIDES', () => {
    const labIds = Object.keys(LAB_GUIDES) as LabId[];
    expect(labIds).toHaveLength(9);

    for (const labId of labIds) {
      const guide = LAB_GUIDES[labId];
      expect(guide.labId).toBe(labId);
      for (const step of guide.walkthrough) {
        if (step.preset2D) {
          assertValidPresetForLab(
            labId,
            step.preset2D,
            `LAB_GUIDES[${labId}].walkthrough[${step.id}]`
          );
        }
      }
    }
  });
});
