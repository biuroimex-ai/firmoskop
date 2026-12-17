/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { showNotice } from './AppDialog';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Users,
  Briefcase,
  AlertOctagon,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Company, Case, Meeting, CyclicalDuty } from '../types';
import { getDaysRemaining } from '../utils/kpaUtils';

interface CalendarViewProps {
  companies: Company[];
  cases: Case[];
  meetings: Meeting[];
  duties: CyclicalDuty[];
  testDateStr: string;
  isDarkMode: boolean;
}

export default function CalendarView({
  companies,
  cases,
  meetings,
  duties,
  testDateStr,
  isDarkMode,
}: CalendarViewProps) {
  const [viewType, setViewType] = useState<'month' | 'week'>('month');
  
  // Zakładana wizualizacja kalendarza wokół Czerwca 2026 robionego dla demonstracji
  // ponieważ mock_data skupia się wokół maja/czerwca 2026.
  const [selectedYear, setSelectedYear] = useState(parseInt(testDateStr.split('-')[0], 10));
  const [selectedMonth, setSelectedMonth] = useState(parseInt(testDateStr.split('-')[1], 10) - 1); // 0-indexed, 5 = czerwiec

  // S2D: synchronizacja miesiąca i roku z datą systemową KPA
  useEffect(() => {
    const [yearStr, monthStr] = testDateStr.split('-');
    setSelectedYear(parseInt(yearStr, 10));
    setSelectedMonth(parseInt(monthStr, 10) - 1);
  }, [testDateStr]);

  // Filtry kategorii
  const [filterKPA, setFilterKPA] = useState(true);
  const [filterCorp, setFilterCorp] = useState(true);
  const [filterDuties, setFilterDuties] = useState(true);

  const monthNames = [
    'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
    'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'
  ];

  const daysOfWeek = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];

  // Agregacja wszystkich wydarzeń
  interface CalendarEvent {
    id: string;
    title: string;
    date: string; // RRRR-MM-DD
    type: 'KPA' | 'Korporacyjne' | 'Obowiązek';
    description: string;
    color: string;
  }

  const allEvents: CalendarEvent[] = [];

  // Dodaj terminy KPA
  if (filterKPA) {
    cases.forEach((c) => {
      allEvents.push({
        id: `cal-case-${c.id}`,
        title: `KPA: Deadline - ${c.title}`,
        date: c.deadline_date,
        type: 'KPA',
        description: `Termin końcowy KPA w sprawie: ${c.signature}. Organ: ${c.authority_name}`,
        color: 'border-red-500 bg-red-500/10 text-red-400',
      });
      allEvents.push({
        id: `cal-case-fil-${c.id}`,
        title: `Wszczęcie: ${c.title}`,
        date: c.filing_date,
        type: 'KPA',
        description: `Wniesienie pism w sprawie: ${c.signature}`,
        color: 'border-blue-500 bg-blue-500/10 text-blue-400',
      });
    });
  }

  // Dodaj zgromadzenia i uchwały
  if (filterCorp) {
    meetings.forEach((m) => {
      const dateOnly = m.meeting_date.split(' ')[0];
      allEvents.push({
        id: `cal-meet-${m.id}`,
        title: `KSH: Zgromadzenie - ${m.title}`,
        date: dateOnly,
        type: 'Korporacyjne',
        description: `Zgromadzenie wspólników. Status: ${m.status}. Agenda posiada ${m.agenda.length} punktów obrad.`,
        color: 'border-indigo-500 bg-indigo-500/10 text-indigo-400',
      });
    });
  }

  // Dodaj obowiązki cykliczne
  if (filterDuties) {
    duties.forEach((d) => {
      allEvents.push({
        id: `cal-duty-${d.id}`,
        title: `Obowiązek: ${d.title}`,
        date: d.due_date,
        type: 'Obowiązek',
        description: `Certyfikacja i zgłoszenie: ${d.category}. Częstotliwość: ${d.frequency}`,
        color: 'border-emerald-500 bg-emerald-500/10 text-emerald-400',
      });
    });
  }

  // Obliczenia siatki dni dla wybranego miesiąca
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    // Zwraca 0 dla Nd, 1 dla Pn, ..., 6 dla Sb.
    let day = new Date(year, month, 1).getDay();
    // Przeliczenie na system Pn-Nd (0=Pn, 6=Nd)
    return day === 0 ? 6 : day - 1;
  };

  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
  const firstDayIndex = getFirstDayOfMonth(selectedYear, selectedMonth);

  const prevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const nextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const getEventsForDate = (day: number) => {
    const formattedDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return allEvents.filter((ev) => ev.date === formattedDate);
  };

  return (
    <div className="space-y-6">
      {/* Filtry i przełącznik widoku */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/15 dark:border-zinc-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-zinc-100">Kalendarz i terminy</h2>
          <p className="text-sm text-zinc-400">Harmonogramowanie rozpraw, terminów KPA i zgromadzeń wspólników</p>
        </div>

        {/* Categories togglers */}
        <div className="flex flex-wrap gap-3 items-center text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-zinc-400">
            <input
              type="checkbox"
              checked={filterKPA}
              onChange={(e) => setFilterKPA(e.target.checked)}
              className="rounded accent-red-500 border-zinc-700 bg-zinc-900"
            />
            <span className="text-red-500">Sprawy KPA (Art. 35)</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-zinc-400">
            <input
              type="checkbox"
              checked={filterCorp}
              onChange={(e) => setFilterCorp(e.target.checked)}
              className="rounded accent-indigo-500 border-zinc-700 bg-zinc-900"
            />
            <span className="text-indigo-400">Ład Korporacyjny (KSH)</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-zinc-400">
            <input
              type="checkbox"
              checked={filterDuties}
              onChange={(e) => setFilterDuties(e.target.checked)}
              className="rounded accent-emerald-500 border-zinc-700 bg-zinc-900"
            />
            <span className="text-emerald-500">Zadania cykliczne</span>
          </label>
        </div>
      </div>

      {/* Kontrolki nawigacji Kalendarza */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            aria-label="Poprzedni miesiąc"
            className={`p-2 rounded-lg border ${
              isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-slate-50 border-slate-200'
            } ${isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'} transition-colors cursor-pointer`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="font-bold text-lg min-w-[120px] sm:min-w-[150px] text-center text-slate-800 dark:text-zinc-100">
            {monthNames[selectedMonth]} {selectedYear}
          </h3>
          <button
            onClick={nextMonth}
            aria-label="Następny miesiąc"
            className={`p-2 rounded-lg border ${
              isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-slate-50 border-slate-200'
            } ${isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'} transition-colors cursor-pointer`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Widok miesięczny lub szczegółowa lista */}
        <div className={`flex gap-1 p-1 rounded-lg border text-xs font-semibold ${isDarkMode ? 'bg-zinc-950/40 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
          <button
            onClick={() => setViewType('month')}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-all ${
              viewType === 'month'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow' : 'bg-indigo-600 text-white'
                : isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Siatka miesiąca
          </button>
          <button
            onClick={() => setViewType('week')}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-all ${
              viewType === 'week'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow' : 'bg-indigo-600 text-white'
                : isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kolejne wydarzenia
          </button>
        </div>
      </div>

      {/* WIDOK: WIELKI MIESIĘCZNY KALENDARZ */}
      {viewType === 'month' ? (
        <div
          className={`p-2 sm:p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
          } shadow-sm`}
        >
          {/* Dni tygodnia nagłówek */}
          <div className={`grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10px] sm:text-xs font-bold mb-2 sm:mb-3 border-b pb-2 ${isDarkMode ? 'text-zinc-400 border-white/10' : 'text-slate-600 border-slate-200'}`}>
            {daysOfWeek.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          {/* Dni miesiąca */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {/* Puste dni przed początkiem miesiąca */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className={`min-h-[64px] sm:min-h-[110px] p-1 sm:p-2 rounded-lg sm:rounded-xl border border-dashed ${
                  isDarkMode ? 'bg-[#0A0A0A]/40 border-white/5' : 'bg-slate-50 border-slate-200'
                }`}
              />
            ))}

            {/* Dni miesiąca */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isToday = dateStr === testDateStr;
              const dateEvents = getEventsForDate(day);

              return (
                <div
                  key={`day-${day}`}
                  className={`min-w-0 min-h-[64px] sm:min-h-[110px] p-1 sm:p-2 rounded-lg sm:rounded-xl border flex flex-col justify-between transition-all group ${
                    isToday
                      ? isDarkMode ? 'border-amber-500 bg-amber-500/10 shadow-sm' : 'border-indigo-600 bg-indigo-50'
                      : isDarkMode
                      ? 'border-white/10 bg-[#0A0A0A]/30 hover:border-white/20'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span
                      className={`text-xs font-mono font-bold w-5 h-5 rounded-full flex items-center justify-center ${
                        isToday
                          ? isDarkMode ? 'bg-amber-500 text-black font-extrabold' : 'bg-indigo-600 text-white'
                          : isDarkMode ? 'text-zinc-300' : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    {dateEvents.length > 0 && (
                      <span className={`w-1.5 h-1.5 rounded-full group-hover:animate-ping ${
                        isDarkMode ? 'bg-amber-500' : 'bg-indigo-600'
                      }`} />
                    )}
                  </div>

                  {/* Kafelki wydarzeń w komórce dnia */}
                  <div className="space-y-1 flex-1 overflow-y-auto max-h-[85px] no-scrollbar">
                    {dateEvents.map((ev) => (
                      <div
                        key={ev.id}
                        title={ev.description}
                        onClick={() => {
                          showNotice(ev.title, ev.description + '\n\nTermin: ' + ev.date);
                        }}
                        className={`text-[8px] sm:text-[9px] font-semibold px-0.5 sm:px-1 rounded border leading-tight truncate cursor-pointer transition-colors ${ev.color}`}
                      >
                        {ev.title.split(': ')[1] || ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* WIDOK: LISTA WIĘKSZYCH TERMINÓW CHRONOLOGICZNIE */
        <div className="space-y-3">
          {allEvents.length === 0 ? (
            <p className="text-xs text-zinc-500 italic p-4 text-center">Brak nadchodzących terminów.</p>
          ) : (
            allEvents
              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
              .map((ev) => {
                const daysDiff = getDaysRemaining(ev.date, testDateStr);
                const isOverdue = daysDiff < 0;
                return (
                  <div
                    key={ev.id}
                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${
                      isOverdue
                        ? 'border-red-500/20 bg-red-500/5 text-slate-800 dark:text-zinc-200'
                        : isDarkMode
                        ? 'bg-[#141414] border-white/10 text-zinc-100 hover:border-white/20'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                          ev.type === 'KPA'
                            ? 'bg-red-500/10 text-red-500'
                            : ev.type === 'Korporacyjne'
                            ? 'bg-indigo-500/10 text-indigo-500'
                            : 'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {ev.type}
                        </span>
                        <span className="text-xs font-mono text-zinc-500">Dzień: {ev.date}</span>
                      </div>
                      <h4 className="font-bold text-sm">{ev.title}</h4>
                      <p className="text-xs text-zinc-400 mt-1">{ev.description}</p>
                    </div>

                    <div className="text-right">
                      {isOverdue ? (
                        <div className="text-xs text-red-500 font-bold flex items-center gap-1">
                          <AlertOctagon className="w-3.5 h-3.5" /> Zaległe ({Math.abs(daysDiff)} dni)
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-500 font-bold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-indigo-400" /> Za {daysDiff} dni
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}
    </div>
  );
}
