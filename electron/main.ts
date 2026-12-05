import { app, BrowserWindow, ipcMain, nativeImage, protocol, net } from 'electron';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  LuminaDatabase,
  type DbPracticeAttempt,
  type DbProgressSnapshot,
  type DbSavedWhiteboard,
  type DbTutorMessage,
  type DbTutorThread,
} from './db';
import {
  cancelTutorRequest,
  detectSouls,
  runTutorWithSoul,
  type TutorAskPayload,
} from './souls';

const DEV_SERVER_URL = process.env.LUMINA_DEV_SERVER_URL;
const DIST_DIR = join(__dirname, '..', 'dist');
const ICON_PATH = join(__dirname, '..', 'build', 'icon.png');
const APP_SCHEME = 'lumina';

app.setName('Lumina Math');

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;
let luminaDb: LuminaDatabase | null = null;

function getDb(): LuminaDatabase {
  if (!luminaDb) {
    const dbPath = join(app.getPath('userData'), 'lumina.db');
    luminaDb = new LuminaDatabase(dbPath);
    luminaDb.migrateFromLegacyJson();
  }
  return luminaDb;
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Lumina Math',
    icon: existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: '#121214',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 16, y: 18 } : undefined,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (DEV_SERVER_URL) {
    mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    mainWindow.loadURL(`${APP_SCHEME}://app/`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerStaticProtocol(): void {
  protocol.handle(APP_SCHEME, (request) => {
    const url = new URL(request.url);
    const reqPath = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const candidate = reqPath ? join(DIST_DIR, reqPath) : join(DIST_DIR, 'index.html');

    // SPA fallback: serve index.html for client-side routes like /lesson/tf-grids/practice
    const filePath =
      reqPath && existsSync(candidate) && reqPath.includes('.')
        ? candidate
        : join(DIST_DIR, 'index.html');

    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('tutor:detectSouls', () => {
    return detectSouls();
  });

  ipcMain.handle('tutor:ask', (event, payload: TutorAskPayload) => {
    runTutorWithSoul(payload, (streamEvent) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('tutor:event', streamEvent);
      }
    });
  });

  ipcMain.handle('tutor:cancel', (_event, requestId: string) => {
    return cancelTutorRequest(requestId);
  });

  // KV settings backed by SQLite kv_settings table
  ipcMain.handle('state:readKey', (_event, key: string) => {
    return getDb().getKv(key);
  });

  ipcMain.handle('state:writeKey', (_event, key: string, value: string) => {
    getDb().setKv(key, value);
  });

  // Relational SQLite IPC handlers
  ipcMain.handle('db:loadProgress', () => getDb().loadProgress());
  ipcMain.handle('db:saveProgress', (_event, snap: DbProgressSnapshot) => {
    getDb().saveFullProgress(snap);
  });
  ipcMain.handle(
    'db:recordAttempt',
    (_event, attempt: DbPracticeAttempt, dateKey: string) => {
      getDb().recordAttempt(attempt, dateKey);
    }
  );
  ipcMain.handle('db:recordStudyMinute', (_event, dateKey: string) => {
    getDb().recordStudyMinute(dateKey);
  });
  ipcMain.handle('db:listAttempts', (_event, skillId?: string, limit?: number) => {
    return getDb().listRecentAttempts(skillId, limit);
  });
  ipcMain.handle('db:listThreads', (_event, limit?: number) => {
    return getDb().listTutorThreads(limit);
  });
  ipcMain.handle('db:upsertThread', (_event, thread: DbTutorThread) => {
    getDb().upsertTutorThread(thread);
  });
  ipcMain.handle('db:deleteThread', (_event, threadId: string) => {
    getDb().deleteTutorThread(threadId);
  });
  ipcMain.handle('db:getMessages', (_event, threadId: string) => {
    return getDb().getTutorMessages(threadId);
  });
  ipcMain.handle('db:upsertMessage', (_event, msg: DbTutorMessage) => {
    getDb().upsertTutorMessage(msg);
  });
  ipcMain.handle('db:listWhiteboards', (_event, limit?: number) => {
    return getDb().listWhiteboards(limit);
  });
  ipcMain.handle('db:saveWhiteboard', (_event, wb: DbSavedWhiteboard) => {
    getDb().saveWhiteboard(wb);
  });
  ipcMain.handle('db:deleteWhiteboard', (_event, id: string) => {
    getDb().deleteWhiteboard(id);
  });
  ipcMain.handle('db:stats', () => getDb().getStats());
}

app.whenReady().then(() => {
  // Initialize SQLite & auto-migrate legacy JSON on startup
  getDb();

  if (process.platform === 'darwin' && app.dock && existsSync(ICON_PATH)) {
    const dockImg = nativeImage.createFromPath(ICON_PATH);
    if (!dockImg.isEmpty()) {
      app.dock.setIcon(dockImg);
    }
  }
  if (!DEV_SERVER_URL) {
    registerStaticProtocol();
  }
  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  if (luminaDb) {
    luminaDb.close();
    luminaDb = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
