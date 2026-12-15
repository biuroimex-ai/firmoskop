/**
 * S5: Role i uprawnienia Firmoskop (symulacja w interfejsie).
 * Uwaga: to ograniczenia widoku i przycisków. Prawdziwa ochrona danych wymaga
 * reguł po stronie serwera (planowane w Sprincie 13).
 */
import type React from 'react';
import { UserRole } from '../types';

export type ModuleKey = 'dashboard' | 'companies' | 'documents' | 'compliance' | 'notary' | 'cases' | 'signing' | 'corpgov' | 'calendar' | 'templates' | 'settings';
export type AccessLevel = 'pelny' | 'edycja' | 'podglad' | 'brak';

export const MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'companies', label: 'Spółki' },
  { key: 'documents', label: 'Dokumenty' },
  { key: 'compliance', label: 'Ubezpieczenia i przeglądy' },
  { key: 'notary', label: 'E-notariusz' },
  { key: 'cases', label: 'Sprawy KPA' },
  { key: 'signing', label: 'Podpis i e-Doręczenia' },
  { key: 'corpgov', label: 'Ład korporacyjny' },
  { key: 'calendar', label: 'Kalendarz' },
  { key: 'templates', label: 'Szablony pism' },
  { key: 'settings', label: 'Ustawienia' },
];

export const ROLES: { value: UserRole; label: string; desc: string }[] = [
  { value: 'zarząd', label: 'Właściciel / Zarząd', desc: 'Decyzje, uchwały i pełny wgląd w spółki' },
  { value: 'pracownik', label: 'Pracownik administracji', desc: 'Prowadzi sprawy KPA i kalendarz' },
  { value: 'agent', label: 'Agent ubezpieczeniowy', desc: 'Opiekun wielu firm: podgląd spółek i terminów' },
  { value: 'kancelaria zewnętrzna', label: 'Doradca prawny', desc: 'Sprawy KPA, uchwały i pisma klienta' },
  { value: 'ksiegowa', label: 'Księgowa', desc: 'Podgląd spółek, uchwał i terminów' },
  { value: 'podglad', label: 'Tylko podgląd', desc: 'Przegląda wybrane moduły, niczego nie zmienia' },
  { value: 'admin', label: 'Administrator systemu', desc: 'Pełne uprawnienia techniczne' },
];

export const PERMISSIONS: Record<UserRole, Record<ModuleKey, AccessLevel>> = {
  'zarząd': { dashboard: 'pelny', companies: 'pelny', documents: 'pelny', compliance: 'pelny', notary: 'pelny', cases: 'edycja', signing: 'edycja', corpgov: 'pelny', calendar: 'edycja', templates: 'edycja', settings: 'edycja' },
  pracownik: { dashboard: 'pelny', companies: 'podglad', documents: 'edycja', compliance: 'edycja', notary: 'edycja', cases: 'edycja', signing: 'edycja', corpgov: 'brak', calendar: 'edycja', templates: 'edycja', settings: 'edycja' },
  agent: { dashboard: 'pelny', companies: 'podglad', documents: 'podglad', compliance: 'edycja', notary: 'brak', cases: 'brak', signing: 'brak', corpgov: 'brak', calendar: 'podglad', templates: 'brak', settings: 'edycja' },
  'kancelaria zewnętrzna': { dashboard: 'pelny', companies: 'podglad', documents: 'edycja', compliance: 'podglad', notary: 'pelny', cases: 'edycja', signing: 'edycja', corpgov: 'edycja', calendar: 'edycja', templates: 'edycja', settings: 'edycja' },
  ksiegowa: { dashboard: 'pelny', companies: 'podglad', documents: 'edycja', compliance: 'podglad', notary: 'podglad', cases: 'brak', signing: 'brak', corpgov: 'podglad', calendar: 'podglad', templates: 'brak', settings: 'edycja' },
  podglad: { dashboard: 'podglad', companies: 'podglad', documents: 'podglad', compliance: 'podglad', notary: 'podglad', cases: 'podglad', signing: 'podglad', corpgov: 'podglad', calendar: 'podglad', templates: 'brak', settings: 'podglad' },
  admin: { dashboard: 'pelny', companies: 'pelny', documents: 'pelny', compliance: 'pelny', notary: 'pelny', cases: 'pelny', signing: 'pelny', corpgov: 'pelny', calendar: 'pelny', templates: 'pelny', settings: 'pelny' },
};

export const ACCESS_LABEL: Record<AccessLevel, string> = {
  pelny: 'Pełny',
  edycja: 'Edycja',
  podglad: 'Podgląd',
  brak: 'Brak',
};

export const getAccess = (role: UserRole, module: string): AccessLevel =>
  PERMISSIONS[role]?.[module as ModuleKey] ?? 'pelny';

export const canView = (role: UserRole, module: string): boolean => getAccess(role, module) !== 'brak';

export const isReadOnly = (role: UserRole, module: string): boolean => getAccess(role, module) === 'podglad';

export const getRoleLabel = (role: UserRole): string => ROLES.find((r) => r.value === role)?.label ?? role;

// Przyciski zapisujące zmiany: rozpoznawane po treści lub ikonie i blokowane w trybie podglądu
const WRITE_TEXT = /dodaj|usuń|zapisz|edytuj|oznacz|wgraj|utwórz|zatwierdź|archiwizuj|przywróć|wyślij|nowa |nowy |zmień|zastosuj|aktualizuj/i;
const WRITE_ICON = '.lucide-trash, .lucide-trash-2, .lucide-pencil, .lucide-pen, .lucide-edit, .lucide-plus, .lucide-save, .lucide-upload, .lucide-file-plus';

export const ROLE_BLOCKED_EVENT = 'eisma-role-blocked';

export function guardReadOnlyClick(e: React.MouseEvent, role: UserRole, module: string): void {
  if (!isReadOnly(role, module)) return;
  const target = e.target as HTMLElement;
  const el = target.closest('button, [role="button"], input[type="submit"], input[type="file"]') as HTMLElement | null;
  if (!el) return;
  // S13: własne zabezpieczenia konta (np. klucz sprzętowy) są dostępne w każdej roli
  if (el.closest('[data-own-account]')) return;
  const text = (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '');
  const isWrite = WRITE_TEXT.test(text) || !!el.querySelector(WRITE_ICON) || el.matches('input[type="submit"], input[type="file"]');
  if (!isWrite) return;
  e.preventDefault();
  e.stopPropagation();
  window.dispatchEvent(new CustomEvent(ROLE_BLOCKED_EVENT));
}
