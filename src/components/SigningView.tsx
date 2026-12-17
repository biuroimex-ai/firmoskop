import React, { useEffect, useRef, useState } from 'react';
import {
  PenTool, FileDown, Upload, Send, CheckCircle2, ShieldCheck, ShieldAlert, ExternalLink, Trash2, X, Loader2, Info, Smartphone, KeyRound, FileText,
} from 'lucide-react';
import { ConfirmDialog, showNotice } from './AppDialog';
import {
  SigningDoc, SignMethod, ProofKind, STATUS_STEPS, PROOF_LABELS, FORMAT_LABELS, MOBYWATEL_MAX_BYTES, LINKS,
  listSigningDocs, putSigningDoc, deleteSigningDoc, newSigningId, toStoredFile, downloadBlob, safeFileName, formatSize,
  buildLetterPdf, detectSignature, readProofInfo,
} from '../utils/signing';

const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ';

function styles(isDarkMode: boolean) {
  return {
    card: isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]',
    inner: isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200',
    muted: isDarkMode ? 'text-zinc-400' : 'text-slate-600',
    accent: isDarkMode ? 'text-amber-500' : 'text-indigo-600',
    primary: isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white',
    secondary: isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100',
    input: isDarkMode ? 'bg-black/40 border-white/15 text-slate-100' : 'bg-white border-slate-300 text-slate-900',
  };
}

const caseLabel = (c: any) => (c ? (c.signature ? c.signature + ' — ' : '') + (c.title || 'Sprawa') : 'Sprawa usunięta');
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' }) : '—');

/* ===================== Instrukcja podpisu ===================== */

function SignHelp({ isDarkMode, size }: { isDarkMode: boolean; size?: number }) {
  const s = styles(isDarkMode);
  const tooBig = size !== undefined && size > MOBYWATEL_MAX_BYTES;
  return (
    <div className={'grid grid-cols-1 md:grid-cols-2 gap-3 text-xs'}>
      <div className={'p-3 rounded-lg border ' + s.inner}>
        <div className="flex items-center gap-2 font-bold mb-1"><Smartphone className={'w-4 h-4 ' + s.accent} /> mObywatel — bezpłatnie</div>
        <ol className={'list-decimal ml-4 space-y-0.5 ' + s.muted}>
          <li>Prześlij ten PDF na telefon.</li>
          <li>W aplikacji mObywatel wybierz podpisywanie dokumentu i wskaż plik.</li>
          <li>Zatwierdź podpis i zapisz podpisany PDF.</li>
          <li>Wgraj go tutaj przyciskiem „Wgraj podpisany plik”.</li>
        </ol>
        <p className={'mt-2 ' + s.muted}>Podpis kwalifikowany, 5 podpisów w miesiącu bez opłat, tylko pliki PDF (do 5 MB).</p>
        {tooBig && <p className="mt-1 text-orange-500 font-semibold">Ten plik ma więcej niż 5 MB — mObywatel może go nie przyjąć.</p>}
        <a href={LINKS.mobywatelFaq} target="_blank" rel="noopener noreferrer" className={'inline-flex items-center gap-1 mt-2 underline ' + s.accent}>
          Pytania i odpowiedzi (gov.pl) <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <div className={'p-3 rounded-lg border ' + s.inner}>
        <div className="flex items-center gap-2 font-bold mb-1"><KeyRound className={'w-4 h-4 ' + s.accent} /> Zewnętrzny dostawca podpisu kwalifikowanego</div>
        <ol className={'list-decimal ml-4 space-y-0.5 ' + s.muted}>
          <li>Otwórz PDF w programie do podpisu dostawcy (karta, chmura lub aplikacja).</li>
          <li>Dla PDF wybierz format PAdES (podpis wewnątrz pliku).</li>
          <li>Zapisz podpisany plik i wgraj go tutaj.</li>
        </ol>
        <p className={'mt-2 ' + s.muted}>Przyjmujemy też XAdES (.xml/.xades), CAdES (.p7s/.p7m) i ASiC.</p>
      </div>
    </div>
  );
}

/* ===================== Okno: pismo → PDF do podpisu (używane w Generatorze pism) ===================== */

interface PrepareProps {
  open: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  text: string;
  defaultTitle: string;
  cases: any[];
  defaultCaseId?: string;
}

