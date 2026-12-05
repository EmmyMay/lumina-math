import { contextBridge, ipcRenderer } from 'electron';
import type {
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
} from './db';
import type { SoulInfo, TutorAskPayload, TutorStreamEvent } from './souls';

export interface LuminaDesktopDbApi {
  loadProgress: () => Promise<DbProgressSnapshot | null>;
  saveProgress: (snap: DbProgressSnapshot) => Promise<void>;
  deleteMistake: (mistakeId: string) => Promise<void>;
  resetProgress: () => Promise<void>;
  recordAttempt: (attempt: DbPracticeAttempt, dateKey: string) => Promise<void>;
  recordStudyMinute: (dateKey: string) => Promise<void>;
  listStudyDays: (limit?: number) => Promise<DbStudyDay[]>;
  listAttempts: (skillId?: string, limit?: number) => Promise<DbPracticeAttempt[]>;
  listThreads: (limit?: number) => Promise<DbTutorThread[]>;
  upsertThread: (thread: DbTutorThread) => Promise<void>;
  deleteThread: (threadId: string) => Promise<void>;
  getMessages: (threadId: string) => Promise<DbTutorMessage[]>;
  upsertMessage: (msg: DbTutorMessage) => Promise<void>;
  listWhiteboards: (limit?: number) => Promise<DbSavedWhiteboard[]>;
  saveWhiteboard: (wb: DbSavedWhiteboard) => Promise<void>;
  deleteWhiteboard: (id: string) => Promise<void>;
  stats: () => Promise<DbStatsSummary>;
}

export interface LuminaDesktopBridge {
  isElectron: true;
  platform: NodeJS.Platform;
  detectSouls: () => Promise<SoulInfo[]>;
  askTutor: (payload: TutorAskPayload) => Promise<void>;
  cancelTutor: (requestId: string) => Promise<boolean>;
  onTutorEvent: (listener: (event: TutorStreamEvent) => void) => () => void;
  readStateKey: (key: string) => Promise<string | null>;
  writeStateKey: (key: string, value: string) => Promise<void>;
  db: LuminaDesktopDbApi;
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
  db: {
    loadProgress: () => ipcRenderer.invoke('db:loadProgress'),
    saveProgress: (snap) => ipcRenderer.invoke('db:saveProgress', snap),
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
    listWhiteboards: (limit) => ipcRenderer.invoke('db:listWhiteboards', limit),
    saveWhiteboard: (wb) => ipcRenderer.invoke('db:saveWhiteboard', wb),
    deleteWhiteboard: (id) => ipcRenderer.invoke('db:deleteWhiteboard', id),
    stats: () => ipcRenderer.invoke('db:stats'),
  },
};

contextBridge.exposeInMainWorld('luminaDesktop', bridge);
