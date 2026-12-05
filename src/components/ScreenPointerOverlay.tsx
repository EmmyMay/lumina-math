import React, { useEffect, useState } from 'react';
import { Check, Copy, Crosshair, Sparkle, X } from '@phosphor-icons/react';
import type { PinnedContext } from '../utils/tutorProtocol';

interface ScreenPointerOverlayProps {
  pointMode: boolean;
  onExitPointMode: () => void;
  onPinTarget: (target: PinnedContext, autoAskPrompt?: string) => void;
}

interface HoverTarget {
  rect: DOMRect;
  kind: string;
  label: string;
  excerpt: string;
  el: HTMLElement;
}

interface SelectionPopoverState {
  text: string;
  x: number;
  y: number;
}

const INSPECT_RULES: { selector: string; kind: string; label: string }[] = [
  { selector: '.formula-banner', kind: 'formula', label: 'Key Formula' },
  { selector: '.question-latex', kind: 'formula', label: 'Equation' },
  { selector: '.q-visual-card', kind: 'visual', label: 'Visual Diagram' },
  { selector: '.explainer-box', kind: 'explainer', label: 'Interactive Explainer' },
  { selector: '.three-stage', kind: 'lab', label: '3D Spatial Lab' },
  { selector: '.shader-stage', kind: 'lab', label: 'Interactive Lab Canvas' },
  { selector: '.arith-stage', kind: 'lab', label: 'Arithmetic Studio' },
  { selector: '.question-area', kind: 'practice', label: 'Practice Question' },
  { selector: '.worked-example-panel', kind: 'example', label: 'Worked Example' },
  { selector: '.trap-callout', kind: 'trap', label: 'Common Trap' },
  { selector: '.why-well', kind: 'why', label: 'Why It Matters' },
  { selector: '.beat-prose', kind: 'prose', label: 'Explanation' },
  { selector: '.lab-live-insight', kind: 'insight', label: 'Lab Insight' },
  { selector: '.labs-guide-step', kind: 'guide', label: 'Walkthrough Step' },
  { selector: '.feedback-panel', kind: 'feedback', label: 'Walkthrough' },
  { selector: '.choice-btn', kind: 'choice', label: 'Answer Choice' },
];

function classifyElement(node: HTMLElement | null): HoverTarget | null {
  if (!node) return null;
  // Never target the tutor pane itself or the overlay controls
  if (
    node.closest('.tutor-pane') ||
    node.closest('.selection-popover') ||
    node.closest('.pointer-banner')
  ) {
    return null;
  }

  for (const rule of INSPECT_RULES) {
    const match = node.closest(rule.selector) as HTMLElement | null;
    if (match) {
      const rect = match.getBoundingClientRect();
      if (rect.width < 24 || rect.height < 16) continue;
      const aria = match.getAttribute('aria-label') || '';
      const rawText = (match.innerText || aria || rule.label)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 260);
      return {
        rect,
        kind: rule.kind,
        label: rule.label,
        excerpt: rawText || rule.label,
        el: match,
      };
    }
  }
  return null;
}

