import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Hand } from 'lucide-react';

// K1b: interaktywny przewodnik „Jak zacząć” — prawdziwy ekran aplikacji, pulsująca kropka
// pokazuje, co stuknąć, a dymek wyjaśnia, co się stanie (wzór: pierwsze kroki JW Library).

type StepKind = 'intro' | 'nav' | 'show';

interface TourStep {
  kind: StepKind;
  /** Moduł (id z menu), którego dotyczy krok. */
  tab?: string;
  /** Napis na przycisku w menu bocznym (dla kroków „nav”). */
  navLabel?: string;
  /** Wzorzec napisu przycisku w treści modułu (dla kroków „show”). */
  match?: RegExp[];
  title: string;
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  { kind: 'intro', title: 'Witaj w Firmoskopie', text: 'Pokażę Ci na prawdziwym ekranie, gdzie co jest. Stuknij pulsującą kropkę albo przycisk „Dalej”. Przewodnik niczego nie zapisuje ani nie zmienia.' },
  { kind: 'nav', tab: 'companies', navLabel: 'Zarządzanie Spółkami', title: 'Twoje spółki', text: 'Stuknij „Zarządzanie Spółkami”. Tu prowadzisz dane spółek: zarząd, wspólników, kapitał i dokumenty.' },
  { kind: 'show', tab: 'companies', match: [/^Z KRS$/, /^Dodaj spółkę$/], title: 'Dodaj spółkę z KRS', text: 'Najszybciej: stuknij „Z KRS”, wpisz numer KRS lub NIP, a dane pobierzemy z rejestru. Możesz też dodać spółkę ręcznie.' },
  { kind: 'nav', tab: 'documents', navLabel: 'Dokumenty i skany', title: 'Dokumenty i skany', text: 'Stuknij „Dokumenty i skany”. Tu trzymasz skany i PDF-y spółki.' },
  { kind: 'show', tab: 'documents', match: [/^Wgraj skany$/], title: 'Wgraj dokument', text: 'Stuknij „Wgraj skany” i wybierz plik lub zdjęcie. Tekst odczytamy na tym urządzeniu (OCR) — plik nie trafia do internetu.' },
  { kind: 'nav', tab: 'compliance', navLabel: 'Ubezpieczenia i przeglądy', title: 'Polisy i przeglądy', text: 'Stuknij „Ubezpieczenia i przeglądy”. Tu pilnujesz terminów polis oraz przeglądów (gaśnice, instalacje, BHP).' },
  { kind: 'show', tab: 'compliance', match: [/^Dodaj zestaw podstawowy$/, /^Dodaj przegląd$/], title: 'Dodaj przeglądy', text: 'Stuknij „Dodaj zestaw podstawowy”, aby jednym ruchem dodać typowe przeglądy. Polisy dodasz w zakładce „Polisy”.' },
  { kind: 'nav', tab: 'cases', navLabel: 'Sprawy i terminy KPA', title: 'Sprawy urzędowe', text: 'Stuknij „Sprawy i terminy KPA”. Aplikacja liczy terminy załatwienia spraw w urzędach.' },
  { kind: 'show', tab: 'cases', match: [/^Nowa sprawa administracyjna$/, /^Nowa sprawa/], title: 'Nowa sprawa', text: 'Stuknij „Nowa sprawa administracyjna”, wpisz urząd i datę złożenia — termin i przypomnienie ustawią się same.' },
  { kind: 'nav', tab: 'settings', navLabel: 'Ustawienia', title: 'Ustawienia', text: 'Stuknij „Ustawienia”. Tu zabezpieczasz dane i konto.' },
  { kind: 'show', tab: 'settings', match: [/^Pobierz kopię danych$/], title: 'Kopia danych', text: 'Stuknij „Pobierz kopię danych” i zapisz plik w bezpiecznym miejscu. Rób to regularnie, zwłaszcza w trybie lokalnym.' },
  { kind: 'show', tab: 'settings', match: [/^Dodaj klucz$/], title: 'Klucz sprzętowy', text: 'Jeśli masz YubiKey, stuknij „Dodaj klucz”. Od tej chwili aplikacja poprosi o dotknięcie klucza przy otwarciu.' },
  { kind: 'nav', tab: 'dashboard', navLabel: 'Dashboard główny', title: 'Gotowe!', text: 'Stuknij „Dashboard główny”. Pulpit zbiera wszystkie terminy na osi czasu. Przewodnik uruchomisz ponownie z karty „Jak zacząć”.' },
];

/** Indeks pierwszego kroku dla danego modułu (do przycisków „Pokaż” na karcie). */
export function tourIndexFor(tab: string): number {
  const i = TOUR_STEPS.findIndex((s) => s.tab === tab && s.kind === 'nav');
  return i < 0 ? 0 : i;
}

