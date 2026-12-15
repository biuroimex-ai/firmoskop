// S14: pismo → PDF do podpisu → podpisany plik → dowody e-Doręczeń, przypięte do sprawy.
// Firmoskop nie składa podpisu i nie wysyła pism. Przygotowuje plik, rozpoznaje format podpisu
// i przechowuje wynik. Pliki leżą wyłącznie w pamięci tej przeglądarki (IndexedDB).

import { loadScript } from './cdn';

export type SignMethod = 'mobywatel' | 'kwalifikowany';
export type SigningStatus = 'do_podpisu' | 'podpisany' | 'wyslany' | 'doreczony';
export type ProofKind = 'dowod_wyslania' | 'dowod_otrzymania' | 'upo' | 'inny';
export type SignatureFormat = 'PAdES' | 'PDF-PKCS7' | 'XAdES' | 'XMLDSig' | 'CAdES' | 'ASiC' | 'brak';

export interface StoredFile {
  name: string;
  type: string;
  size: number;
  blob: Blob;
  addedAt: string;
  sha256: string;
}

export interface SignedFile extends StoredFile {
  format: SignatureFormat;
  signingTime?: string; // odczytane z pliku, jeśli jest
  signerName?: string;  // odczytane z pliku, jeśli jest
}

export interface ProofFile extends StoredFile {
  kind: ProofKind;
  messageId?: string;
  eventTime?: string;
}

export interface SigningDoc {
  id: string;
  caseId: string;
  companyId?: string;
  title: string;
  createdAt: string;
  status: SigningStatus;
  method?: SignMethod;
  original: StoredFile;
  signed?: SignedFile;
  sentAt?: string;
  recipient?: string;
  channel?: 'e-doreczenia' | 'epuap' | 'poczta' | 'inny';
  proofs: ProofFile[];
}

export const STATUS_STEPS: { key: SigningStatus; label: string }[] = [
  { key: 'do_podpisu', label: 'Do podpisu' },
  { key: 'podpisany', label: 'Podpisany' },
  { key: 'wyslany', label: 'Wysłany' },
  { key: 'doreczony', label: 'Doręczony' },
];

export const PROOF_LABELS: Record<ProofKind, string> = {
  dowod_wyslania: 'Dowód wysłania (e-Doręczenia)',
  dowod_otrzymania: 'Dowód otrzymania (e-Doręczenia)',
  upo: 'UPO (ePUAP)',
  inny: 'Inny dowód',
};

export const FORMAT_LABELS: Record<SignatureFormat, string> = {
  PAdES: 'PAdES — podpis wewnątrz PDF',
  'PDF-PKCS7': 'Podpis PDF (PKCS#7)',
  XAdES: 'XAdES — podpis XML',
  XMLDSig: 'Podpis XML (XMLDSig)',
  CAdES: 'CAdES — podpis w pliku .p7s/.p7m',
  ASiC: 'ASiC — kontener z podpisem',
  brak: 'Nie wykryto podpisu',
};

/** Limit mObywatela według informacji publicznych (plik PDF do 5 MB). */
export const MOBYWATEL_MAX_BYTES = 5 * 1024 * 1024;

export const LINKS = {
  mobywatelFaq: 'https://www.gov.pl/web/cyfryzacja/podpisywanie-dokumentow-w-mobywatelu--pytania-i-odpowiedzi',
  verifyGov: 'https://podpis.gov.pl',
  verifyEu: 'https://ec.europa.eu/digital-building-blocks/DSS/webapp-demo/validation',
  eDoreczenia: 'https://www.gov.pl/web/e-doreczenia',
};

// ---------- magazyn plików (IndexedDB) ----------
const DB_NAME = 'eisma-signing';
const STORE = 'docs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export const listSigningDocs = (): Promise<SigningDoc[]> => run<SigningDoc[]>('readonly', (s) => s.getAll());
export const putSigningDoc = (d: SigningDoc): Promise<unknown> => run('readwrite', (s) => s.put(d));
export const deleteSigningDoc = (id: string): Promise<unknown> => run('readwrite', (s) => s.delete(id));

/** Usuwa cały magazyn podpisów (używane przy „Usuń wszystkie dane z tego urządzenia”). */
export function deleteSigningStore(): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

export const newSigningId = (): string => 'sig-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

