/**
 * S16: plany Firmoskop (Start / Pro) — jedno źródło prawdy o tym,
 * co zawiera każdy plan, ile kosztuje i dokąd prowadzą przyciski zakupu.
 */
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';

export type PlanId = 'local' | 'trial' | 'start' | 'pro' | 'expired';
export type PaidPlan = 'start' | 'pro';

export const TRIAL_DAYS = 14;
/** Moduły dostępne wyłącznie w planie Pro (i w okresie próbnym). */
export const PRO_MODULES = ['notary', 'signing', 'corpgov'];
/** Moduły zawsze dostępne — także po wygaśnięciu okresu próbnego. */
export const ALWAYS_OPEN = ['dashboard', 'settings'];
export const START_COMPANY_LIMIT = 2;
/** Audyt 16.12 (decyzja: ograniczony tryb lokalny): bez konta — 1 spółka, bez szablonów pism i modułów Pro. */
export const LOCAL_COMPANY_LIMIT = 1;
export const LOCAL_LOCKED = ['templates'];
export const START_USER_LIMIT = 1;
export const PRO_USER_LIMIT = 5;

export const MODULE_NAMES: Record<string, string> = {
  dashboard: 'Dashboard główny',
  companies: 'Zarządzanie spółkami',
  documents: 'Dokumenty i skany',
  compliance: 'Ubezpieczenia i przeglądy',
  notary: 'E-notariusz',
  cases: 'Sprawy i terminy KPA',
  signing: 'Podpis i e-Doręczenia',
  corpgov: 'Ład korporacyjny',
  calendar: 'Terminarz / kalendarz',
  templates: 'Szablony pism',
  settings: 'Ustawienia',
};

export const PLAN_INFO: Record<PaidPlan, { name: string; monthlyNet: number; yearlyNet: number; tagline: string }> = {
  start: { name: 'Start', monthlyNet: 89, yearlyNet: 890, tagline: 'Codzienna praca jednej osoby nad własnymi firmami' },
  pro: { name: 'Pro', monthlyNet: 139, yearlyNet: 1390, tagline: 'Narzędzia kancelaryjne i praca zespołowa' },
};

/** Tabela porównawcza planów (Ustawienia → Plan i płatności, ekran blokady). */
export const FEATURE_ROWS: { label: string; start: string | boolean; pro: string | boolean }[] = [
  { label: 'Dashboard, dokumenty i skany, ubezpieczenia i przeglądy', start: true, pro: true },
  { label: 'Sprawy i terminy KPA, terminarz, szablony pism', start: true, pro: true },
  { label: 'Zarządzanie spółkami', start: 'do 2 spółek', pro: 'bez limitu' },
  { label: 'E-notariusz (z importem nagrań Plaud)', start: false, pro: true },
  { label: 'Podpis PDF i e-Doręczenia', start: false, pro: true },
  { label: 'Ład korporacyjny (uchwały, zgromadzenia, pełnomocnictwa)', start: false, pro: true },
  { label: 'Użytkownicy i role', start: '1 osoba', pro: 'do 5 osób (zaproszenia wkrótce)' },
  { label: 'Klucz sprzętowy (YubiKey) i kody zapasowe', start: true, pro: true },
  { label: 'Tryb lokalny i chmurowy, kopia danych', start: true, pro: true },
];

/**
 * Linki płatności Stripe — KONTO NA ŻYWO (prawdziwe płatności).
 * Do testów użyj linków z piaskownicy (test_…) i ustaw STRIPE_TEST_MODE = true.
 */
export const STRIPE_TEST_MODE = false;
export const CHECKOUT_LINKS = {
  start_monthly: 'https://buy.stripe.com/eVq5kv2Rg8A39eG0nD3ks00',
  pro_monthly: 'https://buy.stripe.com/dRm3cnfE27vZcqSc6l3ks02',
  start_yearly: 'https://buy.stripe.com/aFacMX77wg2vgH8fix3ks01',
  pro_yearly: 'https://buy.stripe.com/14A8wHcrQ4jNduW2vL3ks03',
};
export type CheckoutKey = keyof typeof CHECKOUT_LINKS;
/** Kod −50% na pierwszy płatny miesiąc (tylko plany miesięczne). */
export const FIRST_MONTH_PROMO = 'START50';
/** Portal klienta Stripe (faktury, zmiana karty, anulowanie). Pusty = przycisk ukryty. */
export const CUSTOMER_PORTAL_URL = 'https://billing.stripe.com/p/login/eVq5kv2Rg8A39eG0nD3ks00';

export interface PlanState {
  plan: PlanId;
  source: 'local' | 'trial' | 'subscription' | 'none';
  trialEndsAt?: number;
  paidUntil?: number;
  loading: boolean;
}

function toMillis(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const t = Date.parse(v); return isNaN(t) ? undefined : t; }
  const ts = v as { toMillis?: () => number };
  return typeof ts.toMillis === 'function' ? ts.toMillis() : undefined;
}