const isVisible = (el: Element | null): el is HTMLElement => {
  if (!el) return false;
  const r = (el as HTMLElement).getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  return r.right > 0 && r.left < window.innerWidth;
};

function findNavItem(label: string): HTMLElement | null {
  const btn = Array.from(document.querySelectorAll('aside nav button')).find((b) => (b.textContent || '').trim() === label);
  return (btn as HTMLElement) || null;
}

function findHamburger(): HTMLElement | null {
  return (document.querySelector('button[aria-label="Otwórz menu"]') as HTMLElement) || null;
}

function findInMain(patterns: RegExp[]): HTMLElement | null {
  const nodes = Array.from(document.querySelectorAll('main button, main label')) as HTMLElement[];
  for (const re of patterns) {
    const hit = nodes.find((n) => re.test((n.textContent || '').trim()) && isVisible(n));
    if (hit) return hit;
  }
  return null;
}

interface Target {
  el: HTMLElement | null;
  /** true = celem jest przycisk menu (ekran telefonu, menu zamknięte). */
  viaMenu: boolean;
}

function resolveTarget(step: TourStep): Target {
  if (step.kind === 'intro') return { el: null, viaMenu: false };
  if (step.kind === 'nav' && step.navLabel) {
    const item = findNavItem(step.navLabel);
    if (isVisible(item)) return { el: item, viaMenu: false };
    const ham = findHamburger();
    if (item && isVisible(ham)) return { el: ham, viaMenu: true };
    return { el: null, viaMenu: false };
  }
  return { el: findInMain(step.match || []), viaMenu: false };
}

interface AppTourProps {
  isDarkMode: boolean;
  startAt: number;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onClose: () => void;
}

