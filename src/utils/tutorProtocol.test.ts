import { describe, expect, it } from 'vitest';
import { parseSoulStreamLine } from '../../electron/souls';
import {
  buildTutorSystemPrompt,
  evaluateMathExpr,
  parseTutorSegments,
  resolveTutorRoute,
  serializeScreenContext,
} from './tutorProtocol';
import { ALL_SKILLS, ROADMAP } from '../curriculum/roadmap';

describe('Multi-Soul CLI Stream Parser', () => {
  it('extracts Antigravity (agy) text_delta and result events', () => {
    const deltaLine = JSON.stringify({
      event: 'step_update',
      step_update: { step_type: 'agent_response', text_delta: 'Hello ' },
    });
    expect(parseSoulStreamLine('antigravity', deltaLine)).toEqual({ delta: 'Hello ' });

    const resultLine = JSON.stringify({
      event: 'result',
      result: { status: 'SUCCESS', response: 'Hello world' },
    });
    expect(parseSoulStreamLine('antigravity', resultLine)).toEqual({ finalText: 'Hello world' });
  });

  it('extracts Claude Code stream-json deltas and results', () => {
    const deltaLine = JSON.stringify({
      type: 'stream_event',
      event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Slope is ' } },
    });
    expect(parseSoulStreamLine('claude', deltaLine)).toEqual({ delta: 'Slope is ' });

    const doneLine = JSON.stringify({
      type: 'result',
      is_error: false,
      result: 'Slope is rise over run.',
    });
    expect(parseSoulStreamLine('claude', doneLine)).toEqual({ finalText: 'Slope is rise over run.' });
  });

  it('extracts Codex JSONL agent messages', () => {
    const itemLine = JSON.stringify({
      type: 'item.completed',
      item: { type: 'agent_message', text: 'Try factoring first.' },
    });
    expect(parseSoulStreamLine('codex', itemLine)).toEqual({ finalText: 'Try factoring first.' });
  });
});

