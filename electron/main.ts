import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  nativeTheme,
  net,
  powerMonitor,
  protocol,
  screen,
  session,
  shell,
  type MenuItemConstructorOptions,
} from 'electron';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  DbFullBackup,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbTutorMessage,
  DbTutorThread,
  DesktopOpenFileOptions,
  DesktopPrintPdfOptions,
  DesktopSaveFileOptions,
  MenuAction,
  SoulId,
  ThemeSource,
  TutorAskPayload,
  WindowBounds,
} from '../shared/ipcTypes';
import { LuminaDatabase, RESERVED_INTERNAL_KV_KEYS } from './db';
import {
  cancelAllTutorRequests,
  cancelTutorRequest,
  cleanupOrphanedAttachmentDirs,
  detectSouls,
  runTutorWithSoul,
} from './souls';

const DEV_SERVER_URL = process.env.LUMINA_DEV_SERVER_URL;
const IS_DEV = Boolean(DEV_SERVER_URL) || !app.isPackaged;
const DIST_DIR = join(__dirname, '..', 'dist');
const ICON_PATH = join(__dirname, '..', 'build', 'icon.png');
const APP_SCHEME = 'lumina';
const WINDOW_BOUNDS_KEY = 'window_bounds';
const TUTOR_POPOUT_BOUNDS_KEY = 'tutor_popout_bounds';
const THEME_SOURCE_KEY = 'theme_source';
const LEGACY_THEME_KEY = 'lumina-color-scheme';
const MAX_FILE_IO_BYTES = 25 * 1024 * 1024;
const VALID_SOULS = new Set<SoulId>(['antigravity', 'claude', 'codex']);
const VALID_THEME_SOURCES = new Set<ThemeSource>(['system', 'light', 'dark']);

const PROD_CSP = [
  "default-src 'self' lumina:",
  "script-src 'self' lumina:",
  "style-src 'self' lumina: 'unsafe-inline'",
  "img-src 'self' lumina: data: blob:",
  "font-src 'self' lumina: data:",
  "connect-src 'self' lumina:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

app.setName('Lumina Math');

process.on('uncaughtException', (err) => {
  console.error('[Lumina] Uncaught exception in main process:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Lumina] Unhandled promise rejection in main process:', reason);
});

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

// Enforce single desktop instance
const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;
let tutorPopoutWindow: BrowserWindow | null = null;
let luminaDb: LuminaDatabase | null = null;
let lastRenderCrashAt = 0;

function getDb(): LuminaDatabase {
  if (!luminaDb) {
    const dbPath = join(app.getPath('userData'), 'lumina.db');
    luminaDb = new LuminaDatabase(dbPath);
    luminaDb.migrateFromLegacyJson();
  }
  return luminaDb;
}

function clampLimit(raw: unknown, defaultVal: number, max = 500): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return defaultVal;
  return Math.max(1, Math.min(max, Math.floor(num)));
}

function getAllowedOrigin(): string {
  if (DEV_SERVER_URL) {
    try {
      return new URL(DEV_SERVER_URL).origin;
    } catch {
      return `${APP_SCHEME}://app`;
    }
  }
  return `${APP_SCHEME}://app`;
}

