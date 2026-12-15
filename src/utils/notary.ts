/**
 * S12: E-notariusz — sprawy wymagające notariusza (sp. z o.o.), listy kontrolne,
 * termin zgłoszenia do KRS i pakiet danych dla kancelarii notarialnej.
 * Podstawy prawne podane informacyjnie — przed czynnością potwierdź wymagania z notariuszem.
 */
import { Company, NotarialMatter } from '../types';

export interface NotaryType {
  key: string;
  label: string;
  basis: string;
  requiresKrs: boolean;
  checklist: string[];
}

export const NOTARY_TYPES: NotaryType[] = [
  {
    key: 'zmiana_umowy',
    label: 'Zmiana umowy spółki',
    basis: 'Uchwała o zmianie umowy spółki wymaga zaprotokołowania przez notariusza (art. 255 § 3 KSH) i wpisu do KRS.',
    requiresKrs: true,
    checklist: [
      'Aktualny odpis z KRS',
      'Aktualny tekst umowy spółki (tekst jednolity)',
      'Projekt uchwał uzgodniony z notariuszem',
      'Zwołanie zgromadzenia wspólników (lub zgoda wszystkich na zgromadzenie bez zwołania)',
      'Pełnomocnictwa wspólników (jeśli działają przez pełnomocników)',
      'Dowody tożsamości uczestników',
      'Podpisanie protokołu u notariusza',
      'Odbiór wypisu aktu i numeru w repozytorium (CREWAN)',
      'Wniosek o wpis zmiany do KRS (Portal Rejestrów Sądowych)',
      'Opłata sądowa i za ogłoszenie w MSiG',
    ],
  },
  {
    key: 'podwyzszenie',
    label: 'Podwyższenie kapitału zakładowego',
    basis: 'Uchwała w formie protokołu notarialnego; oświadczenie o objęciu nowych udziałów w formie aktu notarialnego (art. 259 KSH).',
    requiresKrs: true,
    checklist: [
      'Aktualny odpis z KRS i umowa spółki',
      'Projekt uchwały o podwyższeniu kapitału',
      'Oświadczenia o objęciu udziałów (akt notarialny)',
      'Wniesienie wkładów — potwierdzenie przelewu lub aportu',
      'Oświadczenie zarządu o wniesieniu wkładów',
      'Nowa lista wspólników',
      'Podpisanie aktu u notariusza',
      'Odbiór wypisu aktu i numeru w repozytorium (CREWAN)',
      'Wniosek o wpis podwyższenia do KRS',
    ],
  },
  {
    key: 'zbycie_udzialow',
    label: 'Zbycie udziałów',
    basis: 'Umowa w formie pisemnej z podpisami notarialnie poświadczonymi (art. 180 § 1 KSH); zawiadomienie spółki (art. 187 KSH); nowa lista wspólników do KRS (art. 188 KSH).',
    requiresKrs: true,
    checklist: [
      'Sprawdzenie ograniczeń w umowie spółki (zgoda spółki, prawo pierwszeństwa)',
      'Projekt umowy sprzedaży udziałów',
      'Poświadczenie podpisów u notariusza',
      'Zawiadomienie spółki o przejściu udziałów (z dowodem)',
      'Aktualizacja księgi udziałów',
      'Nowa lista wspólników do KRS',
    ],
  },
  {
    key: 'nieruchomosc',
    label: 'Nabycie lub zbycie nieruchomości',
    basis: 'Umowa w formie aktu notarialnego (art. 158 KC). Uchwała wspólników, jeśli umowa spółki tego wymaga (art. 228 pkt 4 KSH).',
    requiresKrs: false,
    checklist: [
      'Odpis z księgi wieczystej',
      'Wypis z rejestru gruntów i wyrys z mapy',
      'Zaświadczenie o przeznaczeniu w planie miejscowym',
      'Uchwała wspólników (jeśli wymagana)',
      'Ustalenie podatku (VAT lub PCC) i opłat notarialnych',
      'Podpisanie aktu u notariusza',
      'Odbiór wypisu aktu',
    ],
  },
  {
    key: 'pelnomocnictwo',
    label: 'Pełnomocnictwo notarialne',
    basis: 'Forma aktu notarialnego wymagana, gdy czynność, do której upoważnia, wymaga tej formy.',
    requiresKrs: false,
    checklist: ['Określenie zakresu pełnomocnictwa', 'Dane pełnomocnika', 'Podpisanie u notariusza', 'Odbiór wypisu', 'Wpis do rejestru pełnomocnictw w Firmoskopie'],
  },
  {
    key: 'rozwiazanie',
    label: 'Rozwiązanie spółki i otwarcie likwidacji',
    basis: 'Uchwała wspólników o rozwiązaniu spółki stwierdzona protokołem notarialnym (art. 270 pkt 2 KSH).',
    requiresKrs: true,
    checklist: [
      'Projekt uchwały o rozwiązaniu i powołaniu likwidatorów',
      'Podpisanie protokołu u notariusza',
      'Odbiór wypisu aktu i numeru w repozytorium (CREWAN)',
      'Wniosek o wpis otwarcia likwidacji do KRS',
      'Zawiadomienie urzędu skarbowego i ZUS',
    ],
  },
  { key: 'inne', label: 'Inna czynność notarialna', basis: 'Wymagania ustal z notariuszem.', requiresKrs: false, checklist: ['Ustalenie wymaganych dokumentów z notariuszem', 'Podpisanie u notariusza', 'Odbiór wypisu'] },
];

