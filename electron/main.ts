import { app, BrowserWindow, ipcMain, nativeImage, protocol, net } from 'electron';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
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

function getStateFilePath(): string {
  return join(app.getPath('userData'), 'lumina-state.json');
}

function readStateMap(): Record<string, string> {
  const filePath = getStateFilePath();
  if (!existsSync(filePath)) return {};
  try {
    const raw = readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeStateMap(map: Record<string, string>): void {
  const filePath = getStateFilePath();
  mkdirSync(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(map, null, 2), 'utf8');
  renameSync(tmpPath, filePath);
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

  ipcMain.handle('state:readKey', (_event, key: string) => {
    const map = readStateMap();
    return typeof map[key] === 'string' ? map[key] : null;
  });

  ipcMain.handle('state:writeKey', (_event, key: string, value: string) => {
    const map = readStateMap();
    map[key] = value;
    writeStateMap(map);
  });
}

app.whenReady().then(() => {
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

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
