import { useMemo } from 'react';
import { Check, Pencil, Plus, Sparkles, X } from 'lucide-react';
import { runMathVerification } from '../../utils/mathVerifier';
import { MathFormula } from '../MathText';
import { shouldShowMathPreview, toPreviewLatex } from './MathKeypad';

export interface StepScratchpadProps {
  workLines: string[];
  onUpdateLine: (idx: number, val: string) => void;
  onAddLine: () => void;
  onRemoveLine: (idx: number) => void;
  onClear: () => void;
  onAskTutor?: (prompt: string) => void;
}

export function StepScratchpad({
  workLines,
  onUpdateLine,
  onAddLine,
  onRemoveLine,
  onClear,
  onAskTutor,
}: StepScratchpadProps) {
  const scratchpadAnalysis = useMemo(() => {
    const indexed = workLines
      .map((text, idx) => ({ idx, text: text.trim() }))
      .filter((item) => item.text.length > 0);
    if (indexed.length < 2) {
      return {
        nonEmptyCount: indexed.length,
        stepStatusByLine: new Map<number, boolean>(),
        firstBad: null as { from: string; to: string; lineNum: number } | null,
        allValid: false,
      };
    }
    const res = runMathVerification({
      mode: 'steps',
      steps: indexed.map((i) => i.text),
    });
    const map = new Map<number, boolean>();
    let firstBad: { from: string; to: string; lineNum: number } | null = null;
    (res.stepChecks ?? []).forEach((sc, i) => {
      const targetLineIdx = indexed[i + 1].idx;
      map.set(targetLineIdx, sc.valid);
      if (!sc.valid && !firstBad) {
        firstBad = { from: sc.from, to: sc.to, lineNum: targetLineIdx + 1 };
      }
    });
    return {
      nonEmptyCount: indexed.length,
      stepStatusByLine: map,
      firstBad,
      allValid: res.passed,
    };
  }, [workLines]);

  return (
    <div className="scratchpad-card" aria-label="Step-by-step work scratchpad">
      <div className="scratchpad-head">
        <div className="scratchpad-title-row">
          <Pencil size={14} strokeWidth={1.65} />
          <span>Step-by-Step Scratchpad</span>
          {scratchpadAnalysis.nonEmptyCount >= 2 && (
            <span
              className={`scratchpad-badge ${scratchpadAnalysis.allValid ? 'valid' : 'invalid'}`}
            >
              {scratchpadAnalysis.allValid
                ? 'All steps equivalent ✓'
                : `Check step ${scratchpadAnalysis.firstBad?.lineNum}`}
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost"
          style={{ height: '26px', padding: '0 8px', fontSize: '12px' }}
          onClick={onClear}
        >
          Clear
        </button>
      </div>

      <div className="scratchpad-lines">
        {workLines.map((line, idx) => {
          const status = scratchpadAnalysis.stepStatusByLine.get(idx);
          const showPreview = shouldShowMathPreview(line);
          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                className={`scratchpad-row ${status === true ? 'ok' : status === false ? 'bad' : ''}`}
              >
                <span className="scratchpad-num tabular">{idx + 1}</span>
                <input
                  type="text"
                  className="scratchpad-input"
                  value={line}
                  spellCheck={false}
                  autoComplete="off"
                  aria-label={`Scratchpad step ${idx + 1}`}
                  placeholder={
                    idx === 0
                      ? 'Step 1 (e.g. 2x + 4 = 12 or (3 + 5) * 2)'
                      : idx === 1
                        ? 'Step 2 (e.g. 2x = 8 or 8 * 2)'
                        : `Step ${idx + 1}...`
                  }
                  onChange={(e) => onUpdateLine(idx, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (idx === workLines.length - 1) onAddLine();
                    }
                  }}
                />
                {status === true && (
                  <span
                    className="scratchpad-status ok"
                    title="Algebraically equivalent to previous step"
                  >
                    <Check size={13} strokeWidth={2} />
                  </span>
                )}
                {status === false && (
                  <span
                    className="scratchpad-status bad"
                    title="Equivalence breaks here — check signs or arithmetic"
                  >
                    <X size={13} strokeWidth={2} />
                  </span>
                )}
                {workLines.length > 2 && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '24px', height: '24px' }}
                    aria-label={`Remove step ${idx + 1}`}
                    onClick={() => onRemoveLine(idx)}
                  >
                    <X size={11} strokeWidth={2} />
                  </button>
                )}
              </div>

              {showPreview && (
                <div
                  aria-label={`Step ${idx + 1} formatted math preview`}
                  style={{
                    marginLeft: '28px',
                    padding: '3px 9px',
                    borderRadius: '7px',
                    background: 'var(--bg-surface-secondary)',
                    border: '1px solid var(--separator)',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    alignSelf: 'flex-start',
                    maxWidth: 'calc(100% - 28px)',
                    overflowX: 'auto',
                  }}
                >
                  <span
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--text-tertiary)',
                      fontWeight: 500,
                      flexShrink: 0,
                    }}
                  >
                    Parsed:
                  </span>
                  <MathFormula latex={toPreviewLatex(line)} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="scratchpad-footer">
        <button
          type="button"
          className="btn-ghost"
          style={{ height: '28px', fontSize: '12.5px' }}
          disabled={workLines.length >= 8}
          onClick={onAddLine}
        >
          <Plus size={13} strokeWidth={2} /> Add step
        </button>

        {onAskTutor && scratchpadAnalysis.nonEmptyCount > 0 && (
          <button
            type="button"
            className="btn-link"
            style={{ fontSize: '12.5px' }}
            onClick={() => {
              const lines = workLines.map((l) => l.trim()).filter(Boolean);
              const stepsText = lines.map((l, i) => `Step ${i + 1}: ${l}`).join('\n');
              const focus = scratchpadAnalysis.firstBad
                ? `My step check flagged Step ${scratchpadAnalysis.firstBad.lineNum} (${scratchpadAnalysis.firstBad.from} -> ${scratchpadAnalysis.firstBad.to}). Help me spot why without spoiling the final answer!`
                : 'Check my step-by-step work below and let me know if I am on the right track (without spoiling the final answer).';
              onAskTutor(`${focus}\n\n${stepsText}`);
            }}
          >
            <Sparkles size={13} strokeWidth={1.7} />
            {scratchpadAnalysis.firstBad
              ? `Ask Lumina about Step ${scratchpadAnalysis.firstBad.lineNum}`
              : 'Ask Lumina to check my work'}
          </button>
        )}
      </div>
    </div>
  );
}
