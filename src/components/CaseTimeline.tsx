/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { showNotice } from './AppDialog';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Plus,
  Paperclip,
  Share2,
  ArrowRight,
  Info,
  CalendarCheck,
  Scale,
  Maximize2,
  Minimize2,
  X,
  Pencil,
} from 'lucide-react';
import { Case, TimelineEvent, TimelineEventType, DeliveryChannel, LegalEffect } from '../types';
import { getDaysRemaining, calculateKPADeadline, addDaysToDateStr } from '../utils/kpaUtils';
import Timeline from './Timeline';

interface CaseTimelineProps {
  currentCase: Case;
  events: TimelineEvent[];
  testDateStr: string;
  isDarkMode: boolean;
  addEventToCase: (newEvent: TimelineEvent) => void;
  updateEventInCase: (updatedEvent: TimelineEvent) => void;
  updateCase: (updatedCase: Case) => void;
  setActiveTab: (tab: string) => void;
}

const eventTypes: { value: TimelineEventType; label: string; basis: string; effect: LegalEffect }[] = [
  { value: 'zlozenie', label: 'Złożenie pisma przewodniego', basis: 'Art. 61 § 1 KPA', effect: 'brak' },
  { value: 'skuteczne_wniesienie', label: 'Skuteczne wniesienie / wszczęcie', basis: 'Art. 61 § 3 KPA', effect: 'brak' },
  { value: 'wezwanie', label: 'Wezwanie do uzupełnienia braków formalnych', basis: 'Art. 64 § 2 KPA', effect: 'zawieszenie' },
  { value: 'uzupelnienie', label: 'Uzupełnienie braków formalnych', basis: 'Art. 64 § 2 KPA', effect: 'reset' },
  { value: 'zwloka_art36', label: 'Zawiadomienie o zwłoce organu', basis: 'Art. 36 KPA', effect: 'brak' },
  { value: 'decyzja', label: 'Wydanie decyzji merytorycznej', basis: 'Art. 104 KPA', effect: 'brak' },
  { value: 'odwolanie', label: 'Wniesienie odwołania do SKO / organu II instancji', basis: 'Art. 127 KPA', effect: 'brak' },
  { value: 'zakonczenie', label: 'Ostateczne zakończenie sprawy', basis: 'Art. 16 KPA / Art. 127a KPA', effect: 'brak' },
  { value: 'termin_odwolania', label: 'Termin na wniesienie odwołania', basis: 'Art. 129 § 2 KPA', effect: 'brak' },
];

