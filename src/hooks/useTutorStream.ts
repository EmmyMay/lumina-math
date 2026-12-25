import { useCallback, useEffect, useRef, useState } from 'react';
import {
  streamTutorAsk,
  type AgentSoulId,
  type DesktopSavedWhiteboard,
  type TutorImageAttachment,
} from '../utils/tutorClient';
import {
  buildTutorSystemPrompt,
  serializeScreenContext,
  type ActivePracticeSnapshot,
  type ChatMessage,
  type PinnedContext,
  type ScreenSnapshot,
  type TutorMode,
} from '../utils/tutorProtocol';

export interface SendMessageOptions {
  displayLabel?: string;
  extraImages?: TutorImageAttachment[];
  explicitPin?: PinnedContext | null;
  overrideSoul?: AgentSoulId;
}

export interface UseTutorStreamOptions {
  snapshot: ScreenSnapshot;
  getLivePractice?: () => ActivePracticeSnapshot | null;
  activeSoul: AgentSoulId;
  setActiveSoul: (soul: AgentSoulId) => void;
  mode: TutorMode;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  streaming: boolean;
  setStreaming: React.Dispatch<React.SetStateAction<boolean>>;
  pinned: PinnedContext | null;
  onClearPinned: () => void;
  pendingImages: TutorImageAttachment[];
  setPendingImages: React.Dispatch<React.SetStateAction<TutorImageAttachment[]>>;
  savedBoards: DesktopSavedWhiteboard[];
  recentAttemptsSummaryRef: React.MutableRefObject<string>;
  onAfterStartStream?: () => void;
}