/** Podgląd planów do testów: tylko w wersji deweloperskiej (localStorage eisma_plan_override). */
function devOverride(): PlanId | null {
  try {
    if (!(import.meta as any).env?.DEV) return null;
    const v = localStorage.getItem('eisma_plan_override');
    return v === 'local' || v === 'trial' || v === 'start' || v === 'pro' || v === 'expired' ? v : null;
  } catch { return null; }
}

export function resolvePlan(
  user: User | null,
  isLocal: boolean,
  sub: { plan?: string; paidUntil?: unknown } | null,
  loading: boolean,
  now: number = Date.now(),
): PlanState {
  const forced = devOverride();
  if (forced) return { plan: forced, source: 'none', loading: false, trialEndsAt: now + TRIAL_DAYS * 864e5 };
  // Tryb lokalny (bez konta): bezpłatny, ograniczony zakres (audyt 16.12).
  if (isLocal) return { plan: 'local', source: 'local', loading: false };
  const paidUntil = toMillis(sub?.paidUntil);
  if (sub && (sub.plan === 'start' || sub.plan === 'pro') && (!paidUntil || paidUntil > now)) {
    return { plan: sub.plan, source: 'subscription', paidUntil, loading };
  }
  const created = user?.metadata?.creationTime ? Date.parse(user.metadata.creationTime) : now;
  const trialEndsAt = (isNaN(created) ? now : created) + TRIAL_DAYS * 864e5;
  if (now < trialEndsAt) return { plan: 'trial', source: 'trial', trialEndsAt, loading };
  // Dopóki plan się wczytuje, nie blokujemy aplikacji.
  return { plan: loading ? 'trial' : 'expired', source: 'none', trialEndsAt, loading };
}

/** Plan zalogowanego użytkownika — dokument subscriptions/{uid} (zapis: administrator / Stripe). */
export function usePlan(user: User | null, isLocal: boolean): PlanState {
  const [sub, setSub] = useState<{ plan?: string; paidUntil?: unknown } | null>(null);
  const [loading, setLoading] = useState(true);
  const uid = user?.uid;
  useEffect(() => {
    setSub(null);
    if (!uid || isLocal) { setLoading(false); return; }
    setLoading(true);
    const unsub = onSnapshot(
      doc(db, 'subscriptions', uid),
      (snap) => { setSub(snap.exists() ? (snap.data() as { plan?: string; paidUntil?: unknown }) : null); setLoading(false); },
      () => { setSub(null); setLoading(false); },
    );
    return () => unsub();
  }, [uid, isLocal]);
  return resolvePlan(user, isLocal, sub, loading);
}

export const isPaidOrTrialPro = (p: PlanId) => p === 'pro' || p === 'trial';

/** Czy moduł jest dostępny w danym planie. */
export function hasModule(plan: PlanId, moduleId: string): boolean {
  if (ALWAYS_OPEN.includes(moduleId)) return true;
  if (plan === 'expired') return false;
  if (plan === 'local' && (LOCAL_LOCKED.includes(moduleId) || PRO_MODULES.includes(moduleId))) return false;
  if (PRO_MODULES.includes(moduleId)) return isPaidOrTrialPro(plan);
  return true;
}

/** Powód blokady modułu: 'pro' (wymaga Pro), 'expired' (koniec okresu próbnego) lub null. */
export function lockReason(plan: PlanId, moduleId: string): 'pro' | 'expired' | 'account' | null {
  if (hasModule(plan, moduleId)) return null;
  if (plan === 'local') return 'account';
  return plan === 'expired' ? 'expired' : 'pro';
}

export const canUseRoles = (plan: PlanId) => isPaidOrTrialPro(plan) || plan === 'local'; // w trybie demo symulator ról działa
export const companyLimit = (plan: PlanId) => (plan === 'start' ? START_COMPANY_LIMIT : plan === 'local' ? LOCAL_COMPANY_LIMIT : Infinity);

export function planLabel(plan: PlanId): string {
  switch (plan) {
    case 'local': return 'Tryb lokalny (bezpłatny, ograniczony)';
    case 'trial': return 'Okres próbny (pełna wersja Pro)';
    case 'start': return 'Start';
    case 'pro': return 'Pro';
    default: return 'Okres próbny zakończony';
  }
}

export function daysLeft(until?: number, now: number = Date.now()): number {
  return until ? Math.max(0, Math.ceil((until - now) / 864e5)) : 0;
}

/** Adres strony płatności z danymi klienta (uid do ręcznej aktywacji, e-mail, kod −50% dla planów miesięcznych). */
export function checkoutUrl(key: CheckoutKey, user: User | null, isLocal: boolean): string {
  const p = new URLSearchParams();
  if (user && !isLocal && /^[A-Za-z0-9_-]+$/.test(user.uid)) p.set('client_reference_id', user.uid);
  if (user?.email) p.set('prefilled_email', user.email);
  if (key.endsWith('_monthly')) p.set('prefilled_promo_code', FIRST_MONTH_PROMO);
  const q = p.toString();
  return CHECKOUT_LINKS[key] + (q ? '?' + q : '');
}