export const NOTARY_STATUSES: { key: NotarialMatter['status']; label: string }[] = [
  { key: 'przygotowanie', label: 'Przygotowanie' },
  { key: 'umowiono', label: 'Umówiono termin' },
  { key: 'podpisano', label: 'Podpisano' },
  { key: 'zgloszono', label: 'Zgłoszono do KRS' },
  { key: 'zakonczono', label: 'Zakończono' },
];

export const notaryType = (key: string): NotaryType => NOTARY_TYPES.find((t) => t.key === key) || NOTARY_TYPES[NOTARY_TYPES.length - 1];

const toTime = (iso: string): number => Date.parse(iso.slice(0, 10) + 'T00:00:00Z');
export const addDays = (iso: string, days: number): string => new Date(toTime(iso) + days * 86400000).toISOString().slice(0, 10);
export const daysUntil = (iso: string, today: string): number => Math.round((toTime(iso) - toTime(today)) / 86400000);

/** Termin wniosku do KRS: co do zasady 7 dni od zdarzenia (art. 22 ustawy o KRS). */
export const krsDeadline = (m: NotarialMatter): string | null =>
  notaryType(m.type).requiresKrs && m.signedDate && m.status !== 'zgloszono' && m.status !== 'zakonczono' ? addDays(m.signedDate, 7) : null;

export const progress = (m: NotarialMatter): number => (m.checklist.length ? Math.round((m.checklist.filter((c) => c.done).length / m.checklist.length) * 100) : 0);

/** Pakiet danych dla kancelarii notarialnej (tekst do wysłania mailem). */
export function notaryPackage(c: Company, m: NotarialMatter): string {
  const t = notaryType(m.type);
  const lines = [
    'Szanowni Państwo,',
    '',
    'w związku z planowaną czynnością: ' + (m.title || t.label) + ' przesyłam dane spółki.',
    '',
    'SPÓŁKA',
    c.name,
    'KRS: ' + c.krs + ' · NIP: ' + c.nip + ' · REGON: ' + c.regon,
    'Siedziba: ' + c.address,
    c.registry && c.registry.representation ? 'Sposób reprezentacji: ' + c.registry.representation : '',
    '',
    'ZARZĄD',
    ...(c.board || []).map((b) => '- ' + b.name + ' — ' + b.role),
    '',
    'WSPÓLNICY',
    ...(c.shareholders || []).map((s) => '- ' + s.name + ': ' + s.shares + ' udziałów po ' + s.shareValue + ' zł'),
    '',
    'PROPONOWANY TERMIN: ' + (m.appointmentDate ? m.appointmentDate + (m.appointmentTime ? ' godz. ' + m.appointmentTime : '') : 'do uzgodnienia'),
    '',
    'DOKUMENTY / ETAPY',
    ...m.checklist.map((x) => (x.done ? '[x] ' : '[ ] ') + x.label),
    '',
    m.notes ? 'UWAGI: ' + m.notes : '',
    '',
    'Z poważaniem',
  ];
  return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
