/**
 * S9: Rozpoznawanie tekstu (OCR) na urządzeniu.
 *  - PDF z warstwą tekstu: tekst odczytywany bezpośrednio (szybko, bez OCR),
 *  - skany (JPG/PNG) i PDF-y bez tekstu: OCR w języku polskim (Tesseract.js).
 * Plik nie jest nigdzie wysyłany; z internetu pobierany jest tylko silnik OCR przy pierwszym użyciu.
 */
import { LIBS, loadScript } from './cdn';
import { isTextFile, readTextFile } from './transcripts';

export interface OcrResult {
  text: string;
  method: 'ocr' | 'pdf-tekst' | 'tekst' | 'transkrypcja';
  confidence?: number;
}

type Progress = (fraction: number, label: string) => void;
const MAX_PDF_OCR_PAGES = 15;

async function ocrImages(images: (Blob | HTMLCanvasElement)[], onProgress: Progress): Promise<OcrResult> {
  await loadScript(LIBS.tesseract);
  const T = (window as any).Tesseract;
  let current = 0;
  const worker = await T.createWorker('pol', 1, {
    logger: (m: { status: string; progress: number }) => {
      const label = m.status === 'recognizing text' ? 'Rozpoznawanie tekstu' : 'Przygotowanie silnika OCR';
      onProgress((current + (m.progress || 0)) / images.length, label + (images.length > 1 ? ' (strona ' + (current + 1) + '/' + images.length + ')' : ''));
    },
  });
  try {
    const parts: string[] = [];
    let confSum = 0;
    for (current = 0; current < images.length; current++) {
      const { data } = await worker.recognize(images[current]);
      parts.push(data.text.trim());
      confSum += data.confidence || 0;
    }
    return { text: parts.join('\n\n--- następna strona ---\n\n'), method: 'ocr', confidence: Math.round(confSum / images.length) };
  } finally {
    await worker.terminate();
  }
}

async function readPdf(file: Blob, onProgress: Progress): Promise<OcrResult> {
  await loadScript(LIBS.pdf);
  const pdfjs = (window as any).pdfjsLib;
  pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    onProgress((i - 1) / doc.numPages, 'Odczyt tekstu z PDF (strona ' + i + '/' + doc.numPages + ')');
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it: { str?: string }) => it.str || '').join(' ').replace(/\s+/g, ' ').trim());
  }
  const text = pages.join('\n\n');
  if (text.replace(/\s/g, '').length >= 30 * doc.numPages) {
    return { text, method: 'pdf-tekst' };
  }
  // PDF bez warstwy tekstu (skan) — renderujemy strony i rozpoznajemy OCR
  const canvases: HTMLCanvasElement[] = [];
  const count = Math.min(doc.numPages, MAX_PDF_OCR_PAGES);
  for (let i = 1; i <= count; i++) {
    onProgress((i - 1) / count, 'Przygotowanie strony ' + i + '/' + count + ' do OCR');
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    canvases.push(canvas);
  }
  const result = await ocrImages(canvases, onProgress);
  if (doc.numPages > MAX_PDF_OCR_PAGES) {
    result.text += '\n\n[Rozpoznano pierwsze ' + MAX_PDF_OCR_PAGES + ' z ' + doc.numPages + ' stron.]';
  }
  return result;
}

export async function extractText(file: Blob, name: string, onProgress: Progress): Promise<OcrResult> {
  // S12: pliki tekstowe (TXT, MD, SRT, VTT, DOCX, JSON) — bez OCR
  if (isTextFile(name, file.type)) {
    onProgress(0.5, 'Odczyt tekstu z pliku');
    const r = await readTextFile(file, name);
    return { text: r.text, method: /SRT|VTT/.test(r.kind) ? 'transkrypcja' : 'tekst' };
  }
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(name);
  if (isPdf) return readPdf(file, onProgress);
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|bmp|gif|tiff?)$/i.test(name)) return ocrImages([file], onProgress);
  throw new Error('Nieobsługiwany format. Dodaj skan JPG/PNG, PDF albo plik tekstowy (TXT, DOCX, SRT, Markdown).');
}
