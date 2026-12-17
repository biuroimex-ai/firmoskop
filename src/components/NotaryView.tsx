/**
 * S12: E-notariusz — sprawy notarialne spółki: lista kontrolna dokumentów, termin u notariusza,
 * numer aktu i repozytorium (CREWAN), termin zgłoszenia do KRS, pakiet danych dla kancelarii.
 */
import React, { useEffect, useState } from 'react';
import { Stamp, Plus, Pencil, Trash2, Copy, Download, CalendarClock, AlertTriangle, X, CheckSquare, Square } from 'lucide-react';
import { Company, NotarialMatter } from '../types';
import { NOTARY_TYPES, NOTARY_STATUSES, notaryType, krsDeadline, progress, notaryPackage, daysUntil } from '../utils/notary';
import { ConfirmDialog, showNotice } from './AppDialog';

interface NotaryViewProps {
  isDarkMode: boolean;
  companies: Company[];
  testDateStr: string;
  saveCompany: (c: Company) => void;
}

const uid = (p: string): string => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const clean = <T,>(o: T): T => JSON.parse(JSON.stringify(o));

function newMatter(typeKey: string): NotarialMatter {
  const t = notaryType(typeKey);
  return { id: uid('not'), type: t.key, title: t.label, status: 'przygotowanie', checklist: t.checklist.map((label) => ({ id: uid('chk'), label, done: false })) };
}

