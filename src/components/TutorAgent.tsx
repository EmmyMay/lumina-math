import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  Image as ImageIcon,
  Lightbulb,
  Pencil,
  Presentation,
  Target,
} from 'lucide-react';
import type { AppRoute } from '../utils/router';
import type {
  DesktopSavedWhiteboard,
  TutorImageAttachment,
} from '../utils/tutorClient';
import {
  cleanDirectoryTitle,
  type ActivePracticeSnapshot,
  type AgentCanvasSpec,
  type PinnedContext,
  type ScreenSnapshot,
  type TutorHighlightSpec,
  type TutorLabControlSpec,
  type TutorPracticeProblemSpec,
  type TutorSaveNoteSpec,
  type TutorWorkspaceAction,
  type TutorWorkspaceSpec,
} from '../utils/tutorProtocol';
import { AgentCanvas } from './AgentCanvas';
import { ProviderIcon } from './ProviderIcon';
import { useTutorSession } from '../hooks/useTutorSession';
import { useTutorStream } from '../hooks/useTutorStream';
import { useTutorToolExecutor } from '../hooks/useTutorToolExecutor';
import { TutorHeaderMenus } from './tutor/TutorHeaderMenus';
import { TutorLibraryDrawer } from './tutor/TutorLibraryDrawer';
import { TutorMessageItem } from './tutor/TutorMessageItem';
import { readImageFileAsAttachment, TutorComposer } from './tutor/TutorComposer';

export interface TutorAgentProps {
  snapshot: ScreenSnapshot;
  getLivePractice?: () => ActivePracticeSnapshot | null;
  practiceStatus?: 'idle' | 'correct' | 'incorrect' | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  pointMode: boolean;
  onTogglePointMode: () => void;
  pinned: PinnedContext | null;
  onPinTarget: (target: PinnedContext, autoAskPrompt?: string) => void;
  onClearPinned: () => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onNavigate: (route: AppRoute) => void;
  onHighlightOnScreen: (spec: TutorHighlightSpec) => void;
  onLabControl?: (spec: TutorLabControlSpec) => void;
  onSaveNote?: (spec: TutorSaveNoteSpec) => void;
  onResolveMistake?: (mistakeId: string) => void;
  onInjectPractice?: (spec: TutorPracticeProblemSpec) => void;
  onWorkspaceAction?: (action: TutorWorkspaceAction) => void;
  pendingWhiteboard?: { wb: DesktopSavedWhiteboard; seq: number } | null;
  isPopout?: boolean;
  isFloating?: boolean;
  onPopout?: () => void;
  onDockBack?: () => void;
  onResizePointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResetWidth?: () => void;
  isCustomWidth?: boolean;
}

