/**
 * S9: Magazyn plików na urządzeniu (IndexedDB).
 *  - 'scans'   — oryginalne skany i pliki PDF (zostają bez zmian),
 *  - 'context' — tekst rozpoznany z dokumentów: „folder context” dla przyszłego asystenta AI.
 * Dane nie opuszczają urządzenia, niezależnie od trybu pracy (lokalny / chmurowy).
 */
export type ScanStatus = 'nowy' | 'przetwarzanie' | 'gotowy' | 'błąd';

export interface ScanRecord {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  companyId?: string;
  blob: Blob;
  status: ScanStatus;
  error?: string;
  source?: 'plaud'; // S12: plik wyeksportowany z Plaud
}

export interface ContextRecord {
  id: string;
  docId: string;
  title: string;
  text: string;
  createdAt: string;
  method: 'ocr' | 'pdf-tekst' | 'tekst' | 'transkrypcja';
  confidence?: number;
  companyId?: string;
}

const DB_NAME = 'eisma-files';
const DB_VERSION = 1;
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('scans')) db.createObjectStore('scans', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('context')) {
          const ctx = db.createObjectStore('context', { keyPath: 'id' });
          ctx.createIndex('docId', 'docId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

export const newId = (prefix: string): string => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

export const listScans = (): Promise<ScanRecord[]> => run<ScanRecord[]>('scans', 'readonly', (s) => s.getAll() as IDBRequest<ScanRecord[]>);
export const putScan = (rec: ScanRecord): Promise<IDBValidKey> => run('scans', 'readwrite', (s) => s.put(rec));
export const deleteScan = (id: string): Promise<undefined> => run('scans', 'readwrite', (s) => s.delete(id) as IDBRequest<undefined>);

export const listContext = (): Promise<ContextRecord[]> => run<ContextRecord[]>('context', 'readonly', (s) => s.getAll() as IDBRequest<ContextRecord[]>);
export const putContext = (rec: ContextRecord): Promise<IDBValidKey> => run('context', 'readwrite', (s) => s.put(rec));
export const deleteContext = (id: string): Promise<undefined> => run('context', 'readwrite', (s) => s.delete(id) as IDBRequest<undefined>);

export async function deleteContextForDoc(docId: string): Promise<void> {
  const all = await listContext();
  await Promise.all(all.filter((c) => c.docId === docId).map((c) => deleteContext(c.id)));
}

/** Cały „folder context” jako jeden tekst — źródło dla przyszłego asystenta AI. */
export async function getContextCorpus(): Promise<string> {
  const all = await listContext();
  return all
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((c) => '### ' + c.title + ' (' + c.createdAt.slice(0, 10) + ')\n' + c.text)
    .join('\n\n');
}