export const ScreenPointerOverlay: React.FC<ScreenPointerOverlayProps> = ({
  pointMode,
  onExitPointMode,
  onPinTarget,
}) => {
  const [hover, setHover] = useState<HoverTarget | null>(null);
  const [selectionPop, setSelectionPop] = useState<SelectionPopoverState | null>(null);
  const [copiedSel, setCopiedSel] = useState(false);

  // 1. Live Text-Selection Floating Popover (Ask Tutor / Explain / Copy)
  useEffect(() => {
    const updateSelection = () => {
      if (pointMode) {
        setSelectionPop(null);
        return;
      }
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelectionPop(null);
        return;
      }
      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 2) {
        setSelectionPop(null);
        return;
      }

      const anchorEl =
        sel.anchorNode instanceof HTMLElement
          ? sel.anchorNode
          : sel.anchorNode?.parentElement ?? null;
      // Don't trigger inside text inputs/textareas or tutor composer
      if (
        anchorEl?.closest('input, textarea, .tutor-composer, .selection-popover')
      ) {
        setSelectionPop(null);
        return;
      }

      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          setSelectionPop(null);
          return;
        }
        const x = Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130);
        const y = Math.max(rect.top - 12, 62);
        setCopiedSel(false);
        setSelectionPop({ text: text.slice(0, 320), x, y });
      } catch {
        setSelectionPop(null);
      }
    };

    const onMouseUp = () => window.setTimeout(updateSelection, 10);
    const onKeyUp = () => window.setTimeout(updateSelection, 10);
    const onScroll = () => setSelectionPop(null);

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [pointMode]);

  // 2. Interactive Point-at-Screen Crosshair Mode
  useEffect(() => {
    if (!pointMode) {
      setHover(null);
      document.body.classList.remove('point-mode-active');
      return;
    }

    document.body.classList.add('point-mode-active');

    const onMove = (e: MouseEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      setHover(classifyElement(target));
    };

    const onClick = (e: MouseEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (target?.closest('.pointer-banner')) return;
      const found = classifyElement(target);
      if (found) {
        e.preventDefault();
        e.stopPropagation();
        onPinTarget({
          kind: found.kind,
          label: found.label,
          excerpt: found.excerpt,
        });
        onExitPointMode();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitPointMode();
      }
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.body.classList.remove('point-mode-active');
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [pointMode, onExitPointMode, onPinTarget]);

  const handleCopySelection = async () => {
    if (!selectionPop) return;
    try {
      await navigator.clipboard.writeText(selectionPop.text);
      setCopiedSel(true);
      window.setTimeout(() => setSelectionPop(null), 700);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {/* Point-at-Screen Top Banner & Target Ring */}
      {pointMode && (
        <div className="pointer-banner" role="status">
          <Crosshair size={15} weight="bold" color="var(--accent-primary)" />
          <span>Click any formula, diagram, question, or lab to point the Tutor at it</span>
          <button
            type="button"
            className="pointer-cancel-btn"
            onClick={onExitPointMode}
          >
            <X size={13} weight="bold" /> Cancel (Esc)
          </button>
        </div>
      )}

      {pointMode && hover && (
        <div
          className="pointer-target-box"
          style={{
            left: `${hover.rect.left - 4}px`,
            top: `${hover.rect.top - 4}px`,
            width: `${hover.rect.width + 8}px`,
            height: `${hover.rect.height + 8}px`,
          }}
        >
          <span className="pointer-target-tag">
            <Crosshair size={11} weight="bold" /> {hover.label}
          </span>
        </div>
      )}

      {/* Text Highlight Popover */}
      {selectionPop && !pointMode && (
        <div
          className="selection-popover"
          style={{ left: `${selectionPop.x}px`, top: `${selectionPop.y}px` }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <button
            type="button"
            className="selection-pop-btn selection-pop-btn--primary"
            onClick={() => {
              const text = selectionPop.text;
              setSelectionPop(null);
              window.getSelection()?.removeAllRanges();
              onPinTarget(
                { kind: 'selection', label: 'Highlighted text', excerpt: text },
                `Explain this part I highlighted: "${text}"`
              );
            }}
          >
            <Sparkle size={13} weight="fill" /> Explain
          </button>
          <button
            type="button"
            className="selection-pop-btn"
            onClick={() => {
              const text = selectionPop.text;
              setSelectionPop(null);
              window.getSelection()?.removeAllRanges();
              onPinTarget({ kind: 'selection', label: 'Highlighted text', excerpt: text });
            }}
          >
            Ask Tutor
          </button>
          <button
            type="button"
            className="selection-pop-btn"
            onClick={handleCopySelection}
          >
            {copiedSel ? <Check size={13} weight="bold" color="var(--accent-green)" /> : <Copy size={13} weight="duotone" />}
            {copiedSel ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
    </>
  );
};
