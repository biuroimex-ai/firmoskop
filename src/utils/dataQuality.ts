/**
 * S7: Jakość danych i gotowość do decyzji.
 * Każde pole ma jeden z czterech statusów:
 *  - pelne     — dane kompletne i poprawne,
 *  - niepelne  — dane częściowe (decyzja możliwa z zastrzeżeniem),
 *  - bledne    — dane sprzeczne lub niezgodne z formatem/sumą kontrolną (decyzja zablokowana),
 *  - brak      — brak kluczowej informacji (decyzja wstrzymana).
 * Oceny są liczone na bieżąco z danych — nic nie jest zapisywane w bazie.
 */
import { Company, Case } from '../types';

export type DataStatus = 'pelne' | 'niepelne' | 'bledne' | 'brak';

export interface FieldCheck {
  key: string;
  label: string;
  status: DataStatus;
  message: string;
}

export interface Decision {
  level: 'ok' | 'warn' | 'hold' | 'block';
  title: string;
  text: string;
}

export interface Assessment {
  status: DataStatus;
  counts: Record<DataStatus, number>;
  fields: FieldCheck[];
  decision: Decision;
  actions: string[];
}

export const STATUS_LABEL: Record<DataStatus, string> = {
  pelne: 'Pełne',
  niepelne: 'Niepełne',
  bledne: 'Błędne',
  brak: 'Brak',
};

// Kolejność ważności: błędne dane są groźniejsze niż ich brak (mogą prowadzić do złej decyzji)
const SEVERITY: Record<DataStatus, number> = { pelne: 0, niepelne: 1, brak: 2, bledne: 3 };

const ok = (key: string, label: string, message = 'Kompletne i poprawne'): FieldCheck => ({ key, label, status: 'pelne', message });
const isBlank = (v: unknown): boolean => v === undefined || v === null || String(v).trim() === '';
const digits = (v: string): string => (v || '').replace(/[\s-]/g, '');

const isValidDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}/.test(s || '') && !Number.isNaN(Date.parse(s.slice(0, 10)));
const toTime = (s: string): number => Date.parse(s.slice(0, 10));

// Sumy kontrolne identyfikatorów (algorytmy publikowane przez GUS i MF)
export const isValidNip = (v: string): boolean => {
  const d = digits(v);
  if (!/^\d{10}$/.test(d)) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = w.reduce((acc, wi, i) => acc + wi * Number(d[i]), 0);
  return sum % 11 === Number(d[9]);
};

export const isValidRegon = (v: string): boolean => {
  const d = digits(v);
  if (/^\d{9}$/.test(d)) {
    const w = [8, 9, 2, 3, 4, 5, 6, 7];
    const c = w.reduce((acc, wi, i) => acc + wi * Number(d[i]), 0) % 11;
    return (c === 10 ? 0 : c) === Number(d[8]);
  }
  if (/^\d{14}$/.test(d)) {
    const w = [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8];
    const c = w.reduce((acc, wi, i) => acc + wi * Number(d[i]), 0) % 11;
    return (c === 10 ? 0 : c) === Number(d[13]);
  }
  return false;
};

function summarize(fields: FieldCheck[], subject: string): Assessment {
  const counts: Record<DataStatus, number> = { pelne: 0, niepelne: 0, bledne: 0, brak: 0 };
  fields.forEach((f) => counts[f.status]++);
  const status = fields.reduce<DataStatus>((worst, f) => (SEVERITY[f.status] > SEVERITY[worst] ? f.status : worst), 'pelne');
  const names = (s: DataStatus) => fields.filter((f) => f.status === s).map((f) => f.label.toLowerCase()).join(', ');

  let decision: Decision;
  if (status === 'bledne') {
    decision = { level: 'block', title: 'Decyzja zablokowana', text: subject + ' zawiera dane błędne lub sprzeczne: ' + names('bledne') + '. Popraw je przed podjęciem decyzji.' };
  } else if (status === 'brak') {
    decision = { level: 'hold', title: 'Decyzja wstrzymana', text: 'Brakuje kluczowych danych: ' + names('brak') + '. Uzupełnij je, aby ocenić sytuację.' };
  } else if (status === 'niepelne') {
    decision = { level: 'warn', title: 'Decyzja możliwa z zastrzeżeniem', text: 'Dane są częściowe (' + names('niepelne') + '). Decyzja jest możliwa, ale warto je uzupełnić.' };
  } else {
    decision = { level: 'ok', title: 'Można podjąć decyzję', text: 'Wszystkie sprawdzane dane są pełne i poprawne.' };
  }

  const actions = fields
    .filter((f) => f.status !== 'pelne')
    .sort((a, b) => SEVERITY[b.status] - SEVERITY[a.status])
    .map((f) => (f.status === 'bledne' ? 'Popraw: ' : f.status === 'brak' ? 'Uzupełnij: ' : 'Dopełnij: ') + f.label + ' — ' + f.message);

  return { status, counts, fields, decision, actions };
}

