import { contextBridge, ipcRenderer } from 'electron';
import type {
  LuminaDesktopApi,
  LuminaDesktopBridge,
  LuminaDesktopDbApi,
  MenuAction,
  TutorPopoutAction,
  TutorStreamEvent,
} from '../shared/ipcTypes';

export type { LuminaDesktopApi, LuminaDesktopBridge, LuminaDesktopDbApi };

const bridge: LuminaDesktopApi = {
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
  onMenuAction: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, action: MenuAction) => {
      listener(action);
    };
    ipcRenderer.on('lumina:menu-action', wrapped);
    return () => {
      ipcRenderer.removeListener('lumina:menu-action', wrapped);
    };
  },
  setThemeSource: (source) => ipcRenderer.invoke('theme:setSource', source),
  readStateKey: (key) => ipcRenderer.invoke('state:readKey', key),
  writeStateKey: (key, value) => ipcRenderer.invoke('state:writeKey', key, value),
  saveFile: (options) => ipcRenderer.invoke('desktop:saveFile', options),
  openFile: (options) => ipcRenderer.invoke('desktop:openFile', options),
  revealDb: () => ipcRenderer.invoke('desktop:revealDb'),
  printToPdf: (options) => ipcRenderer.invoke('desktop:printToPdf', options),
  getSystemIdleTime: () => ipcRenderer.invoke('desktop:getSystemIdleTime'),
  openTutorPopout: () => ipcRenderer.invoke('tutor:openPopout'),
  closeTutorPopout: () => ipcRenderer.invoke('tutor:closePopout'),
  isTutorPopoutOpen: () => ipcRenderer.invoke('tutor:isPopoutOpen'),
  onTutorPopoutState: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, open: boolean) => listener(open);
    ipcRenderer.on('tutor:popout-state', wrapped);
    return () => ipcRenderer.removeListener('tutor:popout-state', wrapped);
  },
  syncTutorState: (payload) => ipcRenderer.invoke('tutor:syncState', payload),
  onTutorStateSync: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, payload: unknown) => listener(payload);
    ipcRenderer.on('tutor:state-sync', wrapped);
    return () => ipcRenderer.removeListener('tutor:state-sync', wrapped);
  },
  requestTutorStateSync: () => ipcRenderer.invoke('tutor:requestStateSync'),
  onTutorStateRequest: (listener) => {
    const wrapped = () => listener();
    ipcRenderer.on('tutor:state-request', wrapped);
    return () => ipcRenderer.removeListener('tutor:state-request', wrapped);
  },
  dispatchTutorAction: (action) => ipcRenderer.invoke('tutor:dispatchAction', action),
  onTutorActionDispatch: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, action: TutorPopoutAction) =>
      listener(action);
    ipcRenderer.on('tutor:action-dispatch', wrapped);
    return () => ipcRenderer.removeListener('tutor:action-dispatch', wrapped);
  },
  db: {
    loadProgress: () => ipcRenderer.invoke('db:loadProgress'),
    saveProgress: (snap, replaceAll) => ipcRenderer.invoke('db:saveProgress', snap, replaceAll),
    deleteMistake: (mistakeId) => ipcRenderer.invoke('db:deleteMistake', mistakeId),
    resetProgress: () => ipcRenderer.invoke('db:resetProgress'),
    recordAttempt: (attempt, dateKey) => ipcRenderer.invoke('db:recordAttempt', attempt, dateKey),
    recordStudyMinute: (dateKey) => ipcRenderer.invoke('db:recordStudyMinute', dateKey),
    listStudyDays: (limit) => ipcRenderer.invoke('db:listStudyDays', limit),
    listAttempts: (skillId, limit) => ipcRenderer.invoke('db:listAttempts', skillId, limit),
    listThreads: (limit) => ipcRenderer.invoke('db:listThreads', limit),
    upsertThread: (thread) => ipcRenderer.invoke('db:upsertThread', thread),
    deleteThread: (threadId) => ipcRenderer.invoke('db:deleteThread', threadId),
    getMessages: (threadId) => ipcRenderer.invoke('db:getMessages', threadId),
    upsertMessage: (msg) => ipcRenderer.invoke('db:upsertMessage', msg),
    saveThreadMessages: (thread, messages) =>
      ipcRenderer.invoke('db:saveThreadMessages', thread, messages),
    listWhiteboards: (limit) => ipcRenderer.invoke('db:listWhiteboards', limit),
    saveWhiteboard: (wb) => ipcRenderer.invoke('db:saveWhiteboard', wb),
    deleteWhiteboard: (id) => ipcRenderer.invoke('db:deleteWhiteboard', id),
    exportFullBackup: () => ipcRenderer.invoke('db:exportFullBackup'),
    importFullBackup: (backup) => ipcRenderer.invoke('db:importFullBackup', backup),
    stats: () => ipcRenderer.invoke('db:stats'),
  },
};

contextBridge.exposeInMainWorld('luminaDesktop', bridge);
