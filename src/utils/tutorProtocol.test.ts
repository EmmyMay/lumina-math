import { describe, expect, it } from 'vitest';
import { parseSoulStreamLine } from '../../electron/souls';
import {
  buildTutorSystemPrompt,
  evaluateMathExpr,
  parseTutorSegments,
  resolveTutorRoute,
  serializeScreenContext,
} from './tutorProtocol';
import { runMathVerification } from './mathVerifier';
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

  it('parses LAB_CONTROL, SAVE_NOTE, RESOLVE_MISTAKE, PRACTICE_SET, VERIFY_MATH, and WORKSPACE tools', () => {
    const reply = [
      '<<<LAB_CONTROL\n{"labId":"calculus","dimension":"3d","preset3D":"saddle","cameraPreset":"top","label":"Saddle Top View"}\n>>>',
      '<<<SAVE_NOTE\n{"skill":"Pythagoras","note":"Always check whether you are solving for a leg or the hypotenuse.","mode":"append"}\n>>>',
      '<<<RESOLVE_MISTAKE\n{"mistakeId":"m-42","summary":"Mastered sign flip"}\n>>>',
      '<<<PRACTICE_SET\n{"skillId":"t6-chain-rules","tier":3,"prompt":"Find f\'(2) for f(x)=(3x-1)^2","kind":"number","correctAnswer":"30","visualHint":"Use chain rule","walkthroughSteps":["Outer 2(3x-1)","Times 3 = 6(3x-1)","At x=2 -> 30"]}\n>>>',
      '<<<VERIFY_MATH\n{"mode":"steps","steps":["2*x + 4 = 12","2*x = 8","x = 4"]}\n>>>',
      '<<<WORKSPACE\n{"action":"open_placement","label":"Start Placement"}\n>>>',
    ].join('\n');

    const segs = parseTutorSegments(reply);
    expect(segs.map((s) => s.type)).toEqual([
      'lab_control',
      'save_note',
      'resolve_mistake',
      'practice_set',
      'verify_math',
      'workspace',
    ]);
    if (segs[0].type === 'lab_control') {
      expect(segs[0].labControl.labId).toBe('calculus-zoom');
      expect(segs[0].labControl.cameraPreset).toBe('top');
    }
    if (segs[1].type === 'save_note') {
      expect(segs[1].saveNote.skillId).toBe('t3-pythagoras');
    }

    // Rejects ungradable numeric PRACTICE_SET and invalid WORKSPACE action
    const invalid =
      '<<<PRACTICE_SET\n{"prompt":"Bad","kind":"number","correctAnswer":"not-a-number"}\n>>>\n<<<WORKSPACE\n{"action":"delete_everything"}\n>>>';
    expect(parseTutorSegments(invalid)).toEqual([]);

    // Hides incomplete streaming LAB_CONTROL block
    expect(parseTutorSegments('Updating...\n<<<LAB_CONTROL\n{"labId":"trig')).toEqual([
      { type: 'text', content: 'Updating...' },
    ]);
  });

  it('deterministically verifies arithmetic, algebraic equivalence, multi-step derivations, and calculus', () => {
    const evalOk = runMathVerification({ mode: 'eval', expr: '(3^4 - 17) / 8', expected: '8' });
    expect(evalOk.passed).toBe(true);
    expect(evalOk.computed).toBe('8');

    const evalBad = runMathVerification({ mode: 'eval', expr: '7 * 8', expected: '54' });
    expect(evalBad.passed).toBe(false);
    expect(evalBad.computed).toBe('56');

    expect(
      runMathVerification({ mode: 'equiv', lhs: '(x + 3)^2', rhs: 'x^2 + 6*x + 9' }).passed
    ).toBe(true);
    expect(
      runMathVerification({ mode: 'equiv', lhs: '(x + 3)^2', rhs: 'x^2 + 9' }).passed
    ).toBe(false);

    const goodSteps = runMathVerification({
      mode: 'steps',
      steps: ['2*x + 4 = 12', '2*x = 8', 'x = 4'],
    });
    expect(goodSteps.passed).toBe(true);
    expect(goodSteps.stepChecks?.every((s) => s.valid)).toBe(true);

    const badSteps = runMathVerification({
      mode: 'steps',
      steps: ['2*x + 4 = 12', '2*x = 16', 'x = 8'],
    });
    expect(badSteps.passed).toBe(false);
    expect(badSteps.stepChecks?.[0].valid).toBe(false);
    expect(badSteps.stepChecks?.[1].valid).toBe(true);

    const deriv = runMathVerification({
      mode: 'calculus',
      op: 'derivative',
      expr: '(3*x - 1)^2',
      at: 2,
      expected: '30',
    });
    expect(deriv.passed).toBe(true);

    const integ = runMathVerification({
      mode: 'calculus',
      op: 'integral',
      expr: 'x^2',
      from: 0,
      to: 3,
      expected: '9',
    });
    expect(integ.passed).toBe(true);
  });

  it('serializes learner SQLite telemetry & study memory cleanly', () => {
    const ctx = serializeScreenContext({
      route: { view: 'roadmap' },
      unresolvedMistakesCount: 1,
      masteredSkillsCount: 5,
      totalSkillsCount: 36,
      studyMemory: {
        dailyStreak: 4,
        totalMinutes: 42,
        totalAnswered: 28,
        dueReviewSkills: [{ id: 't3-pythagoras', title: 'Pythagorean Theorem', smartScore: 82 }],
        weakestSkills: [{ id: 't6-chain-rules', title: 'Chain Rule', smartScore: 45, attempts: 6 }],
        unresolvedMistakes: [
          {
            id: 'm-99',
            skillId: 't0-negatives',
            prompt: '-3 - (-5)',
            userAnswer: '-8',
            correctAnswer: '2',
          },
        ],
        recentAttemptsSummary: 'Last 10 attempts: 8/10 (80%)',
        savedWhiteboards: [{ id: 'wb-1', title: 'Parabola Vertex' }],
      },
    });
    expect(ctx).toContain('LEARNER MEMORY & SQLITE TELEMETRY');
    expect(ctx).toContain('id="m-99"');
    expect(ctx).toContain('t6-chain-rules');
    expect(ctx).toContain('Parabola Vertex');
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