function resolveInitialThemeSource(): ThemeSource {
  try {
    const db = getDb();
    const raw = db.getKv(THEME_SOURCE_KEY) ?? db.getKv(LEGACY_THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed === 'light' || parsed === 'dark' || parsed === 'system') {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failures
  }
  return 'system';
}

function resolveWindowBackgroundColor(source: ThemeSource): string {
  if (source === 'light') return '#ffffff';
  if (source === 'dark') return '#000000';
  return nativeTheme.shouldUseDarkColors ? '#000000' : '#ffffff';
}

function loadSavedWindowBounds(): WindowBounds {
  const fallback: WindowBounds = { width: 1420, height: 900 };
  try {
    const raw = getDb().getKv(WINDOW_BOUNDS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WindowBounds>;
    const rawW = Number(parsed.width);
    const rawH = Number(parsed.height);
    if (!Number.isFinite(rawW) || !Number.isFinite(rawH)) return fallback;

    let width = Math.max(960, Math.round(rawW));
    let height = Math.max(640, Math.round(rawH));
    const hasCoords =
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y);

    const targetRect = {
      x: hasCoords ? Math.round(parsed.x as number) : 0,
      y: hasCoords ? Math.round(parsed.y as number) : 0,
      width,
      height,
    };

    const display = hasCoords
      ? screen.getDisplayMatching(targetRect)
      : screen.getPrimaryDisplay();
    const workArea = display.workArea;

    width = Math.min(width, workArea.width);
    height = Math.min(height, workArea.height);

    if (!hasCoords) {
      return {
        width,
        height,
        isMaximized: Boolean(parsed.isMaximized),
      };
    }

    const maxX = workArea.x + Math.max(0, workArea.width - width);
    const maxY = workArea.y + Math.max(0, workArea.height - height);
    const x = Math.max(workArea.x, Math.min(targetRect.x, maxX));
    const y = Math.max(workArea.y, Math.min(targetRect.y, maxY));

    return {
      x,
      y,
      width,
      height,
      isMaximized: Boolean(parsed.isMaximized),
    };
  } catch {
    return fallback;
  }
}

function saveWindowBounds(win: BrowserWindow): void {
  if (win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const rect = isMaximized ? win.getNormalBounds() : win.getBounds();
    const payload: WindowBounds = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      isMaximized,
    };
    getDb().setKv(WINDOW_BOUNDS_KEY, JSON.stringify(payload));
  } catch {
    // ignore persistence errors during teardown
  }
}

function sendMenuAction(action: MenuAction): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('lumina:menu-action', action);
}

