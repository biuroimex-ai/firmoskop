/**
 * S16: wyraźny podział planów Start / Pro w interfejsie:
 * znaczek PRO, ekran blokady modułu, baner okresu próbnego oraz sekcja „Plan i płatności”.
 */
import React from 'react';
import type { User } from 'firebase/auth';
import { Lock, Crown, Check, X, Clock, CreditCard, ExternalLink } from 'lucide-react';
import {
  PlanId, PlanState, PLAN_INFO, FEATURE_ROWS, MODULE_NAMES, CheckoutKey, checkoutUrl,
  planLabel, daysLeft, CUSTOMER_PORTAL_URL, STRIPE_TEST_MODE, TRIAL_DAYS,
} from '../utils/plans';

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
const card = (dark: boolean) => cx('rounded-2xl border p-5 sm:p-6', dark ? 'bg-[#161616] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800');
const muted = (dark: boolean) => (dark ? 'text-slate-400' : 'text-slate-600');

export function ProBadge({ className = '', label = 'PRO' }: { className?: string; label?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider bg-amber-500 text-black', className)}>
      <Lock className="w-2.5 h-2.5" /> {label}
    </span>
  );
}

function BuyButton({ k, user, isLocal, primary, children }: { k: CheckoutKey; user: User | null; isLocal: boolean; primary?: boolean; children: React.ReactNode }) {
  return (
    <a
      href={checkoutUrl(k, user, isLocal)}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors',
        primary ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'border border-current/20 hover:bg-black/5 dark:hover:bg-white/5',
      )}
    >
      {children} <ExternalLink className="w-3.5 h-3.5 opacity-70" />
    </a>
  );
}

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check className="w-4 h-4 text-emerald-500 mx-auto" aria-label="tak" />;
  if (v === false) return <X className="w-4 h-4 text-slate-400 mx-auto" aria-label="nie" />;
  return <span className="text-xs font-medium">{v}</span>;
}

