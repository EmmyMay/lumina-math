import { describe, expect, it } from 'vitest';
import { parseSoulStreamLine } from '../../electron/souls';
import { parseTutorSegments, serializeScreenContext } from './tutorProtocol';
import { ROADMAP } from '../curriculum/roadmap';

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
});
