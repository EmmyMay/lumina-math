import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Crosshair, Sparkles, X } from 'lucide-react';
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

function extractCleanText(el: HTMLElement): string {
  // Clone and strip hidden KaTeX MathML nodes so numbers aren't duplicated like "49 49"
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.katex-mathml, .sr-only').forEach((n) => n.remove());
  return (clone.textContent || el.getAttribute('aria-label') || '')
    .replace(/\s+/g, ' ')
    .trim();
}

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
      const rawText = extractCleanText(match).slice(0, 260);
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
  const selectionPopRef = useRef<SelectionPopoverState | null>(null);
  selectionPopRef.current = selectionPop;
  const copyDismissTimerRef = useRef<number>(0);

  // 1. Live Text-Selection Floating Popover (Ask Tutor / Explain / Copy)
  useEffect(() => {
    const clearSelectionPop = () => {
      window.clearTimeout(copyDismissTimerRef.current);
      if (selectionPopRef.current !== null) {
        setSelectionPop(null);
      }
    };

    const updateSelection = () => {
      if (pointMode) {
        clearSelectionPop();
        return;
      }
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        clearSelectionPop();
        return;
      }
      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 2) {
        clearSelectionPop();
        return;
      }

      const anchorEl =
        sel.anchorNode instanceof HTMLElement
          ? sel.anchorNode
          : sel.anchorNode?.parentElement ?? null;
      // Don't trigger inside text inputs/textareas or tutor composer
      if (
        anchorEl?.closest('input, textarea, .tutor-composer-dock, .agent-canvas-dock, .selection-popover')
      ) {
        clearSelectionPop();
        return;
      }

      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          clearSelectionPop();
          return;
        }
        const x = Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130);
        const y = Math.max(rect.top - 12, 62);
        window.clearTimeout(copyDismissTimerRef.current);
        setCopiedSel(false);
        setSelectionPop({ text: text.slice(0, 320), x, y });
      } catch {
        clearSelectionPop();
      }
    };

    let timerId = 0;
    const scheduleUpdate = (e?: Event) => {
      // Never wipe "Copied" state when releasing click inside the popover itself
      if (e?.target instanceof HTMLElement && e.target.closest('.selection-popover')) {
        return;
      }
      window.clearTimeout(timerId);
      timerId = window.setTimeout(updateSelection, 10);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clearSelectionPop();
    };

    document.addEventListener('mouseup', scheduleUpdate, { passive: true });
    document.addEventListener('keyup', scheduleUpdate, { passive: true });
    document.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('scroll', clearSelectionPop, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timerId);
      window.clearTimeout(copyDismissTimerRef.current);
      document.removeEventListener('mouseup', scheduleUpdate);
      document.removeEventListener('keyup', scheduleUpdate);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', clearSelectionPop, true);
    };
  }, [pointMode]);

  // 2. Interactive Point-at-Screen Crosshair Mode (rAF-throttled + tracks scroll/resize!)
  useEffect(() => {
    if (!pointMode) {
      setHover(null);
      document.body.classList.remove('point-mode-active');
      return;
    }

    document.body.classList.add('point-mode-active');

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    let lastEl: HTMLElement | null = null;
    let lastRectSig = '';

    const flushHover = () => {
      rafId = 0;
      const target = document.elementFromPoint(lastX, lastY) as HTMLElement | null;
      const found = classifyElement(target);
      const nextSig = found
        ? `${Math.round(found.rect.left)},${Math.round(found.rect.top)},${Math.round(found.rect.width)},${Math.round(found.rect.height)}`
        : '';
      if (found?.el !== lastEl || nextSig !== lastRectSig) {
        lastEl = found?.el ?? null;
        lastRectSig = nextSig;
        setHover(found);
      }
    };

    const scheduleFlush = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(flushHover);
      }
    };

    const onMove = (e: MouseEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      scheduleFlush();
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

    window.addEventListener('mousemove', onMove, { capture: true, passive: true });
    window.addEventListener('scroll', scheduleFlush, { capture: true, passive: true });
    window.addEventListener('resize', scheduleFlush, { passive: true });
    window.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.body.classList.remove('point-mode-active');
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('scroll', scheduleFlush, true);
      window.removeEventListener('resize', scheduleFlush);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [pointMode, onExitPointMode, onPinTarget]);

  const handleCopySelection = async () => {
    if (!selectionPop) return;
    try {
      await navigator.clipboard.writeText(selectionPop.text);
      setCopiedSel(true);
      window.clearTimeout(copyDismissTimerRef.current);
      copyDismissTimerRef.current = window.setTimeout(() => setSelectionPop(null), 700);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {/* Point-at-Screen Top Banner & Target Ring */}
      {pointMode && (
        <div className="pointer-banner" role="status">
          <Crosshair size={15} strokeWidth={1.8} color="var(--accent-primary)" />
          <span>Click any formula, diagram, question, or lab to point the Tutor at it</span>
          <button
            type="button"
            className="pointer-cancel-btn"
            onClick={onExitPointMode}
          >
            <X size={13} strokeWidth={2} /> Cancel (Esc)
          </button>
        </div>
      )}

      {pointMode && hover && (
        <div
          className="pointer-target-box"
          style={{
            transform: `translate3d(${hover.rect.left - 4}px, ${hover.rect.top - 4}px, 0)`,
            width: `${hover.rect.width + 8}px`,
            height: `${hover.rect.height + 8}px`,
          }}
        >
          <span className="pointer-target-tag">
            <Crosshair size={11} strokeWidth={1.9} /> {hover.label}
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
            <Sparkles size={13} strokeWidth={1.75} /> Explain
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
            {copiedSel ? <Check size={13} strokeWidth={2} color="var(--accent-green)" /> : <Copy size={13} strokeWidth={1.75} />}
            {copiedSel ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
    </>
  );
};
