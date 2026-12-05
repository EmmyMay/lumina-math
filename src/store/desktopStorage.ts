const pendingTimers = new Map<string, number>();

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
 * Persists JSON to localStorage immediately and mirrors atomically to Electron's
 * native disk store (~/Library/Application Support/Lumina Math/lumina-state.json).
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

  const existing = pendingTimers.get(key);
  if (existing) window.clearTimeout(existing);
  const timer = window.setTimeout(() => {
    pendingTimers.delete(key);
    writer(key, serialized).catch(() => {
      // ignore disk sync failures cleanly
    });
  }, 220);
  pendingTimers.set(key, timer);
}

/**
 * On Electron desktop startup, restores state from the native disk store if localStorage
 * was empty or reset (e.g. after an app reinstall or protocol origin change).
 */
export function hydrateFromDesktopFile<T>(
  key: string,
  onHydrate: (parsed: T) => void
): void {
  const reader = window.luminaDesktop?.readStateKey;
  if (!reader) return;
  reader(key)
    .then((raw) => {
      if (!raw) return;
      const localRaw = localStorage.getItem(key);
      if (localRaw && localRaw === raw) return;
      if (!localRaw) {
        const parsed = JSON.parse(raw) as T;
        localStorage.setItem(key, raw);
        onHydrate(parsed);
      }
    })
    .catch(() => {
      // ignore read failures
    });
}
