import { useCallback, useEffect, useRef } from 'react';
import type { AppRoute } from '../utils/router';
import {
  parseTutorSegments,
  type AgentCanvasSpec,
  type ChatMessage,
  type TutorHighlightSpec,
  type TutorLabControlSpec,
  type TutorPracticeProblemSpec,
  type TutorSaveNoteSpec,
  type TutorWorkspaceSpec,
} from '../utils/tutorProtocol';

export interface UseTutorToolExecutorOptions {
  messages: ChatMessage[];
  streaming: boolean;
  activeThreadId: string;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
  onNavigate: (route: AppRoute) => void;
  onLabControl?: (spec: TutorLabControlSpec) => void;
  onSaveNote?: (spec: TutorSaveNoteSpec) => void;
  onResolveMistake?: (mistakeId: string) => void;
  onInjectPractice?: (spec: TutorPracticeProblemSpec) => void;
  onExecuteWorkspace: (spec: TutorWorkspaceSpec) => void;
  onCanvasCreated: (wbId: string, canvasKey: string, spec: AgentCanvasSpec) => void;
}

export function useTutorToolExecutor({
  messages,
  streaming,
  activeThreadId,
  onHighlightOnScreen,
  onNavigate,
  onLabControl,
  onSaveNote,
  onResolveMistake,
  onInjectPractice,
  onExecuteWorkspace,
  onCanvasCreated,
}: UseTutorToolExecutorOptions) {
  const dedupThreadIdRef = useRef<string>(activeThreadId);
  const firedHighlightsRef = useRef<Set<string>>(new Set());
  const firedCanvasRef = useRef<Set<string>>(new Set());
  const firedNavigationsRef = useRef<Set<string>>(new Set());
  const firedToolsRef = useRef<Set<string>>(new Set());

  const resetDedupSets = useCallback((threadId: string) => {
    dedupThreadIdRef.current = threadId;
    firedHighlightsRef.current.clear();
    firedCanvasRef.current.clear();
    firedNavigationsRef.current.clear();
    firedToolsRef.current.clear();
  }, []);

  /**
   * Resets dedup state for a loaded thread and marks all historical tool blocks as already executed
   * so switching or hydrating threads never re-triggers past navigations, notes, or highlights.
   */
  const seedHistoricalSideEffects = useCallback(
    (msgs: ChatMessage[], threadId: string) => {
      resetDedupSets(threadId);
      for (const msg of msgs) {
        if (msg.role !== 'assistant' || !msg.content) continue;
        const segs = parseTutorSegments(msg.content);
        segs.forEach((seg, idx) => {
          if (seg.type === 'highlight') {
            firedHighlightsRef.current.add(`${msg.id}-${idx}-${seg.highlight.target}`);
          } else if (seg.type === 'canvas') {
            firedCanvasRef.current.add(`${msg.id}-${idx}-${seg.canvas.title}`);
          } else if (seg.type === 'navigate') {
            firedNavigationsRef.current.add(`${msg.id}-${idx}-${JSON.stringify(seg.navigate.route)}`);
          } else if (
            seg.type === 'lab_control' ||
            seg.type === 'save_note' ||
            seg.type === 'resolve_mistake' ||
            seg.type === 'practice_set' ||
            seg.type === 'workspace'
          ) {
            firedToolsRef.current.add(`${msg.id}-${idx}-${seg.type}`);
          }
        });
      }
    },
    [resetDedupSets]
  );

  // Reset per-thread dedup sets whenever the active thread changes (e.g., new blank thread)
  useEffect(() => {
    if (dedupThreadIdRef.current !== activeThreadId) {
      resetDedupSets(activeThreadId);
    }
  }, [activeThreadId, resetDedupSets]);

  // Execute tool directives on the latest assistant message cleanly without mid-token side effects
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant' || !last.content || last.error) return;

    const segs = parseTutorSegments(last.content);

    segs.forEach((seg, idx) => {
      // Visual preview blocks (CANVAS & HIGHLIGHT) can activate as soon as their <<<...>>> block closes
      if (seg.type === 'highlight') {
        const key = `${last.id}-${idx}-${seg.highlight.target}`;
        if (!firedHighlightsRef.current.has(key)) {
          firedHighlightsRef.current.add(key);
          onHighlightOnScreen(seg.highlight);
        }
        return;
      }

      if (seg.type === 'canvas') {
        const key = `${last.id}-${idx}-${seg.canvas.title}`;
        if (!firedCanvasRef.current.has(key)) {
          firedCanvasRef.current.add(key);
          onCanvasCreated(`wb-${last.id}-${idx}`, key, seg.canvas);
        }
        return;
      }

      // Mutating / navigational app tools wait until the turn finishes streaming
      // so aborted or mid-token streams never trigger premature side effects!
      if (streaming) return;

      if (seg.type === 'navigate') {
        const key = `${last.id}-${idx}-${JSON.stringify(seg.navigate.route)}`;
        if (!firedNavigationsRef.current.has(key)) {
          firedNavigationsRef.current.add(key);
          onNavigate(seg.navigate.route);
        }
      } else if (seg.type === 'lab_control') {
        const key = `${last.id}-${idx}-lab_control`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onLabControl?.(seg.labControl);
        }
      } else if (seg.type === 'save_note') {
        const key = `${last.id}-${idx}-save_note`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onSaveNote?.(seg.saveNote);
        }
      } else if (seg.type === 'resolve_mistake') {
        const key = `${last.id}-${idx}-resolve_mistake`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onResolveMistake?.(seg.resolveMistake.mistakeId);
        }
      } else if (seg.type === 'practice_set') {
        const key = `${last.id}-${idx}-practice_set`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onInjectPractice?.(seg.practice);
        }
      } else if (seg.type === 'workspace') {
        const key = `${last.id}-${idx}-workspace`;
        if (!firedToolsRef.current.has(key)) {
          firedToolsRef.current.add(key);
          onExecuteWorkspace(seg.workspace);
        }
      }
    });
  }, [
    messages,
    streaming,
    onHighlightOnScreen,
    onNavigate,
    onLabControl,
    onSaveNote,
    onResolveMistake,
    onInjectPractice,
    onExecuteWorkspace,
    onCanvasCreated,
  ]);

  return { seedHistoricalSideEffects };
}
