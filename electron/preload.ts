import { contextBridge, ipcRenderer } from 'electron';
import type { SoulInfo, TutorAskPayload, TutorStreamEvent } from './souls';

export interface LuminaDesktopBridge {
  isElectron: true;
  platform: NodeJS.Platform;
  detectSouls: () => Promise<SoulInfo[]>;
  askTutor: (payload: TutorAskPayload) => Promise<void>;
  cancelTutor: (requestId: string) => Promise<boolean>;
  onTutorEvent: (listener: (event: TutorStreamEvent) => void) => () => void;
}

const bridge: LuminaDesktopBridge = {
  isElectron: true,
  platform: process.platform,
  detectSouls: () => ipcRenderer.invoke('tutor:detectSouls'),
  askTutor: (payload) => ipcRenderer.invoke('tutor:ask', payload),
  cancelTutor: (requestId) => ipcRenderer.invoke('tutor:cancel', requestId),
  onTutorEvent: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, data: TutorStreamEvent) => {
      listener(data);
    };
    ipcRenderer.on('tutor:event', wrapped);
    return () => {
      ipcRenderer.removeListener('tutor:event', wrapped);
    };
  },
};

contextBridge.exposeInMainWorld('luminaDesktop', bridge);
