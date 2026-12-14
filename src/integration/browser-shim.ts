/**
 * Just enough of a browser for the progress store (lib/progress/store.ts) in
 * Node: a window that carries events and a localStorage kept in a Map. The
 * integration tests use it to drive the real store, not a mock of it.
 */
export function installBrowser() {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  };
  const g = globalThis as Record<string, unknown>;
  g.window = new EventTarget();
  g.localStorage = storage;
  return {
    storage,
    remove() {
      delete g.window;
      delete g.localStorage;
    },
  };
}
