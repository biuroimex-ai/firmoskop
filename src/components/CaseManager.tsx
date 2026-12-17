/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  FolderLock,
  Plus,
  Search,
  Filter,
  FileMinus,
  Building,
  Calendar,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  UserCheck,
  Trash2,
  Archive,
  RotateCcw,
  X,
} from 'lucide-react';
import { Case, Company, TimelineEvent, RuleCode, DeliveryChannel, CaseStatus } from '../types';
import DecisionPanel from './DecisionPanel';
import { assessCase } from '../utils/dataQuality';
import { calculateKPADeadline, getDaysRemaining } from '../utils/kpaUtils';
import CaseTimeline from './CaseTimeline';

interface CaseManagerProps {
  companies: Company[];
  cases: Case[];
  events: TimelineEvent[];
  selectedCaseId: string | null;
  setSelectedCaseId: (id: string | null) => void;
  addNewCase: (newCase: Case) => void;
  deleteCase: (id: string) => void;
  addEventToCase: (newEvent: TimelineEvent) => void;
  updateEventInCase: (updatedEvent: TimelineEvent) => void;
  updateCase: (updatedCase: Case) => void;
  testDateStr: string;
  isDarkMode: boolean;
  setActiveTab: (tab: string) => void;
}

export default function CaseManager({
  companies,
  cases,
  events,
  selectedCaseId,
  setSelectedCaseId,
  addNewCase,
  deleteCase,
  addEventToCase,
  updateEventInCase,
  updateCase,
  testDateStr,
  isDarkMode,
  setActiveTab,
}: CaseManagerProps) {
  const [isAddingCase, setIsAddingCase] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('wszystkie');
  const [companyFilter, setCompanyFilter] = useState<string>('wszystkie');

  // Aktywne vs Archiwum, Usuwanie i Archiwizowanie
  const [caseListTab, setCaseListTab] = useState<'active' | 'archive'>('active');
  const [caseToDelete, setCaseToDelete] = useState<Case | null>(null);
  const [caseToArchive, setCaseToArchive] = useState<Case | null>(null);

  // Formularz nowej sprawy
  const [title, setTitle] = useState('');
  const [coId, setCoId] = useState('');
  const [authority, setAuthority] = useState('');
  const [caseType, setCaseType] = useState('Pozwolenie drogowe');
  const [ruleCode, setRuleCode] = useState<RuleCode>('ogolny');
  const [specialDays, setSpecialDays] = useState<number>(65); // np. pozwolenie na budowę
  const [excludedDays, setExcludedDays] = useState<number>(0); // art. 35 § 5 KPA
  const [filingDate, setFilingDate] = useState(testDateStr);
  const [signature, setSignature] = useState('');
  const [channel, setChannel] = useState<DeliveryChannel>('ePUAP');
  const [notes, setNotes] = useState('');

  // Stan asystenta KPA wyliczania terminu na żywo
  const [previewDeadline, setPreviewDeadline] = useState<any>(null);

  // Aktualizacja podglądu terminu na żywo
  useEffect(() => {
    if (filingDate && ruleCode) {
      const calc = calculateKPADeadline(filingDate, ruleCode, { specialDays, excludedDays });
      setPreviewDeadline(calc);
    }
  }, [filingDate, ruleCode, specialDays, excludedDays]);

  const activeCase = cases.find((c) => c.id === selectedCaseId) || null;

  // Filtrowanie spraw
  const filteredCases = cases.filter((c) => {
    // Aktywne: deleted=false/undefined i archived=false/undefined i status !== 'archived'
    // Archiwum: archived=true lub isArchived=true lub status='archived' (i deleted=false)
    const isArchived = c.archived || c.isArchived || c.status === ('archived' as any);
    const matchesTab = caseListTab === 'active' ? !isArchived : isArchived;

    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.signature.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.authority_name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'wszystkie' || c.status === statusFilter;
    const matchesCompany = companyFilter === 'wszystkie' || c.company_id === companyFilter;

    return matchesTab && matchesSearch && matchesStatus && matchesCompany;
  });

  const getCompanyFriendlyName = (id: string) => {
    return companies.find((co) => co.id === id)?.name || 'Nieznana spółka';
  };

  const getStatusBadge = (status: CaseStatus) => {
    switch (status) {
      case 'w toku':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'czeka na użytkownika':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'czeka na urząd':
        return 'bg-purple-500/10 text-purple-500 dark:text-purple-400 border-purple-500/20';
      case 'urząd się spóźnia':
        return 'bg-red-500/10 text-red-500 border-red-500/20 animate-pulse';
      case 'zakończona':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const submitNewCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !coId || !authority || !signature) return;

    const calc = calculateKPADeadline(filingDate, ruleCode, { specialDays, excludedDays });
    
    const newCase: Case = {
      id: 'case-' + Date.now(),
      company_id: coId,
      title,
      authority_name: authority,
      case_type: caseType,
      status: 'w toku',
      rule_code: ruleCode,
      filing_date: filingDate,
      effective_date: filingDate,
      deadline_date: calc.deadlineDate,
      is_overdue_by_authority: false,
      notes,
      signature,
      delivery_channel: channel,
    };

    // Dodaj sprawę
    addNewCase(newCase);

    // Automatycznie wygeneruj pierwsze wydarzenie: Złożenie pisma
    const initEvent: TimelineEvent = {
      id: 'ev-' + Date.now(),
      case_id: newCase.id,
      event_type: 'zlozenie',
      event_date: filingDate,
      source_channel: channel,
      legal_effect: 'brak',
      notes: notes || 'Wszczęcie postępowania administracyjnego poprzez wniesienie wniosku.',
      legal_basis: 'Art. 61 § 1 KPA',
    };
    addEventToCase(initEvent);

    // Automatycznie wygeneruj drugie wydarzenie: urzędowe poświadczenie (ePUAP / etc.)
    const confirmEvent: TimelineEvent = {
      id: 'ev-conf-' + Date.now(),
      case_id: newCase.id,
      event_type: 'skuteczne_wniesienie',
      event_date: filingDate,
      legal_effect: 'brak',
      notes: `Potwierdzenie prawidłowego wniesienia doreczenia kanałem ${channel}. Urzędowe poświadczenie.`,
      legal_basis: 'Art. 61 § 3a KPA',
    };
    addEventToCase(confirmEvent);

    setSelectedCaseId(newCase.id);
    setIsAddingCase(false);

    // Reset formularza
    setTitle('');
    setAuthority('');
    setSignature('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Nagłówek i Akcje */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-zinc-100">Sprawy i terminy procesowe KPA</h2>
          <p className="text-sm text-slate-600 dark:text-zinc-400">Terminy załatwienia spraw (art. 35 KPA), zawiadomienia o zwłoce (art. 36) i ponaglenia (art. 37)</p>
        </div>
        <button
          onClick={() => {
            setIsAddingCase(!isAddingCase);
            if (companies.length > 0 && !coId) setCoId(companies[0].id);
          }}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 self-start transition-all ${
            isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          <Plus className="w-4 h-4" /> Nowa sprawa administracyjna
        </button>
      </div>

      {/* Przełącznik Aktywne / Archiwum */}
      <div className={`flex border-b gap-6 text-sm font-semibold ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
        <button
          type="button"
          onClick={() => setCaseListTab('active')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            caseListTab === 'active'
              ? isDarkMode ? 'border-amber-500 text-amber-500 font-extrabold' : 'border-[#02569A] text-[#02569A] border-[#02569A] font-black'
              : 'border-transparent text-zinc-400 hover:text-zinc-500'
          }`}
        >
          Sprawy Aktywne ({cases.filter(c => !(c.archived || c.isArchived || (c.status as string) === 'archived')).length})
        </button>
        <button
          type="button"
          onClick={() => setCaseListTab('archive')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            caseListTab === 'archive'
              ? isDarkMode ? 'border-amber-500 text-amber-500 font-extrabold' : 'border-[#02569A] text-[#02569A] border-[#02569A] font-black'
              : 'border-transparent text-zinc-400 hover:text-zinc-500'
          }`}
        >
          Archiwum Spraw ({cases.filter(c => c.archived || c.isArchived || (c.status as string) === 'archived').length})
        </button>
      </div>

      {/* Formularz nowej sprawy */}
      {isAddingCase && (
        <form
          onSubmit={submitNewCase}
          className={`p-6 rounded-2xl border space-y-5 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          } shadow-sm`}
        >
          <h3 className="text-sm font-bold text-amber-500 uppercase">Dodawanie nowej sprawy KPA</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Lewe pola */}
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Nazwa sprawy / Nazwa merytoryczna *
                </label>
                <input aria-label="Nazwa sprawy / Nazwa merytoryczna"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="np. Decyzja lokalizacyjna pod magazyn"
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Spółka z o.o. *
                  </label>
                  <select aria-label="Spółka z o.o."
                    value={coId}
                    onChange={(e) => setCoId(e.target.value)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    {companies.map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Sygnatura akt urzędowa *
                  </label>
                  <input aria-label="Sygnatura akt urzędowa"
                    type="text"
                    required
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    placeholder="np. GN.6840.23.2026"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Organ prowadzący / Urząd *
                  </label>
                  <input aria-label="Organ prowadzący / Urząd"
                    type="text"
                    required
                    value={authority}
                    onChange={(e) => setAuthority(e.target.value)}
                    placeholder="np. Starosta Starachowicki"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Kategoria sprawy
                  </label>
                  <input aria-label="Kategoria sprawy"
                    type="text"
                    value={caseType}
                    onChange={(e) => setCaseType(e.target.value)}
                    placeholder="np. Pozwolenie drogowe"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Prawe pola oraz asystent KPA */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Reguła terminu (Art. 35 KPA) *
                  </label>
                  <select aria-label="Reguła terminu (Art. 35 KPA)"
                    value={ruleCode}
                    onChange={(e) => setRuleCode(e.target.value as RuleCode)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    <option value="ogolny">Termin ogólny (1 miesiąc)</option>
                    <option value="skomplikowany">Szczególnie skomplikowana (2 miesiące)</option>
                    <option value="szczegolny">Termin z przepisu szczególnego (w dniach)</option>
                <option value="odwolawczy">Postępowanie odwoławcze (1 miesiąc)</option>
                  </select>
              {ruleCode === 'szczegolny' && (
                <label className="block mt-2 text-xs">
                  Termin z przepisu szczególnego (dni)
                  <input type="number" min={1} value={specialDays} onChange={(e) => setSpecialDays(Number(e.target.value) || 0)} aria-label="Termin z przepisu szczególnego w dniach" className="mt-1 w-full rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 text-sm text-slate-900 dark:text-zinc-100" />
                </label>
              )}
              <label className="block mt-2 text-xs">
                Dni nieliczone do terminu (art. 35 § 5 KPA: wezwanie do uzupełnienia, zawieszenie, opóźnienie z winy strony)
                <input type="number" min={0} value={excludedDays} onChange={(e) => setExcludedDays(Number(e.target.value) || 0)} aria-label="Dni nieliczone do terminu" className="mt-1 w-full rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 text-sm text-slate-900 dark:text-zinc-100" />
              </label>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Kanał doręczenia
                  </label>
                  <select aria-label="Kanał doręczenia"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as DeliveryChannel)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    <option value="ePUAP">ePUAP</option>
                    <option value="e-Doręczenia">e-Doręczenia</option>
                    <option value="papier">Pocztowy (Papier)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Data wniesienia pisma *
                </label>
                <input aria-label="Data wniesienia pisma"
                  type="date"
                  required
                  value={filingDate}
                  onChange={(e) => setFilingDate(e.target.value)}
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none focus:border-indigo-500"
                />
              </div>

              {/* Asystent wyliczania terminu procesowego na żywo */}
              {previewDeadline && (
                <div className={`p-4 rounded-xl border space-y-2.5 ${
                  isDarkMode ? 'bg-[#0D0D0D] border-amber-500/20' : 'bg-indigo-50/20 border-indigo-100'
                }`}>
                  <h4 className={`text-[10px] font-black tracking-wider flex items-center gap-1 uppercase ${
                    isDarkMode ? 'text-amber-500' : 'text-indigo-500'
                  }`}>
                    <HelpCircle className="w-3.5 h-3.5" /> KPA Kalkulator Terminów
                  </h4>
                  <div className="text-xs space-y-1.5 leading-relaxed text-zinc-500 dark:text-zinc-300">
                    <div>
                      Bazowy termin (bez świąt):{' '}
                      <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>{previewDeadline.originalDeadlineDate}</span>
                    </div>
                    {previewDeadline.isHolidayShifted ? (
                      <div className="text-orange-500 font-medium">
                        ⚠️ Przesunięcie dla KPA: Dzień końcowy to{' '}
                        <span className="font-bold">{previewDeadline.originalHolidayName}</span>. 
                        Termin ostateczny przesunięto na najbliższy dzień roboczy:{' '}
                        <span className={`font-bold underline font-mono ${isDarkMode ? 'text-amber-500' : 'text-indigo-650'}`}>
                          {previewDeadline.deadlineDate}
                        </span>{' '}
                        (Art. 57 § 4 KPA).
                      </div>
                    ) : (
                      <div className="text-emerald-500 font-medium">
                        Termin uważa się za standardowy (brak uchybień weekendowych):{' '}
                        <span className="font-bold font-mono">{previewDeadline.deadlineDate}</span>.
                      </div>
                    )}
                    <p className="text-[9px] text-zinc-500">
                      Podstawa prawna: <span className="italic font-medium">{previewDeadline.basis}</span>. Pierwszy dzień (zdarzenia) nie jest liczony.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
              Opis wprowadzający / Notatka do wniosku
            </label>
            <textarea aria-label="Opis wprowadzający / Notatka do wniosku"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="np. Złożony wniosek o zgodę na usunięcie drzew. Kaucja wpłacona na konto depozytowe urzędu."
              rows={2}
              className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800/25">
            <button
              type="button"
              onClick={() => setIsAddingCase(false)}
              className="px-3 py-1.5 bg-zinc-800 dark:bg-zinc-800 text-zinc-300 rounded text-xs font-semibold"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              Zarejestruj sprawę KPA
            </button>
          </div>
        </form>
      )}

      {/* Panele Filtrowania spraw */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Wyszukiwanie i Filtry */}
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
            <input aria-label="Szukaj po nazwie, sygnaturze lub urzędzie..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj po nazwie, sygnaturze lub urzędzie..."
              className={`w-full text-xs rounded-lg pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 text-white outline-none`}
            />
          </div>

          <select aria-label="Filtr statusu sprawy"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg p-2 bg-zinc-950 border border-zinc-800 text-white outline-none font-medium"
          >
            <option value="wszystkie">Wszystkie statusy KPA</option>
            <option value="w toku">W toku</option>
            <option value="czeka na użytkownika">Czeka na użytkownika</option>
            <option value="czeka na urząd">Czeka na urząd</option>
            <option value="urząd się spóźnia">Urząd się spóźnia</option>
            <option value="zakończona">Zakończona</option>
          </select>

          <select aria-label="Filtr spółki"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="text-xs rounded-lg p-2 bg-zinc-950 border border-zinc-800 text-white outline-none font-medium max-w-xs"
          >
            <option value="wszystkie">Wyszukaj po spółkach</option>
            {companies.map((co) => (
              <option key={co.id} value={co.id}>
                {co.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Spis spraw + Szczegół z osi czasu */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Lewa kolumna: Lista spraw */}
        <div className="xl:col-span-5 space-y-3">
          {filteredCases.length === 0 ? (
            <div
              className={`p-10 text-center rounded-2xl border ${
                isDarkMode ? 'bg-[#141414] border-white/10 text-zinc-500' : 'bg-white border-slate-200 text-slate-400'
              }`}
            >
              <FileMinus className="w-10 h-10 mx-auto mb-2 opacity-85" />
              <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">Brak dopasowanych spraw</p>
              <p className="text-[11px] text-zinc-500 mt-1">
                Zmień parametry filtrowania lub dodaj nową sprawę.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
              {filteredCases.map((c) => {
                const isSelected = c.id === selectedCaseId;
                const daysLeft = getDaysRemaining(c.deadline_date, testDateStr);
                const isCaseOverdue = daysLeft < 0 && c.status !== 'zakończona';
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? isDarkMode
                          ? 'border-amber-500 bg-amber-500/10'
                          : 'border-indigo-500 bg-indigo-500/10'
                        : isDarkMode
                        ? 'border-white/10 bg-[#0A0A0A]/40 hover:border-white/20'
                        : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[9px] text-zinc-400 font-mono font-semibold">
                          Sygnatura: {c.signature}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] uppercase font-extrabold tracking-wide px-2 py-0.5 rounded ${getStatusBadge(c.status)}`}>
                            {c.status}
                          </span>
                          
                          {/* Przycisk archiwum */}
                          {caseListTab === 'active' ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCaseToArchive(c);
                              }}
                              className="p-1 rounded text-zinc-500 hover:text-amber-500 hover:bg-black/10 dark:hover:bg-white/10 transition-all cursor-pointer"
                              title="Archiwizuj sprawę"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateCase({ ...c, archived: false, isArchived: false });
                              }}
                              className="p-1 rounded text-zinc-500 hover:text-emerald-500 dark:hover:text-emerald-400 hover:bg-black/10 dark:hover:bg-white/10 transition-all cursor-pointer"
                              title="Przywróć sprawę z archiwum"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Przycisk usuwania sprawy */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCaseToDelete(c);
                            }}
                            className="p-1 rounded text-zinc-500 hover:text-red-500 hover:bg-black/10 dark:hover:bg-white/10 transition-all cursor-pointer"
                            title="Usuń sprawę"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100 line-clamp-1">
                        {c.title}
                      </h4>

                      <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                        <Building className="w-3.5 h-3.5" />
                        <span className="truncate">{getCompanyFriendlyName(c.company_id)}</span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-zinc-800/10 dark:border-zinc-800/20">
                        <span className="text-[10px] text-zinc-400">
                          Urząd: <span className="font-medium text-zinc-500 dark:text-zinc-300">{c.authority_name}</span>
                        </span>
                        <div className="text-right">
                          <span className={`text-xs font-bold block ${isCaseOverdue ? 'text-red-500' : 'text-zinc-500 dark:text-zinc-300'}`}>
                            Koniec: {c.deadline_date}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Prawa kolumna: Szczegół z chronologiczną osią czasu */}
        <div className="xl:col-span-7">
          {activeCase ? (
            <div
              className={`p-6 rounded-2xl border space-y-6 ${
                isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
              } shadow-sm`}
            >
              {/* Header metryki sprawy */}
              <div className="border-b border-zinc-800/20 dark:border-zinc-800/10 pb-4">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className={`text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded ${
                    isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'
                  }`}>
                    Kategoria: {activeCase.case_type}
                  </span>
                  <span className="text-xs text-zinc-500">{getCompanyFriendlyName(activeCase.company_id)}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-lg font-bold tracking-tight">{activeCase.title}</h3>
                  <div className="text-right">
                    <span className="text-xs text-zinc-400 font-mono block">Sygnatura</span>
                    <span className="text-xs font-mono font-bold">{activeCase.signature}</span>
                  </div>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed mt-2 bg-zinc-950/25 p-3 rounded-lg border border-zinc-800/30">
                  {activeCase.notes || 'Brak dodatkowych uwag wprowadzających.'}
                </p>
              </div>

              {/* S7: jakość danych sprawy i gotowość do decyzji */}
              <DecisionPanel assessment={assessCase(activeCase, testDateStr)} isDarkMode={isDarkMode} />

              {/* Komponent osi czasu */}
              <CaseTimeline
                currentCase={activeCase}
                events={events}
                testDateStr={testDateStr}
                isDarkMode={isDarkMode}
                addEventToCase={addEventToCase}
                updateEventInCase={updateEventInCase}
                updateCase={updateCase}
                setActiveTab={setActiveTab}
              />
            </div>
          ) : (
            <div
              className={`p-12 text-center rounded-2xl border ${
                isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <FolderLock className="w-12 h-12 text-zinc-500 mx-auto mb-3" />
              <p className="text-sm font-semibold">Nie wybrano szczegółów sprawy</p>
              <p className="text-xs text-zinc-400 mt-1">Wybierz sprawę z wykazu po lewej stronie.</p>
            </div>
          )}
        </div>
      </div>

      {/* CONFIRMATION DIALOGS FOR CASES DELETION AND ARCHIVAL */}
      {caseToDelete && (
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
            isDarkMode ? 'bg-[#141414] text-white border-white/10' : 'bg-white text-slate-900 border-slate-200'
          }`}>
            <div className={`flex items-center justify-between border-b pb-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <h3 className="font-extrabold text-sm uppercase text-red-500 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                Potwierdź usunięcie sprawy
              </h3>
              <button
                type="button"
                onClick={() => setCaseToDelete(null)}
                className={`p-1 rounded cursor-pointer ${isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">
                Czy na pewno chcesz usunąć sprawę <span className="font-mono text-red-500 font-bold">{caseToDelete.title}</span>?
              </p>
              <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
                Ta akcja ma charakter soft-delete (jest zachowana w bazie do wglądu administracyjnego), lecz zniknie z bieżącego widoku i aktywnych spraw. Tej operacji użytkownik nie może cofnąć samodzielnie.
              </p>
            </div>

            <div className={`flex justify-end gap-2.5 pt-3 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <button
                type="button"
                onClick={() => setCaseToDelete(null)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  isDarkMode ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCase(caseToDelete.id);
                  if (selectedCaseId === caseToDelete.id) {
                    setSelectedCaseId(null);
                  }
                  setCaseToDelete(null);
                }}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold cursor-pointer"
              >
                Usuń
              </button>
            </div>
          </div>
        </div>
      )}

      {caseToArchive && (
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
            isDarkMode ? 'bg-[#141414] text-white border-white/10' : 'bg-white text-slate-900 border-slate-200'
          }`}>
            <div className={`flex items-center justify-between border-b pb-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <h3 className="font-extrabold text-sm uppercase text-amber-500 flex items-center gap-2">
                <Archive className="w-5 h-5 shrink-0" />
                Potwierdź archiwizację sprawy
              </h3>
              <button
                type="button"
                onClick={() => setCaseToArchive(null)}
                className={`p-1 rounded cursor-pointer ${isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">
                Czy chcesz zarchiwizować sprawę <span className="font-mono text-amber-500 font-bold">{caseToArchive.title}</span>?
              </p>
              <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
                Archiwizowanie przenosi sprawę do sekcji "Archiwum spraw", zachowując całościowy podgląd osi czasu oraz wszystkich załączników. Będziesz mógł ją w każdej chwili stamtąd przywrócić.
              </p>
            </div>

            <div className={`flex justify-end gap-2.5 pt-3 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <button
                type="button"
                onClick={() => setCaseToArchive(null)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  isDarkMode ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCase({ ...caseToArchive, archived: true, isArchived: true });
                  setCaseToArchive(null);
                }}
                className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer text-white ${
                  isDarkMode ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#02569A] hover:bg-[#02569A]/90'
                }`}
              >
                Archiwizuj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
