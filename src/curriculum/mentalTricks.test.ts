import { describe, expect, it } from 'vitest';
import { ALL_SKILLS } from './roadmap';
import { getMentalTricks, MENTAL_TRICKS } from './mentalTricks';

describe('MENTAL_TRICKS curriculum coverage & integrity', () => {
  it('maps every key in MENTAL_TRICKS to a valid skill in ALL_SKILLS', () => {
    const validIds = new Set(ALL_SKILLS.map((s) => s.id));
    for (const id of Object.keys(MENTAL_TRICKS)) {
      expect(validIds.has(id), `Unknown skillId "${id}" in MENTAL_TRICKS`).toBe(true);
    }
  });

  it('provides verified, well-formed mental tricks across all 40 skills', () => {
    expect(ALL_SKILLS.length).toBe(40);
    for (const skill of ALL_SKILLS) {
      const tricks = getMentalTricks(skill.id);
      expect(tricks.length, `Missing mental tricks for ${skill.id}`).toBeGreaterThanOrEqual(2);
      for (const trick of tricks) {
        expect(trick.title.trim().length).toBeGreaterThan(2);
        expect(trick.rule.trim().length).toBeGreaterThan(10);
        // Check balanced unescaped $ delimiters for KaTeX rendering safety
        for (const field of [trick.title, trick.rule, trick.example ?? '']) {
          const unescapedDollars = field.replace(/\\\$/g, '').match(/\$/g)?.length ?? 0;
          expect(
            unescapedDollars % 2,
            `Unbalanced $ delimiter in ${skill.id} -> "${trick.title}": ${field}`
          ).toBe(0);
        }
      }
    }
  });
});
