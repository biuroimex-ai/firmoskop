/**
 * S9: Ładowanie bibliotek z CDN dopiero przy pierwszym użyciu.
 * Pobierane są wyłącznie programy (OCR, PDF, QR) — dokumenty użytkownika nigdzie nie są wysyłane.
 */
const cache: Record<string, Promise<void>> = {};

export const LIBS = {
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  qr: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
};

export function loadScript(src: string): Promise<void> {
  if (!cache[src]) {
    cache[src] = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        delete cache[src];
        reject(new Error('Nie udało się pobrać modułu. Sprawdź połączenie z internetem (potrzebne tylko przy pierwszym użyciu).'));
      };
      document.head.appendChild(s);
    });
  }
  return cache[src];
}