export const TutorAgent: React.FC<TutorAgentProps> = React.memo(({
  snapshot,
  getLivePractice,
  practiceStatus,
  open,
  onOpenChange,
  expanded,
  onToggleExpand,
  pointMode,
  onTogglePointMode,
  pinned,
  onClearPinned,
  pendingPrompt,
  onConsumePendingPrompt,
  onNavigate,
  onHighlightOnScreen,
  onLabControl,
  onSaveNote,
  onResolveMistake,
  onInjectPractice,
  onWorkspaceAction,
  pendingWhiteboard,
  isPopout = false,
  isFloating = false,
  onPopout,
  onDockBack,
  onResizePointerDown,
  onResetWidth,
  isCustomWidth = false,
}) => {
  const [splitBoardOpen, setSplitBoardOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [pendingImages, setPendingImages] = useState<TutorImageAttachment[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [streaming, setStreaming] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastPendingWbSeqRef = useRef<number>(0);

  // Late-bound refs to cleanly break circular references between session, stream, and tool executor hooks
  const cancelStreamRef = useRef<() => void>(() => {});
  const seedHistoryRef = useRef<(msgs: import('../utils/tutorProtocol').ChatMessage[], threadId: string) => void>(() => {});
  const setActiveCanvasRef = useRef<(spec: AgentCanvasSpec | null) => void>(() => {});

  const openSplitBoard = useCallback(
    (spec?: AgentCanvasSpec | null) => {
      if (spec !== undefined) setActiveCanvasRef.current(spec);
      setSplitBoardOpen(true);
      if (!expanded) onToggleExpand();
    },
    [expanded, onToggleExpand]
  );

  const closeSplitBoard = useCallback(() => {
    setSplitBoardOpen(false);
    if (expanded) onToggleExpand();
  }, [expanded, onToggleExpand]);

  const toggleSplitBoard = useCallback(() => {
    if (splitBoardOpen) closeSplitBoard();
    else openSplitBoard();
  }, [splitBoardOpen, closeSplitBoard, openSplitBoard]);

  const session = useTutorSession({
    activeSkillId: snapshot.skill?.id ?? null,
    totalAnswered: snapshot.studyMemory?.totalAnswered,
    streaming,
    onCancelStream: useCallback(() => {
      cancelStreamRef.current();
    }, []),
    onSeedHistoricalSideEffects: useCallback((msgs, threadId) => {
      seedHistoryRef.current(msgs, threadId);
    }, []),
    onCloseSplitBoard: closeSplitBoard,
    onOpenSplitBoard: openSplitBoard,
  });

  setActiveCanvasRef.current = session.setActiveCanvas;

  const stream = useTutorStream({
    snapshot,
    getLivePractice,
    activeSoul: session.activeSoul,
    setActiveSoul: session.setActiveSoul,
    mode: session.mode,
    messages: session.messages,
    setMessages: session.setMessages,
    streaming,
    setStreaming,
    pinned,
    onClearPinned,
    pendingImages,
    setPendingImages,
    savedBoards: session.savedBoards,
    recentAttemptsSummaryRef: session.recentAttemptsSummaryRef,
    onAfterStartStream: useCallback(() => {
      setDraft('');
      if (inputRef.current) {
        inputRef.current.style.height = 'auto';
      }
      window.requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      });
    }, []),
  });

  cancelStreamRef.current = stream.cancelStream;

  const {
    savedBoards,
    setActiveCanvas,
    setActiveCanvasKey,
    saveCanvasToDb,
    handleOpenSavedBoard,
    startNewThread: sessionStartNewThread,
    handleLoadThread: sessionHandleLoadThread,
    handleDeleteThread: sessionHandleDeleteThread,
    activeThreadId,
  } = session;
  const { sendMessage } = stream;

  const executeWorkspaceSpec = useCallback(
    (spec: TutorWorkspaceSpec) => {
      if (spec.action === 'open_split_board') {
        openSplitBoard();
      } else if (spec.action === 'close_split_board') {
        closeSplitBoard();
      } else if (spec.action === 'open_whiteboard') {
        let target = spec.whiteboardId
          ? savedBoards.find((b) => b.id === spec.whiteboardId)
          : undefined;
        if (!target && spec.whiteboardQuery) {
          const q = spec.whiteboardQuery.toLowerCase();
          target = savedBoards.find(
            (b) =>
              b.title.toLowerCase().includes(q) ||
              (b.subtitle ?? '').toLowerCase().includes(q)
          );
        }
        if (!target && savedBoards.length > 0) {
          target = savedBoards[0];
        }
        if (target) {
          handleOpenSavedBoard(target);
        } else {
          openSplitBoard();
        }
      } else {
        onWorkspaceAction?.(spec.action);
      }
    },
    [closeSplitBoard, handleOpenSavedBoard, onWorkspaceAction, openSplitBoard, savedBoards]
  );

  const { seedHistoricalSideEffects } = useTutorToolExecutor({
    messages: session.messages,
    streaming,
    activeThreadId,
    onHighlightOnScreen,
    onNavigate,
    onLabControl,
    onSaveNote,
    onResolveMistake,
    onInjectPractice,
    onExecuteWorkspace: executeWorkspaceSpec,
    onCanvasCreated: useCallback(
      (wbId, canvasKey, spec) => {
        setActiveCanvas(spec);
        setActiveCanvasKey(canvasKey);
        saveCanvasToDb(wbId, canvasKey, spec);
      },
      [saveCanvasToDb, setActiveCanvas, setActiveCanvasKey]
    ),
  });

  seedHistoryRef.current = seedHistoricalSideEffects;

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  // Focus composer when user pins something from screen
  useEffect(() => {
    if (open && pinned) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, pinned]);

  // Only auto-scroll if user is already near the bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 140) {
      el.scrollTop = el.scrollHeight;
    }
  }, [session.messages, stream.statusText]);

  // Consume external queued prompt when open & idle
  useEffect(() => {
    if (open && pendingPrompt && !streaming) {
      sendMessage(pendingPrompt);
      onConsumePendingPrompt?.();
    }
  }, [open, pendingPrompt, streaming, sendMessage, onConsumePendingPrompt]);

  // Open a saved whiteboard requested from Spotlight Command Palette (⌘P)
  useEffect(() => {
    if (!pendingWhiteboard || pendingWhiteboard.seq === lastPendingWbSeqRef.current) return;
    lastPendingWbSeqRef.current = pendingWhiteboard.seq;
    setLibraryOpen(false);
    handleOpenSavedBoard(pendingWhiteboard.wb);
  }, [pendingWhiteboard, handleOpenSavedBoard]);

  const attachImageFiles = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 3);
    if (arr.length === 0) return;
    const loaded = (await Promise.all(arr.map(readImageFileAsAttachment))).filter(
      (a): a is TutorImageAttachment => a !== null
    );
    if (loaded.length > 0) {
      setPendingImages((prev) => [...prev, ...loaded].slice(0, 3));
    }
  }, []);

  const handleAddAttachment = useCallback((img: TutorImageAttachment) => {
    setPendingImages((prev) => [...prev, img].slice(0, 3));
  }, []);

  const handleAskAboutSketch = useCallback(
    (prompt: string, snapshotImg?: TutorImageAttachment) => {
      sendMessage(prompt, {
        displayLabel: 'Explain what I sketched on the whiteboard',
        extraImages: snapshotImg ? [snapshotImg] : undefined,
      });
    },
    [sendMessage]
  );

  const handleStartNewThread = useCallback(() => {
    onConsumePendingPrompt?.();
    setLibraryOpen(false);
    sessionStartNewThread();
  }, [onConsumePendingPrompt, sessionStartNewThread]);

  const handleLoadThread = useCallback(
    async (thread: import('../utils/tutorClient').DesktopTutorThread) => {
      onConsumePendingPrompt?.();
      setLibraryOpen(false);
      await sessionHandleLoadThread(thread);
    },
    [onConsumePendingPrompt, sessionHandleLoadThread]
  );

  const handleDeleteThread = useCallback(
    async (threadId: string) => {
      if (threadId === activeThreadId) {
        onConsumePendingPrompt?.();
      }
      await sessionHandleDeleteThread(threadId);
    },
    [activeThreadId, onConsumePendingPrompt, sessionHandleDeleteThread]
  );

  const screenLabel = useMemo(() => {
    if (snapshot.route.view === 'lesson' && snapshot.skill) {
      const cleanTitle = cleanDirectoryTitle(snapshot.skill.title);
      const stepLabel = snapshot.lessonStep
        ? snapshot.lessonStep.charAt(0).toUpperCase() + snapshot.lessonStep.slice(1)
        : 'Lesson';
      return `${cleanTitle} · ${stepLabel}`;
    }
    if (snapshot.route.view === 'labs' && snapshot.activeLabId) {
      return `Lab · ${snapshot.activeLabId}`;
    }
    if (snapshot.route.view === 'journal') {
      return 'Mistake Notebook & Journal';
    }
    return 'Learning Path';
  }, [snapshot]);

  const quickPrompts = useMemo(() => {
    const activePracticeStatus =
      practiceStatus ?? (snapshot.practice ? snapshot.practice.result : null);
    if (activePracticeStatus !== null) {
      if (activePracticeStatus === 'incorrect') {
        return [
          'Why did my answer miss? Highlight where to look and walk me through.',
          'Draw a visual diagram to make this click',
          'Give me a quick check quiz to test if I got it',
        ];
      }
      return [
        'Give me a gentle hint without spoiling the answer',
        'Draw a visual diagram of this problem',
        'Explain the idea behind this like I am 10',
      ];
    }
    if (snapshot.route.view === 'labs') {
      return [
        'Walk me through what I am looking at in this lab',
        'Give me a concrete real-world example of this',
        'Quiz me with a quick check right here',
      ];
    }
    return [
      'Explain this screen in plain English with a diagram',
      'Quiz me with a quick interactive check',
      'Why does this concept actually matter?',
    ];
  }, [practiceStatus, snapshot.practice, snapshot.route.view]);

  const activeSoulInfo = session.souls.find((s) => s.id === session.activeSoul);
  const bridgeLabel =
    session.transport === 'electron'
      ? 'Desktop CLI'
      : session.transport === 'dev-bridge'
        ? 'Local CLI'
        : 'Offline';

  return (
    <>
      {!isPopout && (
        <button
          type="button"
          className={`tutor-fab ${open ? 'hidden' : ''}`}
          onClick={() => onOpenChange(true)}
          aria-label="Open Lumina AI Studio (Command K)"
          aria-hidden={open}
          tabIndex={open ? -1 : 0}
        >
          <ProviderIcon soul={session.activeSoul} size={16} />
          <span>Lumina Studio</span>
          <span className="tutor-kbd">⌘K</span>
        </button>
      )}

      <aside
        className={`tutor-pane ${open ? 'open' : ''} ${splitBoardOpen ? 'is-split-board' : ''} ${stream.streaming ? 'is-streaming' : ''} ${dragActive ? 'is-drag-over' : ''} ${isPopout ? 'is-popout' : ''} ${isFloating ? 'is-floating' : ''}`}
        aria-label="Lumina AI Tutor Studio"
        aria-hidden={!open}
        inert={!open}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            setDragActive(true);
          }
        }}
        onDragLeave={(e) => {
          if (
            e.currentTarget === e.target ||
            !e.currentTarget.contains(e.relatedTarget as Node | null)
          ) {
            setDragActive(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void attachImageFiles(e.dataTransfer.files);
          }
        }}
      >
        {!isPopout && !isFloating && open && onResizePointerDown && (
          <div
            className="tutor-resize-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize Lumina Agent panel (double-click to reset)"
            title="Drag to resize · Double-click to reset"
            onPointerDown={onResizePointerDown}
            onDoubleClick={onResetWidth}
          />
        )}

        {dragActive && (
          <div className="tutor-drop-overlay" aria-hidden="true">
            <ImageIcon size={26} strokeWidth={1.5} color="var(--text-secondary)" />
            <strong>Drop a math screenshot</strong>
            <span>I’ll transcribe it, explain it visually, and verify every step.</span>
          </div>
        )}

        <TutorHeaderMenus
          activeSoul={session.activeSoul}
          onSelectSoul={session.setActiveSoul}
          souls={session.souls}
          mode={session.mode}
          onSelectMode={session.setMode}
          streaming={stream.streaming}
          isLive={session.transport !== 'offline'}
          bridgeTitle={
            activeSoulInfo?.resolvedPath
              ? `${bridgeLabel} ready (${activeSoulInfo.resolvedPath})`
              : 'Launch via npm run desktop to connect local CLIs'
          }
          screenLabel={screenLabel}
          splitBoardOpen={splitBoardOpen}
          hasActiveCanvas={Boolean(session.activeCanvas)}
          onToggleSplitBoard={toggleSplitBoard}
          pointMode={pointMode}
          onTogglePointMode={onTogglePointMode}
          libraryOpen={libraryOpen}
          onToggleLibrary={() => {
            setLibraryOpen((v) => {
              if (!v) void session.refreshLibrary();
              return !v;
            });
          }}
          hasMessages={session.messages.length > 0}
          onNewThread={handleStartNewThread}
          onClose={() => onOpenChange(false)}
          isPopout={isPopout || isFloating}
          onPopout={onPopout}
          onDockBack={onDockBack}
          isCustomWidth={isCustomWidth}
          onResetWidth={onResetWidth}
        />

        {/* SQLite Library Drawer with Live Search */}
        {libraryOpen && (
          <TutorLibraryDrawer
            threads={session.threads}
            savedBoards={session.savedBoards}
            activeThreadId={session.activeThreadId}
            onStartNewThread={handleStartNewThread}
            onLoadThread={(t) => void handleLoadThread(t)}
            onDeleteThread={(id) => void handleDeleteThread(id)}
            onOpenSavedBoard={(wb) => {
              setLibraryOpen(false);
              session.handleOpenSavedBoard(wb);
            }}
            onDeleteSavedBoard={(id) => void session.handleDeleteSavedBoard(id)}
          />
        )}

        {/* Studio Body: Full-height reading stream OR side-by-side Split Board + Reading */}
        <div className={`tutor-studio-body ${splitBoardOpen ? 'is-split' : ''}`}>
          {splitBoardOpen && (
            <div className="tutor-split-canvas-col">
              <AgentCanvas
                spec={session.activeCanvas}
                specKey={session.activeCanvasKey}
                variant="split"
                expanded={true}
                initialStrokes={session.strokesByCanvasKey[session.activeCanvasKey]}
                onStrokesChange={(next) =>
                  session.handleCanvasStrokesChange(
                    session.activeCanvasKey,
                    session.activeCanvas,
                    next
                  )
                }
                onToggleExpand={closeSplitBoard}
                onClose={closeSplitBoard}
                onRequestIllustration={() =>
                  stream.sendMessage(
                    'Illustrate this concept step-by-step on the whiteboard canvas using <<<CANVAS>>> so I can watch it visually!',
                    'Illustrate this step-by-step on the whiteboard'
                  )
                }
                onAskAboutSketch={handleAskAboutSketch}
              />
            </div>
          )}

          <div className="tutor-reading-col">
            <div ref={scrollRef} className="tutor-feed">
              {session.messages.length === 0 ? (
                <div className="tutor-studio-empty">
                  <div className="tutor-studio-hero">
                    <div className="tutor-studio-hero-icon">
                      <ProviderIcon soul={session.activeSoul} size={26} />
                    </div>
                    <h3 className="tutor-studio-hero-title">
                      {snapshot.skill
                        ? `Let’s explore ${cleanDirectoryTitle(snapshot.skill.title)}`
                        : 'Your visual math studio'}
                    </h3>
                    <p className="tutor-studio-hero-sub">
                      Ask anything in plain English — I can draw animated diagrams with live sliders, quiz you inline, or take you straight to any lesson or 3D lab.
                    </p>
                  </div>

                  <div className="tutor-studio-grid">
                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() =>
                        stream.sendMessage(
                          'Illustrate what is on my screen step-by-step on the whiteboard canvas using <<<CANVAS>>> with clear, uncluttered visual steps and interactive params sliders when helpful, plus a concise explanation!',
                          'Illustrate this step-by-step on the whiteboard'
                        )
                      }
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--blue">
                        <Presentation size={16} strokeWidth={1.65} />
                      </span>
                      <span className="tutor-studio-card-title">Illustrate on Canvas</span>
                      <span className="tutor-studio-card-desc">Animated visual walkthrough</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() =>
                        stream.sendMessage(
                          'Quiz me right now on this topic with an interactive <<<QUIZ>>> check and a brief visual hint.',
                          'Give me a quick interactive check'
                        )
                      }
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--green">
                        <Target size={16} strokeWidth={1.65} />
                      </span>
                      <span className="tutor-studio-card-title">Quick Check</span>
                      <span className="tutor-studio-card-desc">Interactive 1-question pulse</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={onTogglePointMode}
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--orange">
                        <Crosshair size={16} strokeWidth={1.65} />
                      </span>
                      <span className="tutor-studio-card-title">Point at Screen</span>
                      <span className="tutor-studio-card-desc">Click any equation or lab</span>
                    </button>

                    <button
                      type="button"
                      className="tutor-studio-card"
                      onClick={() => openSplitBoard()}
                    >
                      <span className="tutor-studio-card-icon tutor-studio-card-icon--purple">
                        <Pencil size={16} strokeWidth={1.65} />
                      </span>
                      <span className="tutor-studio-card-title">Side-by-Side Board</span>
                      <span className="tutor-studio-card-desc">Sketch together on a grid</span>
                    </button>
                  </div>

                  <div className="tutor-quick-section">
                    <span className="tutor-quick-heading">
                      <Lightbulb size={12} strokeWidth={1.75} /> Suggested prompts
                    </span>
                    <div className="tutor-quick-list">
                      {quickPrompts.map((qp) => (
                        <button
                          key={qp}
                          type="button"
                          className="tutor-quick-chip"
                          onClick={() => stream.sendMessage(qp)}
                        >
                          <span>{qp}</span>
                          <ArrowRight size={13} strokeWidth={1.8} className="tutor-quick-arrow" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                session.messages.map((msg, msgIdx) => (
                  <TutorMessageItem
                    key={msg.id}
                    msg={msg}
                    isLastMessage={msgIdx === session.messages.length - 1}
                    streaming={stream.streaming}
                    statusText={stream.statusText}
                    souls={session.souls}
                    splitBoardOpen={splitBoardOpen}
                    activeCanvasKey={session.activeCanvasKey}
                    activeSkillId={snapshot.skill?.id ?? null}
                    strokesByCanvasKey={session.strokesByCanvasKey}
                    onCanvasStrokesChange={session.handleCanvasStrokesChange}
                    onSelectSplitCanvas={(canvasKey, spec) => {
                      session.setActiveCanvasKey(canvasKey);
                      session.setActiveCanvas(spec);
                    }}
                    onExpandInlineCanvas={(canvasKey, spec) => {
                      session.setActiveCanvasKey(canvasKey);
                      openSplitBoard(spec);
                    }}
                    onAskAboutSketch={handleAskAboutSketch}
                    onNavigate={onNavigate}
                    onHighlightOnScreen={onHighlightOnScreen}
                    onLabControl={onLabControl}
                    onSaveNote={onSaveNote}
                    onInjectPractice={onInjectPractice}
                    onExecuteWorkspace={executeWorkspaceSpec}
                    onRetry={stream.retryMessage}
                    onRegenerate={stream.regenerateMessage}
                    onEditAndResend={stream.editAndResend}
                  />
                ))
              )}
            </div>

            <TutorComposer
              draft={draft}
              setDraft={setDraft}
              inputRef={inputRef}
              streaming={stream.streaming}
              pinned={pinned}
              onClearPinned={onClearPinned}
              pendingImages={pendingImages}
              onRemoveImage={(idx) =>
                setPendingImages((prev) => prev.filter((_, i) => i !== idx))
              }
              onAttachFiles={(files) => void attachImageFiles(files)}
              onAddAttachment={handleAddAttachment}
              pointMode={pointMode}
              onTogglePointMode={onTogglePointMode}
              splitBoardOpen={splitBoardOpen}
              onToggleSplitBoard={toggleSplitBoard}
              onSend={(text, label) => stream.sendMessage(text, label)}
              onStop={stream.handleStop}
            />
          </div>
        </div>
      </aside>
    </>
  );
});