// ---------- pliki ----------
async function sha256Hex(blob: Blob): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function toStoredFile(blob: Blob, name: string): Promise<StoredFile> {
  return { name, type: blob.type || 'application/octet-stream', size: blob.size, blob, addedAt: new Date().toISOString(), sha256: await sha256Hex(blob) };
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function safeFileName(s: string): string {
  return (s || 'pismo')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
    .slice(0, 80) || 'pismo';
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

// ---------- PDF z pisma ----------
const PDFMAKE = 'https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js';
const PDFMAKE_FONTS = 'https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js';

interface PdfMakeLike {
  createPdf: (def: unknown) => { getBlob: (cb: (b: Blob) => void) => void };
}

export interface LetterMeta {
  title: string;
  author?: string;
  caseSignature?: string;
}

/** Tworzy PDF (A4, czcionka Roboto z polskimi znakami) z treści pisma. Wszystko dzieje się w przeglądarce. */
export async function buildLetterPdf(text: string, meta: LetterMeta): Promise<Blob> {
  await loadScript(PDFMAKE);
  await loadScript(PDFMAKE_FONTS);
  const pdfMake = (window as unknown as { pdfMake?: PdfMakeLike }).pdfMake;
  if (!pdfMake) throw new Error('Nie udało się uruchomić modułu PDF.');
  const paragraphs = text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((p) => ({ text: p, margin: [0, 0, 0, 8] }));
  const def = {
    pageSize: 'A4',
    pageMargins: [60, 60, 60, 60],
    info: { title: meta.title, author: meta.author || '', creator: 'Firmoskop', subject: meta.caseSignature ? 'Sprawa ' + meta.caseSignature : '' },
    defaultStyle: { font: 'Roboto', fontSize: 11, lineHeight: 1.3 },
    content: paragraphs,
    footer: (page: number, pages: number) => ({
      text: 'Strona ' + page + ' z ' + pages,
      alignment: 'center',
      fontSize: 8,
      color: '#666666',
      margin: [0, 20, 0, 0],
    }),
  };
  return new Promise<Blob>((resolve) => pdfMake.createPdf(def).getBlob(resolve));
}

// ---------- rozpoznawanie podpisu ----------
function bytesToLatin1(bytes: Uint8Array): string {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + CH)));
  return s;
}

function pdfDate(d: string): string | undefined {
  const m = d.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/);
  if (!m) return undefined;
  return m[1] + '-' + m[2] + '-' + m[3] + (m[4] ? ' ' + m[4] + ':' + (m[5] || '00') : '');
}

export interface Detection {
  format: SignatureFormat;
  signingTime?: string;
  signerName?: string;
}

/**
 * Rozpoznaje, czy plik zawiera podpis elektroniczny i w jakim formacie.
 * To NIE jest weryfikacja ważności podpisu — do tego służy podpis.gov.pl.
 */
export async function detectSignature(file: Blob, name: string): Promise<Detection> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const lower = name.toLowerCase();
  const head = bytesToLatin1(bytes.subarray(0, 8));

  if (head.startsWith('%PDF')) {
    const s = bytesToLatin1(bytes);
    const hasSig = /\/ByteRange\s*\[/.test(s) && (/\/Type\s*\/Sig\b/.test(s) || /\/SubFilter\s*\//.test(s));
    if (!hasSig) return { format: 'brak' };
    const isPades = /ETSI\.CAdES\.detached|ETSI\.RFC3161/.test(s);
    const m = s.match(/\/M\s*\((D:[^)]+)\)/);
    const n = s.match(/\/Name\s*\(([^)]{1,120})\)/);
    return { format: isPades ? 'PAdES' : 'PDF-PKCS7', signingTime: m ? pdfDate(m[1]) : undefined, signerName: n ? n[1] : undefined };
  }

  if (head.startsWith('PK')) {
    const s = bytesToLatin1(bytes.subarray(0, Math.min(bytes.length, 200000)));
    if (/META-INF\/.*signature/i.test(s) || /asic/i.test(s) || lower.endsWith('.asice') || lower.endsWith('.asics')) return { format: 'ASiC' };
    return { format: 'brak' };
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, Math.min(bytes.length, 5_000_000)));
  if (/<\s*(\w+:)?Signature[\s>]/.test(text) && /xmldsig/i.test(text)) {
    const t = text.match(/<\s*(?:\w+:)?SigningTime>\s*([^<]+)</);
    const cn = text.match(/CN=([^,<]+)/);
    return { format: /xades/i.test(text) ? 'XAdES' : 'XMLDSig', signingTime: t ? t[1].trim().replace('T', ' ').slice(0, 16) : undefined, signerName: cn ? cn[1].trim() : undefined };
  }

  if (lower.endsWith('.p7s') || lower.endsWith('.p7m') || lower.endsWith('.p7b') || (bytes[0] === 0x30 && (bytes[1] & 0x80) === 0x80)) {
    return { format: 'CAdES' };
  }
  return { format: 'brak' };
}

// ---------- dowody e-Doręczeń / UPO ----------
export async function readProofInfo(file: Blob): Promise<{ messageId?: string; eventTime?: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = bytesToLatin1(bytes.subarray(0, 5));
  if (head.startsWith('%PDF')) return {};
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, Math.min(bytes.length, 2_000_000)));
  const id =
    text.match(/<\s*(?:\w+:)?MessageIdentifier[^>]*>\s*([^<\s][^<]*)</) ||
    text.match(/<\s*(?:\w+:)?(?:IdentyfikatorWiadomosci|Identyfikator(?:Dokumentu|Przesylki)?)[^>]*>\s*([^<\s][^<]*)</i);
  const time =
    text.match(/<\s*(?:\w+:)?(?:EventTime|DataDoreczenia|DataNadania|DataOtrzymania|Data)[^>]*>\s*(\d{4}-\d{2}-\d{2}[T ]?[\d:]*)/i) ||
    text.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return {
    messageId: id ? id[1].trim().slice(0, 120) : undefined,
    eventTime: time ? time[1].replace('T', ' ').slice(0, 16) : undefined,
  };
}
