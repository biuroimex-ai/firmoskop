/**
 * S9: Dokumenty i skany — wgrywanie skanów/PDF, OCR na urządzeniu, „folder context” i kody QR.
 * Oryginały i rozpoznany tekst są przechowywane wyłącznie na tym urządzeniu (IndexedDB).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload, FileText, ScanText, QrCode, Eye, Trash2, RefreshCw, Download, Search, Camera,
  FolderOpen, Loader2, CheckCircle2, AlertTriangle, X, Copy, ShieldCheck, Mic,
} from 'lucide-react';
import { Company } from '../types';
import {
  ScanRecord, ContextRecord, listScans, putScan, deleteScan, listContext, putContext, deleteContextForDoc, newId,
} from '../utils/fileStore';
import { extractText } from '../utils/ocr';
import { isTextFile } from '../utils/transcripts';
import { LIBS, loadScript } from '../utils/cdn';
import { ConfirmDialog, showNotice } from './AppDialog';

interface DocumentsViewProps {
  isDarkMode: boolean;
  companies: Company[];
}

const QR_PREFIX = 'EISMA:DOC:';
const fmtSize = (b: number): string => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1024 / 1024).toFixed(1) + ' MB');
const fmtDate = (iso: string): string => iso.slice(0, 10) + ' ' + iso.slice(11, 16);
const isPdf = (r: { type: string; name: string }): boolean => r.type === 'application/pdf' || /\.pdf$/i.test(r.name);

// S12: opis sposobu pozyskania tekstu
const methodLabel = (c: ContextRecord, long = false): string =>
  c.method === 'ocr'
    ? (long ? 'Rozpoznano OCR' : 'OCR') + (c.confidence ? (long ? ', pewność ' : ' (pewność ') + c.confidence + '%' + (long ? '' : ')') : '')
    : c.method === 'pdf-tekst'
      ? (long ? 'Tekst odczytany z PDF' : 'Tekst z PDF')
      : c.method === 'transkrypcja'
        ? 'Transkrypcja nagrania (Plaud)'
        : 'Plik tekstowy';

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const safeName = (s: string): string => s.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60);

async function makeQrSvg(text: string): Promise<{ svg: string; modules: number }> {
  await loadScript(LIBS.qr);
  const qrcode = (window as any).qrcode;
  const qr = qrcode(0, 'Q');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const margin = 4;
  const size = n + margin * 2;
  let path = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) path += 'M' + (c + margin) + ' ' + (r + margin) + 'h1v1h-1z';
    }
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges">' +
    '<rect width="100%" height="100%" fill="#ffffff"/><path d="' + path + '" fill="#000000"/></svg>';
  return { svg, modules: size };
}

async function svgToPng(svg: string, px: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, px, px);
  URL.revokeObjectURL(url);
  return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b as Blob), 'image/png'));
}

const escapeXml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function labelSvg(qrSvg: string, title: string, sub: string, code: string): string {
  // Etykieta 70 × 30 mm: kod QR po lewej, opis po prawej
  const inner = qrSvg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const vb = (qrSvg.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 33 33';
  const t = title.length > 34 ? title.slice(0, 33) + '…' : title;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="30mm" viewBox="0 0 700 300">' +
    '<rect width="700" height="300" fill="#ffffff" stroke="#02569A" stroke-width="4"/>' +
    '<svg x="15" y="15" width="270" height="270" viewBox="' + vb + '" shape-rendering="crispEdges">' + inner + '</svg>' +
    '<text x="305" y="70" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" fill="#003E7C">Firmoskop</text>' +
    '<text x="305" y="130" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#111827">' + escapeXml(t) + '</text>' +
    '<text x="305" y="175" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#4b5563">' + escapeXml(sub) + '</text>' +
    '<text x="305" y="255" font-family="Courier New, monospace" font-size="18" fill="#4b5563">' + escapeXml(code) + '</text>' +
    '</svg>'
  );
}

export default function DocumentsView({ isDarkMode, companies }: DocumentsViewProps) {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [context, setContext] = useState<ContextRecord[]>([]);
  const [tab, setTab] = useState<'scans' | 'context'>('scans');
  const [companyId, setCompanyId] = useState<string>('');
  const [progress, setProgress] = useState<Record<string, { fraction: number; label: string }>>({});
  const [dragOver, setDragOver] = useState(false);
  const [query, setQuery] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [preview, setPreview] = useState<ScanRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [textView, setTextView] = useState<ContextRecord | null>(null);
  const [qrFor, setQrFor] = useState<ScanRecord | null>(null);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [toDelete, setToDelete] = useState<ScanRecord | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const plaudRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, c] = await Promise.all([listScans(), listContext()]);
      setScans(s.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setContext(c.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch {
      showNotice('Pamięć urządzenia niedostępna', 'Przeglądarka nie pozwala zapisywać plików (np. tryb prywatny). Otwórz aplikację w zwykłym oknie.');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Podgląd oryginału
  useEffect(() => {
    if (!preview) return;
    const url = URL.createObjectURL(preview.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  // Kod QR
  useEffect(() => {
    if (!qrFor) return;
    setQrSvg('');
    makeQrSvg(QR_PREFIX + qrFor.id)
      .then((r) => setQrSvg(r.svg))
      .catch((e) => showNotice('Kod QR', e instanceof Error ? e.message : 'Nie udało się utworzyć kodu.'));
  }, [qrFor]);

  const companyName = (id?: string): string => (id ? companies.find((c) => c.id === id)?.name || 'Nieznana spółka' : 'Bez przypisania');

  const processScan = async (rec: ScanRecord) => {
    const working: ScanRecord = { ...rec, status: 'przetwarzanie', error: undefined };
    await putScan(working);
    await refresh();
    try {
      const res = await extractText(rec.blob, rec.name, (fraction, label) =>
        setProgress((p) => ({ ...p, [rec.id]: { fraction, label } }))
      );
      await deleteContextForDoc(rec.id);
      await putContext({
        id: newId('ctx'),
        docId: rec.id,
        title: rec.name,
        text: res.text || '[Nie rozpoznano tekstu]',
        createdAt: new Date().toISOString(),
        method: rec.source === 'plaud' ? 'transkrypcja' : res.method,
        confidence: res.confidence,
        companyId: rec.companyId,
      });
      await putScan({ ...working, status: 'gotowy' });
    } catch (e) {
      await putScan({ ...working, status: 'błąd', error: e instanceof Error ? e.message : 'Nieznany błąd' });
    } finally {
      setProgress((p) => {
        const n = { ...p };
        delete n[rec.id];
        return n;
      });
      await refresh();
    }
  };

  const addFiles = async (files: FileList | File[], source?: 'plaud') => {
    const list = Array.from(files).filter((f) => /^image\//.test(f.type) || isPdf(f) || isTextFile(f.name, f.type));
    if (!list.length) {
      showNotice('Nieobsługiwany plik', 'Dodaj skan JPG/PNG, PDF albo plik tekstowy (TXT, DOCX, SRT, Markdown).');
      return;
    }
    const records: ScanRecord[] = [];
    for (const f of list) {
      const rec: ScanRecord = {
        id: newId('doc'),
        name: f.name,
        type: f.type,
        size: f.size,
        createdAt: new Date().toISOString(),
        companyId: companyId || undefined,
        blob: f,
        status: 'nowy',
        source,
      };
      await putScan(rec);
      records.push(rec);
    }
    await refresh();
    for (const rec of records) await processScan(rec);
  };

  const removeScan = async (rec: ScanRecord) => {
    await deleteContextForDoc(rec.id);
    await deleteScan(rec.id);
    await refresh();
  };

  const findByCode = (raw: string) => {
    const code = raw.trim();
    const id = code.startsWith(QR_PREFIX) ? code.slice(QR_PREFIX.length) : code;
    const found = scans.find((s) => s.id === id);
    if (found) {
      setTab('scans');
      setPreview(found);
      setCodeInput('');
    } else {
      showNotice('Nie znaleziono dokumentu', 'Kod „' + code + '” nie pasuje do żadnego dokumentu na tym urządzeniu.');
    }
  };

  // Skanowanie kodu QR aparatem (BarcodeDetector — Chrome/Edge, Android)
  const canUseCamera = typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices;
  useEffect(() => {
    if (!cameraOpen) return;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length) {
              setCameraOpen(false);
              findByCode(codes[0].rawValue);
              return;
            }
          } catch {
            /* kolejna próba */
          }
          timer = window.setTimeout(tick, 400);
        };
        tick();
      } catch {
        setCameraOpen(false);
        showNotice('Brak dostępu do aparatu', 'Zezwól aplikacji na użycie aparatu albo wpisz kod ręcznie.');
      }
    })();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOpen]);

  const filteredContext = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return context;
    return context.filter((c) => c.title.toLowerCase().includes(q) || c.text.toLowerCase().includes(q));
  }, [context, query]);

  const totalChars = context.reduce((s, c) => s + c.text.length, 0);

  const exportContext = (format: 'json' | 'txt') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      const payload = { app: 'Firmoskop', kind: 'context', exportedAt: new Date().toISOString(), items: context };
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'Firmoskop_context_' + stamp + '.json');
    } else {
      const txt = context
        .map((c) => '### ' + c.title + ' (' + c.createdAt.slice(0, 10) + ', ' + companyName(c.companyId) + ')\n' + c.text)
        .join('\n\n');
      downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), 'Firmoskop_context_' + stamp + '.txt');
    }
  };

  // Style
  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const accent = isDarkMode ? 'text-amber-500' : 'text-indigo-600';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ';
  const iconBtn = 'p-2 rounded-lg border cursor-pointer transition-colors ' + secondary;
  const input = 'w-full text-sm rounded-lg p-2 border outline-none ' + (isDarkMode ? 'bg-zinc-900 border-white/10 text-white' : 'bg-white border-slate-300 text-[#111827]');
  const tabBtn = (on: boolean) =>
    'pb-2 text-sm font-bold border-b-2 cursor-pointer transition-colors ' +
    (on ? (isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-600 text-indigo-600') : 'border-transparent ' + muted);
  const overlay = 'fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-3 sm:p-6';
  const modal = 'w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border shadow-xl ' + card;

  const statusChip = (s: ScanRecord) => {
    const map: Record<string, string> = {
      nowy: isDarkMode ? 'bg-zinc-500/15 text-zinc-300' : 'bg-slate-100 text-slate-700',
      przetwarzanie: isDarkMode ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-50 text-sky-700',
      gotowy: isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700',
      'błąd': isDarkMode ? 'bg-red-500/15 text-red-400' : 'bg-red-50 text-red-700',
    };
    const label: Record<string, string> = { nowy: 'W kolejce', przetwarzanie: 'Rozpoznawanie…', gotowy: 'Tekst w „context”', 'błąd': 'Błąd OCR' };
    return <span className={'text-[10px] font-bold px-2 py-0.5 rounded-full ' + map[s.status]}>{label[s.status]}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className={'p-5 rounded-2xl border shadow-sm ' + card}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h2 className={'text-xl font-bold tracking-tight ' + strong}>Dokumenty i skany</h2>
            <p className={'text-xs mt-1 ' + muted}>
              Wgraj skan lub PDF — aplikacja rozpozna tekst (OCR, język polski) i zapisze go w „folderze context”. Oryginał zostaje bez zmian.
            </p>
          </div>
          <div className={'flex items-start gap-2 text-[11px] p-2.5 rounded-lg border max-w-sm ' + inner}>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span className={muted}>
              Skany i rozpoznany tekst zostają <strong>wyłącznie na tym urządzeniu</strong>. Rozpoznawanie działa lokalnie; przy pierwszym użyciu pobierany jest tylko moduł OCR.
            </span>
          </div>
        </div>

        <div className="flex gap-5 mt-5 border-b border-transparent">
          <button type="button" onClick={() => setTab('scans')} className={tabBtn(tab === 'scans')}>
            Skany ({scans.length})
          </button>
          <button type="button" onClick={() => setTab('context')} className={tabBtn(tab === 'context')}>
            Folder context ({context.length})
          </button>
        </div>
      </div>

      {tab === 'scans' && (
        <>
          {/* Wgrywanie */}
          <div className={'p-5 rounded-2xl border shadow-sm space-y-4 ' + card}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-xs font-semibold space-y-1">
                <span className={muted}>Przypisz do spółki (opcjonalnie)</span>
                <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={input}>
                  <option value="">Bez przypisania</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className="text-xs font-semibold space-y-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (codeInput.trim()) findByCode(codeInput);
                }}
              >
                <span className={muted}>Znajdź dokument po kodzie QR</span>
                <div className="flex gap-2">
                  <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="EISMA:DOC:…" className={input} aria-label="Kod dokumentu" />
                  <button type="submit" className={iconBtn} aria-label="Szukaj dokumentu po kodzie" title="Szukaj">
                    <Search className="w-4 h-4" />
                  </button>
                  {canUseCamera && (
                    <button type="button" onClick={() => setCameraOpen(true)} className={iconBtn} aria-label="Skanuj kod aparatem" title="Skanuj aparatem">
                      <Camera className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
              }}
              className={
                'rounded-xl border-2 border-dashed p-6 text-center transition-colors ' +
                (dragOver ? (isDarkMode ? 'border-amber-500 bg-amber-500/5' : 'border-indigo-500 bg-indigo-50') : isDarkMode ? 'border-white/15' : 'border-slate-300')
              }
            >
              <ScanText className={'w-8 h-8 mx-auto mb-2 ' + accent} />
              <p className={'text-sm font-semibold ' + strong}>Przeciągnij tutaj skany (JPG, PNG) lub pliki PDF</p>
              <p className={'text-xs mt-1 mb-3 ' + muted}>Na telefonie możesz od razu zrobić zdjęcie dokumentu.</p>
              <button type="button" onClick={() => fileRef.current?.click()} className={btn + primary + ' mx-auto'}>
                <Upload className="w-4 h-4" /> Wgraj skany
              </button>
              {/* S12: import transkrypcji i podsumowań z Plaud */}
              <button type="button" onClick={() => plaudRef.current?.click()} className={btn + 'border ' + secondary + ' mx-auto mt-2'}>
                <Mic className="w-4 h-4" /> Wgraj transkrypcję z Plaud
              </button>
              <input
                ref={plaudRef}
                type="file"
                multiple
                accept=".txt,.md,.srt,.vtt,.docx,.pdf,.json"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length) addFiles(e.target.files, 'plaud');
                  e.target.value = '';
                }}
              />
              <p className={'text-[11px] mt-2 max-w-md mx-auto ' + muted}>
                Plaud: w aplikacji lub na stronie Plaud wyeksportuj transkrypcję (TXT, DOCX, SRT, PDF) albo podsumowanie (TXT, Markdown, DOCX, PDF) i wgraj plik tutaj — tekst trafi do folderu context.
              </p>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.pdf,.txt,.md,.srt,.vtt,.docx,.json"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length) addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          {/* Lista skanów */}
          {scans.length === 0 ? (
            <div className={'p-8 rounded-2xl border text-center text-sm ' + card + ' ' + muted}>
              <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-60" />
              Brak dokumentów. Wgraj pierwszy skan, aby zobaczyć rozpoznany tekst.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {scans.map((s) => {
                const prog = progress[s.id];
                const ctx = context.find((c) => c.docId === s.id);
                return (
                  <div key={s.id} className={'p-4 rounded-2xl border shadow-sm flex flex-col gap-3 ' + card}>
                    <div className="flex items-start gap-3">
                      <div className={'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ' + (isDarkMode ? 'bg-white/5' : 'bg-slate-100')}>
                        <FileText className={'w-5 h-5 ' + accent} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={'text-sm font-bold break-words ' + strong}>{s.name}</p>
                        <p className={'text-[11px] ' + muted}>
                          {fmtSize(s.size)} · {fmtDate(s.createdAt)}
                        </p>
                        <p className={'text-[11px] ' + muted}>{companyName(s.companyId)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {statusChip(s)}
                      {ctx && <span className={'text-[10px] ' + muted}>{ctx.text.length.toLocaleString('pl-PL')} znaków{ctx.confidence ? ' · pewność ' + ctx.confidence + '%' : ''}</span>}
                    </div>
                    {prog && (
                      <div>
                        <div className={'h-1.5 rounded-full overflow-hidden ' + (isDarkMode ? 'bg-white/10' : 'bg-slate-200')}>
                          <div className={'h-full ' + (isDarkMode ? 'bg-amber-500' : 'bg-indigo-600')} style={{ width: Math.round(prog.fraction * 100) + '%' }} />
                        </div>
                        <p className={'text-[10px] mt-1 flex items-center gap-1 ' + muted}>
                          <Loader2 className="w-3 h-3 animate-spin" /> {prog.label}
                        </p>
                      </div>
                    )}
                    {s.status === 'błąd' && (
                      <p className="text-[11px] text-red-500 flex items-start gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {s.error}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-auto">
                      <button type="button" onClick={() => setPreview(s)} className={btn + 'border ' + secondary} title="Podgląd oryginału">
                        <Eye className="w-3.5 h-3.5" /> Oryginał
                      </button>
                      {ctx && (
                        <button type="button" onClick={() => setTextView(ctx)} className={btn + 'border ' + secondary} title="Rozpoznany tekst">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Tekst
                        </button>
                      )}
                      <button type="button" onClick={() => setQrFor(s)} className={btn + 'border ' + secondary} title="Kod QR do oznaczenia dokumentu">
                        <QrCode className="w-3.5 h-3.5" /> QR
                      </button>
                      {(s.status === 'błąd' || s.status === 'gotowy') && (
                        <button type="button" onClick={() => processScan(s)} className={iconBtn} aria-label="Rozpoznaj tekst ponownie" title="Rozpoznaj ponownie">
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button type="button" onClick={() => setToDelete(s)} className={iconBtn + ' hover:text-red-500'} aria-label={'Usuń dokument ' + s.name} title="Usuń">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'context' && (
        <div className={'p-5 rounded-2xl border shadow-sm space-y-4 ' + card}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <p className={'text-sm font-bold ' + strong}>
                {context.length} dokumentów · {totalChars.toLocaleString('pl-PL')} znaków
              </p>
              <p className={'text-xs ' + muted}>
                Folder context to tekst rozpoznany z Twoich dokumentów. Asystent AI Firmoskopu będzie odpowiadał na pytania wyłącznie na jego podstawie.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!context.length} onClick={() => exportContext('txt')} className={btn + 'border disabled:opacity-40 ' + secondary}>
                <Download className="w-3.5 h-3.5" /> Pobierz folder (TXT)
              </button>
              <button type="button" disabled={!context.length} onClick={() => exportContext('json')} className={btn + 'border disabled:opacity-40 ' + secondary}>
                <Download className="w-3.5 h-3.5" /> Pobierz folder (JSON)
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className={'w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ' + muted} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Szukaj w treści dokumentów…" className={input + ' pl-9'} aria-label="Szukaj w folderze context" />
          </div>
          {filteredContext.length === 0 ? (
            <p className={'text-sm text-center py-6 ' + muted}>{context.length ? 'Brak wyników wyszukiwania.' : 'Folder context jest pusty. Wgraj skan w zakładce „Skany”.'}</p>
          ) : (
            <ul className="space-y-2">
              {filteredContext.map((c) => (
                <li key={c.id} className={'p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ' + inner}>
                  <div className="min-w-0 flex-1">
                    <p className={'text-sm font-semibold break-words ' + strong}>{c.title}</p>
                    <p className={'text-[11px] ' + muted}>
                      {fmtDate(c.createdAt)} · {companyName(c.companyId)} · {methodLabel(c)} · {c.text.length.toLocaleString('pl-PL')} znaków
                    </p>
                    <p className={'text-xs mt-1 line-clamp-2 ' + muted}>{c.text.slice(0, 240)}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => setTextView(c)} className={btn + 'border ' + secondary}>
                      <Eye className="w-3.5 h-3.5" /> Pokaż
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadBlob(new Blob([c.text], { type: 'text/plain;charset=utf-8' }), safeName(c.title) + '.txt')}
                      className={iconBtn}
                      aria-label={'Pobierz tekst ' + c.title}
                      title="Pobierz .txt"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Podgląd oryginału */}
      {preview && (
        <div className={overlay} onClick={() => setPreview(null)}>
          <div role="dialog" aria-modal="true" aria-label={'Podgląd: ' + preview.name} className={modal} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 p-4 border-b border-inherit">
              <p className={'text-sm font-bold break-words ' + strong}>{preview.name}</p>
              <div className="flex gap-2 shrink-0">
                <button type="button" onClick={() => downloadBlob(preview.blob, preview.name)} className={btn + 'border ' + secondary}>
                  <Download className="w-3.5 h-3.5" /> Pobierz oryginał
                </button>
                <button type="button" onClick={() => setPreview(null)} className={iconBtn} aria-label="Zamknij podgląd">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-3 min-h-[50vh]">
              {previewUrl &&
                (isPdf(preview) ? (
                  <iframe src={previewUrl} title={preview.name} className="w-full h-[70vh] rounded-lg bg-white" />
                ) : (
                  <img src={previewUrl} alt={preview.name} className="max-w-full mx-auto rounded-lg" />
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Rozpoznany tekst */}
      {textView && (
        <div className={overlay} onClick={() => setTextView(null)}>
          <div role="dialog" aria-modal="true" aria-label={'Tekst: ' + textView.title} className={modal} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 p-4 border-b border-inherit">
              <div className="min-w-0">
                <p className={'text-sm font-bold break-words ' + strong}>{textView.title}</p>
                <p className={'text-[11px] ' + muted}>{methodLabel(textView, true)}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(textView.text).then(
                      () => showNotice('Skopiowano', 'Tekst dokumentu jest w schowku.'),
                      () => showNotice('Kopiowanie', 'Nie udało się skopiować — zaznacz tekst ręcznie.')
                    );
                  }}
                  className={btn + 'border ' + secondary}
                >
                  <Copy className="w-3.5 h-3.5" /> Kopiuj
                </button>
                <button type="button" onClick={() => setTextView(null)} className={iconBtn} aria-label="Zamknij">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className={'flex-1 overflow-auto p-4 text-xs whitespace-pre-wrap font-mono ' + strong}>{textView.text}</pre>
          </div>
        </div>
      )}

      {/* Kod QR */}
      {qrFor && (
        <div className={overlay} onClick={() => setQrFor(null)}>
          <div role="dialog" aria-modal="true" aria-label={'Kod QR: ' + qrFor.name} className={modal + ' max-w-lg'} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 p-4 border-b border-inherit">
              <p className={'text-sm font-bold ' + strong}>Kod QR dokumentu</p>
              <button type="button" onClick={() => setQrFor(null)} className={iconBtn} aria-label="Zamknij">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-auto">
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <div className="w-48 h-48 bg-white rounded-lg p-2 shrink-0 flex items-center justify-center">
                  {qrSvg ? <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: qrSvg }} /> : <Loader2 className="w-6 h-6 animate-spin text-slate-500" />}
                </div>
                <div className="text-xs space-y-1 min-w-0">
                  <p className={'font-bold break-words ' + strong}>{qrFor.name}</p>
                  <p className={muted}>{companyName(qrFor.companyId)}</p>
                  <p className={'font-mono break-all ' + muted}>{QR_PREFIX + qrFor.id}</p>
                  <p className={muted}>Naklej kod na segregator lub papierowy dokument. Zeskanowanie kodu w Firmoskopie od razu otwiera ten dokument.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!qrSvg}
                  onClick={() => downloadBlob(new Blob([qrSvg], { type: 'image/svg+xml' }), 'QR_' + safeName(qrFor.name) + '.svg')}
                  className={btn + 'border disabled:opacity-40 ' + secondary}
                >
                  <Download className="w-3.5 h-3.5" /> SVG (wektor)
                </button>
                <button
                  type="button"
                  disabled={!qrSvg}
                  onClick={async () => downloadBlob(await svgToPng(qrSvg, 1024), 'QR_' + safeName(qrFor.name) + '.png')}
                  className={btn + 'border disabled:opacity-40 ' + secondary}
                >
                  <Download className="w-3.5 h-3.5" /> PNG 1024 px
                </button>
                <button
                  type="button"
                  disabled={!qrSvg}
                  onClick={() =>
                    downloadBlob(
                      new Blob([labelSvg(qrSvg, qrFor.name, companyName(qrFor.companyId), QR_PREFIX + qrFor.id)], { type: 'image/svg+xml' }),
                      'Etykieta_' + safeName(qrFor.name) + '.svg'
                    )
                  }
                  className={btn + primary + ' disabled:opacity-40'}
                >
                  <Download className="w-3.5 h-3.5" /> Etykieta do druku (70×30 mm)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aparat */}
      {cameraOpen && (
        <div className={overlay} onClick={() => setCameraOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Skanowanie kodu QR" className={modal + ' max-w-md'} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4">
              <p className={'text-sm font-bold ' + strong}>Skieruj aparat na kod QR</p>
              <button type="button" onClick={() => setCameraOpen(false)} className={iconBtn} aria-label="Zamknij aparat">
                <X className="w-4 h-4" />
              </button>
            </div>
            <video ref={videoRef} className="w-full rounded-b-2xl bg-black" playsInline muted />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        isDarkMode={isDarkMode}
        danger
        title="Usunąć dokument?"
        message={toDelete ? 'Dokument „' + toDelete.name + '” i jego tekst w folderze context zostaną usunięte z tego urządzenia. Tej operacji nie można cofnąć.' : ''}
        confirmLabel="Usuń dokument"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const rec = toDelete;
          setToDelete(null);
          if (rec) removeScan(rec);
        }}
      />
    </div>
  );
}
