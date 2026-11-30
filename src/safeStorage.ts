/** A session mirror keeps the game playable when browser storage is blocked or fails mid-run. */
export function createSafeStorage(access: () => Storage): Storage {
  const memory = new Map<string, string>();
  let persistent: Storage | undefined;
  try {
    const candidate = access();
    for (let i = 0; i < candidate.length; i++) {
      const key = candidate.key(i);
      if (key !== null) { const value = candidate.getItem(key); if (value !== null) memory.set(key, value); }
    }
    persistent = candidate;
  } catch { /* session-only */ }
  function tryStorage<T>(operation: (s: Storage) => T, fallback: () => T): T {
    if (persistent) try { return operation(persistent); } catch { persistent = undefined; }
    return fallback();
  }
  return {
    get length() { return tryStorage(s => s.length, () => memory.size); },
    key(index) { return tryStorage(s => s.key(index), () => [...memory.keys()][index] ?? null); },
    getItem(key) { return tryStorage(s => { const value = s.getItem(key); if (value === null) memory.delete(key); else memory.set(key, value); return value; }, () => memory.get(key) ?? null); },
    setItem(key, value) { memory.set(key, String(value)); tryStorage(s => s.setItem(key, String(value)), () => {}); },
    removeItem(key) { memory.delete(key); tryStorage(s => s.removeItem(key), () => {}); },
    clear() { memory.clear(); tryStorage(s => s.clear(), () => {}); },
  };
}
export const store = createSafeStorage(() => window.localStorage);
