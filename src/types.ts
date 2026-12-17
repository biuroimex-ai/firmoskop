/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CompanyStatus = 'Aktywna' | 'W likwidacji' | 'Zawieszona';

export interface Shareholder {
  name: string;
  shares: number;
  shareValue: number; // PLN per share
}

export interface BoardMember {
  name: string;
  role: string; // np. Prezes Zarządu, Członek Zarządu
}

export interface CompanyDocument {
  id: string;
  name: string;
  type: string; // np. Umowa Spółki, Uchwała, Sprawozdanie
  date: string;
  fileSize: string;
}

export interface Company {
  id: string;
  name: string;
  krs: string;
  nip: string;
  regon: string;
  address: string;
  status: CompanyStatus;
  shareholders: Shareholder[];
  board: BoardMember[];
  documents: CompanyDocument[];
  deleted?: boolean;
  isDeleted?: boolean;
  // S10: dane z KRS / białej listy MF (data pobrania, status VAT, adres e-Doręczeń itd.)
  registry?: import('./utils/registry').RegistryInfo;
  // S11: e-ubezpieczenia i e-przeglądy
  policies?: InsurancePolicy[];
  inspections?: Inspection[];
  // S12: sprawy notarialne
  notarial?: NotarialMatter[];
}

export type DeliveryChannel = 'papier' | 'ePUAP' | 'e-Doręczenia';

export type CaseStatus =
  | 'w toku'
  | 'czeka na użytkownika'
  | 'czeka na urząd'
  | 'urząd się spóźnia'
  | 'zakończona';

export type RuleCode = 'ogolny' | 'skomplikowany' | 'odwolawczy' | 'szczegolny';

export type LegalEffect = 'zawieszenie' | 'reset' | 'brak';

export type TimelineEventType =
  | 'zlozenie'
  | 'skuteczne_wniesienie'
  | 'wezwanie'
  | 'uzupelnienie'
  | 'zwloka_art36'
  | 'decyzja'
  | 'odwolanie'
  | 'zakonczenie'
  | 'termin_odwolania';

export interface TimelineEvent {
  id: string;
  case_id: string;
  event_type: TimelineEventType;
  event_date: string; // RRRR-MM-DD
  source_channel?: DeliveryChannel;
  legal_effect: LegalEffect;
  notes: string;
  attachmentName?: string;
  legal_basis: string; // np. Art. 35 KPA, Art. 64 § 2 KPA
}

export interface Case {
  id: string;
  company_id: string;
  title: string;
  authority_name: string;
  case_type: string; // np. "Decyzja środowiskowa", "Pozwolenie na budowę", "Koncesja"
  status: CaseStatus;
  rule_code: RuleCode;
  filing_date: string; // RRRR-MM-DD (data złożenia)
  effective_date: string; // RRRR-MM-DD (data skutecznego wniesienia np. po uzupełnieniu braków)
  deadline_date: string; // RRRR-MM-DD (wyliczona data ostateczna)
  is_overdue_by_authority: boolean;
  notes: string;
  signature: string; // sygnatura akt
  delivery_channel: DeliveryChannel;
  deleted?: boolean;
  isDeleted?: boolean;
  archived?: boolean;
  isArchived?: boolean;
}

export interface DeadlineRule {
  rule_code: RuleCode;
  name: string;
  legal_basis: string;
  duration_value: number;
  duration_unit: 'month' | 'day';
  holiday_shift: boolean;
}

export type ResolutionStatus = 'szkic' | 'przyjęta' | 'odrzucona';

export interface Resolution {
  id: string;
  company_id: string;
  title: string;
  body: string;
  meeting_date: string; // RRRR-MM-DD
  status: ResolutionStatus;
  votes_for: number;
  votes_against: number;
  abstained: number;
  type: 'Zarządu' | 'Zgromadzenia Wspólników';
  sign_date?: string;
}

export type MeetingStatus = 'planowane' | 'odbyte' | 'odwołane';

export interface Meeting {
  id: string;
  company_id: string;
  title: string;
  meeting_date: string; // RRRR-MM-DD GG:MM
  agenda: string[];
  status: MeetingStatus;
  attendance_list: string[]; // nazwy wspólników/reprezentantów
  minutes?: string; // treść protokołu
}

export interface PowerOfAttorney {
  id: string;
  company_id: string;
  name: string; // Nazwisko pełnomocnika
  appointee: string; // Nazwa np. Kancelaria, radca prawny
  scope: string; // Zakres np. Ogólny, Do spraw KPA przed SKO
  valid_from: string;
  valid_to: string; // lub puste jeśli bezterminowo
  status: 'Aktywne' | 'Wygasłe' | 'Odwołane';
}

export interface CyclicalDuty {
  id: string;
  company_id: string;
  title: string;
  category: 'Sprawozdanie Finansowe' | 'Podatki' | 'Ubezpieczenia' | 'Inne';
  due_date: string;
  status: 'Oczekuje' | 'Zrobione' | 'Przeterminowane';
  frequency: string; // np. Rocznie, Kwartalnie
}

export interface Template {
  id: string;
  title: string;
  description: string;
  content: string;
  category: 'KPA' | 'KSH' | 'Korporacyjne' | 'Zgromadzenia';
  code?: string; // numer wzoru, np. KSH-01
  basis?: string; // podstawa prawna
  tips?: string; // wskazówki praktyczne – pokazywane obok pisma, nie w jego treści
}

// S5: rozszerzone role (agent ubezpieczeniowy, księgowa, tylko podgląd)
export type UserRole = 'admin' | 'zarząd' | 'pracownik' | 'kancelaria zewnętrzna' | 'agent' | 'ksiegowa' | 'podglad';


// S11: polisa ubezpieczeniowa spółki
export interface InsurancePolicy {
  id: string;
  type: string; // np. Mienie (majątek), OC działalności
  insurer: string;
  number: string;
  startDate?: string;
  endDate?: string;
  sumInsured?: number;
  premium?: number;
  bankAssignment?: string; // cesja praw z polisy na bank
  requiredInspections?: string[]; // klucze z katalogu przeglądów wymaganych przez ubezpieczyciela
  notes?: string;
}

// S11: przegląd / kontrola okresowa
export interface Inspection {
  id: string;
  kind: string; // klucz z katalogu (src/utils/compliance.ts)
  label: string;
  objectName?: string; // obiekt, np. Magazyn Kraków
  lastDate?: string;
  intervalMonths: number;
  contractor?: string;
  protocol?: string; // nr protokołu lub nazwa dokumentu
  notes?: string;
}

// S12: sprawa notarialna spółki
export interface NotarialMatter {
  id: string;
  type: string; // klucz z katalogu (src/utils/notary.ts)
  title: string;
  status: 'przygotowanie' | 'umowiono' | 'podpisano' | 'zgloszono' | 'zakonczono';
  notary?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  signedDate?: string;
  repertorium?: string;
  crewanNumber?: string; // numer wypisu w Centralnym Repozytorium (CREWAN)
  checklist: { id: string; label: string; done: boolean }[];
  notes?: string;
}
