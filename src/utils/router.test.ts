import { describe, expect, it } from 'vitest';
import { buildPath, parseRoute } from './router';

describe('URL History Router', () => {
  it('parses root and unknown paths to roadmap', () => {
    expect(parseRoute('/')).toEqual({ view: 'roadmap' });
    expect(parseRoute('')).toEqual({ view: 'roadmap' });
    expect(parseRoute('/nonexistent/path')).toEqual({ view: 'roadmap' });
  });

  it('parses lesson routes with optional step and falls back safely', () => {
    expect(parseRoute('/lesson/t1-linear-eq')).toEqual({
      view: 'lesson',
      skillId: 't1-linear-eq',
      step: 'why',
    });
    expect(parseRoute('/lesson/t1-linear-eq/explore')).toEqual({
      view: 'lesson',
      skillId: 't1-linear-eq',
      step: 'explore',
    });
    expect(parseRoute('/lesson/t1-linear-eq/bad-step')).toEqual({
      view: 'lesson',
      skillId: 't1-linear-eq',
      step: 'why',
    });
    expect(parseRoute('/lesson/unknown-skill/practice')).toEqual({
      view: 'lesson',
      skillId: 'tf-place-rounding',
      step: 'practice',
    });
  });

  it('parses labs and journal routes cleanly', () => {
    expect(parseRoute('/labs')).toEqual({ view: 'labs', labId: 'number-sense' });
    expect(parseRoute('/labs/linear-warp')).toEqual({
      view: 'labs',
      labId: 'linear-warp',
    });
    expect(parseRoute('/journal')).toEqual({ view: 'journal' });
  });

  it('round-trips buildPath -> parseRoute for all views', () => {
    const routes = [
      { view: 'roadmap' as const },
      { view: 'lesson' as const, skillId: 't0-negatives', step: 'why' as const },
      { view: 'lesson' as const, skillId: 't5-matrices', step: 'explore' as const },
      { view: 'labs' as const, labId: 'calculus-zoom' as const },
      { view: 'journal' as const },
    ];
    for (const r of routes) {
      expect(parseRoute(buildPath(r))).toEqual(r);
    }
  });
});
