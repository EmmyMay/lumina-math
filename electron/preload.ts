import { contextBridge, ipcRenderer } from 'electron';
import type { SoulInfo, TutorAskPayload, TutorStreamEvent } from './souls';

export interface LuminaDesktopBridge {
  isElectron: true;
  platform: NodeJS.Platform;
  detectSouls: () => Promise<SoulInfo[]>;
  askTutor: (payload: TutorAskPayload) => Promise<void>;
  cancelTutor: (requestId: string) => Promise<boolean>;
  onTutorEvent: (listener: (event: TutorStreamEvent) => void) => () => void;
  readStateKey: (key: string) => Promise<string | null>;
  writeStateKey: (key: string, value: string) => Promise<void>;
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
  readStateKey: (key) => ipcRenderer.invoke('state:readKey', key),
  writeStateKey: (key, value) => ipcRenderer.invoke('state:writeKey', key, value),
};

contextBridge.exposeInMainWorld('luminaDesktop', bridge);