// ---------------- Spółka ----------------
export function assessCompany(c: Company): Assessment {
  const f: FieldCheck[] = [];

  f.push(isBlank(c.name) ? { key: 'name', label: 'Nazwa', status: 'brak', message: 'Brak nazwy spółki' } : ok('name', 'Nazwa'));

  const krs = digits(c.krs);
  if (isBlank(c.krs)) f.push({ key: 'krs', label: 'Numer KRS', status: 'brak', message: 'Brak numeru KRS' });
  else if (!/^\d{10}$/.test(krs)) f.push({ key: 'krs', label: 'Numer KRS', status: 'bledne', message: 'KRS musi mieć 10 cyfr' });
  else f.push(ok('krs', 'Numer KRS'));

  if (isBlank(c.nip)) f.push({ key: 'nip', label: 'NIP', status: 'brak', message: 'Brak numeru NIP' });
  else if (!isValidNip(c.nip)) f.push({ key: 'nip', label: 'NIP', status: 'bledne', message: 'Niepoprawna suma kontrolna lub długość NIP' });
  else f.push(ok('nip', 'NIP'));

  if (isBlank(c.regon)) f.push({ key: 'regon', label: 'REGON', status: 'niepelne', message: 'Brak numeru REGON' });
  else if (!isValidRegon(c.regon)) f.push({ key: 'regon', label: 'REGON', status: 'bledne', message: 'Niepoprawna suma kontrolna lub długość REGON' });
  else f.push(ok('regon', 'REGON'));

  if (isBlank(c.address)) f.push({ key: 'address', label: 'Adres siedziby', status: 'brak', message: 'Brak adresu siedziby' });
  else if (!/\d{2}-\d{3}/.test(c.address)) f.push({ key: 'address', label: 'Adres siedziby', status: 'niepelne', message: 'Brak kodu pocztowego (format 00-000)' });
  else f.push(ok('address', 'Adres siedziby'));

  const holders = c.shareholders || [];
  const capital = holders.reduce((sum, s) => sum + (Number(s.shares) || 0) * (Number(s.shareValue) || 0), 0);
  if (!holders.length) f.push({ key: 'shareholders', label: 'Wspólnicy', status: 'brak', message: 'Brak wpisanych wspólników' });
  else if (holders.some((s) => !(Number(s.shares) > 0) || !(Number(s.shareValue) > 0))) f.push({ key: 'shareholders', label: 'Wspólnicy', status: 'bledne', message: 'Udziały lub ich wartość muszą być większe od zera' });
  else if (/sp\.?\s*z\s*o\.?\s*o/i.test(c.name || '') && capital < 5000) f.push({ key: 'shareholders', label: 'Wspólnicy', status: 'bledne', message: 'Kapitał ' + capital + ' zł jest niższy niż ustawowe minimum 5000 zł (art. 154 KSH)' });
  else f.push(ok('shareholders', 'Wspólnicy', 'Kapitał ' + capital.toLocaleString('pl-PL') + ' zł'));

  const board = c.board || [];
  // S10: KRS ukrywa dane osób fizycznych — takie pola trzeba uzupełnić ręcznie
  if (board.some((b) => /\*/.test(b.name || '')) || holders.some((s) => /\*/.test(s.name || ''))) {
    f.push({ key: 'masked', label: 'Dane osób (KRS)', status: 'niepelne', message: 'KRS ukrył imiona i nazwiska — uzupełnij je w kartach Wspólnicy i Zarząd' });
  }
  if (!board.length) f.push({ key: 'board', label: 'Zarząd', status: 'brak', message: 'Brak członków zarządu' });
  else if (board.some((b) => isBlank(b.name))) f.push({ key: 'board', label: 'Zarząd', status: 'bledne', message: 'Członek zarządu bez imienia i nazwiska' });
  else if (!board.some((b) => /prezes/i.test(b.role || ''))) f.push({ key: 'board', label: 'Zarząd', status: 'niepelne', message: 'Brak wskazanego Prezesa Zarządu' });
  else f.push(ok('board', 'Zarząd'));

  const docs = c.documents || [];
  if (!docs.some((d) => /umowa/i.test((d.type || '') + ' ' + (d.name || '')))) f.push({ key: 'documents', label: 'Umowa spółki', status: 'niepelne', message: 'Brak umowy spółki w repozytorium' });
  else f.push(ok('documents', 'Umowa spółki'));

  return summarize(f, 'Spółka');
}

