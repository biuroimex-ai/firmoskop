/**
 * S11: Ubezpieczenia i przeglądy — rejestr polis i przeglądów spółki, terminy oraz
 * raport gotowości dla ubezpieczyciela i banku.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, ShieldAlert, Plus, Pencil, Trash2, Download, CheckCircle2, AlertTriangle, ClipboardList, Umbrella, X, ListChecks } from 'lucide-react';
import { Company, InsurancePolicy, Inspection } from '../types';
import {
  INSPECTION_CATALOG, BASIC_SET, POLICY_TYPES, catalogItem, nextDue, inspectionStatus, policyStatus, assessReadiness,
  readinessReportHtml, STATUS_LABEL, ItemStatus, daysUntil,
} from '../utils/compliance';
import { ConfirmDialog, showNotice } from './AppDialog';

interface ComplianceViewProps {
  isDarkMode: boolean;
  companies: Company[];
  testDateStr: string;
  saveCompany: (c: Company) => void;
}

const uid = (p: string): string => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const clean = <T,>(o: T): T => JSON.parse(JSON.stringify(o));

function download(text: string, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function ComplianceView({ isDarkMode, companies, testDateStr, saveCompany }: ComplianceViewProps) {
  const [companyId, setCompanyId] = useState<string>(companies[0]?.id || '');
  const [tab, setTab] = useState<'inspections' | 'policies'>('inspections');
  const [policyForm, setPolicyForm] = useState<InsurancePolicy | null>(null);
  const [inspForm, setInspForm] = useState<Inspection | null>(null);
  const [toDelete, setToDelete] = useState<{ kind: 'policy' | 'inspection'; id: string; label: string } | null>(null);

  useEffect(() => {
    if (!companies.find((c) => c.id === companyId) && companies[0]) setCompanyId(companies[0].id);
  }, [companies, companyId]);

  const company = companies.find((c) => c.id === companyId);
  const readiness = useMemo(() => (company ? assessReadiness(company, testDateStr) : null), [company, testDateStr]);

  const update = (patch: Partial<Company>) => {
    if (!company) return;
    saveCompany(clean({ ...company, ...patch }));
  };

  const savePolicy = (p: InsurancePolicy) => {
    const list = company?.policies || [];
    update({ policies: list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p] });
    setPolicyForm(null);
  };
  const saveInspection = (i: Inspection) => {
    const list = company?.inspections || [];
    update({ inspections: list.some((x) => x.id === i.id) ? list.map((x) => (x.id === i.id ? i : x)) : [...list, i] });
    setInspForm(null);
  };
  const markDone = (i: Inspection) => {
    saveInspection({ ...i, lastDate: testDateStr });
    showNotice('Przegląd odnotowany', '„' + i.label + '” wykonany ' + testDateStr + '. Następny termin: ' + nextDue({ ...i, lastDate: testDateStr }) + '.');
  };
  const addBasicSet = () => {
    const existing = new Set((company?.inspections || []).map((i) => i.kind));
    const added = BASIC_SET.filter((k) => !existing.has(k)).map((k) => {
      const c = catalogItem(k);
      return { id: uid('ins'), kind: k, label: c.label, intervalMonths: c.months } as Inspection;
    });
    if (!added.length) {
      showNotice('Zestaw podstawowy', 'Wszystkie przeglądy z zestawu podstawowego są już w rejestrze.');
      return;
    }
    update({ inspections: [...(company?.inspections || []), ...added] });
    showNotice('Dodano zestaw podstawowy', 'Dodano ' + added.length + ' przeglądów. Uzupełnij daty ostatnich przeglądów, aby obliczyć terminy.');
  };
  const exportReport = () => {
    if (!company) return;
    download(readinessReportHtml(company, testDateStr), 'Raport_gotowosci_' + company.name.replace(/[^\p{L}\p{N}]+/gu, '_') + '_' + testDateStr + '.html', 'text/html;charset=utf-8');
  };

  // Style
  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ';
  const iconBtn = 'p-2 rounded-lg border cursor-pointer transition-colors ' + secondary;
  const input = 'w-full text-sm rounded-lg p-2 border outline-none ' + (isDarkMode ? 'bg-zinc-900 border-white/10 text-white' : 'bg-white border-slate-300 text-[#111827]');
  const tabBtn = (on: boolean) =>
    'pb-2 text-sm font-bold border-b-2 cursor-pointer transition-colors ' +
    (on ? (isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-600 text-indigo-600') : 'border-transparent ' + muted);
  const chip = (s: ItemStatus) =>
    'text-[10px] font-bold px-2 py-0.5 rounded-full ' +
    (s === 'aktualny'
      ? isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
      : s === 'wkrótce'
        ? isDarkMode ? 'bg-orange-500/15 text-orange-400' : 'bg-orange-50 text-orange-700'
        : s === 'przeterminowany'
          ? isDarkMode ? 'bg-red-500/15 text-red-400' : 'bg-red-50 text-red-700'
          : isDarkMode ? 'bg-zinc-500/15 text-zinc-300' : 'bg-slate-100 text-slate-700');
  const levelBox = readiness
    ? readiness.level === 'gotowa'
      ? isDarkMode ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-emerald-200 bg-emerald-50'
      : readiness.level === 'uwaga'
        ? isDarkMode ? 'border-orange-500/30 bg-orange-500/10' : 'border-orange-200 bg-orange-50'
        : isDarkMode ? 'border-red-500/30 bg-red-500/10' : 'border-red-200 bg-red-50'
    : '';
  const levelText = readiness ? (readiness.level === 'gotowa' ? 'text-emerald-500' : readiness.level === 'uwaga' ? 'text-orange-500' : 'text-red-500') : '';

  if (!companies.length) {
    return <div className={'p-8 rounded-2xl border text-center text-sm ' + card + ' ' + muted}>Najpierw dodaj spółkę w module „Zarządzanie Spółkami”.</div>;
  }

  const inspections = (company?.inspections || []).slice().sort((a, b) => (nextDue(a) || '0000').localeCompare(nextDue(b) || '0000'));
  const policies = (company?.policies || []).slice().sort((a, b) => (a.endDate || '').localeCompare(b.endDate || ''));

  return (
    <div className="space-y-6">
      {/* Nagłówek i gotowość */}
      <div className={'p-5 rounded-2xl border shadow-sm space-y-4 ' + card}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h2 className={'text-xl font-bold tracking-tight ' + strong}>Ubezpieczenia i przeglądy</h2>
            <p className={'text-xs mt-1 ' + muted}>Polisy, obowiązkowe przeglądy (ppoż., budynek, BHP) i gotowość na kontrolę ubezpieczyciela oraz wymogi banku.</p>
          </div>
          <label className="text-xs font-semibold space-y-1 md:w-80">
            <span className={muted}>Spółka</span>
            <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={input}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {readiness && (
          <div className={'rounded-xl border p-4 ' + levelBox}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {readiness.level === 'gotowa' ? <ShieldCheck className={'w-6 h-6 shrink-0 ' + levelText} /> : <ShieldAlert className={'w-6 h-6 shrink-0 ' + levelText} />}
                <div>
                  <p className={'text-sm font-bold ' + levelText}>{readiness.title}</p>
                  <p className={'text-xs mt-0.5 ' + strong}>
                    Aktualność przeglądów: <strong>{readiness.score}%</strong> · aktywne polisy: <strong>{readiness.activePolicies}</strong>
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(['aktualny', 'wkrótce', 'przeterminowany', 'brak'] as ItemStatus[]).map((s) => (
                      <span key={s} className={chip(s)}>
                        {STATUS_LABEL[s]}: {readiness.counts[s]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button type="button" onClick={exportReport} className={btn + primary + ' shrink-0'}>
                <Download className="w-3.5 h-3.5" /> Raport dla ubezpieczyciela / banku
              </button>
            </div>
            {readiness.issues.length > 0 && (
              <ul className={'mt-3 text-xs space-y-1 list-disc pl-5 ' + strong}>
                {readiness.issues.slice(0, 8).map((x) => (
                  <li key={x}>{x}</li>
                ))}
                {readiness.issues.length > 8 && <li className={muted}>…oraz {readiness.issues.length - 8} kolejnych (pełna lista w raporcie).</li>}
              </ul>
            )}
          </div>
        )}

        <div className="flex gap-5">
          <button type="button" onClick={() => setTab('inspections')} className={tabBtn(tab === 'inspections')}>
            Przeglądy ({inspections.length})
          </button>
          <button type="button" onClick={() => setTab('policies')} className={tabBtn(tab === 'policies')}>
            Polisy ({policies.length})
          </button>
        </div>
      </div>

      {/* Przeglądy */}
      {tab === 'inspections' && (
        <div className={'p-5 rounded-2xl border shadow-sm space-y-4 ' + card}>
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <p className={'text-xs ' + muted}>Termin następnego przeglądu = data ostatniego + okres. Okresy domyślne wg przepisów; zmień je, jeśli producent lub ubezpieczyciel wymaga częściej.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={addBasicSet} className={btn + 'border ' + secondary}>
                <ListChecks className="w-3.5 h-3.5" /> Dodaj zestaw podstawowy
              </button>
              <button
                type="button"
                onClick={() => setInspForm({ id: uid('ins'), kind: 'gasnice', label: catalogItem('gasnice').label, intervalMonths: catalogItem('gasnice').months })}
                className={btn + primary}
              >
                <Plus className="w-3.5 h-3.5" /> Dodaj przegląd
              </button>
            </div>
          </div>
          {inspections.length === 0 ? (
            <p className={'text-sm text-center py-6 ' + muted}>Brak przeglądów. Zacznij od „Dodaj zestaw podstawowy”.</p>
          ) : (
            <ul className="space-y-2">
              {inspections.map((i) => {
                const s = inspectionStatus(i, testDateStr);
                const next = nextDue(i);
                return (
                  <li key={i.id} className={'p-3 rounded-xl border flex flex-col md:flex-row md:items-center gap-3 ' + inner}>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={'text-sm font-semibold ' + strong}>{i.label}</p>
                        <span className={chip(s)}>{STATUS_LABEL[s]}</span>
                      </div>
                      <p className={'text-[11px] mt-0.5 ' + muted}>
                        {i.objectName ? i.objectName + ' · ' : ''}ostatni: {i.lastDate || '—'} · co {i.intervalMonths} mies. · następny:{' '}
                        <strong className={strong}>{next || '—'}</strong>
                        {next ? ' (' + (daysUntil(next, testDateStr) >= 0 ? 'za ' + daysUntil(next, testDateStr) + ' dni' : daysUntil(next, testDateStr) * -1 + ' dni po terminie') + ')' : ''}
                        {i.contractor ? ' · ' + i.contractor : ''}
                      </p>
                      <p className={'text-[10px] mt-0.5 ' + muted}>{catalogItem(i.kind).basis}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button type="button" onClick={() => markDone(i)} className={btn + 'border ' + secondary} title="Ustaw datę ostatniego przeglądu na dziś">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Oznacz wykonanie
                      </button>
                      <button type="button" onClick={() => setInspForm(i)} className={iconBtn} aria-label={'Edytuj ' + i.label} title="Edytuj">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setToDelete({ kind: 'inspection', id: i.id, label: i.label })} className={iconBtn + ' hover:text-red-500'} aria-label={'Usuń ' + i.label} title="Usuń">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Polisy */}
      {tab === 'policies' && (
        <div className={'p-5 rounded-2xl border shadow-sm space-y-4 ' + card}>
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <p className={'text-xs ' + muted}>Aplikacja przypomina o wznowieniu 30 dni przed końcem polisy i sprawdza przeglądy wymagane przez ubezpieczyciela.</p>
            <button
              type="button"
              onClick={() => setPolicyForm({ id: uid('pol'), type: POLICY_TYPES[0], insurer: '', number: '', startDate: testDateStr, endDate: '', requiredInspections: [] })}
              className={btn + primary}
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj polisę
            </button>
          </div>
          {policies.length === 0 ? (
            <p className={'text-sm text-center py-6 ' + muted}>Brak polis. Dodaj polisę mienia — banki zwykle wymagają jej przy kredycie obrotowym.</p>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {policies.map((p) => {
                const s = policyStatus(p, testDateStr);
                return (
                  <div key={p.id} className={'p-4 rounded-xl border space-y-2 ' + inner}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Umbrella className={'w-5 h-5 shrink-0 ' + (isDarkMode ? 'text-amber-500' : 'text-indigo-600')} />
                        <div className="min-w-0">
                          <p className={'text-sm font-bold ' + strong}>{p.type}</p>
                          <p className={'text-[11px] break-words ' + muted}>
                            {p.insurer || '—'} · nr {p.number || '—'}
                          </p>
                        </div>
                      </div>
                      <span className={chip(s)}>{STATUS_LABEL[s]}</span>
                    </div>
                    <p className={'text-xs ' + strong}>
                      {p.startDate || '—'} – {p.endDate || '—'}
                      {p.endDate ? ' · ' + (daysUntil(p.endDate, testDateStr) >= 0 ? 'zostało ' + daysUntil(p.endDate, testDateStr) + ' dni' : 'wygasła') : ''}
                    </p>
                    <p className={'text-[11px] ' + muted}>
                      {p.sumInsured ? 'Suma ubezpieczenia: ' + p.sumInsured.toLocaleString('pl-PL') + ' zł · ' : ''}
                      {p.premium ? 'Składka: ' + p.premium.toLocaleString('pl-PL') + ' zł · ' : ''}
                      {p.bankAssignment ? 'Cesja: ' + p.bankAssignment : 'Bez cesji na bank'}
                    </p>
                    {(p.requiredInspections || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(p.requiredInspections || []).map((k) => {
                          const m = (company?.inspections || []).filter((i) => i.kind === k);
                          const ok = m.length > 0 && m.every((i) => ['aktualny', 'wkrótce'].includes(inspectionStatus(i, testDateStr)));
                          return (
                            <span key={k} className={chip(ok ? 'aktualny' : 'przeterminowany')} title={ok ? 'Warunek spełniony' : 'Warunek niespełniony'}>
                              {ok ? '✓ ' : '✗ '}
                              {catalogItem(k).label}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => setPolicyForm(p)} className={btn + 'border ' + secondary}>
                        <Pencil className="w-3.5 h-3.5" /> Edytuj
                      </button>
                      <button type="button" onClick={() => setToDelete({ kind: 'policy', id: p.id, label: p.type + ' (' + p.insurer + ')' })} className={iconBtn + ' hover:text-red-500'} aria-label={'Usuń polisę ' + p.type} title="Usuń">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Formularz przeglądu */}
      {inspForm && (
        <Modal title={(company?.inspections || []).some((x) => x.id === inspForm.id) ? 'Edytuj przegląd' : 'Dodaj przegląd'} onClose={() => setInspForm(null)} card={card} secondary={secondary}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!inspForm.label.trim()) return showNotice('Brak nazwy', 'Podaj nazwę przeglądu.');
              saveInspection(inspForm);
            }}
          >
            <Field label="Rodzaj przeglądu" muted={muted}>
              <select
                value={inspForm.kind}
                onChange={(e) => {
                  const c = catalogItem(e.target.value);
                  setInspForm({ ...inspForm, kind: c.key, label: c.key === 'inne' ? inspForm.label : c.label, intervalMonths: c.months });
                }}
                className={input}
              >
                {INSPECTION_CATALOG.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.group} · {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <p className={'text-[11px] ' + muted}>{catalogItem(inspForm.kind).basis}</p>
            <Field label="Nazwa" muted={muted}>
              <input value={inspForm.label} onChange={(e) => setInspForm({ ...inspForm, label: e.target.value })} className={input} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Obiekt / lokalizacja" muted={muted}>
                <input value={inspForm.objectName || ''} onChange={(e) => setInspForm({ ...inspForm, objectName: e.target.value })} placeholder="np. Magazyn Kraków" className={input} />
              </Field>
              <Field label="Wykonawca" muted={muted}>
                <input value={inspForm.contractor || ''} onChange={(e) => setInspForm({ ...inspForm, contractor: e.target.value })} placeholder="np. firma serwisowa" className={input} />
              </Field>
              <Field label="Data ostatniego przeglądu" muted={muted}>
                <input type="date" value={inspForm.lastDate || ''} onChange={(e) => setInspForm({ ...inspForm, lastDate: e.target.value || undefined })} className={input} />
              </Field>
              <Field label="Okres (miesiące)" muted={muted}>
                <input type="number" min={1} max={120} value={inspForm.intervalMonths} onChange={(e) => setInspForm({ ...inspForm, intervalMonths: Math.max(1, Number(e.target.value) || 12) })} className={input} />
              </Field>
            </div>
            <Field label="Nr protokołu / uwagi" muted={muted}>
              <input value={inspForm.protocol || ''} onChange={(e) => setInspForm({ ...inspForm, protocol: e.target.value })} className={input} />
            </Field>
            <p className={'text-xs ' + muted}>
              Następny termin: <strong>{nextDue(inspForm) || 'uzupełnij datę ostatniego przeglądu'}</strong>
            </p>
            <FormButtons onCancel={() => setInspForm(null)} btn={btn} primary={primary} secondary={secondary} />
          </form>
        </Modal>
      )}

      {/* Formularz polisy */}
      {policyForm && (
        <Modal title={(company?.policies || []).some((x) => x.id === policyForm.id) ? 'Edytuj polisę' : 'Dodaj polisę'} onClose={() => setPolicyForm(null)} card={card} secondary={secondary}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!policyForm.insurer.trim() || !policyForm.endDate) return showNotice('Uzupełnij dane', 'Podaj ubezpieczyciela i datę końca ochrony.');
              savePolicy(policyForm);
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Rodzaj ubezpieczenia" muted={muted}>
                <select value={policyForm.type} onChange={(e) => setPolicyForm({ ...policyForm, type: e.target.value })} className={input}>
                  {POLICY_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Ubezpieczyciel" muted={muted}>
                <input value={policyForm.insurer} onChange={(e) => setPolicyForm({ ...policyForm, insurer: e.target.value })} className={input} />
              </Field>
              <Field label="Numer polisy" muted={muted}>
                <input value={policyForm.number} onChange={(e) => setPolicyForm({ ...policyForm, number: e.target.value })} className={input} />
              </Field>
              <Field label="Cesja na bank (opcjonalnie)" muted={muted}>
                <input value={policyForm.bankAssignment || ''} onChange={(e) => setPolicyForm({ ...policyForm, bankAssignment: e.target.value })} placeholder="np. PKO BP — kredyt obrotowy" className={input} />
              </Field>
              <Field label="Początek ochrony" muted={muted}>
                <input type="date" value={policyForm.startDate || ''} onChange={(e) => setPolicyForm({ ...policyForm, startDate: e.target.value })} className={input} />
              </Field>
              <Field label="Koniec ochrony" muted={muted}>
                <input type="date" value={policyForm.endDate || ''} onChange={(e) => setPolicyForm({ ...policyForm, endDate: e.target.value })} className={input} />
              </Field>
              <Field label="Suma ubezpieczenia (zł)" muted={muted}>
                <input type="number" min={0} value={policyForm.sumInsured ?? ''} onChange={(e) => setPolicyForm({ ...policyForm, sumInsured: e.target.value ? Number(e.target.value) : undefined })} className={input} />
              </Field>
              <Field label="Składka (zł)" muted={muted}>
                <input type="number" min={0} value={policyForm.premium ?? ''} onChange={(e) => setPolicyForm({ ...policyForm, premium: e.target.value ? Number(e.target.value) : undefined })} className={input} />
              </Field>
            </div>
            <fieldset className="space-y-1">
              <legend className={'text-xs font-semibold mb-1 ' + muted}>Przeglądy wymagane przez ubezpieczyciela (warunek ochrony)</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {INSPECTION_CATALOG.filter((c) => c.key !== 'inne').map((c) => (
                  <label key={c.key} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={(policyForm.requiredInspections || []).includes(c.key)}
                      onChange={(e) => {
                        const set = new Set(policyForm.requiredInspections || []);
                        if (e.target.checked) set.add(c.key);
                        else set.delete(c.key);
                        setPolicyForm({ ...policyForm, requiredInspections: Array.from(set) });
                      }}
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <FormButtons onCancel={() => setPolicyForm(null)} btn={btn} primary={primary} secondary={secondary} />
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!toDelete}
        isDarkMode={isDarkMode}
        danger
        title={toDelete?.kind === 'policy' ? 'Usunąć polisę?' : 'Usunąć przegląd?'}
        message={toDelete ? '„' + toDelete.label + '” zostanie usunięty z rejestru tej spółki.' : ''}
        confirmLabel="Usuń"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete?.kind === 'policy') update({ policies: (company?.policies || []).filter((p) => p.id !== toDelete.id) });
          if (toDelete?.kind === 'inspection') update({ inspections: (company?.inspections || []).filter((i) => i.id !== toDelete.id) });
          setToDelete(null);
        }}
      />
    </div>
  );
}

function Modal({ title, onClose, card, secondary, children }: { title: string; onClose: () => void; card: string; secondary: string; children: React.ReactNode }) {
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
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <ClipboardList className="w-5 h-5" /> {title}
          </h3>
          <button type="button" onClick={onClose} className={'p-2 rounded-lg border cursor-pointer ' + secondary} aria-label="Zamknij">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, muted, children }: { label: string; muted: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold space-y-1">
      <span className={muted}>{label}</span>
      {children}
    </label>
  );
}

function FormButtons({ onCancel, btn, primary, secondary }: { onCancel: () => void; btn: string; primary: string; secondary: string }) {
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
      <button type="button" onClick={onCancel} className={btn + 'border ' + secondary}>
        Anuluj
      </button>
      <button type="submit" className={btn + primary}>
        Zapisz
      </button>
    </div>
  );
}
