import { useCallback, useEffect, useState } from 'react';
import { useAppTexture } from '../hooks/useAppTexture';
import { useColorScheme } from '../hooks/useColorScheme';
import type { DesktopSavedWhiteboard } from '../utils/tutorClient';
import type {
  PinnedContext,
  ScreenSnapshot,
  TutorHighlightSpec,
  TutorLabControlSpec,
  TutorPracticeProblemSpec,
  TutorSaveNoteSpec,
  TutorWorkspaceAction,
} from '../utils/tutorProtocol';
import type { AppRoute } from '../utils/router';
import { TutorAgent } from './TutorAgent';

interface SyncedTutorPayload {
  snapshot: ScreenSnapshot;
  pinned: PinnedContext | null;
  practiceStatus: 'idle' | 'correct' | 'incorrect' | null;
  pendingPrompt: string | null;
  pendingWhiteboard: { wb: DesktopSavedWhiteboard; seq: number } | null;
}

const DEFAULT_SNAPSHOT: ScreenSnapshot = {
  route: { view: 'roadmap' },
  unresolvedMistakesCount: 0,
  masteredSkillsCount: 0,
  totalSkillsCount: 40,
};

export function TutorPopoutApp() {
  useAppTexture();
  useColorScheme();

  const [synced, setSynced] = useState<SyncedTutorPayload>({
    snapshot: DEFAULT_SNAPSHOT,
    pinned: null,
    practiceStatus: null,
    pendingPrompt: null,
    pendingWhiteboard: null,
  });
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    document.title = 'Lumina Agent';
    const desktop = window.luminaDesktop;
    if (!desktop) return;
    const unsub = desktop.onTutorStateSync((raw) => {
      if (raw && typeof raw === 'object') {
        setSynced(raw as SyncedTutorPayload);
      }
    });
    void desktop.requestTutorStateSync();
    return unsub;
  }, []);

  const dispatch = useCallback(
    (
      type:
        | 'navigate'
        | 'highlight'
        | 'labControl'
        | 'saveNote'
        | 'resolveMistake'
        | 'injectPractice'
        | 'workspace'
        | 'togglePointMode'
        | 'clearPinned'
        | 'consumePendingPrompt'
        | 'dockBack',
      payload?: unknown
    ) => {
      void window.luminaDesktop?.dispatchTutorAction({ type, payload });
    },
    []
  );

  const handleDockBack = useCallback(() => {
    dispatch('dockBack');
    void window.luminaDesktop?.closeTutorPopout();
  }, [dispatch]);

  const isElectronMac =
    typeof window !== 'undefined' &&
    Boolean(window.luminaDesktop?.isElectron) &&
    window.luminaDesktop?.platform === 'darwin';

  return (
    <div
      data-app-texture="grain"
      className={`app-shell tutor-popout-shell ${isElectronMac ? 'is-electron-mac' : ''}`}
    >
      <TutorAgent
        snapshot={synced.snapshot}
        practiceStatus={synced.practiceStatus}
        open={true}
        onOpenChange={(next) => {
          if (!next) void window.luminaDesktop?.closeTutorPopout();
        }}
        expanded={expanded}
        onToggleExpand={() => setExpanded((v) => !v)}
        pointMode={false}
        onTogglePointMode={() => dispatch('togglePointMode')}
        pinned={synced.pinned}
        onPinTarget={() => {}}
        onClearPinned={() => dispatch('clearPinned')}
        pendingPrompt={synced.pendingPrompt}
        onConsumePendingPrompt={() => dispatch('consumePendingPrompt')}
        onNavigate={(route: AppRoute) => dispatch('navigate', route)}
        onHighlightOnScreen={(spec: TutorHighlightSpec) => dispatch('highlight', spec)}
        onLabControl={(spec: TutorLabControlSpec) => dispatch('labControl', spec)}
        onSaveNote={(spec: TutorSaveNoteSpec) => dispatch('saveNote', spec)}
        onResolveMistake={(id: string) => dispatch('resolveMistake', id)}
        onInjectPractice={(spec: TutorPracticeProblemSpec) => dispatch('injectPractice', spec)}
        onWorkspaceAction={(spec: TutorWorkspaceAction) => dispatch('workspace', spec)}
        pendingWhiteboard={synced.pendingWhiteboard}
        isPopout
        onDockBack={handleDockBack}
      />
    </div>
  );
}