export default function CaseTimeline({
  currentCase,
  events,
  testDateStr,
  isDarkMode,
  addEventToCase,
  updateEventInCase,
  updateCase,
  setActiveTab,
}: CaseTimelineProps) {
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Stan edycji zdarzenia
  const [isEditing, setIsEditing] = useState(false);
  const [editType, setEditType] = useState<TimelineEventType>('wezwanie');
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editEffect, setEditEffect] = useState<LegalEffect>('brak');
  const [editBasis, setEditBasis] = useState('');
  const [editChannel, setEditChannel] = useState<DeliveryChannel>('ePUAP');
  const [editAttachment, setEditAttachment] = useState('');

  // Stan modala decyzyjnego
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [decisionDate, setDecisionDate] = useState(testDateStr);

  // Obsługa klawisza Escape w trybie pełnoekranowym
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    if (isFullscreen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // Skalowanie wielkości czcionek i odstępów w zależności od trybu fullscreen
  const fsTiny = isFullscreen ? 'text-xs md:text-sm font-medium' : 'text-[10px]';
  const fsSmall = isFullscreen ? 'text-sm md:text-base' : 'text-xs';
  const fsBoldTiny = isFullscreen ? 'text-xs md:text-sm font-black tracking-wider uppercase' : 'text-[10px] font-bold uppercase';
  const fsBase = isFullscreen ? 'text-base md:text-lg' : 'text-sm';
  const fsLarge = isFullscreen ? 'text-xl md:text-3xl font-black' : 'text-sm font-semibold';
  const fsSemiLarge = isFullscreen ? 'text-base md:text-xl font-black' : 'text-xs font-bold';
  const fsSpacer = isFullscreen ? 'space-y-8' : 'space-y-6';
  const fsPadding = isFullscreen ? 'p-6 md:p-10' : 'p-4';

  // Formularz nowego zdarzenia
  const [eventType, setEventType] = useState<TimelineEventType>('wezwanie');
  const [eventDate, setEventDate] = useState(testDateStr);
  const [channel, setChannel] = useState<DeliveryChannel>('ePUAP');
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState('');

  const caseEvents = events
    .filter((e) => e.case_id === currentCase.id)
    .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());

  const daysRemaining = getDaysRemaining(currentCase.deadline_date, testDateStr);
  const isOverdue = daysRemaining < 0 && currentCase.status !== 'zakończona';
  
  // Flaga możliwego ponaglenia (organ przekroczył ustawowe 30/60 dni lub uchybił terminowi)
  const isPonagleniePossible = currentCase.status === 'urząd się spóźnia' || isOverdue;

  // Aktywne zdarzenie do podglądu (domyślnie ostatnie)
  const activeEvent =
    caseEvents.find((e) => e.id === selectedEventId) ||
    (caseEvents.length > 0 ? caseEvents[caseEvents.length - 1] : null);

  const getEventBadgeColor = (type: TimelineEventType) => {
    switch (type) {
      case 'zlozenie':
      case 'skuteczne_wniesienie':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'wezwanie':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'uzupelnienie':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'zwloka_art36':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'decyzja':
      case 'zakonczenie':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'termin_odwolania':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const getEventMarkerColor = (type: TimelineEventType) => {
    switch (type) {
      case 'zlozenie':
      case 'skuteczne_wniesienie':
        return 'bg-blue-500 ring-blue-500/25';
      case 'wezwanie':
        return 'bg-orange-500 ring-orange-500/25';
      case 'uzupelnienie':
        return 'bg-yellow-500 ring-yellow-500/25';
      case 'zwloka_art36':
        return 'bg-amber-500 ring-amber-500/25';
      case 'decyzja':
      case 'zakonczenie':
        return 'bg-emerald-500 ring-emerald-500/25';
      case 'termin_odwolania':
        return 'bg-red-500 ring-red-500/25';
      default:
        return 'bg-zinc-500 ring-zinc-500/25';
    }
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const config = eventTypes.find((x) => x.value === eventType);
    
    const newEvent: TimelineEvent = {
      id: 'ev-' + Date.now(),
      case_id: currentCase.id,
      event_type: eventType,
      event_date: eventDate,
      source_channel: channel,
      legal_effect: config?.effect || 'brak',
      legal_basis: config?.basis || 'Reguła ogólna KPA',
      notes,
      attachmentName: attachment || undefined,
    };

    addEventToCase(newEvent);
    setIsAddingEvent(false);
    setSelectedEventId(newEvent.id);
    setNotes('');
    setAttachment('');

    if (eventType === 'decyzja') {
      setDecisionDate(eventDate);
      setShowDecisionModal(true);
    }
  };

  const startEditing = () => {
    if (activeEvent) {
      setEditType(activeEvent.event_type);
      setEditDate(activeEvent.event_date);
      setEditNotes(activeEvent.notes);
      setEditEffect(activeEvent.legal_effect);
      setEditBasis(activeEvent.legal_basis);
      setEditChannel(activeEvent.source_channel || 'ePUAP');
      setEditAttachment(activeEvent.attachmentName || '');
      setIsEditing(true);
    }
  };

  const handleUpdateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;

    const updatedEvent: TimelineEvent = {
      ...activeEvent,
      event_type: editType,
      event_date: editDate,
      notes: editNotes,
      legal_effect: editEffect,
      legal_basis: editBasis,
      source_channel: editChannel,
      attachmentName: editAttachment || undefined,
    };

    updateEventInCase(updatedEvent);
    setIsEditing(false);
  };

  const timelineMainContent = (
    <div className={fsSpacer}>
      {/* Alert Ponaglenia wezwania */}
      {isPonagleniePossible && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <h4 className={`${fsSemiLarge} text-red-500 uppercase tracking-wide`}>
                MOŻLIWE PONAGLENIE (Art. 37 KPA)
              </h4>
              <p className={`${fsSmall} text-red-400 mt-1`}>
                Organ administracji publicznej dopuścił się zwłoki lub bezczynności. Termin załatwienia sprawy upłynął w dniu <span className="font-bold">{currentCase.deadline_date}</span> (spóźnienie wynosi {Math.abs(daysRemaining)} dni). Masz pełne prawo wnieść formalne ponaglenie na opieszałość urzędu.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 bg-red-500 text-white rounded-lg ${fsSmall} font-bold transition-all hover:bg-red-600 shrink-0 cursor-pointer`}
          >
            Sprawdź szablon ponaglenia
          </button>
        </div>
      )}

      {/* Górny pasek statusu sprawy i Deadline */}
      <div
        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-slate-50 border-slate-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className={`${fsBoldTiny} text-zinc-400 font-bold uppercase tracking-wider`}>
              Śledzenie biegu spraw
            </div>
            <div className={`${fsBase} font-semibold`}>
              Wszczęcie: {currentCase.filing_date} • Kanał: {currentCase.delivery_channel}
            </div>
          </div>
        </div>

        {/* Marker DEADLINE z liczbą pozostałych dni */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className={`block ${fsBoldTiny} text-zinc-400 font-bold uppercase`}>
              Ustawowy Termin załatwienia
            </span>
            <span className={`${fsBase} font-bold block ${
              currentCase.status === 'zakończona' ? 'text-emerald-500' : isOverdue ? 'text-red-500' : 'text-orange-400'
            }`}>
              {currentCase.deadline_date}
            </span>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg ${fsSmall} font-bold border ${
              currentCase.status === 'zakończona'
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : isOverdue
                ? 'bg-red-500/10 text-red-500 border-red-500/20'
                : daysRemaining <= 7
                ? 'bg-orange-500/10 text-orange-500 border-orange-500/20'
                : isDarkMode
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
            }`}
          >
            {currentCase.status === 'zakończona'
              ? 'Rozstrzygnięta'
              : isOverdue
              ? `Opóźnienie: ${Math.abs(daysRemaining)} dni`
              : `Pozostało: ${daysRemaining} dni`}
          </div>
        </div>
      </div>

      {/* HORYZONTALNA OŚ CZASU (Horizontal Scrollable Track) */}
      <div
        className={`p-6 rounded-2xl border ${
          isDarkMode ? 'bg-[#0D0D0D]/40 border-white/10' : 'bg-slate-50/50 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
          <h4 className={`${fsSemiLarge} uppercase text-zinc-400`}>Oś czasu zdarzeń KPA</h4>
          <div className="flex items-center gap-2">
            {!isFullscreen ? (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-[#1A1A1A] text-zinc-300 hover:text-white border border-white/10' : 'bg-slate-200 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" /> Expand
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' : 'bg-indigo-50 hover:bg-indigo-150 text-indigo-700'
                }`}
              >
                <Minimize2 className="w-3.5 h-3.5" /> Minimize
              </button>
            )}
            <button
              onClick={() => setIsAddingEvent(!isAddingEvent)}
              className={`px-3 py-1.5 rounded-lg ${fsSmall} font-bold flex items-center gap-1.5 cursor-pointer ${
                isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-zinc-800 hover:bg-zinc-700 text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj zdarzenie
            </button>
          </div>
        </div>

        {/* S6: nowa oś czasu — poziomo na komputerze, pionowo (od dołu do góry) na telefonie */}
        <Timeline
          title="Przebieg sprawy"
          items={caseEvents.map((ev) => ({
            id: ev.id,
            date: ev.event_date,
            title: eventTypes.find((x) => x.value === ev.event_type)?.label || ev.event_type,
            subtitle: ev.legal_basis,
            dotClass: getEventMarkerColor(ev.event_type),
          }))}
          todayStr={testDateStr}
          isDarkMode={isDarkMode}
          deadline={{ date: currentCase.deadline_date, label: 'Termin KPA', overdue: isOverdue }}
          selectedId={activeEvent?.id}
          onSelect={(id) => setSelectedEventId(id)}
          emptyText="Brak zdarzeń w tej sprawie."
        />
      </div>

      {/* Formularz dodawania nowego zdarzenia */}
      {isAddingEvent && (
        <form
          onSubmit={handleCreateEvent}
          className={`${fsPadding} rounded-2xl border space-y-4 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h4 className={`${fsSemiLarge} uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
              Wydarzenie postępowania w sprawie: {currentCase.title}
            </h4>
            <button
              type="button"
              onClick={() => setIsAddingEvent(false)}
              className={`${fsSmall} text-zinc-400 hover:text-white cursor-pointer`}
            >
              Anuluj
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={`block font-semibold text-zinc-400 uppercase mb-1 ${isFullscreen ? 'text-xs md:text-sm' : 'text-[11px]'}`}>
                Typ zdarzenia KPA *
              </label>
              <select aria-label="Typ zdarzenia KPA"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as TimelineEventType)}
                className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white select-none outline-none ${fsSmall}`}
              >
                {eventTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block font-semibold text-zinc-400 uppercase mb-1 ${isFullscreen ? 'text-xs md:text-sm' : 'text-[11px]'}`}>
                Data zdarzenia *
              </label>
              <input aria-label="Data zdarzenia"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none ${fsSmall}`}
              />
            </div>

            <div>
              <label className={`block font-semibold text-zinc-400 uppercase mb-1 ${isFullscreen ? 'text-xs md:text-sm' : 'text-[11px]'}`}>
                Kanał doręczenia pisma
              </label>
              <select aria-label="Kanał doręczenia pisma"
                value={channel}
                onChange={(e) => setChannel(e.target.value as DeliveryChannel)}
                className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none ${fsSmall}`}
              >
                <option value="ePUAP">ePUAP</option>
                <option value="e-Doręczenia">e-Doręczenia</option>
                <option value="papier">Fizycznie (papier)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={`block font-semibold text-zinc-400 uppercase mb-1 ${isFullscreen ? 'text-xs md:text-sm' : 'text-[11px]'}`}>
              Odnośna nazwa załącznika (.pdf / .xml)
            </label>
            <input aria-label="Odnośna nazwa załącznika (.pdf / .xml)"
              type="text"
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              placeholder="np. Skutki_wezwania_KPA.pdf"
              className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none ${fsSmall}`}
            />
          </div>

          <div>
            <label className={`block font-semibold text-zinc-400 uppercase mb-1 ${isFullscreen ? 'text-xs md:text-sm' : 'text-[11px]'}`}>
              Szczegółowe notatki, wezwania, zawiadomienia
            </label>
            <textarea aria-label="Szczegółowe notatki, wezwania, zawiadomienia"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="np. Urząd wydał postanowienie o nałożeniu obowiązku uzupełnienia projektu o opinię rzeczoznawcy ds. zabezpieczeń ppoż."
              rows={3}
              className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none ${fsSmall}`}
            />
          </div>

          <div className={`flex items-center justify-between p-3 rounded-lg border font-medium ${fsSmall} ${
            isDarkMode ? 'border-amber-500/10 bg-amber-500/5 text-amber-500' : 'border-indigo-500/10 bg-indigo-500/5 text-indigo-400'
          }`}>
            <span className="flex items-center gap-1">
              <Info className="w-4 h-4 shrink-0" />
              Skutek prawny dla KPA:
            </span>
            <span>
              {eventType === 'wezwanie'
                ? 'Zawieszenie biegu terminu na czas uzupełnienia'
                : eventType === 'uzupelnienie'
                ? 'Wznowienie biegu terminu od dnia doręczenia'
                : 'Brak bezpośredniego wpływu na bieg terminu'}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddingEvent(false)}
              className={`px-3 py-1.5 bg-zinc-800 text-zinc-300 rounded font-semibold cursor-pointer ${fsSmall}`}
            >
              Anuluj
            </button>
            <button
              type="submit"
              className={`px-3 py-1.5 rounded font-bold cursor-pointer ${fsSmall} ${
                isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-650 hover:bg-indigo-700 text-white'
              }`}
            >
              Zapisz zdarzenie w KPA
            </button>
          </div>
        </form>
      )}

      {/* Szczegóły aktywnego zdarzenia */}
      {activeEvent ? (
        <div
          className={`${fsPadding} rounded-2xl border space-y-4 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2 flex-wrap gap-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${isFullscreen ? 'text-xs font-black' : 'text-[10px]'} ${getEventBadgeColor(activeEvent.event_type)}`}>
                {eventTypes.find((x) => x.value === activeEvent.event_type)?.label || activeEvent.event_type}
              </span>
              <span className={`${fsSmall} text-zinc-400 font-mono`}>Data wpisu: {activeEvent.event_date}</span>
              
              <button
                type="button"
                onClick={() => startEditing()}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer border shadow-sm ${
                  isDarkMode 
                    ? 'bg-amber-500 text-black border-amber-600 hover:bg-amber-600 font-black' 
                    : 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-750 font-bold'
                }`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                Edytuj zdarzenie
              </button>
            </div>
            <span className={`${fsSmall} font-bold font-mono ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
              Sygnatura: {currentCase.signature}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-8 space-y-3">
              <div>
                <span className={`${fsBoldTiny} text-zinc-400 block mb-1`}>Uzasadnienie i notatki</span>
                <p className={`${fsSmall} text-zinc-500 dark:text-zinc-300 leading-relaxed bg-zinc-950/30 p-3 rounded-lg border border-zinc-800/40`}>
                  {activeEvent.notes || 'Brak wprowadzonych notatek do tego zdarzenia.'}
                </p>
              </div>

              {/* Pobieranie załącznika */}
              {activeEvent.attachmentName && (
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between ${fsSmall} max-w-md ${
                    isDarkMode ? 'bg-zinc-950/50 border-zinc-800/80' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate max-w-[240px]">
                      {activeEvent.attachmentName}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      showNotice('Pobieranie pliku', 'Symulacja pobierania pliku procesowego KPA: ' + activeEvent.attachmentName);
                    }}
                    className={`text-indigo-500 hover:underline font-bold cursor-pointer ${fsSmall}`}
                  >
                    Pobierz
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-4 space-y-4">
              <div
                className={`p-4 rounded-xl border space-y-2.5 ${
                  isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                }`}
              >
                <h5 className={`${fsBoldTiny} ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
                  Podstawa prawna zdarzenia
                </h5>
                <div className="flex items-start gap-1.5">
                  <Scale className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                  <span className={`font-bold text-zinc-800 dark:text-zinc-300 ${fsSmall}`}>{activeEvent.legal_basis}</span>
                </div>
                <div className={`pt-2 border-t border-white/10 text-zinc-400 ${fsSmall}`}>
                  Sposób wpływu na bieg terminu załatwienia:{' '}
                  <span className={`font-semibold px-1.5 py-0.5 rounded ${isFullscreen ? 'text-xs font-black' : 'text-[10px]'} ${
                    isDarkMode ? 'bg-amber-500 text-black font-extrabold' : 'text-white bg-indigo-650 font-semibold'
                  }`}>
                    {activeEvent.legal_effect.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className={`${fsSmall} text-zinc-500 italic text-center py-4`}>Brak zdarzeń na osi czasu.</p>
      )}

      {/* Modal edycji zdarzenia */}
      {isEditing && (
        <div className="fixed inset-0 z-[99999] bg-[#030303]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-2xl border p-6 shadow-2xl space-y-4 ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between border-b border-zinc-800/45 pb-2">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Pencil className="w-5 h-5 text-amber-500" />
                Edytuj zdarzenie KPA
              </h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Typ zdarzenia KPA
                </label>
                <select aria-label="Typ zdarzenia KPA"
                  value={editType}
                  onChange={(e) => {
                    const val = e.target.value as TimelineEventType;
                    setEditType(val);
                    const config = eventTypes.find((x) => x.value === val);
                    if (config) {
                      setEditBasis(config.basis);
                      setEditEffect(config.effect);
                    }
                  }}
                  className={`w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white select-none outline-none text-sm`}
                >
                  {eventTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Data zdarzenia *
                </label>
                <input aria-label="Data zdarzenia"
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Kanał doręczenia
                </label>
                <select aria-label="Kanał doręczenia"
                  value={editChannel}
                  onChange={(e) => setEditChannel(e.target.value as DeliveryChannel)}
                  className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm"
                >
                  <option value="ePUAP">ePUAP</option>
                  <option value="e-Doręczenia">e-Doręczenia</option>
                  <option value="papier">Fizycznie (papier)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Opis / notatka wezwania
                </label>
                <textarea aria-label="Opis / notatka wezwania"
                  required
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={4}
                  className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm resize-none"
                  placeholder="Wprowadź szczegóły lub treść postanowienia..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                    Wpływ na termin KPA
                  </label>
                  <select aria-label="Wpływ na termin KPA"
                    value={editEffect}
                    onChange={(e) => setEditEffect(e.target.value as LegalEffect)}
                    className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm"
                  >
                    <option value="brak">Brak (ciągły bieg)</option>
                    <option value="zawieszenie">Zawieszenie terminu</option>
                    <option value="reset">Reset terminu</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                    Podstawa prawna
                  </label>
                  <input aria-label="Podstawa prawna"
                    type="text"
                    value={editBasis}
                    onChange={(e) => setEditBasis(e.target.value)}
                    className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Załącznik
                </label>
                <input aria-label="Załącznik"
                  type="text"
                  value={editAttachment}
                  onChange={(e) => setEditAttachment(e.target.value)}
                  className="w-full rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none text-sm"
                  placeholder="np. Pismo.pdf"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-zinc-800 text-zinc-300 rounded font-semibold text-sm cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded font-bold text-sm cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 text-black hover:bg-amber-600 font-extrabold' : 'bg-indigo-650 hover:bg-indigo-700 text-white'
                  }`}
                >
                  Zapisz zmiany
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal decyzji merytorycznej */}
      {showDecisionModal && (
        <div className="fixed inset-0 z-[99999] bg-[#030303]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between border-b border-zinc-800/40 pb-2">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Scale className={`w-5 h-5 ${isDarkMode ? 'text-amber-500' : 'text-indigo-600'}`} />
                Decyzja Merytoryczna Organu (Art. 104 KPA)
              </h3>
              <button
                type="button"
                onClick={() => setShowDecisionModal(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-zinc-500 dark:text-zinc-300 leading-relaxed">
                Wydano decyzję merytoryczną w sprawie. Zgodnie z KPA, od decyzji wydanej w pierwszej instancji służy stronie odwołanie. Wybierz odpowiednią ścieżkę postępowania:
              </p>

              <div className={`p-3 border rounded-lg text-xs space-y-1 ${
                isDarkMode ? 'bg-amber-500/5 border-amber-500/10' : 'bg-amber-50 border-amber-200'
              }`}>
                <span className={`font-bold flex items-center gap-1 ${isDarkMode ? 'text-amber-500' : 'text-amber-700'}`}>
                  <Info className="w-3.5 h-3.5" /> Informacja prawna:
                </span>
                <p className="text-zinc-600 dark:text-zinc-400">
                  Odwołanie wnosi się w terminie 14 dni od dnia doręczenia decyzji stronie (Art. 129 § 2 KPA). Wniesienie odwołania w terminie wstrzymuje wykonanie decyzji.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-zinc-800/40">
              <button
                type="button"
                onClick={() => {
                  updateCase({
                    ...currentCase,
                    status: 'zakończona',
                  });
                  const finalEvent: TimelineEvent = {
                    id: 'ev-' + Date.now() + '-end',
                    case_id: currentCase.id,
                    event_type: 'zakonczenie',
                    event_date: decisionDate,
                    source_channel: 'ePUAP',
                    legal_effect: 'brak',
                    legal_basis: 'Art. 16 KPA / Art. 127a KPA',
                    notes: 'Użytkownik wyraził zgodę na treść decyzji merytorycznej lub zrzekł się prawa do odwołania. Sprawa została ostatecznie zakończona.',
                  };
                  addEventToCase(finalEvent);
                  setShowDecisionModal(false);
                }}
                className={`flex-1 p-3 rounded-lg font-bold text-xs text-center border cursor-pointer transition-all ${
                  isDarkMode 
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20' 
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                🟢 Zgadzam się z decyzją
                <span className="block text-[10px] font-normal text-zinc-400 mt-1">Zakończ sprawę merytoryczną</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const appealDeadline = addDaysToDateStr(decisionDate, 14);
                  const appealDeadlineEvent: TimelineEvent = {
                    id: 'ev-' + Date.now() + '-appeal',
                    case_id: currentCase.id,
                    event_type: 'termin_odwolania',
                    event_date: appealDeadline,
                    source_channel: 'ePUAP',
                    legal_effect: 'brak',
                    legal_basis: 'Art. 129 § 2 KPA',
                    notes: 'Wyznaczono ostateczny 14-dniowy termin na wniesienie formalnego odwołania do SKO / organu II instancji.',
                  };
                  addEventToCase(appealDeadlineEvent);
                  setShowDecisionModal(false);
                }}
                className={`flex-1 p-3 rounded-lg font-bold text-xs text-center border cursor-pointer transition-all ${
                  isDarkMode 
                    ? 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20' 
                    : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                }`}
              >
                🔴 Chcę wnieść odwołanie
                <span className="block text-[10px] font-normal text-zinc-400 mt-1">Wyznacz termin odwołania (+14 dni)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#030303]/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto">
        <div
          className={`w-full max-w-7xl min-h-[80vh] rounded-3xl border p-6 md:p-10 shadow-2xl relative flex flex-col justify-between overflow-y-auto ${
            isDarkMode ? 'bg-[#0A0A0A] border-white/10 text-white' : 'bg-white border-slate-200'
          }`}
        >
          {/* Przycisk X zamknij */}
          <button
            onClick={() => setIsFullscreen(false)}
            className={`absolute top-5 right-5 p-2 rounded-full transition-all cursor-pointer z-50 ${
              isDarkMode ? 'bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
            title="Zamknij pełny ekran (Esc)"
          >
            <X className="w-5 h-5 md:w-6 h-6" />
          </button>

          {/* Nagłówek w trybie Fullscreen */}
          <div className="border-b border-white/10 pb-4 mb-6 pr-12">
            <h2 className="text-xl md:text-3xl font-black tracking-tight flex items-center gap-2 flex-wrap text-zinc-800 dark:text-zinc-50">
              <Clock className={`w-6 h-6 md:w-8 h-8 ${isDarkMode ? 'text-amber-500' : 'text-indigo-600'}`} />
              Sprawa KPA: <span className={isDarkMode ? 'text-amber-500' : 'text-indigo-650'}>{currentCase.title}</span>
            </h2>
            <p className="text-xs md:text-sm text-zinc-400 font-bold uppercase tracking-wider mt-1.5">
              Oś Czasu Postępowania Administracyjnego • Sygnatura: {currentCase.signature}
            </p>
          </div>

          <div className="flex-1">
            {timelineMainContent}
          </div>
        </div>
      </div>
    );
  }

  return timelineMainContent;
}