function installApplicationMenu(): void {
  const isMac = process.platform === 'darwin';

  const viewSubmenu: MenuItemConstructorOptions[] = [
    {
      label: 'Toggle Sidebar',
      accelerator: 'CmdOrCtrl+\\',
      click: () => sendMenuAction('toggle-sidebar'),
    },
    {
      label: 'Toggle AI Tutor',
      accelerator: 'CmdOrCtrl+K',
      click: () => sendMenuAction('toggle-agent'),
    },
    {
      label: 'Command Palette...',
      accelerator: 'CmdOrCtrl+P',
      click: () => sendMenuAction('command-palette'),
    },
    {
      label: 'Formula Reference',
      accelerator: 'CmdOrCtrl+Shift+F',
      click: () => sendMenuAction('formula-sheet'),
    },
    { type: 'separator' },
    { role: 'resetZoom' },
    { role: 'zoomIn' },
    { role: 'zoomOut' },
    { type: 'separator' },
    { role: 'togglefullscreen' },
  ];

  if (IS_DEV) {
    viewSubmenu.push(
      { type: 'separator' },
      { role: 'reload' },
      { role: 'forceReload' },
      { role: 'toggleDevTools' }
    );
  }

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              {
                label: 'Settings...',
                accelerator: 'Cmd+,',
                click: () => sendMenuAction('open-settings'),
              },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Export Backup...',
          click: () => sendMenuAction('export-backup'),
        },
        {
          label: 'Import Backup...',
          click: () => sendMenuAction('import-backup'),
        },
        { type: 'separator' },
        {
          label: 'Export Page as PDF...',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => sendMenuAction('print-pdf'),
        },
        {
          label: isMac ? 'Reveal Database in Finder' : 'Reveal Database Folder',
          click: () => {
            const dbPath = getDb().dbPath;
            if (existsSync(dbPath)) {
              shell.showItemInFolder(dbPath);
            } else {
              void shell.openPath(dirname(dbPath));
            }
          },
        },
        { type: 'separator' },
        ...(!isMac
          ? [
              {
                label: 'Settings...',
                accelerator: 'Ctrl+,',
                click: () => sendMenuAction('open-settings'),
              },
              { type: 'separator' as const },
            ]
          : []),
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [{ role: 'pasteAndMatchStyle' as const }, { role: 'delete' as const }]
          : [{ role: 'delete' as const }]),
        { type: 'separator' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: viewSubmenu,
    },
    {
      label: 'Window',
      submenu: isMac
        ? [{ role: 'minimize' }, { role: 'zoom' }, { type: 'separator' }, { role: 'front' }]
        : [{ role: 'minimize' }, { role: 'close' }],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Learning Roadmap',
          click: () => sendMenuAction('open-roadmap'),
        },
        {
          label: '3D & Shader Labs',
          click: () => sendMenuAction('open-labs'),
        },
        {
          label: 'Study Journal',
          click: () => sendMenuAction('open-journal'),
        },
        { type: 'separator' },
        {
          label: 'Command Palette & Shortcuts',
          click: () => sendMenuAction('command-palette'),
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function attachContextMenu(win: BrowserWindow): void {
  win.webContents.on('context-menu', (_event, params) => {
    const items: MenuItemConstructorOptions[] = [];

    if (params.misspelledWord && params.dictionarySuggestions.length > 0) {
      for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
        items.push({
          label: suggestion,
          click: () => win.webContents.replaceMisspelling(suggestion),
        });
      }
      items.push({ type: 'separator' });
    }

    if (params.isEditable) {
      items.push(
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' },
        { role: 'selectAll', enabled: params.editFlags.canSelectAll }
      );
    } else if (params.selectionText.trim().length > 0) {
      items.push(
        { role: 'copy' },
        { role: 'selectAll' }
      );
    }

    if (IS_DEV) {
      if (items.length > 0) items.push({ type: 'separator' });
      items.push({
        label: 'Inspect Element',
        click: () => win.webContents.inspectElement(params.x, params.y),
      });
    }

    if (items.length > 0) {
      Menu.buildFromTemplate(items).popup({ window: win });
    }
  });
}

function configureSessionSecurity(): void {
  const defaultSession = session.defaultSession;

  // Deny unnecessary browser permissions (allow only clipboard-sanitized-write for Copy buttons)
  defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'clipboard-sanitized-write');
  });

  if (!DEV_SERVER_URL) {
    defaultSession.webRequest.onHeadersReceived((details, callback) => {
      if (!details.url.startsWith(`${APP_SCHEME}://`)) {
        callback({ responseHeaders: details.responseHeaders });
        return;
      }
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [PROD_CSP],
        },
      });
    });
  }
}