export default function NotaryView({ isDarkMode, companies, testDateStr, saveCompany }: NotaryViewProps) {
  const [companyId, setCompanyId] = useState<string>(companies[0]?.id || '');
  const [form, setForm] = useState<NotarialMatter | null>(null);
  const [newItem, setNewItem] = useState('');
  const [toDelete, setToDelete] = useState<NotarialMatter | null>(null);
  const [packageFor, setPackageFor] = useState<NotarialMatter | null>(null);

  useEffect(() => {
    if (!companies.find((c) => c.id === companyId) && companies[0]) setCompanyId(companies[0].id);
  }, [companies, companyId]);

  const company = companies.find((c) => c.id === companyId);
  const matters = (company?.notarial || []).slice().sort((a, b) => (a.appointmentDate || '9999').localeCompare(b.appointmentDate || '9999'));

  const saveMatter = (m: NotarialMatter) => {
    if (!company) return;
    const list = company.notarial || [];
    saveCompany(clean({ ...company, notarial: list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m] }));
  };
  const toggleItem = (m: NotarialMatter, id: string) => saveMatter({ ...m, checklist: m.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) });

  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ';
  const iconBtn = 'p-2 rounded-lg border cursor-pointer transition-colors ' + secondary;
  const input = 'w-full text-sm rounded-lg p-2 border outline-none ' + (isDarkMode ? 'bg-zinc-900 border-white/10 text-white' : 'bg-white border-slate-300 text-[#111827]');
  const accent = isDarkMode ? 'text-amber-500' : 'text-indigo-600';
  const bar = isDarkMode ? 'bg-amber-500' : 'bg-indigo-600';

  if (!companies.length) {
    return <div className={'p-8 rounded-2xl border text-center text-sm ' + card + ' ' + muted}>Najpierw dodaj spółkę w module „Zarządzanie Spółkami”.</div>;
  }

  const isNew = form ? !(company?.notarial || []).some((x) => x.id === form.id) : false;

  return (
    <div className="space-y-6">
      <div className={'p-5 rounded-2xl border shadow-sm space-y-3 ' + card}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h2 className={'text-xl font-bold tracking-tight flex items-center gap-2 ' + strong}>
              <Stamp className={'w-5 h-5 ' + accent} /> E-notariusz
            </h2>
            <p className={'text-xs mt-1 ' + muted}>
              Sprawy wymagające notariusza: lista dokumentów, termin w kancelarii, numer aktu i repozytorium CREWAN, termin zgłoszenia do KRS.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 md:items-end">
            <label className="text-xs font-semibold space-y-1 sm:w-72">
              <span className={muted}>Spółka</span>
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={input}>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => setForm(newMatter('zmiana_umowy'))} className={btn + primary}>
              <Plus className="w-3.5 h-3.5" /> Nowa sprawa notarialna
            </button>
          </div>
        </div>
      </div>

      {matters.length === 0 ? (
        <div className={'p-8 rounded-2xl border text-center text-sm ' + card + ' ' + muted}>Brak spraw notarialnych dla tej spółki.</div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {matters.map((m) => {
            const t = notaryType(m.type);
            const deadline = krsDeadline(m);
            const dl = deadline ? daysUntil(deadline, testDateStr) : null;
            const appt = m.appointmentDate ? daysUntil(m.appointmentDate, testDateStr) : null;
            const stepIdx = NOTARY_STATUSES.findIndex((s) => s.key === m.status);
            const pct = progress(m);
            return (
              <div key={m.id} className={'p-4 rounded-2xl border shadow-sm space-y-3 ' + card}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={'text-sm font-bold break-words ' + strong}>{m.title}</p>
                    <p className={'text-[11px] ' + muted}>
                      {t.label}
                      {m.notary ? ' · ' + m.notary : ''}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => setForm(m)} className={iconBtn} aria-label={'Edytuj ' + m.title} title="Edytuj">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setToDelete(m)} className={iconBtn + ' hover:text-red-500'} aria-label={'Usuń ' + m.title} title="Usuń">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Etapy */}
                <ol className="flex flex-wrap gap-1" aria-label="Etap sprawy">
                  {NOTARY_STATUSES.map((s, i) => (
                    <li
                      key={s.key}
                      aria-current={i === stepIdx ? 'step' : undefined}
                      className={
                        'text-[10px] font-bold px-2 py-0.5 rounded-full border ' +
                        (i < stepIdx
                          ? 'border-emerald-500/40 text-emerald-500'
                          : i === stepIdx
                            ? (isDarkMode ? 'border-amber-500 bg-amber-500/15 text-amber-400' : 'border-indigo-500 bg-indigo-50 text-indigo-700')
                            : 'border-transparent ' + muted)
                      }
                    >
                      {i + 1}. {s.label}
                    </li>
                  ))}
                </ol>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <p className={'flex items-center gap-1.5 ' + strong}>
                    <CalendarClock className={'w-3.5 h-3.5 ' + accent} />
                    {m.appointmentDate ? m.appointmentDate + (m.appointmentTime ? ' ' + m.appointmentTime : '') + (appt !== null ? (appt >= 0 ? ' (za ' + appt + ' dni)' : ' (' + -appt + ' dni temu)') : '') : 'Termin nieustalony'}
                  </p>
                  <p className={muted}>
                    {m.repertorium ? 'Rep. ' + m.repertorium : 'Nr aktu: —'}
                    {m.crewanNumber ? ' · CREWAN ' + m.crewanNumber : ''}
                  </p>
                </div>

                {deadline && (
                  <p className={'text-xs font-semibold flex items-center gap-1.5 ' + (dl !== null && dl < 0 ? 'text-red-500' : dl !== null && dl <= 3 ? 'text-orange-500' : strong)}>
                    <AlertTriangle className="w-3.5 h-3.5" /> Wniosek do KRS do {deadline}
                    {dl !== null ? (dl >= 0 ? ' — zostało ' + dl + ' dni' : ' — termin minął ' + -dl + ' dni temu') : ''}
                  </p>
                )}

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className={muted}>Lista kontrolna</span>
                    <span className={strong}>{pct}%</span>
                  </div>
                  <div className={'h-1.5 rounded-full overflow-hidden ' + (isDarkMode ? 'bg-white/10' : 'bg-slate-200')}>
                    <div className={'h-full ' + bar} style={{ width: pct + '%' }} />
                  </div>
                  <ul className={'mt-2 rounded-xl border divide-y ' + inner + (isDarkMode ? ' divide-white/5' : ' divide-slate-200')}>
                    {m.checklist.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => toggleItem(m, c.id)} className="w-full flex items-start gap-2 px-3 py-2 text-left text-xs cursor-pointer" aria-pressed={c.done}>
                          {c.done ? <CheckSquare className="w-4 h-4 shrink-0 text-emerald-500" /> : <Square className={'w-4 h-4 shrink-0 ' + muted} />}
                          <span className={c.done ? muted + ' line-through' : strong}>{c.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className={'text-[10px] ' + muted}>{t.basis}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setPackageFor(m)} className={btn + 'border ' + secondary}>
                    <Copy className="w-3.5 h-3.5" /> Pakiet dla notariusza
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Formularz sprawy */}
      {form && (
        <Overlay onClose={() => setForm(null)} title={isNew ? 'Nowa sprawa notarialna' : 'Edytuj sprawę'} card={card} secondary={secondary}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveMatter(form);
              setForm(null);
            }}
          >
            <label className="block text-xs font-semibold space-y-1">
              <span className={muted}>Rodzaj czynności</span>
              <select
                value={form.type}
                onChange={(e) => {
                  if (isNew) setForm({ ...newMatter(e.target.value), id: form.id });
                  else setForm({ ...form, type: e.target.value });
                }}
                className={input}
              >
                {NOTARY_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <p className={'text-[11px] ' + muted}>{notaryType(form.type).basis}</p>
            <label className="block text-xs font-semibold space-y-1">
              <span className={muted}>Tytuł sprawy</span>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Notariusz / kancelaria</span>
                <input value={form.notary || ''} onChange={(e) => setForm({ ...form, notary: e.target.value })} className={input} />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Etap</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as NotarialMatter['status'] })} className={input}>
                  {NOTARY_STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Termin u notariusza</span>
                <input type="date" value={form.appointmentDate || ''} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value || undefined })} className={input} />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Godzina</span>
                <input type="time" value={form.appointmentTime || ''} onChange={(e) => setForm({ ...form, appointmentTime: e.target.value || undefined })} className={input} />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Data podpisania</span>
                <input type="date" value={form.signedDate || ''} onChange={(e) => setForm({ ...form, signedDate: e.target.value || undefined })} className={input} />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span className={muted}>Nr repertorium (Rep. A)</span>
                <input value={form.repertorium || ''} onChange={(e) => setForm({ ...form, repertorium: e.target.value })} placeholder="np. A 1234/2026" className={input} />
              </label>
              <label className="block text-xs font-semibold space-y-1 sm:col-span-2">
                <span className={muted}>Numer wypisu w repozytorium CREWAN (podaje się we wniosku do KRS)</span>
                <input value={form.crewanNumber || ''} onChange={(e) => setForm({ ...form, crewanNumber: e.target.value })} className={input} />
              </label>
            </div>
            <div className="space-y-1">
              <span className={'text-xs font-semibold ' + muted}>Lista kontrolna</span>
              <ul className={'rounded-xl border ' + inner}>
                {form.checklist.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 px-3 py-1.5 text-xs">
                    <input type="checkbox" checked={c.done} onChange={() => setForm({ ...form, checklist: form.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })} aria-label={c.label} />
                    <span className="flex-1">{c.label}</span>
                    <button type="button" onClick={() => setForm({ ...form, checklist: form.checklist.filter((x) => x.id !== c.id) })} className={'p-1 cursor-pointer ' + muted} aria-label={'Usuń pozycję ' + c.label}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input aria-label="Dodatkowy dokument lub krok" value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Dodatkowy dokument lub krok" className={input} />
                <button
                  type="button"
                  onClick={() => {
                    if (!newItem.trim()) return;
                    setForm({ ...form, checklist: [...form.checklist, { id: uid('chk'), label: newItem.trim(), done: false }] });
                    setNewItem('');
                  }}
                  className={btn + 'border ' + secondary}
                >
                  <Plus className="w-3.5 h-3.5" /> Dodaj
                </button>
              </div>
            </div>
            <label className="block text-xs font-semibold space-y-1">
              <span className={muted}>Uwagi</span>
              <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className={input} />
            </label>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button type="button" onClick={() => setForm(null)} className={btn + 'border ' + secondary}>
                Anuluj
              </button>
              <button type="submit" className={btn + primary}>
                Zapisz
              </button>
            </div>
          </form>
        </Overlay>
      )}

      {/* Pakiet dla notariusza */}
      {packageFor && company && (
        <Overlay onClose={() => setPackageFor(null)} title="Pakiet danych dla kancelarii notarialnej" card={card} secondary={secondary}>
          <p className={'text-xs mb-2 ' + muted}>Skopiuj tekst do wiadomości e-mail albo pobierz jako plik. Sprawdź dane przed wysłaniem.</p>
          <pre className={'text-xs whitespace-pre-wrap font-mono p-3 rounded-xl border max-h-[50vh] overflow-auto ' + inner + ' ' + strong}>{notaryPackage(company, packageFor)}</pre>
          <div className="flex flex-wrap justify-end gap-2 mt-3">
            <button
              type="button"
              onClick={() =>
                navigator.clipboard?.writeText(notaryPackage(company, packageFor)).then(
                  () => showNotice('Skopiowano', 'Pakiet danych jest w schowku — wklej go do wiadomości do kancelarii.'),
                  () => showNotice('Kopiowanie', 'Nie udało się skopiować — zaznacz tekst ręcznie.')
                )
              }
              className={btn + 'border ' + secondary}
            >
              <Copy className="w-3.5 h-3.5" /> Kopiuj
            </button>
            <button
              type="button"
              onClick={() => {
                const url = URL.createObjectURL(new Blob([notaryPackage(company, packageFor)], { type: 'text/plain;charset=utf-8' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = 'Pakiet_notariusz_' + (packageFor.title || 'sprawa').replace(/[^\p{L}\p{N}]+/gu, '_') + '.txt';
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 1500);
              }}
              className={btn + primary}
            >
              <Download className="w-3.5 h-3.5" /> Pobierz .txt
            </button>
          </div>
        </Overlay>
      )}

      <ConfirmDialog
        open={!!toDelete}
        isDarkMode={isDarkMode}
        danger
        title="Usunąć sprawę notarialną?"
        message={toDelete ? '„' + toDelete.title + '” zostanie usunięta z tej spółki.' : ''}
        confirmLabel="Usuń"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (company && toDelete) saveCompany(clean({ ...company, notarial: (company.notarial || []).filter((x) => x.id !== toDelete.id) }));
          setToDelete(null);
        }}
      />
    </div>
  );
}

function Overlay({ title, onClose, card, secondary, children }: { title: string; onClose: () => void; card: string; secondary: string; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-3 sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={'w-full max-w-2xl max-h-[92vh] overflow-auto rounded-2xl border shadow-xl p-5 ' + card} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4 gap-3">
          <h3 className="text-base font-bold">{title}</h3>
          <button type="button" onClick={onClose} className={'p-2 rounded-lg border cursor-pointer ' + secondary} aria-label="Zamknij">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
