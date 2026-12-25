import { useEffect, type RefObject } from 'react';
import type { AppRoute } from '../utils/router';
import type { MenuAction } from '../utils/tutorClient';

export interface UseGlobalShortcutsOptions {
  routeRef: RefObject<AppRoute>;
  navigate: (next: AppRoute, options?: { replace?: boolean; scrollTop?: boolean }) => void;
  onToggleSidebar: () => void;
  onToggleTutor: () => void;
  onOpenPalette: (tab: 'jump' | 'formulas') => void;
  onTogglePalette: (tab: 'jump' | 'formulas') => void;
  onOpenSettings: () => void;
  exportFullBackupJson: () => Promise<string>;
  importJson: (raw: string) => boolean;
}

export function useGlobalShortcuts({
  routeRef,
  navigate,
  onToggleSidebar,
  onToggleTutor,
  onOpenPalette,
  onTogglePalette,
  onOpenSettings,
  exportFullBackupJson,
  importJson,
}: UseGlobalShortcutsOptions) {
  // Global keyboard shortcuts (blocked whenever a native <dialog open> is active)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const lower = e.key.toLowerCase();
      const isManagedShortcut =
        e.key === '\\' ||
        lower === 'p' ||
        lower === 'k' ||
        (e.shiftKey && lower === 'f') ||
        e.key === '1' ||
        e.key === '2' ||
        e.key === '3';

      if (!isManagedShortcut) return;

      // Never trigger workspace shortcuts behind an open modal dialog (also blocks TutorAgent's Cmd+K)
      if (document.querySelector('dialog[open]')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.key === '\\') {
        e.preventDefault();
        onToggleSidebar();
      } else if (lower === 'p') {
        e.preventDefault();
        onTogglePalette('jump');
      } else if (e.shiftKey && lower === 'f') {
        e.preventDefault();
        onOpenPalette('formulas');
      } else if (e.key === '1') {
        e.preventDefault();
        navigate({ view: 'roadmap' });
      } else if (e.key === '2') {
        e.preventDefault();
        const cur = routeRef.current;
        navigate({
          view: 'labs',
          labId: cur.view === 'labs' ? cur.labId : 'arithmetic-studio',
        });
      } else if (e.key === '3') {
        e.preventDefault();
        navigate({ view: 'journal' });
      }
      // Note: Cmd+K when no dialog is open is handled directly by TutorAgent
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [navigate, onOpenPalette, onTogglePalette, onToggleSidebar, routeRef]);

  // Native Electron application menu IPC bridge
  useEffect(() => {
    const subscribe = window.luminaDesktop?.onMenuAction;
    if (!subscribe) return;

    const unsubscribe = subscribe((action: MenuAction) => {
      switch (action) {
        case 'open-settings':
          onOpenSettings();
          break;
        case 'toggle-sidebar':
          onToggleSidebar();
          break;
        case 'toggle-agent':
          onToggleTutor();
          break;
        case 'command-palette':
          onOpenPalette('jump');
          break;
        case 'formula-sheet':
          onOpenPalette('formulas');
          break;
        case 'open-roadmap':
          navigate({ view: 'roadmap' });
          break;
        case 'open-labs': {
          const cur = routeRef.current;
          navigate({
            view: 'labs',
            labId: cur.view === 'labs' ? cur.labId : 'arithmetic-studio',
          });
          break;
        }
        case 'open-journal':
          navigate({ view: 'journal' });
          break;
        case 'export-backup':
          void (async () => {
            const content = await exportFullBackupJson();
            const defaultName = `lumina-math-backup-${new Date().toISOString().slice(0, 10)}.json`;
            if (window.luminaDesktop?.saveFile) {
              await window.luminaDesktop.saveFile({
                title: 'Export Lumina Math Backup',
                defaultPath: defaultName,
                filters: [{ name: 'JSON Backup', extensions: ['json'] }],
                content,
              });
            } else {
              const blob = new Blob([content], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = defaultName;
              a.click();
              URL.revokeObjectURL(url);
            }
          })();
          break;
        case 'import-backup':
          if (window.luminaDesktop?.openFile) {
            void window.luminaDesktop
              .openFile({
                title: 'Import Lumina Math Backup',
                filters: [{ name: 'JSON Backup', extensions: ['json'] }],
              })
              .then((res) => {
                if (!res.canceled && res.content) {
                  importJson(res.content);
                }
              })
              .catch(() => {});
          } else {
            onOpenSettings();
          }
          break;
        case 'print-pdf':
          if (window.luminaDesktop?.printToPdf) {
            void window.luminaDesktop
              .printToPdf({
                defaultPath: `lumina-math-${new Date().toISOString().slice(0, 10)}.pdf`,
              })
              .catch(() => {});
          } else {
            window.print();
          }
          break;
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, [
    exportFullBackupJson,
    importJson,
    navigate,
    onOpenPalette,
    onOpenSettings,
    onToggleSidebar,
    onToggleTutor,
    routeRef,
  ]);
}