export function useTutorStream({
  snapshot,
  getLivePractice,
  activeSoul,
  setActiveSoul,
  mode,
  messages,
  setMessages,
  streaming,
  setStreaming,
  pinned,
  onClearPinned,
  pendingImages,
  setPendingImages,
  savedBoards,
  recentAttemptsSummaryRef,
  onAfterStartStream,
}: UseTutorStreamOptions) {
  const [statusText, setStatusText] = useState('');
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, []);

  const cancelStream = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStreaming(false);
    setStatusText('');
  }, []);

  /**
   * Stops the active stream cleanly without wiping any unrelated queued `pendingPrompt`.
   */
  const handleStop = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStreaming(false);
    setStatusText('');
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'assistant' && !last.content && !last.error) {
        return prev.slice(0, -1);
      }
      return prev;
    });
  }, [setMessages]);

  const startAssistantTurn = useCallback(
    (
      history: ChatMessage[],
      soulToUse: AgentSoulId,
      attachedPin: PinnedContext | null,
      attachments: TutorImageAttachment[]
    ) => {
      const assistantId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        soul: soulToUse,
      };

      setMessages([...history, assistantPlaceholder]);
      setStreaming(true);
      setStatusText(
        attachments.length > 0
          ? `Reading image with ${soulToUse}...`
          : attachedPin
            ? `Inspecting "${attachedPin.label}" with ${soulToUse}...`
            : `Thinking with ${soulToUse}...`
      );
      onAfterStartStream?.();

      const livePractice =
        snapshot.route.view === 'lesson' && snapshot.route.step === 'practice'
          ? (getLivePractice ? getLivePractice() : snapshot.practice)
          : null;

      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const stop = streamTutorAsk(
        {
          requestId,
          soul: soulToUse,
          systemPrompt: buildTutorSystemPrompt(mode),
          screenContext: serializeScreenContext({
            ...snapshot,
            practice: livePractice,
            pinned: attachedPin,
            studyMemory: snapshot.studyMemory
              ? {
                  ...snapshot.studyMemory,
                  recentAttemptsSummary: recentAttemptsSummaryRef.current || undefined,
                  savedWhiteboards: savedBoards.slice(0, 8).map((w) => ({
                    id: w.id,
                    title: w.title,
                    subtitle: w.subtitle,
                  })),
                }
              : undefined,
          }),
          messages: history.map((m) => ({
            role: m.role,
            content: m.pinned
              ? `[Pointed at ${m.pinned.label}: "${m.pinned.excerpt}"]\n${m.content}`
              : m.content,
          })),
          attachments: attachments.length > 0 ? attachments : undefined,
        },
        (ev) => {
          if (ev.type === 'status') {
            setStatusText(ev.message);
          } else if (ev.type === 'delta') {
            setStatusText('');
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + ev.text } : m
              )
            );
          } else if (ev.type === 'done') {
            setStreaming(false);
            setStatusText('');
            cancelRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: ev.fullText || m.content } : m
              )
            );
          } else if (ev.type === 'error') {
            setStreaming(false);
            setStatusText('');
            cancelRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, error: ev.error } : m
              )
            );
          }
        }
      );

      cancelRef.current = stop;
    },
    [
      getLivePractice,
      mode,
      onAfterStartStream,
      recentAttemptsSummaryRef,
      savedBoards,
      setMessages,
      snapshot,
    ]
  );

  const sendMessage = useCallback(
    (rawText: string, displayOrOptions?: string | SendMessageOptions) => {
      const opts: SendMessageOptions =
        typeof displayOrOptions === 'string'
          ? { displayLabel: displayOrOptions }
          : (displayOrOptions ?? {});

      const attachedImgs = [
        ...pendingImages,
        ...(opts.extraImages ?? []),
      ].slice(0, 3);

      const trimmed = rawText.trim();
      if ((!trimmed && attachedImgs.length === 0) || streaming) return;

      const text =
        trimmed ||
        'Read the math problem in the attached screenshot(s), transcribe it into clean KaTeX, explain the intuition step by step (use <<<CANVAS>>> if helpful), verify the calculation with <<<VERIFY_MATH>>>, and offer a similar custom drill.';
      const effectiveDisplay =
        opts.displayLabel ||
        (trimmed
          ? undefined
          : `Solve & explain ${attachedImgs.length === 1 ? 'this screenshot' : `${attachedImgs.length} screenshots`}`);

      const attachedPin = opts.explicitPin !== undefined ? opts.explicitPin : pinned;
      const soulToUse = opts.overrideSoul ?? activeSoul;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content:
          attachedImgs.length > 0
            ? `[Attached ${attachedImgs.length} image${attachedImgs.length > 1 ? 's' : ''}: ${attachedImgs.map((a) => a.name).join(', ')}]\n${text}`
            : text,
        displayContent: effectiveDisplay ?? (attachedImgs.length > 0 ? trimmed : undefined),
        pinned: attachedPin,
        imageThumbs: attachedImgs.length > 0 ? attachedImgs.map((a) => a.dataUrl) : undefined,
      };

      const nextHistory = [...messages, userMsg];
      setPendingImages([]);
      if (attachedPin === pinned && pinned) {
        onClearPinned();
      }
      startAssistantTurn(nextHistory, soulToUse, attachedPin, attachedImgs);
    },
    [
      activeSoul,
      messages,
      onClearPinned,
      pendingImages,
      pinned,
      setPendingImages,
      startAssistantTurn,
      streaming,
    ]
  );

  /**
   * Retries a failed assistant turn or regenerates a completed assistant turn,
   * optionally switching to another AI soul first.
   */
  const regenerateMessage = useCallback(
    (assistantMsgId: string, overrideSoul?: AgentSoulId) => {
      if (streaming) return;
      const idx = messages.findIndex((m) => m.id === assistantMsgId);
      if (idx <= 0) return;

      const soulToUse = overrideSoul ?? activeSoul;
      if (overrideSoul && overrideSoul !== activeSoul) {
        setActiveSoul(overrideSoul);
      }

      const historyBefore = messages.slice(0, idx);
      const lastUser = [...historyBefore].reverse().find((m) => m.role === 'user');
      const attachments: TutorImageAttachment[] =
        lastUser?.imageThumbs?.map((dataUrl, i) => ({
          name: `attachment-${i + 1}.png`,
          mimeType: dataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png',
          dataUrl,
        })) ?? [];

      startAssistantTurn(historyBefore, soulToUse, lastUser?.pinned ?? null, attachments);
    },
    [activeSoul, messages, setActiveSoul, startAssistantTurn, streaming]
  );

  /**
   * Edits a user message in place, truncates subsequent turns, and streams a fresh reply.
   */
  const editAndResend = useCallback(
    (userMsgId: string, newText: string) => {
      const trimmed = newText.trim();
      if (!trimmed || streaming) return;
      const idx = messages.findIndex((m) => m.id === userMsgId && m.role === 'user');
      if (idx < 0) return;

      const orig = messages[idx];
      const updatedUser: ChatMessage = {
        ...orig,
        content: trimmed,
        displayContent: undefined,
      };
      const nextHistory = [...messages.slice(0, idx), updatedUser];
      const attachments: TutorImageAttachment[] =
        orig.imageThumbs?.map((dataUrl, i) => ({
          name: `attachment-${i + 1}.png`,
          mimeType: dataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png',
          dataUrl,
        })) ?? [];

      startAssistantTurn(nextHistory, activeSoul, orig.pinned ?? null, attachments);
    },
    [activeSoul, messages, startAssistantTurn, streaming]
  );

  return {
    streaming,
    statusText,
    cancelStream,
    handleStop,
    sendMessage,
    retryMessage: regenerateMessage,
    regenerateMessage,
    editAndResend,
  };
}