function createMainWindow(): void {
  const themeSource = resolveInitialThemeSource();
  nativeTheme.themeSource = themeSource;
  const bgColor = resolveWindowBackgroundColor(themeSource);
  const bounds = loadSavedWindowBounds();

  mainWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Lumina Math',
    icon: process.platform !== 'darwin' && existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: bgColor,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 16, y: 18 } : undefined,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const allowedOrigin = getAllowedOrigin();

  // Prevent arbitrary external navigations or popups from hijacking the desktop window
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.origin !== allowedOrigin) {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });

  // Cancel active AI subprocesses if top-level navigation reloads/leaves page
  mainWindow.webContents.on('did-start-navigation', (_event, _url, _isInPlace, isMainFrame) => {
    if (isMainFrame) {
      cancelAllTutorRequests();
    }
  });

  // Recover gracefully if the renderer process crashes
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[Lumina] Renderer process gone:', details.reason, details.exitCode);
    cancelAllTutorRequests();
    if (details.reason === 'clean-exit') return;
    const now = Date.now();
    if (now - lastRenderCrashAt < 5000) {
      console.error('[Lumina] Repeated renderer crash detected; skipping auto-reload.');
      return;
    }
    lastRenderCrashAt = now;
    if (mainWindow && !mainWindow.isDestroyed()) {
      const url = DEV_SERVER_URL || `${APP_SCHEME}://app/`;
      void mainWindow.loadURL(url);
    }
  });

  attachContextMenu(mainWindow);

  // Persist window geometry with debounce on move/resize and immediately on close
  let boundsTimer: NodeJS.Timeout | null = null;
  const scheduleBoundsSave = () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      boundsTimer = null;
      if (mainWindow) saveWindowBounds(mainWindow);
    }, 300);
  };

  mainWindow.on('resize', scheduleBoundsSave);
  mainWindow.on('move', scheduleBoundsSave);
  mainWindow.on('maximize', scheduleBoundsSave);
  mainWindow.on('unmaximize', scheduleBoundsSave);
  mainWindow.on('close', () => {
    if (boundsTimer) {
      clearTimeout(boundsTimer);
      boundsTimer = null;
    }
    if (mainWindow) saveWindowBounds(mainWindow);
  });

  mainWindow.once('ready-to-show', () => {
    if (bounds.isMaximized) {
      mainWindow?.maximize();
    }
    mainWindow?.show();
  });

  if (DEV_SERVER_URL) {
    void mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    void mainWindow.loadURL(`${APP_SCHEME}://app/`);
  }

  mainWindow.on('closed', () => {
    if (tutorPopoutWindow && !tutorPopoutWindow.isDestroyed()) {
      tutorPopoutWindow.close();
    }
    cancelAllTutorRequests();
    mainWindow = null;
  });
}

function loadTutorPopoutBounds(): WindowBounds {
  const defaultW = 520;
  const defaultH = 820;
  let fallbackX: number | undefined;
  let fallbackY: number | undefined;
  if (mainWindow && !mainWindow.isDestroyed()) {
    const mb = mainWindow.getBounds();
    const display = screen.getDisplayMatching(mb);
    fallbackX = Math.min(mb.x + mb.width + 12, display.workArea.x + display.workArea.width - defaultW);
    fallbackY = mb.y;
  }
  const fallback: WindowBounds = {
    x: fallbackX,
    y: fallbackY,
    width: defaultW,
    height: defaultH,
    isMaximized: false,
  };
  try {
    const raw = getDb().getKv(TUTOR_POPOUT_BOUNDS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WindowBounds>;
    const width =
      typeof parsed.width === 'number' && parsed.width >= 380 ? Math.round(parsed.width) : defaultW;
    const height =
      typeof parsed.height === 'number' && parsed.height >= 480 ? Math.round(parsed.height) : defaultH;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      const display = screen.getDisplayMatching({ x: parsed.x, y: parsed.y, width, height });
      const wa = display.workArea;
      return {
        x: Math.max(wa.x, Math.min(Math.round(parsed.x), wa.x + Math.max(0, wa.width - width))),
        y: Math.max(wa.y, Math.min(Math.round(parsed.y), wa.y + Math.max(0, wa.height - height))),
        width: Math.min(width, wa.width),
        height: Math.min(height, wa.height),
        isMaximized: false,
      };
    }
    return { ...fallback, width, height };
  } catch {
    return fallback;
  }
}

function saveTutorPopoutBounds(win: BrowserWindow): void {
  if (win.isDestroyed()) return;
  try {
    const rect = win.getBounds();
    getDb().setKv(
      TUTOR_POPOUT_BOUNDS_KEY,
      JSON.stringify({ x: rect.x, y: rect.y, width: rect.width, height: rect.height, isMaximized: false })
    );
  } catch {
    // ignore teardown errors
  }
}

