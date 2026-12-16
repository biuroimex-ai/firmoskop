/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  FileWarning,
  Hourglass,
  CalendarCheck,
  Building2,
  ChevronRight,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Company, Case, CyclicalDuty, UserRole } from '../types';
import { getRoleLabel } from '../utils/roles';
import Timeline from './Timeline';
import { nextDue, inspectionStatus } from '../utils/compliance';
import { krsDeadline } from '../utils/notary';
import { getDaysRemaining } from '../utils/kpaUtils';

interface DashboardProps {
  companies: Company[];
  cases: Case[];
  duties: CyclicalDuty[];
  testDateStr: string;
  currentRole: UserRole;
  setActiveTab: (tab: string) => void;
  setSelectedCaseId: (id: string | null) => void;
  setSelectedCompanyId: (id: string | null) => void;
  isDarkMode: boolean;
  completeDuty: (id: string) => void;
}

export default function Dashboard({
  companies,
  cases,
  duties,
  testDateStr,
  currentRole,
  setActiveTab,
  setSelectedCaseId,
  setSelectedCompanyId,
  isDarkMode,
  completeDuty,
}: DashboardProps) {
  // 1. Obliczenia statystyk
  const activeCasesArray = cases.filter((c) => c.status !== 'zakończona');
  const activeCasesCount = activeCasesArray.length;

  // Krytyczne terminy (<= 7 dni na załatwienie lub wykonanie)
  const criticalCases = activeCasesArray.filter((c) => {
    const days = getDaysRemaining(c.deadline_date, testDateStr);
    return days >= 0 && days <= 7;
  });

  // Urząd się spóźnia
  const authorityOverdueCases = activeCasesArray.filter((c) => {
    const days = getDaysRemaining(c.deadline_date, testDateStr);
    return c.status === 'urząd się spóźnia' || (days < 0 && c.status === 'czeka na urząd');
  });

  // Wymaga reakcji dziś / najpilniejsze zadania
  // a) Obowiązki cykliczne zaległe lub z terminem dzisiejszym
  const pendingDutiesToday = duties.filter((d) => {
    if (d.status !== 'Oczekuje') return false;
    const days = getDaysRemaining(d.due_date, testDateStr);
    return days <= 0; // już minął lub dzisiaj mija
  });

  // b) Sprawy o statusie "czeka na użytkownika" (np. wezwania do uzupełnienia braków formalnych)
  const waitingForUserCases = activeCasesArray.filter((c) => c.status === 'czeka na użytkownika');

  // Nadchodzące terminy KPA (podział na 7, 14, 30 dni)
  const upcomingCases7 = activeCasesArray.filter((c) => {
    const days = getDaysRemaining(c.deadline_date, testDateStr);
    return days > 0 && days <= 7;
  });
  const upcomingCases14 = activeCasesArray.filter((c) => {
    const days = getDaysRemaining(c.deadline_date, testDateStr);
    return days > 7 && days <= 14;
  });
  const upcomingCases30 = activeCasesArray.filter((c) => {
    const days = getDaysRemaining(c.deadline_date, testDateStr);
    return days > 14 && days <= 30;
  });

  const getCompanyFriendlyName = (id: string) => {
    return companies.find((co) => co.id === id)?.name || 'Nieznana spółka';
  };

  const getRoleBadgeStyle = () => {
    switch (currentRole) {
      case 'zarząd':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'kancelaria zewnętrzna':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'pracownik':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'agent':
        return 'bg-sky-500/10 text-sky-500 border-sky-500/20';
      case 'ksiegowa':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'podglad':
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner powitalny */}
      <div
        className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isDarkMode
            ? 'bg-[#141414] border-white/10 text-slate-200'
            : 'bg-white border-slate-200 text-slate-800'
        } shadow-sm`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${getRoleBadgeStyle()}`}
            >
              Rola: {getRoleLabel(currentRole).toUpperCase()}
            </span>
            <span className="text-zinc-400 text-xs flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Przegląd na dziś
            </span>
          </div>
          <h2 className={`text-2xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>Dzień dobry! Stan na {testDateStr}</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Kierujesz ładem i sprawami administracyjnymi KPA dla <span className="font-semibold text-amber-500">{companies.length} spółek z o.o.</span>
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div
            className={`px-4 py-2.5 rounded-xl border flex items-center gap-3 ${
              isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <Clock className="w-5 h-5 text-amber-500" />
            <div>
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                DZIEŃ ROBOCZY
              </div>
              <div className="text-sm font-semibold">{testDateStr}</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div
          className={`p-5 rounded-2xl border shadow-xs transition-transform hover:scale-[1.01] ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-100/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              Aktywne sprawy KPA
            </span>
            <span className={`p-2.5 rounded-xl ${isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
              <Hourglass className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight">{activeCasesCount}</span>
            <span className="text-xs text-zinc-400">w toku</span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            Wszystkie niezakończone postępowania
          </p>
        </div>

        {/* KPI 2 */}
        <div
          className={`p-5 rounded-2xl border shadow-xs transition-transform hover:scale-[1.01] ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-100/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest text-orange-500">
              Terminy Krytyczne (7 dni)
            </span>
            <span className="p-2.5 bg-orange-500/10 rounded-xl text-orange-500">
              <AlertTriangle className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-orange-500">
              {criticalCases.length}
            </span>
            <span className="text-xs text-orange-400">sprawy</span>
          </div>
          <p className="text-[11px] text-orange-400/80 mt-2">
            Wymagają natychmiastowego nadzoru
          </p>
        </div>

        {/* KPI 3 */}
        <div
          className={`p-5 rounded-2xl border shadow-xs transition-transform hover:scale-[1.01] ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-100/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest text-red-500">
              Zwłoka Urzędu (Art. 35/36)
            </span>
            <span className="p-2.5 bg-red-500/10 rounded-xl text-red-500 dark:text-red-400">
              <FileWarning className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-red-500">
              {authorityOverdueCases.length}
            </span>
            <span className="text-xs text-red-400">spraw</span>
          </div>
          <p className="text-[11px] text-red-400/80 mt-2">
            Termin minął — możesz złożyć ponaglenie (art. 37 KPA).
          </p>
        </div>

        {/* KPI 4 */}
        <div
          className={`p-5 rounded-2xl border shadow-xs transition-transform hover:scale-[1.01] ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-100/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest text-emerald-500">
              Zgromadzenia i Obowiązki
            </span>
            <span className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-500">
              <CalendarCheck className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-emerald-500">
              {duties.filter((d) => d.status === 'Oczekuje').length}
            </span>
            <span className="text-xs text-zinc-400">oczekuje</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">
            Zatwierdzenia finansowe, zgłoszenia KRS
          </p>
        </div>
      </div>

      {/* S6: oś terminów wszystkich spraw i obowiązków */}
      <div className={'p-5 rounded-2xl border shadow-sm ' + (isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200')}>
        <Timeline
          title="Oś terminów: sprawy KPA i obowiązki"
          items={[
            ...activeCasesArray.map((c) => {
              const days = getDaysRemaining(c.deadline_date, testDateStr);
              return {
                id: 'case:' + c.id,
                date: c.deadline_date,
                title: c.title,
                subtitle: 'Termin KPA · ' + getCompanyFriendlyName(c.company_id),
                dotClass: days < 0 ? 'bg-red-500 ring-red-500/20' : days <= 7 ? 'bg-orange-500 ring-orange-500/20' : 'bg-sky-500 ring-sky-500/20',
              };
            }),
            // S11: przeglądy i końce polis
            ...companies.flatMap((co) =>
              (co.inspections || [])
                .filter((i) => nextDue(i))
                .map((i) => ({
                  id: 'insp:' + co.id + ':' + i.id,
                  date: nextDue(i) as string,
                  title: i.label,
                  subtitle: 'Przegląd · ' + co.name,
                  dotClass: inspectionStatus(i, testDateStr) === 'przeterminowany' ? 'bg-red-500 ring-red-500/20' : 'bg-violet-500 ring-violet-500/20',
                }))
            ),
            ...companies.flatMap((co) =>
              (co.policies || [])
                .filter((p) => p.endDate)
                .map((p) => ({
                  id: 'pol:' + co.id + ':' + p.id,
                  date: p.endDate as string,
                  title: 'Koniec polisy: ' + p.type,
                  subtitle: p.insurer + ' · ' + co.name,
                  dotClass: 'bg-cyan-500 ring-cyan-500/20',
                }))
            ),
            // S12: wizyty u notariusza i terminy wniosków do KRS
            ...companies.flatMap((co) =>
              (co.notarial || []).flatMap((nm) => [
                ...(nm.appointmentDate && (nm.status === 'przygotowanie' || nm.status === 'umowiono')
                  ? [{ id: 'not:' + co.id + ':' + nm.id, date: nm.appointmentDate, title: 'Notariusz: ' + nm.title, subtitle: (nm.notary || 'Kancelaria notarialna') + ' · ' + co.name, dotClass: 'bg-fuchsia-500 ring-fuchsia-500/20' }]
                  : []),
                ...(krsDeadline(nm)
                  ? [{ id: 'notk:' + co.id + ':' + nm.id, date: krsDeadline(nm) as string, title: 'Wniosek do KRS: ' + nm.title, subtitle: co.name, dotClass: 'bg-red-500 ring-red-500/20' }]
                  : []),
              ])
            ),
            ...duties
              .filter((d) => d.status !== 'Zrobione')
              .map((d) => ({
                id: 'duty:' + d.id,
                date: d.due_date,
                title: d.title,
                subtitle: d.category,
                dotClass: d.status === 'Przeterminowane' ? 'bg-red-500 ring-red-500/20' : 'bg-emerald-500 ring-emerald-500/20',
              })),
          ]}
          todayStr={testDateStr}
          isDarkMode={isDarkMode}
          onSelect={(id) => {
            if (id.startsWith('not:') || id.startsWith('notk:')) {
              setActiveTab('notary');
              return;
            }
            if (id.startsWith('insp:') || id.startsWith('pol:')) {
              setActiveTab('compliance');
              return;
            }
            if (id.startsWith('case:')) {
              setSelectedCaseId(id.slice(5));
              setActiveTab('cases');
            }
          }}
          emptyText="Brak nadchodzących terminów."
        />
      </div>

      {/* Main Grid: Wymaga reakcji + Nadchodzące terminy */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Lewa kolumna: WYMAGA REAKCJI DZISIAJ */}
        <div
          className={`xl:col-span-7 p-6 rounded-2xl border space-y-4 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          } shadow-xs`}
        >
          <div>
            <h3 className={`text-lg font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
              Wymaga Twojej reakcji dzisiaj
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Sprawy czekające na Twoją czynność lub zaległe obowiązki korporacyjne (KSH)
            </p>
          </div>

          <div className="space-y-3">
            {/* Brak reakcji */}
            {pendingDutiesToday.length === 0 && waitingForUserCases.length === 0 && (
              <div
                className={`p-8 text-center rounded-xl border border-dashed ${
                  isDarkMode ? 'border-white/10 text-zinc-500' : 'border-slate-200 text-slate-400'
                }`}
              >
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-semibold text-slate-800 dark:text-zinc-300">Wszystko jest pod kontrolą!</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Brak pilnych wezwań KPA ani zaległych obowiązków korporacyjnych na dzień {testDateStr}.
                </p>
              </div>
            )}

            {/* Wezwania do uzupełnienia braków KPA */}
            {waitingForUserCases.map((c) => {
              const daysLeft = getDaysRemaining(c.deadline_date, testDateStr);
              return (
                <div
                  key={c.id}
                  className={`p-4 rounded-xl border border-amber-500/30 flex items-start justify-between gap-4 transition-all hover:bg-amber-500/5 ${
                    isDarkMode ? 'bg-amber-950/10' : 'bg-amber-50/20'
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500">
                        KPA - WEZWANIE
                      </span>
                      <span className="text-xs font-bold text-zinc-400">
                        {getCompanyFriendlyName(c.company_id)}
                      </span>
                    </div>
                    <h4 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>{c.title}</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      Wydawca wezwania: <span className="font-semibold">{c.authority_name}</span>. <br />
                      Należy przedłożyć wymagane dokumenty przed terminem ostatecznym.
                    </p>
                    <div className="flex items-center gap-4 text-xs font-semibold pt-1">
                      <span className="text-amber-500">Termin KPA: {c.deadline_date}</span>
                      <span className="text-zinc-400">({daysLeft} dni)</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setActiveTab('cases');
                    }}
                    className="p-2 hover:bg-amber-500/20 rounded-lg text-amber-500 flex items-center justify-center shrink-0 self-center"
                    title="Przejdź do osi czasu i uzupełnij"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}

            {/* Obowiązki korporacyjne cykliczne do zatwierdzenia */}
            {pendingDutiesToday.map((d) => {
              const days = getDaysRemaining(d.due_date, testDateStr);
              const isOverdue = days < 0;
              return (
                <div
                  key={d.id}
                  className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${
                    isOverdue
                      ? 'border-red-500/30 bg-red-500/5'
                      : isDarkMode
                      ? 'border-white/10 hover:border-white/20 bg-[#0D0D0D]/40'
                      : 'border-zinc-800/80 hover:border-zinc-700 bg-zinc-950/10'
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                          isOverdue ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-500'
                        }`}
                      >
                        OBOWIĄZEK: {d.category}
                      </span>
                      <span className="text-xs font-bold text-zinc-400">
                        {getCompanyFriendlyName(d.company_id)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{d.title}</h4>
                    <p className="text-xs text-zinc-500">
                      Cykliczność: <span className="font-medium text-zinc-400">{d.frequency}</span> • 
                      Termin: <span className={isOverdue ? 'text-red-500 font-bold' : 'font-semibold'}>{d.due_date}</span>
                    </p>
                    {isOverdue && (
                      <div className="text-[10px] text-red-400 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Przekroczono termin o {Math.abs(days)} dni!
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => completeDuty(d.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all shrink-0 self-center ${
                      isDarkMode
                        ? 'bg-amber-500 hover:bg-amber-600 text-black'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    Oznacz jako wykonane
                  </button>
                </div>
              );
            })}
          </div>

          {/* Szybki panel informacyjny o uprawnieniach z KPA */}
          <div
            className={`p-4 rounded-xl border text-xs leading-relaxed ${
              isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <h4 className="font-bold flex items-center gap-1.5 text-amber-500 mb-1">
              <Sparkles className="w-4 h-4 text-amber-500" /> Pomocnik KPA: art. 35, 36 & 37 KPA
            </h4>
            <p className="text-zinc-500 dark:text-zinc-400">
              Urząd powinien załatwić sprawę bez zbędnej zwłoki, nie później niż w ciągu miesiąca, a sprawę szczególnie skomplikowaną — w ciągu dwóch miesięcy (art. 35 § 3 KPA; przepisy szczególne mogą przewidywać inne terminy, np. 65 dni dla pozwolenia na budowę). O każdym niezałatwieniu sprawy w terminie urząd musi zawiadomić stronę i wskazać nowy termin (art. 36 KPA). Jeśli urząd nie załatwi sprawy w terminie albo prowadzi ją dłużej, niż to konieczne, możesz złożyć <span className="font-semibold text-slate-900 dark:text-white">ponaglenie (art. 37 KPA)</span>. Składasz je do organu wyższego stopnia za pośrednictwem urzędu, który prowadzi sprawę. Organ wyższego stopnia może zobowiązać urząd do załatwienia sprawy w wyznaczonym terminie i polecić wyjaśnienie przyczyn oraz ustalenie osób odpowiedzialnych za zwłokę. Stan prawny: 16.12.2026.
            </p>
          </div>
        </div>

        {/* Prawa kolumna: NADCHODZĄCE TERMINY (TIMELINE COGNIZANCE) */}
        <div className="xl:col-span-5 space-y-6">
          
          <div
            className={`p-6 rounded-2xl border space-y-4 ${
              isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
            } shadow-xs`}
          >
            <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>Nadchodzące terminy</h3>
            <p className="text-xs text-zinc-400">Filtracja terminów z Kodeksu Postępowania Administracyjnego</p>

            <div className="space-y-4 pt-1">
              {/* Sekcja 1: Do 7 dni */}
              <div className="space-y-2">
                <div className={`flex items-center justify-between text-xs font-bold border-b pb-1 ${isDarkMode ? 'border-white/10' : 'border-zinc-800'}`}>
                  <span className="text-orange-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> NAJBLIŻSZE (1-7 DNI)
                  </span>
                  <span className="text-zinc-400">{upcomingCases7.length} spraw</span>
                </div>
                {upcomingCases7.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic p-1">Brak spraw w tym przedziale.</p>
                ) : (
                  upcomingCases7.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCaseId(c.id);
                        setActiveTab('cases');
                      }}
                      className={`group cursor-pointer flex items-center justify-between p-2 rounded-lg border border-transparent text-xs transition-all ${
                        isDarkMode
                          ? 'hover:bg-white/5 hover:border-white/10'
                          : 'hover:bg-zinc-100 border border-transparent hover:border-zinc-200'
                      }`}
                    >
                      <div>
                        <span className={`font-semibold block truncate max-w-[180px] text-zinc-800 dark:text-zinc-100 ${isDarkMode ? 'group-hover:text-amber-500' : 'group-hover:text-indigo-600'}`}>
                          {c.title}
                        </span>
                        <span className="text-zinc-500 mt-0.5 block">{getCompanyFriendlyName(c.company_id)}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-orange-500 block">{c.deadline_date}</span>
                        <span className="text-zinc-500 text-[10px]">Pozostało {getDaysRemaining(c.deadline_date, testDateStr)} dni</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Sekcja 2: Do 14 dni */}
              <div className="space-y-2">
                <div className={`flex items-center justify-between text-xs font-bold border-b pb-1 ${isDarkMode ? 'border-white/10' : 'border-zinc-800'}`}>
                  <span className="text-indigo-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> UMIARKOWANE (8-14 DNI)
                  </span>
                  <span className="text-zinc-400">{upcomingCases14.length} spraw</span>
                </div>
                {upcomingCases14.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic p-1">Brak spraw w tym przedziale.</p>
                ) : (
                  upcomingCases14.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCaseId(c.id);
                        setActiveTab('cases');
                      }}
                      className={`group cursor-pointer flex items-center justify-between p-2 rounded-lg border border-transparent text-xs transition-all ${
                        isDarkMode
                          ? 'hover:bg-white/5 hover:border-white/10'
                          : 'hover:bg-zinc-100 border border-transparent hover:border-zinc-200'
                      }`}
                    >
                      <div>
                        <span className={`font-semibold block truncate max-w-[180px] text-zinc-800 dark:text-zinc-100 ${isDarkMode ? 'group-hover:text-amber-500' : 'group-hover:text-indigo-600'}`}>
                          {c.title}
                        </span>
                        <span className="text-zinc-500 mt-0.5 block">{getCompanyFriendlyName(c.company_id)}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-indigo-400 block">{c.deadline_date}</span>
                        <span className="text-zinc-500 text-[10px]">Pozostało {getDaysRemaining(c.deadline_date, testDateStr)} dni</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Sekcja 3: Do 30 dni */}
              <div className="space-y-2">
                <div className={`flex items-center justify-between text-xs font-bold border-b pb-1 ${isDarkMode ? 'border-white/10' : 'border-zinc-800'}`}>
                  <span className="text-zinc-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> ODLEGLEJSZE (15-30 DNI)
                  </span>
                  <span className="text-zinc-400">{upcomingCases30.length} spraw</span>
                </div>
                {upcomingCases30.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic p-1">Brak spraw w tym przedziale.</p>
                ) : (
                  upcomingCases30.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCaseId(c.id);
                        setActiveTab('cases');
                      }}
                      className={`group cursor-pointer flex items-center justify-between p-2 rounded-lg border border-transparent text-xs transition-all ${
                        isDarkMode
                          ? 'hover:bg-white/5 hover:border-white/10'
                          : 'hover:bg-zinc-100 border border-transparent hover:border-zinc-200'
                      }`}
                    >
                      <div>
                        <span className={`font-semibold block truncate max-w-[180px] text-zinc-800 dark:text-zinc-100 ${isDarkMode ? 'group-hover:text-amber-500' : 'group-hover:text-indigo-600'}`}>
                          {c.title}
                        </span>
                        <span className="text-zinc-500 mt-0.5 block">{getCompanyFriendlyName(c.company_id)}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-zinc-400 block">{c.deadline_date}</span>
                        <span className="text-zinc-500 text-[10px]">Pozostało {getDaysRemaining(c.deadline_date, testDateStr)} dni</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Szybka lista Spóźniających się spraw urzędowych */}
          {authorityOverdueCases.length > 0 && (
            <div className={`p-5 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-500 border-red-200'}`}>
              <div>
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <FileWarning className="w-5 h-5 text-red-500" /> Urzędy spóźniające się
                </h4>
                <p className="text-[11px] text-red-400/80 mt-1">
                  Przekroczone terminy KPA załatwienia spraw przez organy administracji bez decyzji merytorycznej:
                </p>
              </div>
              <div className="space-y-2">
                {authorityOverdueCases.map((c) => {
                  const daysExpired = Math.abs(getDaysRemaining(c.deadline_date, testDateStr));
                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCaseId(c.id);
                        setActiveTab('cases');
                      }}
                      className={`p-3 border rounded-xl cursor-pointer text-xs transition-all flex items-center justify-between ${
                        isDarkMode
                          ? 'bg-red-950/20 hover:bg-red-950/40 border-red-500/10 hover:border-red-500/30'
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-zinc-100 block truncate max-w-[200px]">
                          {c.title}
                        </span>
                        <span className="text-red-400 font-medium block text-[10px] uppercase mt-0.5">
                          {c.authority_name}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-red-500 block">Opóźnienie!</span>
                        <span className="text-[10px] text-zinc-500">Termin: {c.deadline_date} ({daysExpired} dni)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-red-500/20">
                <button
                  onClick={() => setActiveTab('templates')}
                  className={`w-full text-center py-2 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black font-black' : 'bg-red-500 hover:bg-red-600'
                  }`}
                >
                  Pobierz szablon ponaglenia (Art. 37 KPA)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
