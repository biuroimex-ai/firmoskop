import React from 'react';
import { Rocket, Building2, ScanText, Umbrella, FolderLock, ShieldCheck, CheckCircle2, Circle, X, Sparkles, HardDrive, Cloud, Hand, PlayCircle } from 'lucide-react';
import { tourIndexFor } from './AppTour';
import { requestSampleData } from '../utils/onboarding';
import { LegalLinks } from './LegalDialog';

interface GettingStartedProps {
  isDarkMode: boolean;
  uid: string;
  isLocal: boolean;
  companiesCount: number;
  casesCount: number;
  setActiveTab: (tab: string) => void;
  onClose: () => void;
  /** K1b: start interaktywnego przewodnika od podanego kroku. */
  onStartTour: (stepIndex: number) => void;
}

/** K1: ekran „Jak zacząć” — krótkie wprowadzenie dla nowego klienta. */
export default function GettingStarted({ isDarkMode, uid, isLocal, companiesCount, casesCount, onClose, onStartTour }: GettingStartedProps) {
  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const accent = isDarkMode ? 'text-amber-500' : 'text-indigo-600';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 ';

  const steps = [
    { id: 'companies', icon: Building2, title: 'Dodaj swoją spółkę', text: 'Wpisz numer KRS lub NIP — dane pobierzemy z rejestru. Uzupełnij zarząd i wspólników.', done: companiesCount > 0 },
    { id: 'documents', icon: ScanText, title: 'Wgraj dokumenty', text: 'Skany i PDF-y — tekst odczytamy na tym urządzeniu (OCR), a plik możesz oznaczyć kodem QR.' },
    { id: 'compliance', icon: Umbrella, title: 'Polisy i przeglądy', text: 'Dodaj ubezpieczenia i obowiązkowe przeglądy, a aplikacja przypomni o terminach.' },
    { id: 'cases', icon: FolderLock, title: 'Sprawy urzędowe', text: 'Wpisz sprawę KPA — policzymy terminy załatwienia i podpowiemy ponaglenie.', done: casesCount > 0 },
    { id: 'settings', icon: ShieldCheck, title: 'Zabezpiecz dane', text: isLocal ? 'Pobierz kopię danych i zainstaluj aplikację. Możesz dodać klucz sprzętowy (YubiKey).' : 'Dodaj klucz sprzętowy (YubiKey) i zainstaluj aplikację na komputerze lub telefonie.' },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const loadSample = () => {
    requestSampleData(uid);
    window.location.reload();
  };

  return (
    <section className={'p-5 rounded-2xl border shadow-sm mb-6 ' + card} aria-labelledby="eisma-guide-title">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Rocket className={'w-5 h-5 ' + accent} />
          <h2 id="eisma-guide-title" className="text-lg font-bold">Jak zacząć</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Zamknij przewodnik Jak zacząć" className="p-1 rounded cursor-pointer hover:bg-black/10"><X className="w-5 h-5" /></button>
      </div>
      <p className={'text-sm mb-3 ' + muted}>
        Firmoskop porządkuje aktywa Twojej firmy: spółki, dokumenty, polisy, przeglądy i sprawy urzędowe w jednym miejscu, z przypomnieniami o terminach.
      </p>
      <div className={'flex items-start gap-2 text-xs mb-4 p-3 rounded-lg border ' + inner}>
        {isLocal ? <HardDrive className="w-4 h-4 text-emerald-500 shrink-0" /> : <Cloud className="w-4 h-4 text-sky-500 shrink-0" />}
        <span>
          {isLocal
            ? 'Pracujesz w trybie lokalnym: dane zostają tylko na tym urządzeniu. Rób kopie w Ustawieniach.'
            : 'Pracujesz w trybie chmurowym: dane są zapisane na Twoim koncie (Google Firebase) i dostępne po zalogowaniu na innym urządzeniu.'}{' '}
          <LegalLinks className={muted} />
        </span>
      </div>

      <button type="button" onClick={() => onStartTour(0)} className={btn + 'w-full mb-4 py-3 text-sm ' + primary}>
        <PlayCircle className="w-5 h-5" /> Pokaż mi krok po kroku
      </button>

      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.id} className={'flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border ' + inner}>
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {s.done ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" aria-label="Zrobione" /> : <Circle className={'w-5 h-5 shrink-0 ' + muted} aria-hidden="true" />}
              <s.icon className={'w-5 h-5 shrink-0 ' + accent} aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">{i + 1}. {s.title}</div>
                <div className={'text-xs ' + muted}>{s.text}</div>
              </div>
            </div>
            <button type="button" onClick={() => onStartTour(tourIndexFor(s.id))} className={btn + 'border ' + secondary} title="Pokaż na ekranie, co kliknąć">
              <Hand className="w-4 h-4" /> Pokaż
            </button>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-2 mt-4">
        <span className={'text-xs mr-auto ' + muted}>Ukończono {doneCount} z {steps.length}. Kartę otworzysz ponownie w Ustawieniach.</span>
        {isLocal && companiesCount === 0 && (
          <button type="button" onClick={loadSample} className={btn + 'border ' + secondary} title="Wczytuje przykładowe spółki i sprawy do tego urządzenia">
            <Sparkles className="w-4 h-4" /> Wczytaj dane przykładowe
          </button>
        )}
        <button type="button" onClick={onClose} className={btn + primary}>Gotowe, zamknij</button>
      </div>
    </section>
  );
}
