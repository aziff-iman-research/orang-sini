// The one save in play, and where it is kept.
import { load, newSave, save, SAVE_KEY, type SaveData } from './save.ts';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: (k) => items.get(k) ?? null,
    key: (i) => [...items.keys()][i] ?? null,
    removeItem: (k) => { items.delete(k); },
    setItem: (k, v) => { items.set(k, v); },
  };
}

/** The browser's storage, or a stand-in that lasts as long as the page when storage is blocked. */
let blocked = false;
function browserStorage(): Storage {
  try {
    if (window.localStorage) return window.localStorage;
  } catch {
    // blocked: fall through
  }
  blocked = true;
  return memoryStorage();
}

export const storage: Storage = browserStorage();
/** False when saves last only as long as the page does. */
export const storageKept = !blocked;

// Another tab of the game saves over the same entry: carry on from what it wrote, not over it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== SAVE_KEY || e.storageArea !== storage) return;
    const next = load(storage);
    if (next) data = next;
  });
}

let data: SaveData | null = null;

export function current(): SaveData {
  data ??= load(storage) ?? newSave('en');
  return data;
}

export function update(change: Partial<SaveData>): SaveData {
  data = { ...current(), ...change };
  save(storage, data);
  return data;
}

/** Swap in a whole new save: a new game, or a continued one. */
export function replace(next: SaveData): SaveData {
  data = next;
  save(storage, data);
  return data;
}
