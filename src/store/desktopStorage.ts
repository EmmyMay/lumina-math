const pendingTimers = new Map<string, number>();
const pendingPayloads = new Map<string, string>();
let flushListenersAttached = false;

/**
 * Immediately flushes all pending debounced kv_settings writes to Electron IPC
 * so closing or reloading the window never loses recent edits.
 */
export function flushPendingWrites(): void {
  const writer = typeof window !== 'undefined' ? window.luminaDesktop?.writeStateKey : undefined;
  for (const [key, timer] of pendingTimers.entries()) {
    window.clearTimeout(timer);
    pendingTimers.delete(key);
    const serialized = pendingPayloads.get(key);
    pendingPayloads.delete(key);
    if (writer && typeof serialized === 'string') {
      writer(key, serialized).catch(() => {
        // ignore disk sync failures on teardown
      });
    }
  }
}

function ensureFlushListeners(): void {
  if (flushListenersAttached || typeof window === 'undefined') return;
  flushListenersAttached = true;
  window.addEventListener('beforeunload', flushPendingWrites);
  window.addEventListener('pagehide', flushPendingWrites);
}

/**
 * Synchronously reads persisted JSON from localStorage for instant frame-0 hydration.
 */
export function loadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Persists JSON to localStorage immediately and mirrors to Electron's
 * SQLite kv_settings store (debounced 220ms, flushed immediately on unload).
 */
export function savePersistedJson<T>(key: string, value: T): void {
  let serialized = '';
  try {
    serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
  } catch {
    return;
  }

  const writer = window.luminaDesktop?.writeStateKey;
  if (!writer) return;

  ensureFlushListeners();
  const existing = pendingTimers.get(key);
  if (existing) window.clearTimeout(existing);
  pendingPayloads.set(key, serialized);

  const timer = window.setTimeout(() => {
    pendingTimers.delete(key);
    const payload = pendingPayloads.get(key);
    pendingPayloads.delete(key);
    if (typeof payload === 'string') {
      writer(key, payload).catch(() => {
        // ignore disk sync failures cleanly
      });
    }
  }, 220);
  pendingTimers.set(key, timer);
}

/**
 * On Electron desktop startup, restores state from native SQLite kv_settings
 * if localStorage was absent BEFORE any mount write occurs. Returns a Promise
 * that always resolves so callers can gate writes until hydration settles.
 */
export async function hydrateFromDesktopFile<T>(
  key: string,
  onHydrate: (parsed: T) => void
): Promise<boolean> {
  const reader = window.luminaDesktop?.readStateKey;
  if (!reader) return false;
  const hadLocal = Boolean(localStorage.getItem(key));
  if (hadLocal) return false;

  try {
    const raw = await reader(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as T;
    localStorage.setItem(key, raw);
    onHydrate(parsed);
    return true;
  } catch {
    return false;
  }
}