function openTutorPopoutWindow(): boolean {
  if (tutorPopoutWindow && !tutorPopoutWindow.isDestroyed()) {
    if (tutorPopoutWindow.isMinimized()) tutorPopoutWindow.restore();
    tutorPopoutWindow.focus();
    return true;
  }

  const bounds = loadTutorPopoutBounds();
  const bg = resolveWindowBackgroundColor(resolveInitialThemeSource());
  const popout = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 380,
    minHeight: 480,
    show: false,
    title: 'Lumina Agent',
    backgroundColor: bg,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 14, y: 16 } : undefined,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  tutorPopoutWindow = popout;

  const allowedOrigin = getAllowedOrigin();
  popout.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  popout.webContents.on('will-navigate', (event, targetUrl) => {
    try {
      if (new URL(targetUrl).origin !== allowedOrigin) {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });
  popout.webContents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) cancelAllTutorRequests();
  });

  attachContextMenu(popout);

  let saveTimer: NodeJS.Timeout | null = null;
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      if (tutorPopoutWindow) saveTutorPopoutBounds(tutorPopoutWindow);
    }, 300);
  };
  popout.on('resize', scheduleSave);
  popout.on('move', scheduleSave);
  popout.on('close', () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTutorPopoutBounds(popout);
  });
  popout.on('closed', () => {
    tutorPopoutWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tutor:popout-state', false);
    }
  });

  popout.once('ready-to-show', () => {
    popout.show();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tutor:popout-state', true);
    }
  });

  const base = DEV_SERVER_URL ? DEV_SERVER_URL.replace(/\/$/, '') : `${APP_SCHEME}://app`;
  void popout.loadURL(`${base}/?popout=tutor`);
  return true;
}

const STATIC_ASSET_EXTS = new Set([
  '.js',
  '.css',
  '.png',
  '.jpg',
  '.jpeg',
  '.svg',
  '.woff',
  '.woff2',
  '.ttf',
  '.ico',
  '.json',
  '.webmanifest',
  '.map',
]);

async function fetchWithCsp(fileUrl: string): Promise<Response> {
  const upstream = await net.fetch(fileUrl);
  const headers = new Headers(upstream.headers);
  headers.set('Content-Security-Policy', PROD_CSP);
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}

function registerStaticProtocol(): void {
  const distRoot = resolve(DIST_DIR);
  const indexFile = join(distRoot, 'index.html');

  protocol.handle(APP_SCHEME, (request) => {
    let reqPath = '';
    try {
      const url = new URL(request.url);
      reqPath = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const candidate = reqPath ? resolve(distRoot, reqPath) : indexFile;
    // Block path traversal attempts (e.g. %2e%2e%2f)
    if (candidate !== distRoot && !candidate.startsWith(distRoot + sep)) {
      return new Response('Forbidden', { status: 403 });
    }

    try {
      if (reqPath && existsSync(candidate) && statSync(candidate).isFile()) {
        return fetchWithCsp(pathToFileURL(candidate).toString());
      }
    } catch {
      // fall through
    }

    // Missing static asset should return 404 rather than index.html
    const ext = extname(reqPath).toLowerCase();
    if (reqPath.startsWith('assets/') || STATIC_ASSET_EXTS.has(ext)) {
      return new Response('Not Found', { status: 404 });
    }

    return fetchWithCsp(pathToFileURL(indexFile).toString());
  });
}

function validateTutorAskPayload(raw: unknown): TutorAskPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid tutor request payload');
  }
  const p = raw as Partial<TutorAskPayload>;
  if (typeof p.requestId !== 'string' || !p.requestId.trim() || p.requestId.length > 128) {
    throw new Error('Invalid tutor requestId');
  }
  if (typeof p.soul !== 'string' || !VALID_SOULS.has(p.soul as SoulId)) {
    throw new Error('Unsupported AI soul');
  }
  if (typeof p.systemPrompt !== 'string' || typeof p.screenContext !== 'string') {
    throw new Error('Invalid tutor prompt context');
  }
  if (!Array.isArray(p.messages) || p.messages.length === 0) {
    throw new Error('Tutor request must include at least one message');
  }
  const messages = p.messages.map((m) => {
    if (
      !m ||
      typeof m !== 'object' ||
      (m.role !== 'user' && m.role !== 'assistant') ||
      typeof m.content !== 'string'
    ) {
      throw new Error('Malformed tutor message entry');
    }
    return { role: m.role, content: m.content };
  });

  const attachments = Array.isArray(p.attachments) ? p.attachments.slice(0, 5) : undefined;
  return {
    requestId: p.requestId,
    soul: p.soul as SoulId,
    systemPrompt: p.systemPrompt,
    screenContext: p.screenContext,
    messages,
    attachments,
  };
}