// ---------------- Sprawa KPA ----------------
export function assessCase(c: Case, todayStr: string): Assessment {
  const f: FieldCheck[] = [];
  const today = isValidDate(todayStr) ? toTime(todayStr) : Date.now();

  f.push(isBlank(c.title) ? { key: 'title', label: 'Przedmiot sprawy', status: 'brak', message: 'Brak tytułu sprawy' } : ok('title', 'Przedmiot sprawy'));
  f.push(isBlank(c.authority_name) ? { key: 'authority', label: 'Organ', status: 'brak', message: 'Nie wskazano organu' } : ok('authority', 'Organ'));
  f.push(isBlank(c.case_type) ? { key: 'type', label: 'Rodzaj sprawy', status: 'niepelne', message: 'Nie wskazano rodzaju sprawy' } : ok('type', 'Rodzaj sprawy'));

  if (isBlank(c.filing_date)) f.push({ key: 'filing', label: 'Data wszczęcia', status: 'brak', message: 'Brak daty złożenia wniosku' });
  else if (!isValidDate(c.filing_date)) f.push({ key: 'filing', label: 'Data wszczęcia', status: 'bledne', message: 'Niepoprawny format daty' });
  else if (toTime(c.filing_date) > today) f.push({ key: 'filing', label: 'Data wszczęcia', status: 'bledne', message: 'Data złożenia jest w przyszłości' });
  else f.push(ok('filing', 'Data wszczęcia'));

  if (isBlank(c.effective_date)) f.push({ key: 'effective', label: 'Skuteczne wniesienie', status: 'niepelne', message: 'Brak daty skutecznego wniesienia' });
  else if (!isValidDate(c.effective_date)) f.push({ key: 'effective', label: 'Skuteczne wniesienie', status: 'bledne', message: 'Niepoprawny format daty' });
  else if (isValidDate(c.filing_date) && toTime(c.effective_date) < toTime(c.filing_date)) f.push({ key: 'effective', label: 'Skuteczne wniesienie', status: 'bledne', message: 'Wcześniejsze niż data złożenia' });
  else f.push(ok('effective', 'Skuteczne wniesienie'));

  if (isBlank(c.deadline_date)) f.push({ key: 'deadline', label: 'Termin załatwienia', status: 'brak', message: 'Brak terminu załatwienia sprawy' });
  else if (!isValidDate(c.deadline_date)) f.push({ key: 'deadline', label: 'Termin załatwienia', status: 'bledne', message: 'Niepoprawny format daty' });
  else if (isValidDate(c.filing_date) && toTime(c.deadline_date) < toTime(c.filing_date)) f.push({ key: 'deadline', label: 'Termin załatwienia', status: 'bledne', message: 'Termin przed datą wszczęcia' });
  else f.push(ok('deadline', 'Termin załatwienia'));

  f.push(isBlank(c.signature) ? { key: 'signature', label: 'Sygnatura akt', status: 'niepelne', message: 'Brak sygnatury — utrudnia korespondencję z organem' } : ok('signature', 'Sygnatura akt'));
  f.push(isBlank(c.delivery_channel) ? { key: 'channel', label: 'Kanał doręczeń', status: 'niepelne', message: 'Nie wskazano kanału doręczeń' } : ok('channel', 'Kanał doręczeń'));

  return summarize(f, 'Sprawa');
}