describe('Tutor Protocol Segments & Screen Context', () => {
  it('parses prose, live VISUAL JSON blocks, HIGHLIGHT, QUIZ, and ACTION chips cleanly', () => {
    const reply = `Picture starting at $-2$ and moving right:\n\n<<<VISUAL\n{"type":"number-line","min":-6,"max":6,"start":-2,"jump":5,"label":"Move +5"}\n>>>\n\n<<<HIGHLIGHT\n{"target":"formula","caption":"Check the sign"}\n>>>\n\n<<<QUIZ\n{"prompt":"What is $-2 + 5$?","choices":["-7","-3","3","7"],"correctIndex":2,"explanation":"Walk 5 steps right from -2 to reach 3."}\n>>>\n\nYou land on $+3$!\n\n<<<ACTION\n{"label":"Open Number Sense Lab","route":{"view":"labs","labId":"number-sense"}}\n>>>`;

    const segs = parseTutorSegments(reply);
    expect(segs).toHaveLength(6);
    expect(segs.map((s) => s.type)).toEqual(['text', 'visual', 'highlight', 'quiz', 'text', 'action']);
  });

  it('hides incomplete <<<VISUAL blocks while streaming', () => {
    const partial = 'Here is a picture:\n<<<VISUAL\n{"type":"number-line","min":-5';
    const segs = parseTutorSegments(partial);
    expect(segs).toEqual([{ type: 'text', content: 'Here is a picture:' }]);
  });

  it('serializes live screen context cleanly', () => {
    const tier = ROADMAP[0];
    const skill = tier.skills[0];
    const ctx = serializeScreenContext({
      route: { view: 'lesson', skillId: skill.id, step: 'practice' },
      tier,
      skill,
      lessonStep: 'practice',
      unresolvedMistakesCount: 2,
      masteredSkillsCount: 4,
      totalSkillsCount: 36,
    });
    expect(ctx).toContain('Arithmetic Foundations');
    expect(ctx).toContain('Place Value & Rounding Estimation');
    expect(ctx).toContain('4/36 skills mastered');
  });

  it('parses multi-step <<<CANVAS>>> blocks and hides partial streams', () => {
    const reply = `Watch the parabola unfold:\n\n<<<CANVAS\n{"title":"Quadratic Vertex","xRange":[-4,6],"yRange":[-5,5],"steps":[{"caption":"Plot parabola","elements":[{"kind":"function","expr":"x^2 - 2x - 3","color":"#0a84ff"}]},{"caption":"Mark vertex","elements":[{"kind":"point","x":1,"y":-4,"label":"Vertex (1,-4)","pulse":true}]}]}\n>>>`;
    const segs = parseTutorSegments(reply);
    expect(segs).toHaveLength(2);
    expect(segs[1].type).toBe('canvas');
    if (segs[1].type === 'canvas') {
      expect(segs[1].canvas.title).toBe('Quadratic Vertex');
      expect(segs[1].canvas.steps).toHaveLength(2);
    }

    const partial = 'Drawing...\n<<<CANVAS\n{"title":"Halfway"';
    expect(parseTutorSegments(partial)).toEqual([{ type: 'text', content: 'Drawing...' }]);
  });

  it('hides trailing incomplete blocks even after earlier completed blocks', () => {
    const partialAfterDone =
      'Step one:\n<<<HIGHLIGHT\n{"target":"formula","caption":"Look here"}\n>>>\nNow drawing:\n<<<CANVAS\n{"title":"Streaming...","steps":[{"caption":"Half';
    const segs = parseTutorSegments(partialAfterDone);
    expect(segs.map((s) => s.type)).toEqual(['text', 'highlight', 'text']);
    expect(segs[2]).toEqual({ type: 'text', content: 'Now drawing:' });
  });

  it('rejects malformed ACTION routes, invalid QUIZ payloads, and malformed CANVAS primitives', () => {
    const bad =
      '<<<ACTION\n{"label":"Broken","route":{"view":"unknown"}}\n>>>\n<<<QUIZ\n{"prompt":"Q","choices":["only-one"],"correctIndex":0}\n>>>\n<<<CANVAS\n{"title":"Bad","steps":[{"caption":"s1","elements":[{"kind":"point","x":"oops","y":2}]}]}\n>>>';
    expect(parseTutorSegments(bad)).toEqual([]);
  });

  it('parses <<<NAVIGATE>>> blocks, resolves fuzzy lesson/lab targets, and hides partial streams', () => {
    const reply = `Taking you straight to Pythagorean Theorem!\n\n<<<NAVIGATE\n{"label":"Pythagorean Theorem · Practice","route":{"view":"lesson","skillId":"t3-pythagoras","step":"practice"}}\n>>>`;
    const segs = parseTutorSegments(reply);
    expect(segs).toHaveLength(2);
    expect(segs[1]).toEqual({
      type: 'navigate',
      navigate: {
        label: 'Pythagorean Theorem · Practice',
        route: { view: 'lesson', skillId: 't3-pythagoras', step: 'practice' },
        reason: undefined,
      },
    });

    // Flattened JSON shorthand + fuzzy topic match + default step ('why')
    const fuzzy = parseTutorSegments(
      '<<<NAVIGATE\n{"view":"lesson","skill":"Pythagoras"}\n>>>'
    );
    expect(fuzzy).toHaveLength(1);
    expect(fuzzy[0].type).toBe('navigate');
    if (fuzzy[0].type === 'navigate') {
      expect(fuzzy[0].navigate.route).toEqual({
        view: 'lesson',
        skillId: 't3-pythagoras',
        step: 'why',
      });
    }

    // Fuzzy lab resolution + chapter lookup + streaming hide
    expect(resolveTutorRoute({ view: 'labs', labId: 'calculus' })).toEqual({
      view: 'labs',
      labId: 'calculus-zoom',
    });
    expect(resolveTutorRoute({ view: 'lesson', skillId: 'chapter 4' })).toEqual({
      view: 'lesson',
      skillId: ROADMAP[3].skills[0].id,
      step: 'why',
    });
    expect(resolveTutorRoute({ view: 'journal' })).toEqual({ view: 'journal' });
    expect(resolveTutorRoute({ view: 'lesson', skillId: 'nonexistent-xyz-999' })).toBeNull();

    const partial = 'Jumping now...\n<<<NAVIGATE\n{"view":"lesson","skillId":"t6-int';
    expect(parseTutorSegments(partial)).toEqual([{ type: 'text', content: 'Jumping now...' }]);
  });

  it('includes every skill ID and lab ID in the agent navigation directory prompt', () => {
    const prompt = buildTutorSystemPrompt('socratic');
    expect(prompt).toContain('<<<NAVIGATE');
    for (const skill of ALL_SKILLS) {
      expect(prompt).toContain(skill.id);
    }
    for (const tier of ROADMAP) {
      expect(prompt).toContain(tier.labId);
    }
  });

  it('safely evaluates mathematical expressions for canvas plotting', () => {
    expect(evaluateMathExpr('x^2 - 2x - 3', 1)).toBeCloseTo(-4, 6);
    expect(evaluateMathExpr('2sin(pi/2) + 3', 0)).toBeCloseTo(5, 6);
    expect(evaluateMathExpr('sqrt(x) + abs(-4)', 9)).toBeCloseTo(7, 6);
    expect(evaluateMathExpr('1e-3 * x', 2000)).toBeCloseTo(2, 6);
    expect(evaluateMathExpr('2pix', 0.5)).toBeCloseTo(Math.PI, 6);
    expect(evaluateMathExpr('xsin(pi/2)', 3)).toBeCloseTo(3, 6);
    expect(evaluateMathExpr('log2(8)', 0)).toBeCloseTo(3, 6);
    expect(evaluateMathExpr('1/x', 0)).toBeNaN();
    expect(evaluateMathExpr('x + ???', 1)).toBeNaN();
  });
});