function registerIpcHandlers(): void {
  ipcMain.handle('tutor:detectSouls', () => {
    return detectSouls();
  });

  ipcMain.handle('tutor:ask', (event, rawPayload: unknown) => {
    const payload = validateTutorAskPayload(rawPayload);
    runTutorWithSoul(payload, (streamEvent) => {
      if (event.sender.isDestroyed()) {
        cancelTutorRequest(payload.requestId);
        return;
      }
      event.sender.send('tutor:event', streamEvent);
    });
  });

  ipcMain.handle('tutor:cancel', (_event, requestId: unknown) => {
    if (typeof requestId !== 'string' || !requestId) return false;
    return cancelTutorRequest(requestId);
  });

  // Theme sync with nativeTheme so window chrome & startup backgroundColor match
  ipcMain.handle('theme:setSource', (_event, source: unknown) => {
    if (typeof source !== 'string' || !VALID_THEME_SOURCES.has(source as ThemeSource)) {
      throw new Error('Invalid theme source');
    }
    const validSource = source as ThemeSource;
    nativeTheme.themeSource = validSource;
    getDb().setKv(THEME_SOURCE_KEY, validSource);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setBackgroundColor(resolveWindowBackgroundColor(validSource));
    }
  });

  // KV settings backed by SQLite kv_settings table (with internal key guard)
  ipcMain.handle('state:readKey', (_event, key: unknown) => {
    if (typeof key !== 'string' || !key || key.length > 128) {
      throw new Error('Invalid state key');
    }
    return getDb().getKv(key);
  });

  ipcMain.handle('state:writeKey', (_event, key: unknown, value: unknown) => {
    if (
      typeof key !== 'string' ||
      !key ||
      key.length > 128 ||
      RESERVED_INTERNAL_KV_KEYS.has(key)
    ) {
      throw new Error(`Forbidden or invalid state key: ${String(key)}`);
    }
    if (typeof value !== 'string' || value.length > 5_000_000) {
      throw new Error('Invalid state value');
    }
    getDb().setKv(key, value);
  });

  // Native desktop utility IPCs
  ipcMain.handle('desktop:saveFile', async (_event, options: DesktopSaveFileOptions) => {
    if (!options || typeof options.content !== 'string') {
      throw new Error('Invalid saveFile options');
    }
    if (Buffer.byteLength(options.content, 'utf8') > MAX_FILE_IO_BYTES) {
      throw new Error('File content exceeds size limit');
    }
    const dialogOpts: Electron.SaveDialogOptions = {
      title: options.title,
      defaultPath: options.defaultPath,
      filters: options.filters,
    };
    const result = mainWindow
      ? await dialog.showSaveDialog(mainWindow, dialogOpts)
      : await dialog.showSaveDialog(dialogOpts);
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    if (options.encoding === 'base64') {
      writeFileSync(result.filePath, Buffer.from(options.content, 'base64'));
    } else {
      writeFileSync(result.filePath, options.content, 'utf8');
    }
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('desktop:openFile', async (_event, options?: DesktopOpenFileOptions) => {
    const dialogOpts: Electron.OpenDialogOptions = {
      title: options?.title,
      filters: options?.filters,
      properties: ['openFile'],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, dialogOpts)
      : await dialog.showOpenDialog(dialogOpts);
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    const st = statSync(filePath);
    if (st.size > MAX_FILE_IO_BYTES) {
      throw new Error('Selected file exceeds 25 MB limit');
    }
    const content = readFileSync(filePath, 'utf8');
    return { canceled: false, filePath, content };
  });

  ipcMain.handle('desktop:revealDb', () => {
    const dbPath = getDb().dbPath;
    if (existsSync(dbPath)) {
      shell.showItemInFolder(dbPath);
      return true;
    }
    return false;
  });

  ipcMain.handle('desktop:printToPdf', async (_event, options?: DesktopPrintPdfOptions) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { canceled: true };
    }
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export as PDF',
      defaultPath: options?.defaultPath || `lumina-math-${new Date().toISOString().slice(0, 10)}.pdf`,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    const pdfBuf = await mainWindow.webContents.printToPDF({
      printBackground: true,
      landscape: Boolean(options?.landscape),
    });
    writeFileSync(result.filePath, pdfBuf);
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('desktop:getSystemIdleTime', () => {
    return powerMonitor.getSystemIdleTime();
  });

  // Tutor Pop-Out Window & live main <-> popout IPC bridge
  ipcMain.handle('tutor:openPopout', () => openTutorPopoutWindow());
  ipcMain.handle('tutor:closePopout', () => {
    if (tutorPopoutWindow && !tutorPopoutWindow.isDestroyed()) {
      tutorPopoutWindow.close();
    }
  });
  ipcMain.handle('tutor:isPopoutOpen', () => {
    return Boolean(tutorPopoutWindow && !tutorPopoutWindow.isDestroyed());
  });
  ipcMain.handle('tutor:syncState', (_event, payload: unknown) => {
    if (tutorPopoutWindow && !tutorPopoutWindow.isDestroyed()) {
      tutorPopoutWindow.webContents.send('tutor:state-sync', payload);
    }
  });
  ipcMain.handle('tutor:requestStateSync', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tutor:state-request');
    }
  });
  ipcMain.handle('tutor:dispatchAction', (_event, action: unknown) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tutor:action-dispatch', action);
    }
  });

  // Relational SQLite IPC handlers
  ipcMain.handle('db:loadProgress', () => getDb().loadProgress());
  ipcMain.handle('db:saveProgress', (_event, snap: DbProgressSnapshot, replaceAll?: boolean) => {
    if (!snap || typeof snap !== 'object') {
      throw new Error('Invalid progress snapshot');
    }
    getDb().saveFullProgress(snap, Boolean(replaceAll));
  });
  ipcMain.handle('db:deleteMistake', (_event, mistakeId: unknown) => {
    if (typeof mistakeId !== 'string' || !mistakeId) return;
    getDb().deleteMistake(mistakeId);
  });
  ipcMain.handle('db:resetProgress', () => {
    getDb().resetAllProgress();
  });
  ipcMain.handle(
    'db:recordAttempt',
    (_event, attempt: DbPracticeAttempt, dateKey: string) => {
      if (!attempt || typeof attempt !== 'object' || typeof dateKey !== 'string') return;
      getDb().recordAttempt(attempt, dateKey);
    }
  );
  ipcMain.handle('db:recordStudyMinute', (_event, dateKey: unknown) => {
    if (typeof dateKey !== 'string' || !dateKey) return;
    getDb().recordStudyMinute(dateKey);
  });
  ipcMain.handle('db:listStudyDays', (_event, limit?: number) => {
    return getDb().listStudyDays(clampLimit(limit, 90, 730));
  });
  ipcMain.handle('db:listAttempts', (_event, skillId?: string, limit?: number) => {
    const safeSkill = typeof skillId === 'string' && skillId ? skillId : undefined;
    return getDb().listRecentAttempts(safeSkill, clampLimit(limit, 50, 500));
  });
  ipcMain.handle('db:listThreads', (_event, limit?: number) => {
    return getDb().listTutorThreads(clampLimit(limit, 40, 200));
  });
  ipcMain.handle('db:upsertThread', (_event, thread: DbTutorThread) => {
    if (!thread || typeof thread.id !== 'string') return;
    getDb().upsertTutorThread(thread);
  });
  ipcMain.handle('db:deleteThread', (_event, threadId: unknown) => {
    if (typeof threadId !== 'string' || !threadId) return;
    getDb().deleteTutorThread(threadId);
  });
  ipcMain.handle('db:getMessages', (_event, threadId: unknown) => {
    if (typeof threadId !== 'string' || !threadId) return [];
    return getDb().getTutorMessages(threadId);
  });
  ipcMain.handle('db:upsertMessage', (_event, msg: DbTutorMessage) => {
    if (!msg || typeof msg.id !== 'string') return;
    getDb().upsertTutorMessage(msg);
  });
  ipcMain.handle(
    'db:saveThreadMessages',
    (_event, thread: DbTutorThread, messages: DbTutorMessage[]) => {
      if (!thread || typeof thread.id !== 'string' || !Array.isArray(messages)) {
        throw new Error('Invalid thread/messages batch');
      }
      getDb().saveThreadMessages(thread, messages);
    }
  );
  ipcMain.handle('db:listWhiteboards', (_event, limit?: number) => {
    return getDb().listWhiteboards(clampLimit(limit, 50, 200));
  });
  ipcMain.handle('db:saveWhiteboard', (_event, wb: DbSavedWhiteboard) => {
    if (!wb || typeof wb.id !== 'string') return;
    getDb().saveWhiteboard(wb);
  });
  ipcMain.handle('db:deleteWhiteboard', (_event, id: unknown) => {
    if (typeof id !== 'string' || !id) return;
    getDb().deleteWhiteboard(id);
  });
  ipcMain.handle('db:exportFullBackup', () => getDb().exportFullBackup());
  ipcMain.handle('db:importFullBackup', (_event, backup: DbFullBackup) => {
    if (!backup || typeof backup !== 'object' || !backup.progress) {
      throw new Error('Invalid full backup payload');
    }
    getDb().importFullBackup(backup);
  });
  ipcMain.handle('db:stats', () => getDb().getStats());
}

