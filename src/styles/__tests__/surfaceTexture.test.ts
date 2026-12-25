import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
import { surfaceTexture } from '../../../surface-texture.postcss';

async function transform(css: string): Promise<string> {
  const result = await postcss([surfaceTexture()]).process(css, { from: undefined });
  return result.css;
}

describe('surface-texture PostCSS plugin (LetAgents film-grain port)', () => {
  it('injects --grain-cards onto rules painting --bg-surface', async () => {
    const out = await transform('.card { background: var(--bg-surface); }');
    expect(out).toContain('background-image: var(--grain-cards, none)');
  });

  it('injects --grain-background onto rules painting --bg-canvas', async () => {
    const out = await transform('body { background: var(--bg-canvas); }');
    expect(out).toContain('background-image: var(--grain-background, none)');
  });

  it('injects --grain-menus onto floating dialogs with opaque colours', async () => {
    const out = await transform('.cmd-palette { background: #141414; }');
    expect(out).toContain('background-image: var(--grain-menus, none)');
  });

  it('injects --grain-menus (not --grain-cards) onto modal dialogs painting --bg-surface', async () => {
    const out = await transform('dialog:modal { background: var(--bg-surface); }');
    expect(out).toContain('background-image: var(--grain-menus, none)');
    expect(out).not.toContain('background-image: var(--grain-cards, none)');
  });

  it('leaves gradients and non-surface hover tints untouched', async () => {
    const out = await transform(
      '.btn:hover { background: var(--bg-hover); } .hero { background: linear-gradient(90deg, #000, #111); }'
    );
    expect(out).not.toContain('--grain-');
  });
});
