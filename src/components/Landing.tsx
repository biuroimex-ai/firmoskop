/**
 * S17: publiczna strona startowa firmoskop.com — oferta, funkcje, cennik Start / Pro,
 * dane usługodawcy i dokumenty prawne (wymagane m.in. przez operatora płatności Stripe).
 */
import React from 'react';
import {
  Building2, FolderLock, ScanText, Umbrella, Stamp, PenTool, Scale, ShieldCheck,
  CalendarDays, Check, ArrowRight, Mail, Phone, MapPin,
} from 'lucide-react';
import { PLAN_INFO, TRIAL_DAYS, START_COMPANY_LIMIT, PRO_USER_LIMIT } from '../utils/plans';
import { PlanCompareTable } from './PlanGate';
import { LegalHost, LegalLinks } from './LegalDialog';

export const COMPANY = {
  name: 'IMEX BUSINESS spółka z ograniczoną odpowiedzialnością',
  address: 'ul. Szerocka 14, 44-266 Świerklany',
  nip: '9880293877',
  krs: '0000456956',
  regon: '022165528',
  court: 'Sąd Rejonowy w Gliwicach, X Wydział Gospodarczy KRS',
  capital: '5 000,00 zł',
  eDelivery: 'AE:PL-20642-59123-TRIAB-33',
  email: 'kontakt@firmoskop.com',
  phone: '+48 696 004 991',
};

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

/** Profile Firmoskop w mediach społecznościowych (stopka i nagłówek strony startowej). */
export const SOCIAL = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/firmoskop', path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z' },
  { name: 'X', href: 'https://x.com/firmoskop', path: 'M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z' },
];

export function SocialLinks({ className = '', size = 20 }: { className?: string; size?: number }) {
  return (
    <div className={'flex items-center gap-3 ' + className}>
      {SOCIAL.map((s) => (
        <a
          key={s.name}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer me"
          aria-label={'Firmoskop na ' + s.name}
          title={'Firmoskop na ' + s.name}
          className="inline-flex items-center justify-center rounded-lg p-2 border border-current/20 hover:text-amber-500 hover:border-amber-500 transition-colors"
        >
          <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.path} /></svg>
        </a>
      ))}
    </div>
  );
}


const FEATURES = [
  { icon: Building2, title: 'Spółki i rejestry', text: 'Dane z KRS i NIP w jednej karcie: zarząd, wspólnicy, adres, kapitał. Przypomnienia o zgłoszeniach zmian.' },
  { icon: FolderLock, title: 'Sprawy i terminy KPA', text: 'Sprawy urzędowe z automatycznym liczeniem terminów, ostrzeżenia o zwłoce urzędu i ponaglenia.' },
  { icon: ScanText, title: 'Dokumenty i skany', text: 'Skany i PDF z odczytem tekstu (OCR), porządkowanie według spółek i kody QR do segregatorów.' },
  { icon: Umbrella, title: 'Ubezpieczenia i przeglądy', text: 'Polisy, przeglądy techniczne i obowiązki cykliczne z przypomnieniem przed terminem.' },
  { icon: CalendarDays, title: 'Terminarz i szablony pism', text: 'Wszystkie terminy w jednym kalendarzu oraz gotowe wzory pism do urzędów.' },
  { icon: Stamp, title: 'E-notariusz', text: 'Wizyty u notariusza, akty i nagrania spotkań (import z Plaud) w jednym miejscu.', pro: true },
  { icon: PenTool, title: 'Podpis i e-Doręczenia', text: 'Przygotowanie PDF do podpisu (mObywatel, podpis kwalifikowany) i dowody doręczeń.', pro: true },
  { icon: Scale, title: 'Ład korporacyjny', text: 'Uchwały, zgromadzenia wspólników i pełnomocnictwa z pilnowaniem terminów KSH.', pro: true },
  { icon: ShieldCheck, title: 'Bezpieczeństwo', text: 'Logowanie z kluczem sprzętowym (YubiKey), tryb lokalny bez wysyłania danych i kopia danych.' },
];

const FAQ = [
  { q: 'Czy okres próbny wymaga karty?', a: 'Nie. Po założeniu konta przez ' + TRIAL_DAYS + ' dni korzystasz z pełnej wersji Pro bez podawania karty. Plan wybierasz dopiero wtedy, gdy chcesz kontynuować.' },
  { q: 'Jak mogę zapłacić?', a: 'Kartą płatniczą, Google Pay lub Apple Pay. Płatności obsługuje Stripe. Subskrypcję możesz w każdej chwili anulować — działa do końca opłaconego okresu.' },
  { q: 'Gdzie są przechowywane moje dane?', a: 'W trybie chmurowym w Google Firebase (region europe-west2). W trybie lokalnym dane zostają wyłącznie na Twoim urządzeniu. Szczegóły w Polityce prywatności.' },
  { q: 'Czy otrzymam fakturę?', a: 'Tak. Fakturę VAT wystawia IMEX BUSINESS sp. z o.o. — podaj NIP podczas płatności.' },
];

