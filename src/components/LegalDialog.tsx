import React, { useEffect, useRef, useState } from 'react';
import { X, Download, FileText, AlertTriangle } from 'lucide-react';
import { LEGAL_DRAFT, LEGAL_EVENT, LEGAL_TEXTS, LEGAL_TITLES, LEGAL_VERSION, LegalDocKey, openLegal } from '../utils/legal';

/** Prosty renderer: „## ” nagłówek, „- ” punkt listy, reszta akapity. */
function renderText(text: string, isDarkMode: boolean) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: string) => {
    if (list.length) {
      out.push(
        <ul key={key} className="list-disc ml-5 space-y-1 mb-3">
          {list.map((li, i) => <li key={i}>{li}</li>)}
        </ul>,
      );
      list = [];
    }
  };
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (line.startsWith('- ')) {
      list.push(line.slice(2));
      return;
    }
    flush('ul' + i);
    if (!line) return;
    if (line.startsWith('## ')) {
      out.push(<h3 key={i} className={'text-sm font-bold mt-4 mb-1 ' + (isDarkMode ? 'text-white' : 'text-slate-900')}>{line.slice(3)}</h3>);
    } else {
      out.push(<p key={i} className="mb-3">{line}</p>);
    }
  });
  flush('ul-end');
  return out;
}

/** Okno z Polityką prywatności lub Regulaminem; otwierane przez openLegal('privacy' | 'terms'). */
export function LegalHost({ isDarkMode }: { isDarkMode: boolean }) {
  const [doc, setDoc] = useState<LegalDocKey | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onOpen = (e: Event) => setDoc((e as CustomEvent<LegalDocKey>).detail);
    window.addEventListener(LEGAL_EVENT, onOpen);
    return () => window.removeEventListener(LEGAL_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!doc) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDoc(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc]);

  if (!doc) return null;
  const title = LEGAL_TITLES[doc];
  const text = LEGAL_TEXTS[doc];

  const download = () => {
    const body = 'Firmoskop — ' + title + '\n' + LEGAL_VERSION + (LEGAL_DRAFT ? ' (wersja robocza)' : '') + '\n\n' + text.replace(/^## /gm, '') + '\n';
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Firmoskop_' + (doc === 'privacy' ? 'Polityka_prywatnosci' : 'Regulamin') + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-700';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer border ' + (isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100');

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="eisma-legal-title" onClick={(e) => e.target === e.currentTarget && setDoc(null)}>
      <div className={'w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl border shadow-xl ' + card}>
        <div className={'flex items-center justify-between gap-3 px-5 py-4 border-b ' + (isDarkMode ? 'border-white/10' : 'border-slate-200')}>
          <h2 id="eisma-legal-title" className={'text-base font-bold flex items-center gap-2 ' + (isDarkMode ? 'text-white' : 'text-slate-900')}>
            <FileText className="w-5 h-5 text-amber-500" /> {title}
          </h2>
          <button ref={closeRef} type="button" onClick={() => setDoc(null)} aria-label="Zamknij" className="p-1 rounded cursor-pointer hover:bg-black/10"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-5 py-4 overflow-y-auto text-sm leading-relaxed">
          {LEGAL_DRAFT && (
            <div className="mb-4 p-3 rounded-lg border border-orange-500/40 bg-orange-500/10 text-xs flex gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
              <span>Wersja robocza ({LEGAL_VERSION}) przed weryfikacją prawną. Treść może się zmienić przed oficjalnym uruchomieniem.</span>
            </div>
          )}
          {renderText(text, isDarkMode)}
        </div>
        <div className={'flex flex-wrap justify-between gap-2 px-5 py-3 border-t ' + (isDarkMode ? 'border-white/10' : 'border-slate-200')}>
          <button type="button" onClick={() => setDoc(doc === 'privacy' ? 'terms' : 'privacy')} className={btn}>
            <FileText className="w-4 h-4" /> {doc === 'privacy' ? 'Regulamin' : 'Polityka prywatności'}
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={download} className={btn}><Download className="w-4 h-4" /> Pobierz .txt</button>
            <button type="button" onClick={() => setDoc(null)} className={'px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ' + (isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white')}>Zamknij</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dwa linki do dokumentów — do stopek i formularzy. */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <span className={className}>
      <a href="/polityka-prywatnosci" onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openLegal('privacy'); }} className="underline cursor-pointer">Polityka prywatności</a>
      {' · '}
      <a href="/regulamin" onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openLegal('terms'); }} className="underline cursor-pointer">Regulamin</a>
    </span>
  );
}
