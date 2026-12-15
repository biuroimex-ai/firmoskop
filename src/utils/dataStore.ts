/**
 * S8b: Warstwa danych Firmoskop z dwoma trybami pracy:
 *  - 'cloud' — konto w chmurze (Firestore), jak dotychczas,
 *  - 'local' — bez konta; dane wyłącznie w pamięci przeglądarki na tym urządzeniu.
 * Funkcje mają te same nazwy i wywołania co Firestore (collection, doc, setDoc, getDocs,
 * onSnapshot, deleteDoc), więc reszta aplikacji nie musi wiedzieć, gdzie leżą dane.
 */
import * as fs from 'firebase/firestore';

export type StorageMode = 'cloud' | 'local';

const MODE_KEY = 'eisma_storage_mode';
const PREFIX = 'eisma_local::';
export const LOCAL_UID = 'local-device';

export const getStorageMode = (): StorageMode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'local' ? 'local' : 'cloud';
  } catch {
    return 'cloud';
  }
};

export const setStorageMode = (mode: StorageMode): void => {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* brak dostępu do pamięci przeglądarki */
  }
};

export const isLocalMode = (): boolean => getStorageMode() === 'local';

// ---------------- Magazyn lokalny ----------------
interface LocalRef {
  __local: true;
  path: string[];
}

interface LocalDoc {
  id: string;
  data: () => any;
}

interface LocalSnapshot {
  empty: boolean;
  size: number;
  docs: LocalDoc[];
  forEach: (fn: (d: LocalDoc) => void) => void;
}

const isLocalRef = (ref: unknown): ref is LocalRef => !!ref && (ref as LocalRef).__local === true;
const colKey = (path: string[]): string => PREFIX + path.join('/');

const readCol = (path: string[]): Record<string, unknown> => {
  try {
    return JSON.parse(localStorage.getItem(colKey(path)) || '{}');
  } catch {
    return {};
  }
};

const writeCol = (path: string[], data: Record<string, unknown>): void => {
  // JSON usuwa pola undefined — tak samo jak wymaga tego Firestore
  localStorage.setItem(colKey(path), JSON.stringify(data));
};

const makeSnap = (path: string[]): LocalSnapshot => {
  const obj = readCol(path);
  const docs: LocalDoc[] = Object.entries(obj).map(([id, value]) => ({
    id,
    data: () => JSON.parse(JSON.stringify(value)),
  }));
  return { empty: docs.length === 0, size: docs.length, docs, forEach: (fn) => docs.forEach(fn) };
};

const listeners = new Map<string, Set<(snap: LocalSnapshot) => void>>();

const notify = (path: string[]): void => {
  const set = listeners.get(colKey(path));
  if (!set) return;
  const snap = makeSnap(path);
  set.forEach((cb) => cb(snap));
};

// ---------------- API zgodne z Firestore ----------------
export function collection(db: any, ...path: string[]): any {
  return isLocalMode() ? { __local: true, path } : fs.collection(db as fs.Firestore, path[0], ...path.slice(1));
}

export function doc(db: any, ...path: string[]): any {
  return isLocalMode() ? { __local: true, path } : fs.doc(db as fs.Firestore, path[0], ...path.slice(1));
}

export async function setDoc(ref: any, data: any, options?: { merge?: boolean }): Promise<void> {
  if (!isLocalRef(ref)) {
    return options ? fs.setDoc(ref, data, options) : fs.setDoc(ref, data);
  }
  const colPath = ref.path.slice(0, -1);
  const id = ref.path[ref.path.length - 1];
  const col = readCol(colPath);
  col[id] = options && options.merge ? { ...((col[id] as object) || {}), ...data } : data;
  writeCol(colPath, JSON.parse(JSON.stringify(col)));
  notify(colPath);
}

export async function deleteDoc(ref: any): Promise<void> {
  if (!isLocalRef(ref)) return fs.deleteDoc(ref);
  const colPath = ref.path.slice(0, -1);
  const id = ref.path[ref.path.length - 1];
  const col = readCol(colPath);
  delete col[id];
  writeCol(colPath, col);
  notify(colPath);
}

export async function getDocs(ref: any): Promise<any> {
  if (!isLocalRef(ref)) return fs.getDocs(ref);
  return makeSnap(ref.path);
}

export function onSnapshot(ref: any, next: (snap: any) => void, error?: (err: any) => void): () => void {
  if (!isLocalRef(ref)) return fs.onSnapshot(ref, next, error);
  const key = colKey(ref.path);
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(next);
  window.setTimeout(() => next(makeSnap(ref.path)), 0);
  return () => {
    listeners.get(key)?.delete(next);
  };
}

// ---------------- Narzędzia trybu lokalnego ----------------
export function localDataSizeKB(): number {
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) bytes += (localStorage.getItem(k) || '').length * 2;
    }
  } catch {
    /* brak dostępu */
  }
  return Math.round(bytes / 1024);
}

export function clearLocalData(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}
