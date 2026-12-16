/**
 * Audyt 16.12: Regulamin i Polityka prywatności pod stałymi adresami (/regulamin, /polityka-prywatnosci).
 */
import React from 'react';
import { LEGAL_TEXTS, LEGAL_TITLES, LEGAL_VERSION, LegalDocKey } from '../utils/legal';

export const LEGAL_PATHS: Record<string, LegalDocKey> = {
  '/regulamin': 'terms',
  '/polityka-prywatnosci': 'privacy',
};

export function legalDocFromPath(pathname: string): LegalDocKey | null {
  const p = pathname.replace(/\/+$/, '') || '/';
  return LEGAL_PATHS[p] || null;
}

function renderText(text: string) {
  const out: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((t, i) => <li key={i}>{t}</li>);
    out.push(list.ordered ? <ol key={'l' + out.length} className="list-decimal pl-6 space-y-1">{items}</ol> : <ul key={'l' + out.length} className="list-disc pl-6 space-y-1">{items}</ul>);
    list = null;
  };
  text.split('\n').forEach((line) => {
    const l = line.trim();
    if (!l) { flush(); return; }
    if (l.startsWith('## ')) { flush(); out.push(<h2 key={'h' + out.length} className="text-lg font-bold mt-8 mb-2">{l.slice(3)}</h2>); return; }
    const ol = l.match(/^\d+\.\s+(.*)$/);
    if (l.startsWith('- ') || ol) {
      const ordered = !!ol;
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] }; }
      list.items.push(ordered ? ol![1] : l.slice(2));
      return;
    }
    flush();
    out.push(<p key={'p' + out.length} className="leading-relaxed">{l}</p>);
  });
  flush();
  return out;
}

export default function LegalPage({ doc, isDarkMode }: { doc: LegalDocKey; isDarkMode: boolean }) {
  const other: LegalDocKey = doc === 'terms' ? 'privacy' : 'terms';
  const otherHref = other === 'terms' ? '/regulamin' : '/polityka-prywatnosci';
  React.useEffect(() => { document.title = LEGAL_TITLES[doc] + ' — Firmoskop'; }, [doc]);
  return (
    <div className={'min-h-screen ' + (isDarkMode ? 'bg-[#0b0b0b] text-slate-200' : 'bg-white text-slate-800')}>
      <header className={'border-b ' + (isDarkMode ? 'border-white/10' : 'border-slate-200')}>
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <a href="/" className="text-xl font-bold tracking-tight">Firmo<span className="text-amber-500">skop</span></a>
          <a href={otherHref} className="ml-auto text-sm underline">{LEGAL_TITLES[other]}</a>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-3 text-[15px]">
        <h1 className="text-2xl font-bold">{LEGAL_TITLES[doc]} Firmoskop</h1>
        <p className={'text-sm ' + (isDarkMode ? 'text-slate-400' : 'text-slate-600')}>{LEGAL_VERSION}</p>
        {renderText(LEGAL_TEXTS[doc])}
        <p className="pt-8"><a href="/" className="underline">← Strona główna Firmoskop</a></p>
      </main>
    </div>
  );
}
