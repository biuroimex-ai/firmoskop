/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Scale,
  Plus,
  FileCheck,
  CalendarCheck,
  FileSignature,
  FileWarning,
  Building,
  GripVertical,
  Sliders,
  CheckCircle,
  XCircle,
  Sparkles,
} from 'lucide-react';
import {
  Company,
  Resolution,
  Meeting,
  PowerOfAttorney,
  CyclicalDuty,
  ResolutionStatus,
  MeetingStatus,
} from '../types';

interface CorporateGovProps {
  companies: Company[];
  resolutions: Resolution[];
  meetings: Meeting[];
  poas: PowerOfAttorney[];
  duties: CyclicalDuty[];
  addNewResolution: (res: Resolution) => void;
  addNewMeeting: (meet: Meeting) => void;
  addNewPoa: (poa: PowerOfAttorney) => void;
  addNewDuty: (duty: CyclicalDuty) => void;
  changeResolutionStatus: (id: string, s: ResolutionStatus) => void;
  changeMeetingStatus: (id: string, s: MeetingStatus, minutes?: string) => void;
  testDateStr: string;
  isDarkMode: boolean;
  completeDuty: (id: string) => void;
}

export default function CorporateGov({
  companies,
  resolutions,
  meetings,
  poas,
  duties,
  addNewResolution,
  addNewMeeting,
  addNewPoa,
  addNewDuty,
  changeResolutionStatus,
  changeMeetingStatus,
  testDateStr,
  isDarkMode,
  completeDuty,
}: CorporateGovProps) {
  const [subTab, setSubTab] = useState<'resolutions' | 'meetings' | 'poas' | 'duties'>('resolutions');

  // Formularze
  const [isAdding, setIsAdding] = useState(false);

  // Resolution Form States
  const [resTitle, setResTitle] = useState('');
  const [resCoId, setResCoId] = useState('');
  const [resBody, setResBody] = useState('');
  const [resType, setResType] = useState<'Zarządu' | 'Zgromadzenia Wspólników'>('Zgromadzenia Wspólników');
  const [resVotesFor, setResVotesFor] = useState(1);
  const [resVotesAgainst, setResVotesAgainst] = useState(0);

  // Meeting Form States
  const [meetTitle, setMeetTitle] = useState('');
  const [meetCoId, setMeetCoId] = useState('');
  const [meetDate, setMeetDate] = useState('2026-06-15 11:00');
  const [meetAgendaItem, setMeetAgendaItem] = useState('');
  const [meetAgenda, setMeetAgenda] = useState<string[]>([]);

  // POA Form States
  const [poaCoId, setPoaCoId] = useState('');
  const [poaName, setPoaName] = useState('');
  const [poaAppointee, setPoaAppointee] = useState('');
  const [poaScope, setPoaScope] = useState('');
  const [poaFrom, setPoaFrom] = useState(testDateStr);

  // Duty Form States
  const [dutyCoId, setDutyCoId] = useState('');
  const [dutyTitle, setDutyTitle] = useState('');
  const [dutyCat, setDutyCat] = useState<'Sprawozdanie Finansowe' | 'Podatki' | 'Ubezpieczenia' | 'Inne'>('Podatki');
  const [dutyDue, setDutyDue] = useState(testDateStr);
  const [dutyFreq, setDutyFreq] = useState('Rocznie');

  // Protokółowanie
  const [isMinutesForm, setIsMinutesForm] = useState<string | null>(null);
  const [minutesText, setMinutesText] = useState('');

  const getCompanyFriendlyName = (id: string) => {
    return companies.find((co) => co.id === id)?.name || 'Nieznana spółka';
  };

  const handleCreateResolution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle || !resCoId || !resBody) return;
    const newRes: Resolution = {
      id: 'res-' + Date.now(),
      company_id: resCoId,
      title: resTitle,
      body: resBody,
      meeting_date: testDateStr,
      status: 'szkic',
      votes_for: resVotesFor,
      votes_against: resVotesAgainst,
      abstained: 0,
      type: resType,
    };
    addNewResolution(newRes);
    setIsAdding(false);
    setResTitle('');
    setResBody('');
  };

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetTitle || !meetCoId) return;
    const newMeet: Meeting = {
      id: 'meet-' + Date.now(),
      company_id: meetCoId,
      title: meetTitle,
      meeting_date: meetDate,
      agenda: meetAgenda.length > 0 ? meetAgenda : ['1. Otwarcie i sporządzenie listy obecności', '2. Zamknięcie obrad.'],
      status: 'planowane',
      attendance_list: companies.find((c) => c.id === meetCoId)?.shareholders.map((s) => s.name) || [],
    };
    addNewMeeting(newMeet);
    setIsAdding(false);
    setMeetTitle('');
    setMeetAgenda([]);
  };

  const handleCreatePoa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!poaName || !poaCoId || !poaScope) return;
    const newPoa: PowerOfAttorney = {
      id: 'poa-' + Date.now(),
      company_id: poaCoId,
      name: poaName,
      appointee: poaAppointee,
      scope: poaScope,
      valid_from: poaFrom,
      valid_to: '',
      status: 'Aktywne',
    };
    addNewPoa(newPoa);
    setIsAdding(false);
    setPoaName('');
    setPoaAppointee('');
    setPoaScope('');
  };

  const handleCreateDuty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dutyTitle || !dutyCoId) return;
    const newDuty: CyclicalDuty = {
      id: 'duty-' + Date.now(),
      company_id: dutyCoId,
      title: dutyTitle,
      category: dutyCat,
      due_date: dutyDue,
      status: 'Oczekuje',
      frequency: dutyFreq,
    };
    addNewDuty(newDuty);
    setIsAdding(false);
    setDutyTitle('');
  };

  const triggerCloseMeeting = (meetingId: string) => {
    changeMeetingStatus(meetingId, 'odbyte', minutesText || 'Zgromadzenie odbyło się zgodnie z planem.');
    setIsMinutesForm(null);
    setMinutesText('');
  };

  return (
    <div className="space-y-6">
      {/* Menu / Inner Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/10 dark:border-zinc-800 pb-2">
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => {
              setSubTab('resolutions');
              setIsAdding(false);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              subTab === 'resolutions'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow-sm' : 'bg-indigo-650 text-white shadow-sm'
                : isDarkMode ? 'bg-[#111111] text-zinc-400 hover:bg-[#1A1A1A] hover:text-white' : 'bg-zinc-950/20 text-zinc-400 hover:bg-zinc-800/40 hover:text-white'
            }`}
          >
            Uchwały ({resolutions.length})
          </button>
          <button
            onClick={() => {
              setSubTab('meetings');
              setIsAdding(false);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              subTab === 'meetings'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow-sm' : 'bg-indigo-650 text-white shadow-sm'
                : isDarkMode ? 'bg-[#111111] text-zinc-400 hover:bg-[#1A1A1A] hover:text-white' : 'bg-zinc-950/20 text-zinc-400 hover:bg-zinc-800/40 hover:text-white'
            }`}
          >
            Zgromadzenia Wspólników ({meetings.length})
          </button>
          <button
            onClick={() => {
              setSubTab('poas');
              setIsAdding(false);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              subTab === 'poas'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow-sm' : 'bg-indigo-650 text-white shadow-sm'
                : isDarkMode ? 'bg-[#111111] text-zinc-400 hover:bg-[#1A1A1A] hover:text-white' : 'bg-zinc-950/20 text-zinc-400 hover:bg-zinc-800/40 hover:text-white'
            }`}
          >
            Rejestr Pełnomocnictw ({poas.length})
          </button>
          <button
            onClick={() => {
              setSubTab('duties');
              setIsAdding(false);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              subTab === 'duties'
                ? isDarkMode ? 'bg-amber-500 text-black font-extrabold shadow-sm' : 'bg-indigo-650 text-white shadow-sm'
                : isDarkMode ? 'bg-[#111111] text-zinc-400 hover:bg-[#1A1A1A] hover:text-white' : 'bg-zinc-950/20 text-zinc-400 hover:bg-zinc-800/40 hover:text-white'
            }`}
          >
            Obowiazki Cykliczne ({duties.filter((d) => d.status === 'Oczekuje').length} pilnych)
          </button>
        </div>

        <button
          onClick={() => {
            setIsAdding(!isAdding);
            if (companies.length > 0) {
              setResCoId(companies[0].id);
              setMeetCoId(companies[0].id);
              setPoaCoId(companies[0].id);
              setDutyCoId(companies[0].id);
            }
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all self-start cursor-pointer ${
            isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          <Plus className="w-4 h-4" />{' '}
          {subTab === 'resolutions'
            ? 'Projektuj Uchwałę'
            : subTab === 'meetings'
            ? 'Planuj Zgromadzenie'
            : subTab === 'poas'
            ? 'Dodaj Pełnomocnika'
            : 'Dodaj Obowiązek'}
        </button>
      </div>

      {/* RENDER FORMULARZY */}
      {isAdding && (
        <div
          className={`p-6 rounded-2xl border ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
          } shadow-sm space-y-4`}
        >
          {/* Formularz Uchwał */}
          {subTab === 'resolutions' && (
            <form onSubmit={handleCreateResolution} className="space-y-4">
              <h4 className={`text-xs font-bold uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>Projektowanie nowej uchwały</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Tytuł Uchwały *
                  </label>
                  <input aria-label="Tytuł Uchwały"
                    type="text"
                    required
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="np. Uchwała nr 4/2026 w sprawie powołania członka zarządu"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Korpus Spółki *
                  </label>
                  <select aria-label="Korpus Spółki"
                    value={resCoId}
                    onChange={(e) => setResCoId(e.target.value)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    {companies.map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Typ uchwały
                  </label>
                  <select aria-label="Typ uchwały"
                    value={resType}
                    onChange={(e) => setResType(e.target.value as any)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    <option value="Zgromadzenia Wspólników">Zgromadzenia Wspólników</option>
                    <option value="Zarządu">Uchwała Zarządu</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Głosy Za (projekt)
                  </label>
                  <input aria-label="Głosy Za (projekt)"
                    type="number"
                    min={0}
                    value={resVotesFor}
                    onChange={(e) => setResVotesFor(Number(e.target.value))}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Głosy Przeciw (projekt)
                  </label>
                  <input aria-label="Głosy Przeciw (projekt)"
                    type="number"
                    min={0}
                    value={resVotesAgainst}
                    onChange={(e) => setResVotesAgainst(Number(e.target.value))}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Treść merytoryczna / Postanowienia szczegółowe *
                </label>
                <textarea aria-label="Treść merytoryczna / Postanowienia szczegółowe"
                  required
                  rows={4}
                  value={resBody}
                  onChange={(e) => setResBody(e.target.value)}
                  placeholder="Zgromadzenie uchwala powołać Pana Jana Brzechwę na funkcję Członka Zarządu..."
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 bg-zinc-800 text-zinc-300 rounded text-xs font-semibold"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  Utwórz szkic uchwały
                </button>
              </div>
            </form>
          )}

          {/* Formularz Zgromadzeń */}
          {subTab === 'meetings' && (
            <form onSubmit={handleCreateMeeting} className="space-y-4">
              <h4 className={`text-xs font-bold uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>Planowanie zgromadzenia wspólników</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Nazwa Zgromadzenia / Temat *
                  </label>
                  <input aria-label="Nazwa Zgromadzenia / Temat"
                    type="text"
                    required
                    value={meetTitle}
                    onChange={(e) => setMeetTitle(e.target.value)}
                    placeholder="np. Nadzwyczajne Zgromadzenie w/s pokrycia straty finansowej"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Dla spółki *
                  </label>
                  <select aria-label="Dla spółki"
                    value={meetCoId}
                    onChange={(e) => setMeetCoId(e.target.value)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    {companies.map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Planowana Data i Godzina *
                </label>
                <input aria-label="Planowana Data i Godzina"
                  type="text"
                  required
                  value={meetDate}
                  onChange={(e) => setMeetDate(e.target.value)}
                  placeholder="RRRR-MM-DD GG:MM (np. 2026-06-25 10:00)"
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>

              {/* Układanie Agendy */}
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">Punkty Porządku obrad (Agenda)</label>
                <div className="flex gap-2">
                  <input aria-label="Punkty Porządku obrad (Agenda)"
                    type="text"
                    value={meetAgendaItem}
                    onChange={(e) => setMeetAgendaItem(e.target.value)}
                    placeholder="np. Wybór Przewodniczącego Zgromadzenia"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (meetAgendaItem) {
                        setMeetAgenda([...meetAgenda, `${meetAgenda.length + 1}. ${meetAgendaItem}`]);
                        setMeetAgendaItem('');
                      }
                    }}
                    className={`px-3 text-xs font-bold rounded cursor-pointer ${
                      isDarkMode ? 'bg-amber-500 text-black font-extrabold' : 'bg-indigo-600 text-white'
                    }`}
                  >
                    Dodaj
                  </button>
                </div>
                {meetAgenda.length > 0 && (
                  <div className="mt-3 p-3 bg-zinc-950/20 rounded-lg space-y-1 text-xs">
                    {meetAgenda.map((it, i) => (
                      <div key={i} className="text-zinc-300">
                        {it}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 bg-zinc-800 text-zinc-300 rounded text-xs font-semibold"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  Planuj Zgromadzenie
                </button>
              </div>
            </form>
          )}

          {/* Formularz Pełnomocnictw */}
          {subTab === 'poas' && (
            <form onSubmit={handleCreatePoa} className="space-y-4">
              <h4 className={`text-xs font-bold uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>Dodawanie nowego pełnomocnika</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Spółka mocodawca *
                  </label>
                  <select aria-label="Spółka mocodawca"
                    value={poaCoId}
                    onChange={(e) => setPoaCoId(e.target.value)}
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
                    Nazwisko/Nazwa Pełnomocnika *
                  </label>
                  <input aria-label="Nazwisko/Nazwa Pełnomocnika"
                    type="text"
                    required
                    value={poaName}
                    onChange={(e) => setPoaName(e.target.value)}
                    placeholder="np. r.pr. Anna Kowalska"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Kancelaria / Instytucja zastępcza
                  </label>
                  <input aria-label="Kancelaria / Instytucja zastępcza"
                    type="text"
                    value={poaAppointee}
                    onChange={(e) => setPoaAppointee(e.target.value)}
                    placeholder="np. Lex Legal sp.p."
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Ważne od dnia *
                  </label>
                  <input aria-label="Ważne od dnia"
                    type="date"
                    required
                    value={poaFrom}
                    onChange={(e) => setPoaFrom(e.target.value)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Merytoryczny Zakres Pełnomocnictwa *
                </label>
                <textarea aria-label="Merytoryczny Zakres Pełnomocnictwa"
                  required
                  rows={2}
                  value={poaScope}
                  onChange={(e) => setPoaScope(e.target.value)}
                  placeholder="np. Zastępstwo we wszystkich postępowaniach przed Naczelnym Sądem Administracyjnym i organami administracji publicznej I i II instancji"
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 bg-zinc-900 text-zinc-300 rounded text-xs font-semibold"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  Zapisz pełnomocnictwo
                </button>
              </div>
            </form>
          )}

          {/* Formularz Obowiązków */}
          {subTab === 'duties' && (
            <form onSubmit={handleCreateDuty} className="space-y-4">
              <h4 className={`text-xs font-bold uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>Dodawanie obowiązku statutowego</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Dla kogo (spółka) *
                  </label>
                  <select aria-label="Dla kogo (spółka)"
                    value={dutyCoId}
                    onChange={(e) => setDutyCoId(e.target.value)}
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
                    Nazwa obowiązku *
                  </label>
                  <input aria-label="Nazwa obowiązku"
                    type="text"
                    required
                    value={dutyTitle}
                    onChange={(e) => setDutyTitle(e.target.value)}
                    placeholder="np. Składanie PIT-37 zarządu"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Kategoria
                  </label>
                  <select aria-label="Kategoria"
                    value={dutyCat}
                    onChange={(e) => setDutyCat(e.target.value as any)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  >
                    <option value="Sprawozdanie Finansowe">Sprawozdanie Finansowe</option>
                    <option value="Podatki">Podatki</option>
                    <option value="Ubezpieczenia">Ubezpieczenia</option>
                    <option value="Inne">Inne</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Termin wykonania *
                  </label>
                  <input aria-label="Termin wykonania"
                    type="date"
                    required
                    value={dutyDue}
                    onChange={(e) => setDutyDue(e.target.value)}
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Częstotliwość
                  </label>
                  <input aria-label="Częstotliwość"
                    type="text"
                    value={dutyFreq}
                    onChange={(e) => setDutyFreq(e.target.value)}
                    placeholder="np. Rocznie, Kwartalnie"
                    className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 bg-zinc-800 text-zinc-300 rounded text-xs font-semibold"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  Uruchom przypomnienie
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* WYŚWIETLANIE TABEL / WYKAZÓW */}
      <div className="space-y-4">
        
        {/* PODTAB 1: Uchwały */}
        {subTab === 'resolutions' && (
          <div className="space-y-3">
            {resolutions.length === 0 ? (
              <p className="text-xs text-zinc-500 italic p-4 text-center">Brak powołanych uchwał w systemie.</p>
            ) : (
              resolutions.map((res) => (
                <div
                  key={res.id}
                  className={`p-5 rounded-2xl border ${
                    isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                  } shadow-xs space-y-3`}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-500/10 text-indigo-500 px-2.5 py-0.5 rounded">
                        Uchwała {res.type}
                      </span>
                      <span className="text-xs text-zinc-500">{getCompanyFriendlyName(res.company_id)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400">Status:</span>
                      <span
                        className={`text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded ${
                          res.status === 'przyjęta'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : res.status === 'odrzucona'
                            ? 'bg-red-500/10 text-red-500'
                            : 'bg-zinc-500/10 text-zinc-500'
                        }`}
                      >
                        {res.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-9 space-y-2">
                      <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100">{res.title}</h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-300 leading-relaxed bg-[#0A0A0A]/40 p-3 rounded-xl border border-white/10">
                        {res.body}
                      </p>
                    </div>

                    <div className="md:col-span-3 flex flex-col justify-between p-3 rounded-xl bg-[#0D0D0D]/40 border border-white/10 text-xs">
                      <div>
                        <span className="text-[10px] text-zinc-500 font-bold uppercase block mb-1">Dziennik głosowań</span>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Za:</span>
                            <span className="font-bold text-emerald-500">{res.votes_for}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Przeciw:</span>
                            <span className="font-bold text-red-500">{res.votes_against}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Wstrzymało:</span>
                            <span className="font-bold text-zinc-400">{res.abstained}</span>
                          </div>
                        </div>
                      </div>

                      {res.status === 'szkic' && (
                        <div className="flex gap-2 pt-3 border-t border-zinc-800/20 mt-3">
                          <button
                            onClick={() => changeResolutionStatus(res.id, 'przyjęta')}
                            className="flex-1 text-center py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold"
                          >
                            Zatwierdź
                          </button>
                          <button
                            onClick={() => changeResolutionStatus(res.id, 'odrzucona')}
                            className="flex-1 text-center py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                          >
                            Odrzuć
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* PODTAB 2: Zgromadzenia */}
        {subTab === 'meetings' && (
          <div className="space-y-3">
            {meetings.length === 0 ? (
              <p className="text-xs text-zinc-500 italic p-4 text-center">Brak zaplanowanych zgromadzeń wspólników.</p>
            ) : (
              meetings.map((meet) => (
                <div
                  key={meet.id}
                  className={`p-5 rounded-2xl border ${
                    isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                  } shadow-xs space-y-4`}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-500/10 text-indigo-500 px-2 py-0.5 rounded">
                        Zgromadzenie Wspólników (KSH)
                      </span>
                      <span className="text-xs text-zinc-400 font-medium">Spółka: {getCompanyFriendlyName(meet.company_id)}</span>
                    </div>
                    <span
                      className={`text-[9px] uppercase font-black tracking-wider px-2 py-0.5 rounded ${
                        meet.status === 'odbyte'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : meet.status === 'odwołane'
                          ? 'bg-red-500/10 text-red-500'
                          : 'bg-blue-500/10 text-blue-500'
                      }`}
                    >
                      {meet.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Lewa: Tytuł i Agenda */}
                    <div className="md:col-span-8 space-y-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100">{meet.title}</h4>
                        <span className="text-xs text-zinc-400">Planowana data: {meet.meeting_date}</span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase">Porządek obrad:</span>
                        <div className="p-3 rounded-xl bg-[#0D0D0D]/40 border border-white/10 space-y-1">
                          {meet.agenda.map((agPr, idx) => (
                            <p key={idx} className="text-xs text-zinc-300">
                              {agPr}
                            </p>
                          ))}
                        </div>
                      </div>

                      {/* Protokół (Minutes) jeśli już odbyte */}
                      {meet.status === 'odbyte' && meet.minutes && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-emerald-400 uppercase flex items-center gap-1">
                            <FileSignature className="w-3.5 h-3.5" /> Treść Protokołu Zgromadzenia:
                          </span>
                          <p className="text-xs text-zinc-400 leading-relaxed bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/10 italic">
                            {meet.minutes}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Prawa: Obecność i zamknięcie */}
                    <div className="md:col-span-4 p-4 rounded-xl bg-[#0D0D0D]/45 border border-white/10 flex flex-col justify-between text-xs space-y-4">
                      <div className="space-y-2">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase block">Lista obecności (kworum)</span>
                        <ul className="space-y-1 list-disc list-inside">
                          {meet.attendance_list.map((name, i) => (
                            <li key={i} className="text-xs text-zinc-300">
                              {name}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {meet.status === 'planowane' && (
                        <div className="pt-3 border-t border-zinc-800/20 space-y-2">
                          {isMinutesForm === meet.id ? (
                            <div className="space-y-2">
                              <textarea aria-label="Wpisz treść protokołu/uchwał ze zgromadzenia..."
                                value={minutesText}
                                onChange={(e) => setMinutesText(e.target.value)}
                                placeholder="Wpisz treść protokołu/uchwał ze zgromadzenia..."
                                rows={3}
                                className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-800 text-white outline-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => triggerCloseMeeting(meet.id)}
                                  className="flex-1 text-center py-1 bg-emerald-600 text-white rounded font-bold text-[10px]"
                                >
                                  Zapisz protokół
                                </button>
                                <button
                                  onClick={() => setIsMinutesForm(null)}
                                  className="text-[10px] text-zinc-400 hover:white"
                                >
                                  Anuluj
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setIsMinutesForm(meet.id);
                                setMinutesText(`Przewodniczący zgromadzenia stawia na porządku obrad uchwały...`);
                              }}
                              className={`w-full py-1.5 rounded font-bold text-xs cursor-pointer ${
                                isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black font-extrabold' : 'bg-indigo-650 hover:bg-indigo-700 text-white'
                              }`}
                            >
                              Otwórz i zaprotokołuj dziś!
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* PODTAB 3: Pełnomocnictwa */}
        {subTab === 'poas' && (
          <div className="space-y-3">
            {poas.length === 0 ? (
              <p className="text-xs text-zinc-500 italic p-4 text-center">Brak aktywnych pełnomocnictw.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {poas.map((poa) => (
                  <div
                    key={poa.id}
                    className={`p-4 rounded-xl border ${
                      isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                    } shadow-xs space-y-3`}
                  >
                    <div className="flex items-center justify-between border-b border-indigo-500/10 dark:border-white/10 pb-2">
                      <div className={`flex items-center gap-1.5 font-bold text-xs ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
                        <Scale className="w-4 h-4" /> Kancelaria / Zastępca procesowy
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 uppercase font-bold">
                        {poa.status}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100">{poa.name}</h4>
                      {poa.appointee && <p className="text-xs text-zinc-400 font-medium">Instytucja: {poa.appointee}</p>}
                      <p className="text-xs text-zinc-500 dark:text-zinc-300 leading-relaxed italic border-l-2 border-indigo-500 pl-2">
                        Zakres: {poa.scope}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-zinc-800/15 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Mocodawca: {getCompanyFriendlyName(poa.company_id)}</span>
                      <span>Od: {poa.valid_from}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PODTAB 4: Obowiązki statutowe cykliczne */}
        {subTab === 'duties' && (
          <div className="space-y-3">
            {duties.length === 0 ? (
              <p className="text-xs text-zinc-500 italic p-4 text-center">Brak przypisanych obowiązków statutowych.</p>
            ) : (
              <div className="space-y-2">
                {duties.map((du) => {
                  const isDone = du.status === 'Zrobione';
                  return (
                    <div
                      key={du.id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-xs ${
                        isDone
                          ? isDarkMode
                            ? 'border-white/5 bg-[#0A0A0A]/20 opacity-60'
                            : 'border-zinc-800/40 bg-zinc-950/10 opacity-70'
                          : isDarkMode
                          ? 'border-white/10 hover:border-white/20 bg-[#141414]'
                          : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/20'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] uppercase tracking-wider font-extrabold ${isDarkMode ? 'text-amber-500' : 'text-indigo-400'}`}>
                            {du.category}
                          </span>
                          <span className="text-zinc-500">•</span>
                          <span className="text-zinc-400 uppercase text-[10px]">
                            {getCompanyFriendlyName(du.company_id)}
                          </span>
                        </div>
                        <h4 className={`font-bold text-sm text-slate-800 dark:text-zinc-100 ${isDone ? 'line-through text-zinc-500' : ''}`}>
                          {du.title}
                        </h4>
                        <div className="text-[11px] text-zinc-400">
                          Częstotliwość: <span className="font-semibold text-zinc-500 dark:text-zinc-300">{du.frequency}</span> • 
                          Końcowy termin: <span className={isDone ? 'text-zinc-500' : 'text-red-500 font-bold'}>{du.due_date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <span className="flex items-center gap-1 text-emerald-500 font-bold text-xs font-semibold">
                            <CheckCircle className="w-4 h-4" /> Wykonano
                          </span>
                        ) : (
                          <button
                            onClick={() => completeDuty(du.id)}
                            className={`px-3 py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                              isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-650 hover:bg-indigo-700 text-white'
                            }`}
                          >
                            Oznacz jako wykonane
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