export function PrepareForSigning({ open, onClose, isDarkMode, text, defaultTitle, cases, defaultCaseId }: PrepareProps) {
  const s = styles(isDarkMode);
  const [caseId, setCaseId] = useState(defaultCaseId || cases[0]?.id || '');
  const [title, setTitle] = useState(defaultTitle);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<SigningDoc | null>(null);

  useEffect(() => {
    if (open) {
      setCaseId(defaultCaseId || cases[0]?.id || '');
      setTitle(defaultTitle);
      setDone(null);
    }
  }, [open, defaultCaseId, defaultTitle, cases]);

  if (!open) return null;
  const kase = cases.find((c) => c.id === caseId);

  const create = async () => {
    setBusy(true);
    try {
      const pdf = await buildLetterPdf(text, { title, caseSignature: kase?.signature });
      const name = safeFileName(title + (kase?.signature ? '_' + kase.signature : '')) + '.pdf';
      const doc: SigningDoc = {
        id: newSigningId(),
        caseId,
        companyId: kase?.company_id,
        title: title.trim() || 'Pismo',
        createdAt: new Date().toISOString(),
        status: 'do_podpisu',
        original: await toStoredFile(new File([pdf], name, { type: 'application/pdf' }), name),
        proofs: [],
      };
      await putSigningDoc(doc);
      downloadBlob(pdf, name);
      setDone(doc);
    } catch (e) {
      showNotice('Nie utworzono PDF', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="eisma-prep-title">
      <div className={'w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 rounded-2xl border shadow-xl ' + s.card}>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 id="eisma-prep-title" className="text-base font-bold flex items-center gap-2"><PenTool className={'w-5 h-5 ' + s.accent} /> PDF do podpisu</h2>
          <button type="button" onClick={onClose} aria-label="Zamknij" className="p-1 rounded hover:bg-black/10 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        {!done ? (
          <>
            <label className="block text-xs font-semibold mb-1" htmlFor="eisma-prep-case">Sprawa</label>
            <select aria-label="Sprawa" id="eisma-prep-case" value={caseId} onChange={(e) => setCaseId(e.target.value)} className={'w-full mb-3 px-3 py-2 rounded-lg border text-sm ' + s.input}>
              {cases.length === 0 && <option value="">Brak spraw — dodaj sprawę w module Sprawy KPA</option>}
              {cases.map((c) => <option key={c.id} value={c.id}>{caseLabel(c)}</option>)}
            </select>
            <label className="block text-xs font-semibold mb-1" htmlFor="eisma-prep-title-in">Tytuł dokumentu</label>
            <input aria-label="Tytuł dokumentu" id="eisma-prep-title-in" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={'w-full mb-3 px-3 py-2 rounded-lg border text-sm ' + s.input} />
            <p className={'text-xs mb-4 ' + s.muted}>
              PDF powstaje w przeglądarce z bieżącej treści pisma i zostaje zapisany przy sprawie na tym urządzeniu. Nigdzie go nie wysyłamy.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={onClose} className={btn + 'border ' + s.secondary}>Anuluj</button>
              <button type="button" onClick={create} disabled={busy || !caseId || !text.trim()} className={btn + s.primary}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />} Utwórz PDF do podpisu
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start gap-2 mb-4 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>Pobrano <b>{done.original.name}</b> ({formatSize(done.original.size)}). Dokument czeka na podpis w module <b>Podpis i e-Doręczenia</b>.</span>
            </div>
            <SignHelp isDarkMode={isDarkMode} size={done.original.size} />
            <div className="flex justify-end mt-4">
              <button type="button" onClick={onClose} className={btn + s.primary}>Gotowe</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ===================== Moduł: Podpis i e-Doręczenia ===================== */

interface ViewProps {
  isDarkMode: boolean;
  cases: any[];
}

export default function SigningView({ isDarkMode, cases }: ViewProps) {
  const s = styles(isDarkMode);
  const [docs, setDocs] = useState<SigningDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<SigningDoc | null>(null);
  const [sendFor, setSendFor] = useState<SigningDoc | null>(null);
  const [helpFor, setHelpFor] = useState<string | null>(null);
  const [newCase, setNewCase] = useState('');
  const ownPdfRef = useRef<HTMLInputElement>(null);

  const reload = async () => {
    try {
      const list = await listSigningDocs();
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setDocs(list);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { reload(); }, []);

  const save = async (d: SigningDoc) => { await putSigningDoc(d); await reload(); };
  const caseOf = (id: string) => cases.find((c) => c.id === id);
  const shown = docs.filter((d) => filter === 'all' || d.caseId === filter);

  // Własny PDF (np. pismo z innego programu)
  const addOwnPdf = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    const caseId = newCase || cases[0]?.id || '';
    if (!f.name.toLowerCase().endsWith('.pdf')) { showNotice('To nie jest PDF', 'Do podpisu wgraj plik PDF.'); return; }
    const det = await detectSignature(f, f.name);
    const base: SigningDoc = {
      id: newSigningId(), caseId, companyId: caseOf(caseId)?.company_id, title: f.name.replace(/\.pdf$/i, ''),
      createdAt: new Date().toISOString(), status: 'do_podpisu', original: await toStoredFile(f, f.name), proofs: [],
    };
    if (det.format !== 'brak') {
      base.signed = { ...(await toStoredFile(f, f.name)), format: det.format, signingTime: det.signingTime, signerName: det.signerName };
      base.status = 'podpisany';
    }
    await save(base);
    if (ownPdfRef.current) ownPdfRef.current.value = '';
  };

  const uploadSigned = async (d: SigningDoc, files: FileList | null, input: HTMLInputElement) => {
    const f = files?.[0];
    if (!f) return;
    setBusyId(d.id);
    try {
      const det = await detectSignature(f, f.name);
      if (det.format === 'brak') {
        showNotice('Nie wykryto podpisu', 'W pliku „' + f.name + '” nie ma podpisu elektronicznego. Upewnij się, że wgrywasz plik zapisany po podpisaniu (w mObywatelu lub programie dostawcy).');
        return;
      }
      await save({ ...d, signed: { ...(await toStoredFile(f, f.name)), format: det.format, signingTime: det.signingTime, signerName: det.signerName }, status: d.status === 'do_podpisu' ? 'podpisany' : d.status });
      showNotice('Zapisano podpisany plik', 'Wykryto: ' + FORMAT_LABELS[det.format] + '.' + (det.signingTime ? ' Czas podpisu w pliku: ' + det.signingTime + '.' : '') + '\n\nFirmoskop rozpoznaje podpis, ale nie sprawdza jego ważności. Ważność sprawdzisz bezpłatnie na podpis.gov.pl.');
    } finally {
      input.value = '';
      setBusyId(null);
    }
  };

  const uploadProof = async (d: SigningDoc, kind: ProofKind, files: FileList | null, input: HTMLInputElement) => {
    const f = files?.[0];
    if (!f) return;
    setBusyId(d.id);
    try {
      const info = await readProofInfo(f);
      const proof = { ...(await toStoredFile(f, f.name)), kind, messageId: info.messageId, eventTime: info.eventTime };
      let status = d.status;
      if (kind === 'dowod_otrzymania') status = 'doreczony';
      else if ((kind === 'dowod_wyslania' || kind === 'upo') && (status === 'do_podpisu' || status === 'podpisany')) status = 'wyslany';
      await save({ ...d, proofs: [...d.proofs, proof], status, sentAt: d.sentAt || (kind !== 'inny' ? today() : d.sentAt) });
    } finally {
      input.value = '';
      setBusyId(null);
    }
  };

  const removeProof = async (d: SigningDoc, idx: number) => {
    await save({ ...d, proofs: d.proofs.filter((_, i) => i !== idx) });
  };

  const stepIndex = (st: string) => STATUS_STEPS.findIndex((x) => x.key === st);

  return (
    <div className="space-y-6">
      <div className={'p-5 rounded-2xl border shadow-sm ' + s.card}>
        <div className="flex items-center gap-2 mb-1">
          <PenTool className={'w-5 h-5 ' + s.accent} />
          <h2 className="text-lg font-bold">Podpis i e-Doręczenia</h2>
        </div>
        <p className={'text-sm mb-4 ' + s.muted}>
          Pismo z Generatora → PDF do podpisu → podpisany plik → dowody wysłania i doręczenia, wszystko przy sprawie.
          Firmoskop nie składa podpisu i nie wysyła pism: podpisujesz w mObywatelu lub u dostawcy podpisu kwalifikowanego, wysyłasz ze swojej skrzynki e-Doręczeń.
        </p>
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-semibold mb-1" htmlFor="eisma-sig-filter">Pokaż dokumenty</label>
            <select aria-label="Pokaż dokumenty" id="eisma-sig-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className={'w-full px-3 py-2 rounded-lg border text-sm ' + s.input}>
              <option value="all">Wszystkie sprawy</option>
              {cases.map((c) => <option key={c.id} value={c.id}>{caseLabel(c)}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-semibold mb-1" htmlFor="eisma-sig-newcase">Własny PDF dołącz do sprawy</label>
            <div className="flex gap-2">
              <select aria-label="Własny PDF dołącz do sprawy" id="eisma-sig-newcase" value={newCase || cases[0]?.id || ''} onChange={(e) => setNewCase(e.target.value)} className={'flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm ' + s.input}>
                {cases.map((c) => <option key={c.id} value={c.id}>{caseLabel(c)}</option>)}
              </select>
              <button type="button" onClick={() => ownPdfRef.current?.click()} disabled={!cases.length} className={btn + 'border shrink-0 ' + s.secondary}>
                <Upload className="w-4 h-4" /> Wgraj PDF
              </button>
              <input ref={ownPdfRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => addOwnPdf(e.target.files)} />
            </div>
          </div>
        </div>
        <p className={'text-[11px] mt-3 flex gap-1 ' + s.muted}>
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          Pliki (PDF, podpisane dokumenty, dowody) są przechowywane tylko w tej przeglądarce. Zrób kopię ważnych dokumentów — wyczyszczenie danych przeglądarki je usunie.
        </p>
      </div>

      {loading ? (
        <div className={'text-sm ' + s.muted}>Wczytywanie…</div>
      ) : shown.length === 0 ? (
        <div className={'p-6 rounded-2xl border text-sm text-center ' + s.card}>
          <FileText className={'w-8 h-8 mx-auto mb-2 ' + s.muted} />
          Brak dokumentów. Utwórz pismo w <b>Szablonach pism</b> i kliknij <b>PDF do podpisu</b> albo wgraj własny PDF.
        </div>
      ) : (
        shown.map((d) => {
          const k = caseOf(d.caseId);
          const idx = stepIndex(d.status);
          const busy = busyId === d.id;
          return (
            <article key={d.id} className={'p-5 rounded-2xl border shadow-sm ' + s.card} aria-label={'Dokument ' + d.title}>
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold break-words">{d.title}</h3>
                  <p className={'text-xs ' + s.muted}>{caseLabel(k)}{k?.authority_name ? ' · ' + k.authority_name : ''} · utworzono {fmtDate(d.createdAt)}</p>
                </div>
                <button type="button" onClick={() => setToDelete(d)} aria-label={'Usuń dokument ' + d.title} className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>

              <ol className="grid grid-cols-2 sm:grid-cols-4 gap-1 mb-4" aria-label="Etap">
                {STATUS_STEPS.map((st, i) => (
                  <li
                    key={st.key}
                    aria-current={i === idx ? 'step' : undefined}
                    className={'text-[11px] font-bold text-center px-2 py-1 rounded-md border ' + (i < idx ? 'border-emerald-500/40 text-emerald-500' : i === idx ? 'border-transparent ' + s.primary : (isDarkMode ? 'border-white/10 text-zinc-500' : 'border-slate-200 text-slate-400'))}
                  >
                    {i + 1}. {st.label}
                  </li>
                ))}
              </ol>

              {/* 1. Dokument do podpisu */}
              <div className={'p-3 rounded-lg border mb-3 ' + s.inner}>
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  <div className="text-sm min-w-0"><b>Do podpisu:</b> <span className="break-all">{d.original.name}</span> <span className={s.muted}>({formatSize(d.original.size)})</span></div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => downloadBlob(d.original.blob, d.original.name)} className={btn + 'border ' + s.secondary}><FileDown className="w-4 h-4" /> Pobierz PDF</button>
                    <button type="button" onClick={() => setHelpFor(helpFor === d.id ? null : d.id)} aria-expanded={helpFor === d.id} className={btn + 'border ' + s.secondary}><Info className="w-4 h-4" /> Jak podpisać</button>
                  </div>
                </div>
                {helpFor === d.id && <div className="mt-3"><SignHelp isDarkMode={isDarkMode} size={d.original.size} /></div>}
              </div>

              {/* 2. Podpis */}
              <div className={'p-3 rounded-lg border mb-3 ' + s.inner}>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <label className="text-xs font-semibold" htmlFor={'m-' + d.id}>Sposób podpisu:</label>
                  <select aria-label="Sposób podpisu:" id={'m-' + d.id} value={d.method || ''} onChange={(e) => save({ ...d, method: (e.target.value || undefined) as SignMethod | undefined })} className={'px-2 py-1 rounded-lg border text-xs ' + s.input}>
                    <option value="">— wybierz —</option>
                    <option value="mobywatel">mObywatel (bezpłatnie, 5 / miesiąc)</option>
                    <option value="kwalifikowany">Zewnętrzny dostawca podpisu kwalifikowanego</option>
                  </select>
                </div>
                {d.signed ? (
                  <div className="text-sm">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <b>Podpisany:</b> <span className="break-all">{d.signed.name}</span> <span className={s.muted}>({formatSize(d.signed.size)})</span>
                        <div className={'text-xs ' + s.muted}>
                          {FORMAT_LABELS[d.signed.format]}{d.signed.signingTime ? ' · czas w pliku: ' + d.signed.signingTime : ''}{d.signed.signerName ? ' · ' + d.signed.signerName : ''}
                        </div>
                        <div className={'text-[11px] font-mono break-all ' + s.muted}>SHA-256: {d.signed.sha256.slice(0, 16)}…</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <button type="button" onClick={() => downloadBlob(d.signed!.blob, d.signed!.name)} className={btn + 'border ' + s.secondary}><FileDown className="w-4 h-4" /> Pobierz podpisany</button>
                      <a href={LINKS.verifyGov} target="_blank" rel="noopener noreferrer" className={btn + 'border ' + s.secondary}><ExternalLink className="w-4 h-4" /> Sprawdź ważność (podpis.gov.pl)</a>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-sm">
                    <ShieldAlert className="w-4 h-4 mt-0.5 text-orange-500 shrink-0" />
                    <span className={s.muted}>Czeka na podpis. Po podpisaniu wgraj plik (PDF z podpisem PAdES, .xades, .p7s lub .asice).</span>
                  </div>
                )}
                <label className={btn + 'border mt-2 w-fit ' + s.secondary + (busy ? ' opacity-50 pointer-events-none' : '')}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {d.signed ? 'Wgraj ponownie podpisany plik' : 'Wgraj podpisany plik'}
                  <input type="file" className="hidden" accept=".pdf,.xml,.xades,.p7s,.p7m,.asice,.asics,.sce,.zip" onChange={(e) => uploadSigned(d, e.target.files, e.target)} />
                </label>
              </div>

              {/* 3. Wysyłka i dowody */}
              <div className={'p-3 rounded-lg border ' + s.inner}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-sm">
                    <b>Wysyłka:</b>{' '}
                    {d.sentAt ? (
                      <span>{d.sentAt} · {d.channel === 'epuap' ? 'ePUAP' : d.channel === 'poczta' ? 'poczta' : d.channel === 'inny' ? 'inny kanał' : 'e-Doręczenia'}{d.recipient ? ' → ' + d.recipient : ''}</span>
                    ) : (
                      <span className={s.muted}>jeszcze nie wysłano</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setSendFor(d)} disabled={!d.signed} title={!d.signed ? 'Najpierw wgraj podpisany plik' : undefined} className={btn + 'border ' + s.secondary}><Send className="w-4 h-4" /> {d.sentAt ? 'Zmień dane wysyłki' : 'Oznacz jako wysłane'}</button>
                    <a href={LINKS.eDoreczenia} target="_blank" rel="noopener noreferrer" className={btn + 'border ' + s.secondary}><ExternalLink className="w-4 h-4" /> e-Doręczenia</a>
                  </div>
                </div>

                {d.proofs.length > 0 && (
                  <ul className="space-y-1 mb-2">
                    {d.proofs.map((p, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-2 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <b>{PROOF_LABELS[p.kind]}</b>
                        <span className="break-all">{p.name}</span>
                        {p.eventTime && <span className={s.muted}>· {p.eventTime}</span>}
                        {p.messageId && <span className={'font-mono break-all ' + s.muted}>· ID {p.messageId}</span>}
                        <button type="button" onClick={() => downloadBlob(p.blob, p.name)} className={'underline ' + s.accent}>pobierz</button>
                        <button type="button" onClick={() => removeProof(d, i)} aria-label={'Usuń dowód ' + p.name} className="text-red-500 underline">usuń</button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap gap-2">
                  {(['dowod_wyslania', 'dowod_otrzymania', 'upo'] as ProofKind[]).map((kind) => (
                    <label key={kind} className={btn + 'border ' + s.secondary + (busy ? ' opacity-50 pointer-events-none' : '')}>
                      <Upload className="w-4 h-4" /> Wgraj {kind === 'upo' ? 'UPO' : PROOF_LABELS[kind].split(' (')[0].toLowerCase()}
                      <input type="file" className="hidden" accept=".xml,.pdf,.zip" onChange={(e) => uploadProof(d, kind, e.target.files, e.target)} />
                    </label>
                  ))}
                </div>
              </div>
            </article>
          );
        })
      )}

      {sendFor && <SendDialog doc={sendFor} isDarkMode={isDarkMode} recipientHint={caseOf(sendFor.caseId)?.authority_name || ''} onClose={() => setSendFor(null)} onSave={async (patch) => { await save({ ...sendFor, ...patch }); setSendFor(null); }} />}

      <ConfirmDialog
        open={!!toDelete}
        isDarkMode={isDarkMode}
        danger
        title="Usunąć dokument?"
        message={'Z tego urządzenia zostaną usunięte: PDF do podpisu, podpisany plik i wszystkie dowody dla „' + (toDelete?.title || '') + '”.'}
        confirmLabel="Usuń"
        secondStep={{ title: 'Czy na pewno?', message: 'Tej operacji nie można cofnąć. Jeśli nie masz kopii, pobierz pliki przed usunięciem.' }}
        onConfirm={async () => { if (toDelete) { await deleteSigningDoc(toDelete.id); await reload(); } setToDelete(null); }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

/* ===================== Okno: dane wysyłki ===================== */

function SendDialog({ doc, isDarkMode, recipientHint, onClose, onSave }: {
  doc: SigningDoc; isDarkMode: boolean; recipientHint: string; onClose: () => void; onSave: (p: Partial<SigningDoc>) => void;
}) {
  const s = styles(isDarkMode);
  const [sentAt, setSentAt] = useState(doc.sentAt || today());
  const [channel, setChannel] = useState<SigningDoc['channel']>(doc.channel || 'e-doreczenia');
  const [recipient, setRecipient] = useState(doc.recipient || recipientHint);
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="eisma-send-title">
      <div className={'w-full max-w-md p-5 rounded-2xl border shadow-xl ' + s.card}>
        <h2 id="eisma-send-title" className="text-base font-bold mb-3 flex items-center gap-2"><Send className={'w-5 h-5 ' + s.accent} /> Dane wysyłki</h2>
        <label className="block text-xs font-semibold mb-1" htmlFor="eisma-send-date">Data wysłania</label>
        <input aria-label="Data wysłania" id="eisma-send-date" type="date" value={sentAt} onChange={(e) => setSentAt(e.target.value)} className={'w-full mb-3 px-3 py-2 rounded-lg border text-sm ' + s.input} />
        <label className="block text-xs font-semibold mb-1" htmlFor="eisma-send-ch">Kanał</label>
        <select aria-label="Kanał" id="eisma-send-ch" value={channel} onChange={(e) => setChannel(e.target.value as SigningDoc['channel'])} className={'w-full mb-3 px-3 py-2 rounded-lg border text-sm ' + s.input}>
          <option value="e-doreczenia">e-Doręczenia</option>
          <option value="epuap">ePUAP</option>
          <option value="poczta">Poczta / osobiście</option>
          <option value="inny">Inny</option>
        </select>
        <label className="block text-xs font-semibold mb-1" htmlFor="eisma-send-to">Odbiorca (urząd lub adres do doręczeń elektronicznych)</label>
        <input aria-label="Odbiorca (urząd lub adres do doręczeń elektronicznych)" id="eisma-send-to" value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={160} className={'w-full mb-4 px-3 py-2 rounded-lg border text-sm ' + s.input} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btn + 'border ' + s.secondary}>Anuluj</button>
          <button
            type="button"
            disabled={!sentAt}
            onClick={() => onSave({ sentAt, channel, recipient: recipient.trim(), status: doc.status === 'doreczony' ? 'doreczony' : 'wyslany' })}
            className={btn + s.primary}
          >
            Zapisz
          </button>
        </div>
      </div>
    </div>
  );
}
