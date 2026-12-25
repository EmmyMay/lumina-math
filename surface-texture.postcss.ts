import type { Declaration, Plugin } from 'postcss';

/**
 * Ported directly from LetAgents' surface-texture PostCSS step.
 *
 * Lets every surface in Lumina Math carry the monochrome film grain, without a
 * brittle list of class names to keep up to date.
 *
 * For each `background` or `background-color` that paints one of the surface
 * colour tokens (single layer, not a gradient or image), this appends
 * `background-image: var(--grain-<group>, none)` right after it in the same
 * rule. `app-texture.css` maps `--grain-<group>` to `--app-grain` when that
 * surface group is active; otherwise it resolves to `none`.
 */
export const SURFACE_TOKEN_GROUPS: Readonly<Record<string, string>> = {
  '--bg-canvas': 'background',
  '--bg-surface': 'cards',
  '--bg-surface-secondary': 'cards',
  '--bg-grouped': 'cards',
  '--chrome-bg': 'menus',
};

const FIXED_OPAQUE =
  /^(#[\da-f]{3}|#[\da-f]{6}|light-dark\(\s*#[\da-f]{3,6}\s*,\s*#[\da-f]{3,6}\s*\))$/i;
const FLOATING_SELECTOR = /menu|popover|dialog|modal|toast|tooltip|dropdown|picker|sheet|palette/i;
const BUBBLE_SELECTOR = /tutor-msg-bubble|tutor-bubble/i;
const SKIP_VALUE = /gradient\(|url\(|image-set\(/i;
const SKIP_SELECTOR = /::(-webkit-|selection|placeholder|backdrop|marker)/;

function hasTopLevelComma(value: string): boolean {
  let depth = 0;
  for (const char of value) {
    if (char === '(') depth += 1;
    else if (char === ')') depth -= 1;
    else if (char === ',' && depth === 0) return true;
  }
  return false;
}

function inKeyframes(declaration: Declaration): boolean {
  for (
    let node: { type: string; parent?: unknown } | undefined = declaration.parent;
    node;
    node = node.parent as { type: string; parent?: unknown } | undefined
  ) {
    if (node.type === 'atrule' && /keyframes$/i.test((node as unknown as { name: string }).name)) {
      return true;
    }
  }
  return false;
}

export function surfaceGroup(value: string, selector = ''): string | null {
  if (SKIP_VALUE.test(value) || hasTopLevelComma(value)) return null;
  if (BUBBLE_SELECTOR.test(selector) && /var\(\s*--bg-/.test(value)) {
    return 'bubbles';
  }
  const isFloating = FLOATING_SELECTOR.test(selector);
  for (const [, token] of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
    const group = SURFACE_TOKEN_GROUPS[token];
    if (group) return isFloating ? 'menus' : group;
  }
  return FIXED_OPAQUE.test(value.trim()) && isFloating ? 'menus' : null;
}

export function surfaceTexture(): Plugin {
  return {
    postcssPlugin: 'lumina-surface-texture',
    Declaration(declaration) {
      if (declaration.prop !== 'background' && declaration.prop !== 'background-color') return;
      const rule = declaration.parent;
      if (!rule || rule.type !== 'rule' || inKeyframes(declaration)) return;
      const selector = (rule as { selector: string }).selector;
      if (SKIP_SELECTOR.test(selector)) return;
      const group = surfaceGroup(declaration.value, selector);
      if (!group) return;
      const image = `var(--grain-${group}, none)`;
      const next = declaration.next();
      if (next?.type === 'decl' && next.prop === 'background-image' && next.value === image) {
        return;
      }
      declaration.after({
        prop: 'background-image',
        value: image,
        important: declaration.important,
      });
    },
  };
}

surfaceTexture.postcss = true as const;