export function PlanCompareTable({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className={cx('text-left', muted(isDarkMode))}>
            <th className="py-2 pr-3 font-medium">Funkcja</th>
            <th className="py-2 px-3 font-semibold text-center">Start<div className="text-[11px] font-normal">{PLAN_INFO.start.monthlyNet} zł / mies.</div></th>
            <th className="py-2 px-3 font-semibold text-center text-amber-500">Pro<div className="text-[11px] font-normal">{PLAN_INFO.pro.monthlyNet} zł / mies.</div></th>
          </tr>
        </thead>
        <tbody>
          {FEATURE_ROWS.map((r) => (
            <tr key={r.label} className={cx('border-t', isDarkMode ? 'border-white/5' : 'border-slate-100')}>
              <td className="py-2 pr-3">{r.label}</td>
              <td className="py-2 px-3 text-center"><Cell v={r.start} /></td>
              <td className="py-2 px-3 text-center"><Cell v={r.pro} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PriceNote({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <p className={cx('text-xs', muted(isDarkMode))}>
      Ceny netto + 23% VAT. Plan roczny: 12 miesięcy w cenie 10. Pierwszy miesiąc planu miesięcznego −50% (kod START50, dodawany automatycznie).
      {STRIPE_TEST_MODE && ' Tryb testowy płatności: użyj karty 4242 4242 4242 4242, dowolnej przyszłej daty i CVC.'}
    </p>
  );
}

/** Baner informujący o okresie próbnym (widoczny we wszystkich modułach). */
export function TrialBanner({ planState, isDarkMode, onOpenPlans }: { planState: PlanState; isDarkMode: boolean; onOpenPlans: () => void }) {
  if (planState.plan !== 'trial' || planState.loading) return null;
  const d = daysLeft(planState.trialEndsAt);
  return (
    <div data-own-account className={cx('flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm', isDarkMode ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-900')}>
      <Clock className="w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-[12rem]">
        <b>Okres próbny: {d === 1 ? 'został 1 dzień' : 'zostało ' + d + ' dni'}.</b> Do końca okresu próbnego masz pełną wersję Pro.
      </span>
      <button type="button" onClick={onOpenPlans} className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black px-3 py-1.5 text-xs font-semibold">
        Wybierz plan
      </button>
    </div>
  );
}

/** Ekran zamiast modułu, którego nie obejmuje plan użytkownika. */
export function PlanLockScreen({ reason, moduleId, isDarkMode, user, isLocal, onOpenPlans }: {
  reason: 'pro' | 'expired' | 'account'; moduleId: string; isDarkMode: boolean; user: User | null; isLocal: boolean; onOpenPlans: () => void;
}) {
  const name = MODULE_NAMES[moduleId] || moduleId;
  const expired = reason === 'expired';
  const account = reason === 'account';
  return (
    <div data-own-account data-plan-lock={reason} className={card(isDarkMode)}>
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-amber-500/15 p-3 text-amber-500">{expired ? <Clock className="w-6 h-6" /> : <Crown className="w-6 h-6" />}</div>
        <div className="flex-1 space-y-3">
          <h2 className="text-lg font-bold">
            {expired ? 'Okres próbny zakończył się' : account ? 'Moduł „' + name + '” jest dostępny po założeniu konta' : 'Moduł „' + name + '” jest w planie Pro'}
          </h2>
          <p className={cx('text-sm', muted(isDarkMode))}>
            {expired
              ? 'Twoje dane są bezpieczne i nic nie zostało usunięte. Wybierz plan, aby dalej korzystać z modułu „' + name + '”. Kopię danych możesz pobrać w Ustawieniach.'
              : account
                ? 'Tryb lokalny jest bezpłatny i ograniczony: 1 spółka, bez szablonów pism i modułów Pro. Po założeniu konta przez 14 dni masz pełną wersję Pro za darmo, bez karty.'
                : 'Twój plan Start obejmuje codzienną pracę nad własnymi firmami. Plan Pro dodaje narzędzia kancelaryjne i pracę zespołową:'}
          </p>
          {!expired && !account && (
            <ul className="text-sm space-y-1">
              <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 mt-0.5" /> E-notariusz z importem nagrań Plaud</li>
              <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 mt-0.5" /> Podpis PDF i e-Doręczenia</li>
              <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 mt-0.5" /> Ład korporacyjny: uchwały, zgromadzenia, pełnomocnictwa</li>
              <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-500 mt-0.5" /> Spółki bez limitu i do 5 użytkowników z rolami (zaproszenia wkrótce)</li>
            </ul>
          )}
          {isLocal ? (
            <p className={cx('text-sm', muted(isDarkMode))}>Aby odblokować moduł, załóż konto: Wyloguj → Załóż konto. Dane z trybu lokalnego możesz przenieść kopią danych (Ustawienia).</p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {expired && <BuyButton k="start_monthly" user={user} isLocal={isLocal}>Start — {PLAN_INFO.start.monthlyNet} zł / mies.</BuyButton>}
              <BuyButton k="pro_monthly" user={user} isLocal={isLocal} primary>Przejdź na Pro — {PLAN_INFO.pro.monthlyNet} zł / mies.</BuyButton>
              <button type="button" onClick={onOpenPlans} className={cx('rounded-lg px-4 py-2.5 text-sm font-medium underline-offset-2 hover:underline', muted(isDarkMode))}>
                Porównaj plany
              </button>
            </div>
          )}
          <PriceNote isDarkMode={isDarkMode} />
        </div>
      </div>
    </div>
  );
}

/** Ustawienia → Plan i płatności. */
export function PlanSettings({ planState, user, isLocal, isDarkMode }: { planState: PlanState; user: User | null; isLocal: boolean; isDarkMode: boolean }) {
  const { plan, source } = planState;
  const paid = source === 'subscription';
  const status = (() => {
    if (isLocal) return 'Tryb lokalny jest bezpłatny i ograniczony: 1 spółka, bez szablonów pism i modułów Pro. Załóż konto, aby korzystać z planu Start lub Pro (14 dni za darmo).';
    if (plan === 'trial') return 'Zostało ' + daysLeft(planState.trialEndsAt) + ' z ' + TRIAL_DAYS + ' dni okresu próbnego (pełna wersja Pro).';
    if (plan === 'expired') return 'Okres próbny zakończył się. Wybierz plan, aby odblokować moduły.';
    if (paid && planState.paidUntil) return 'Opłacone do ' + new Date(planState.paidUntil).toLocaleDateString('pl-PL') + '.';
    return 'Plan aktywny.';
  })();
  return (
    <section id="plan-i-platnosci" data-own-account className={card(isDarkMode)}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-amber-500" /> Plan i płatności</h2>
        <span className={cx('rounded-full px-3 py-1 text-xs font-bold', plan === 'pro' || plan === 'trial' ? 'bg-amber-500 text-black' : plan === 'expired' ? 'bg-red-500/15 text-red-500' : isDarkMode ? 'bg-white/10' : 'bg-slate-100')}>
          {planLabel(plan)}
        </span>
      </div>
      <p className={cx('text-sm mb-5', muted(isDarkMode))}>{status}</p>

      <PlanCompareTable isDarkMode={isDarkMode} />

      {!isLocal && (
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          {(['start', 'pro'] as const).map((p) => (
            <div key={p} className={cx('rounded-xl border p-4 space-y-3', p === 'pro' ? 'border-amber-500/50' : isDarkMode ? 'border-white/10' : 'border-slate-200')}>
              <div>
                <div className="font-bold">{PLAN_INFO[p].name}{plan === p && <span className="ml-2 text-xs font-medium text-emerald-500">— Twój plan</span>}</div>
                <div className={cx('text-xs', muted(isDarkMode))}>{PLAN_INFO[p].tagline}</div>
              </div>
              <div className="flex flex-col gap-2">
                <BuyButton k={(p + '_monthly') as CheckoutKey} user={user} isLocal={isLocal} primary={p === 'pro'}>
                  {PLAN_INFO[p].monthlyNet} zł / mies. (1. miesiąc −50%)
                </BuyButton>
                <BuyButton k={(p + '_yearly') as CheckoutKey} user={user} isLocal={isLocal}>
                  {PLAN_INFO[p].yearlyNet} zł / rok (2 miesiące gratis)
                </BuyButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-2">
        <PriceNote isDarkMode={isDarkMode} />
        {!isLocal && (
          <p className={cx('text-xs', muted(isDarkMode))}>
            W okresie pilotażowym dostęp aktywujemy ręcznie w ciągu 24 godzin od płatności. Płacisz kartą, Google Pay lub Apple Pay.
          </p>
        )}
        {paid && CUSTOMER_PORTAL_URL && (
          <a href={CUSTOMER_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-amber-500 hover:underline">
            Zarządzaj subskrypcją (faktury, karta, anulowanie) <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </section>
  );
}

export type { PlanId };