export default function Landing({ isDarkMode, onLogin, onRegister }: { isDarkMode: boolean; onLogin: () => void; onRegister: () => void }) {
  const d = isDarkMode;
  const page = d ? 'bg-[#0b0b0b] text-slate-200' : 'bg-[#f6f7f9] text-slate-800';
  const card = d ? 'bg-[#151515] border-white/10' : 'bg-white border-slate-200';
  const muted = d ? 'text-slate-400' : 'text-slate-600';
  const primaryBtn = 'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-black transition-colors';
  const ghostBtn = cx('inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold border transition-colors', d ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100');

  return (
    <div className={cx('min-h-screen', page)}>
      <LegalHost isDarkMode={isDarkMode} />

      {/* Nagłówek */}
      <header className={cx('sticky top-0 z-30 border-b backdrop-blur', d ? 'border-white/10 bg-[#0b0b0b]/80' : 'border-slate-200 bg-white/80')}>
        <div className="max-w-6xl mx-auto flex items-center gap-4 px-4 sm:px-6 py-3">
          <span className="text-xl font-bold tracking-tight">Firmo<span className="text-amber-500">skop</span></span>
          <nav className={cx('hidden md:flex gap-6 text-sm ml-6', muted)}>
            <a href="#funkcje" className="hover:underline">Funkcje</a>
            <a href="#cennik" className="hover:underline">Cennik</a>
            <a href="#pytania" className="hover:underline">Pytania</a>
            <a href="#kontakt" className="hover:underline">Kontakt</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SocialLinks className="hidden sm:flex gap-1 mr-1" size={16} />
            <button type="button" onClick={onLogin} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', d ? 'hover:bg-white/5' : 'hover:bg-slate-100')}>Zaloguj się</button>
            <button type="button" onClick={onRegister} className="rounded-lg px-4 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-black">Wypróbuj</button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-500 mb-4">Monitoring aktywów firmy</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl mx-auto">Spółki, sprawy urzędowe i terminy — w jednym miejscu</h1>
          <p className={cx('mt-5 text-base sm:text-lg max-w-2xl mx-auto', muted)}>
            Firmoskop pilnuje terminów KPA i KSH, porządkuje dokumenty, polisy i przeglądy oraz przypomina, zanim coś przepadnie.
            Dla właścicieli firm, zarządów i biur obsługujących kilka spółek.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={onRegister} className={primaryBtn}>Wypróbuj {TRIAL_DAYS} dni za darmo <ArrowRight className="w-4 h-4" /></button>
            <a href="#cennik" className={ghostBtn}>Zobacz cennik</a>
          </div>
          <p className={cx('mt-3 text-xs', muted)}>Bez karty płatniczej. Pełna wersja Pro przez cały okres próbny.</p>
        </section>

        {/* Funkcje */}
        <section id="funkcje" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl font-bold text-center mb-8">Co robi Firmoskop</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className={cx('rounded-2xl border p-5', card)}>
                <div className="flex items-center gap-3 mb-2">
                  <f.icon className="w-5 h-5 text-amber-500" />
                  <h3 className="font-semibold">{f.title}</h3>
                  {f.pro && <span className="ml-auto rounded px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-black">PRO</span>}
                </div>
                <p className={cx('text-sm', muted)}>{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Cennik */}
        <section id="cennik" className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl font-bold text-center">Cennik</h2>
          <p className={cx('text-center text-sm mt-2 mb-8', muted)}>Ceny netto + 23% VAT. Plan roczny: 12 miesięcy w cenie 10. Pierwszy miesiąc planu miesięcznego −50% (kod START50, dodawany automatycznie).</p>
          <div className="grid md:grid-cols-2 gap-5">
            {(['start', 'pro'] as const).map((p) => {
              const info = PLAN_INFO[p];
              const bullets = p === 'start'
                ? ['Spółki (do ' + START_COMPANY_LIMIT + '), dokumenty, ubezpieczenia i przeglądy', 'Sprawy i terminy KPA, terminarz, szablony pism', '1 użytkownik', 'Klucz sprzętowy i kopia danych']
                : ['Wszystko z planu Start, spółki bez limitu', 'E-notariusz, podpis PDF i e-Doręczenia', 'Ład korporacyjny: uchwały, zgromadzenia, pełnomocnictwa', 'Do ' + PRO_USER_LIMIT + ' użytkowników z rolami (zaproszenia wkrótce)'];
              return (
                <div key={p} className={cx('rounded-2xl border p-6 flex flex-col', card, p === 'pro' && 'border-amber-500/60 ring-1 ring-amber-500/30')}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xl font-bold">{info.name}</h3>
                    {p === 'pro' && <span className="text-xs font-semibold text-amber-500">Najczęściej wybierany</span>}
                  </div>
                  <p className={cx('text-sm mt-1', muted)}>{info.tagline}</p>
                  <div className="mt-5">
                    <span className="text-4xl font-bold">{info.monthlyNet} zł</span>
                    <span className={cx('text-sm', muted)}> netto / mies.</span>
                  </div>
                  <p className={cx('text-sm', muted)}>{(info.monthlyNet * 1.23).toFixed(2).replace('.', ',')} zł brutto · pierwszy miesiąc {(info.monthlyNet / 2).toFixed(2).replace('.', ',')} zł netto</p>
                  <p className={cx('text-sm', muted)}>lub {info.yearlyNet} zł netto / rok (2 miesiące gratis)</p>
                  <ul className="mt-5 space-y-2 text-sm flex-1">
                    {bullets.map((b) => <li key={b} className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />{b}</li>)}
                  </ul>
                  <button type="button" onClick={onRegister} className={cx('mt-6', p === 'pro' ? primaryBtn : ghostBtn)}>
                    Wypróbuj {TRIAL_DAYS} dni za darmo
                  </button>
                </div>
              );
            })}
          </div>
          <p className={cx('text-center text-sm mt-6', muted)}>Możesz też wypróbować aplikację bez konta w <b>trybie lokalnym (0 zł)</b>: 1 spółka, bez szablonów pism i modułów Pro, dane tylko na Twoim urządzeniu.</p>
          <div className={cx('mt-8 rounded-2xl border p-5', card)}>
            <h3 className="font-semibold mb-3">Porównanie planów</h3>
            <PlanCompareTable isDarkMode={isDarkMode} />
          </div>
        </section>

        {/* Pytania */}
        <section id="pytania" className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl font-bold text-center mb-8">Najczęstsze pytania</h2>
          <div className="space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className={cx('rounded-xl border p-4', card)}>
                <summary className="font-semibold cursor-pointer">{f.q}</summary>
                <p className={cx('text-sm mt-2', muted)}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-center">
          <h2 className="text-2xl font-bold">Zacznij porządkować firmę już dziś</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={onRegister} className={primaryBtn}>Załóż konto <ArrowRight className="w-4 h-4" /></button>
            <button type="button" onClick={onLogin} className={ghostBtn}>Mam już konto</button>
          </div>
        </section>
      </main>

      {/* Stopka z danymi usługodawcy */}
      <footer id="kontakt" className={cx('border-t mt-8', d ? 'border-white/10' : 'border-slate-200')}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="text-lg font-bold mb-2">Firmo<span className="text-amber-500">skop</span></div>
            <p className={muted}>Aplikacja do monitorowania spółek, spraw urzędowych, dokumentów i terminów.</p>
          </div>
          <div className={cx('space-y-1', muted)}>
            <div className="font-semibold text-current mb-1">Usługodawca</div>
            <div>{COMPANY.name}</div>
            <div className="flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" />{COMPANY.address}</div>
            <div>{COMPANY.court}</div>
            <div>KRS {COMPANY.krs} · NIP {COMPANY.nip} · REGON {COMPANY.regon}</div>
            <div>Kapitał zakładowy {COMPANY.capital}</div>
            <div>Adres do e-Doręczeń: {COMPANY.eDelivery}</div>
          </div>
          <div className={cx('space-y-1', muted)}>
            <div className="font-semibold text-current mb-1">Kontakt</div>
            <a href={'mailto:' + COMPANY.email} className="flex gap-2 hover:underline"><Mail className="w-4 h-4 mt-0.5" />{COMPANY.email}</a>
            <a href={'tel:' + COMPANY.phone.replace(/\s/g, '')} className="flex gap-2 hover:underline"><Phone className="w-4 h-4 mt-0.5" />{COMPANY.phone}</a>
            <LegalLinks className="pt-2" />
            <div className="pt-3">
              <div className="font-semibold text-current mb-2">Obserwuj nas</div>
              <SocialLinks />
            </div>
          </div>
        </div>
        <div className={cx('text-center text-xs pb-8', muted)}>© {new Date().getFullYear()} {COMPANY.name}. Płatności obsługuje Stripe.</div>
      </footer>
    </div>
  );
}
