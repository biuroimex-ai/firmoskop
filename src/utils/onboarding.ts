// K1: pierwsze uruchomienie — dane przykładowe tylko na życzenie i przewodnik „Jak zacząć”.

const SAMPLE_PREFIX = 'eisma_sample::';
const GUIDE_PREFIX = 'eisma_guide_done::';

/** Prośba o wczytanie danych przykładowych przy następnym ładowaniu danych (tylko dla pustego konta). */
export function requestSampleData(uid: string): void {
  try { localStorage.setItem(SAMPLE_PREFIX + uid, '1'); } catch { /* brak pamięci */ }
}

/** Odczytuje i kasuje prośbę o dane przykładowe. */
export function consumeSampleRequest(uid: string): boolean {
  try {
    const v = localStorage.getItem(SAMPLE_PREFIX + uid) === '1';
    localStorage.removeItem(SAMPLE_PREFIX + uid);
    return v;
  } catch {
    return false;
  }
}

export function isGuideDone(uid: string): boolean {
  try { return localStorage.getItem(GUIDE_PREFIX + uid) === '1'; } catch { return false; }
}

export function setGuideDone(uid: string, done: boolean): void {
  try {
    if (done) localStorage.setItem(GUIDE_PREFIX + uid, '1');
    else localStorage.removeItem(GUIDE_PREFIX + uid);
  } catch { /* brak pamięci */ }
}