export default function AppTour({ isDarkMode, startAt, activeTab, setActiveTab, onClose }: AppTourProps) {
  const [index, setIndex] = useState(startAt);
  const [target, setTarget] = useState<Target>({ el: null, viaMenu: false });
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [missing, setMissing] = useState(false);
  const dirRef = useRef(1);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  const go = useCallback((delta: number) => {
    dirRef.current = delta;
    setIndex((i) => {
      const n = i + delta;
      if (n < 0) return 0;
      if (n >= TOUR_STEPS.length) {
        onClose();
        return i;
      }
      return n;
    });
  }, [onClose]);

  // Krok „show” wymaga otwartego modułu.
  useEffect(() => {
    if (step.kind === 'show' && step.tab && activeTab !== step.tab) setActiveTab(step.tab);
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Szukanie celu (z ponawianiem — ekran może się jeszcze dorysowywać).
  useEffect(() => {
    let tries = 0;
    let timer: number | undefined;
    setMissing(false);
    const attempt = () => {
      const t = resolveTarget(step);
      if (t.el || step.kind === 'intro') {
        setTarget(t);
        t.el?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
        return;
      }
      if (++tries < 12) {
        timer = window.setTimeout(attempt, 150);
      } else {
        setTarget({ el: null, viaMenu: false });
        setMissing(true);
      }
    };
    attempt();
    return () => window.clearTimeout(timer);
  }, [index, activeTab, step]);

  // Element niedostępny (np. rola bez dostępu) — pomiń krok w bieżącym kierunku.
  useEffect(() => {
    if (!missing) return;
    const t = window.setTimeout(() => go(dirRef.current || 1), 50);
    return () => window.clearTimeout(t);
  }, [missing, go]);

  // Śledzenie położenia celu (przewijanie, obrót ekranu, animacja menu).
  useLayoutEffect(() => {
    let raf = 0;
    const loop = () => {
      if (target.el && document.body.contains(target.el)) {
        const r = target.el.getBoundingClientRect();
        setRect((prev) => (prev && Math.abs(prev.x - r.x) < 0.5 && Math.abs(prev.y - r.y) < 0.5 && prev.width === r.width && prev.height === r.height ? prev : r));
      } else {
        setRect(null);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [target]);

  useEffect(() => {
    nextBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, go, onClose]);

  // Stuknięcie kropki: menu → otwórz menu; pozycja menu → przejdź do modułu; przycisk w module → tylko pokaż.
  const tapTarget = () => {
    if (target.viaMenu && target.el) {
      target.el.click();
      setTarget({ el: null, viaMenu: false });
      window.setTimeout(() => setTarget(resolveTarget(step)), 350);
      return;
    }
    if (step.kind === 'nav' && step.tab) {
      if (target.el) target.el.click();
      else setActiveTab(step.tab);
    }
    go(1);
  };

  const next = () => {
    if (step.kind === 'nav' && step.tab && activeTab !== step.tab) setActiveTab(step.tab);
    go(1);
  };

  // Położenie dymka: pod celem, a gdy brak miejsca — nad nim; na telefonie przy dolnej krawędzi.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const narrow = vw < 640;
  const pad = 8;
  const bubbleW = narrow ? vw - 24 : 340;
  let bubbleStyle: React.CSSProperties;
  if (!rect || step.kind === 'intro') {
    bubbleStyle = { left: (vw - bubbleW) / 2, top: Math.max(24, vh / 2 - 120), width: bubbleW };
  } else if (narrow) {
    const below = rect.bottom + 16 + 200 < vh;
    bubbleStyle = below ? { left: 12, top: rect.bottom + 18, width: bubbleW } : { left: 12, bottom: Math.max(12, vh - rect.top + 18), width: bubbleW };
  } else {
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - bubbleW / 2), vw - bubbleW - 12);
    const below = rect.bottom + 18 + 210 < vh;
    bubbleStyle = below ? { left, top: rect.bottom + 18, width: bubbleW } : { left, bottom: Math.max(12, vh - rect.top + 18), width: bubbleW };
    if (rect.width < 300 && rect.left < 320 && rect.right < vw - bubbleW - 40) {
      bubbleStyle = { left: rect.right + 20, top: Math.min(Math.max(12, rect.top + rect.height / 2 - 90), vh - 230), width: bubbleW };
    }
  }

  const title = target.viaMenu ? 'Otwórz menu' : step.title;
  const text = target.viaMenu ? 'Stuknij przycisk menu w lewym górnym rogu, aby zobaczyć wszystkie moduły.' : step.text;
  const card = isDarkMode ? 'bg-[#1a1a1a] border-white/15 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/10' : 'border-slate-300 text-slate-700 hover:bg-slate-100';

  return (
    <div data-own-account className="fixed inset-0 z-[70]" aria-live="polite">
      {/* Przyciemnienie z „wycięciem” wokół celu */}
      {rect && step.kind !== 'intro' ? (
        <>
          <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />
          <div
            className="fixed rounded-xl pointer-events-none transition-all duration-200"
            style={{
              left: rect.left - pad,
              top: rect.top - pad,
              width: rect.width + pad * 2,
              height: rect.height + pad * 2,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
              outline: '2px solid rgba(251,191,36,0.9)',
            }}
          />
          {/* Pulsująca kropka — stuknij tutaj */}
          <button
            type="button"
            onClick={tapTarget}
            aria-label={'Stuknij: ' + title}
            className="fixed cursor-pointer"
            style={{ left: rect.left + rect.width / 2 - 22, top: rect.top + rect.height / 2 - 22, width: 44, height: 44 }}
          >
            <span className="absolute inset-0 rounded-full bg-amber-400/60 animate-ping" />
            <span className="absolute inset-[10px] rounded-full bg-amber-400 border-2 border-white shadow-lg flex items-center justify-center">
              <Hand className="w-3.5 h-3.5 text-black" aria-hidden="true" />
            </span>
          </button>
        </>
      ) : (
        <div className="fixed inset-0 bg-black/60" onClick={(e) => e.stopPropagation()} />
      )}

      {/* Dymek z opisem */}
      <div role="dialog" aria-modal="true" aria-labelledby="eisma-tour-title" className={'fixed rounded-2xl border shadow-2xl p-4 ' + card} style={bubbleStyle}>
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className={'text-[11px] font-mono ' + muted}>Krok {index + 1} z {TOUR_STEPS.length}</span>
          <button type="button" onClick={onClose} aria-label="Zakończ przewodnik" className="p-1 -m-1 rounded cursor-pointer hover:bg-black/10"><X className="w-4 h-4" /></button>
        </div>
        <h2 id="eisma-tour-title" className="text-base font-bold mb-1">{title}</h2>
        <p className={'text-sm leading-relaxed mb-3 ' + muted}>{text}</p>
        <div className="flex items-center gap-1 mb-3" aria-hidden="true">
          {TOUR_STEPS.map((_, i) => (
            <span key={i} className={'h-1.5 rounded-full transition-all ' + (i === index ? 'w-5 bg-amber-500' : i < index ? 'w-1.5 bg-amber-500/50' : 'w-1.5 ' + (isDarkMode ? 'bg-white/20' : 'bg-slate-300'))} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} className={'px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer disabled:opacity-40 ' + secondary}>
            <ChevronLeft className="w-4 h-4" /> Wstecz
          </button>
          <button ref={nextBtnRef} type="button" onClick={last ? onClose : next} className={'px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ' + primary}>
            {last ? 'Zakończ' : 'Dalej'} {!last && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