if (hasSingleInstanceLock) {
  app.on('second-instance', () => {
    if (!mainWindow) {
      createMainWindow();
      return;
    }
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.show();
    mainWindow.focus();
  });

  // Disallow <webview> tag attachments across all WebContents
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', (attachEvent) => {
      attachEvent.preventDefault();
    });
  });

  app
    .whenReady()
    .then(() => {
      // Sweep any orphaned temp screenshot directories from earlier crashes
      cleanupOrphanedAttachmentDirs();

      // Initialize SQLite, auto-migrate legacy JSON, and ensure daily rolling snapshot
      const db = getDb();
      try {
        db.createRollingBackup(join(app.getPath('userData'), 'backups'));
      } catch (err) {
        console.warn('[Lumina] Rolling backup skipped:', err);
      }

      // Only set the Dock icon dynamically in unpackaged dev mode (`npm run desktop`).
      // Packaged `.app` bundles use macOS's native `icon.icns` so the Dock icon never renders oversized.
      if (process.platform === 'darwin' && !app.isPackaged && app.dock && existsSync(ICON_PATH)) {
        const dockImg = nativeImage.createFromPath(ICON_PATH);
        if (!dockImg.isEmpty()) {
          app.dock.setIcon(dockImg);
        }
      }

      configureSessionSecurity();
      installApplicationMenu();

      if (!DEV_SERVER_URL) {
        registerStaticProtocol();
      }
      registerIpcHandlers();
      createMainWindow();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createMainWindow();
        } else {
          mainWindow?.show();
        }
      });
    })
    .catch((err) => {
      console.error('[Lumina] Fatal startup error:', err);
      app.quit();
    });

  app.on('will-quit', () => {
    cancelAllTutorRequests();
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
}
