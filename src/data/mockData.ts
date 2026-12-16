/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Company,
  Case,
  TimelineEvent,
  Resolution,
  Meeting,
  PowerOfAttorney,
  CyclicalDuty,
  Template,
} from '../types';

// MF4.1: daty demo przesuwane względem dzisiejszej daty, żeby demo zawsze wyglądało aktualnie.
// Punkt odniesienia danych: 2026-05-31. Przesunięcie w pełnych tygodniach zachowuje dni tygodnia.
const DEMO_BASE_DATE = Date.UTC(2026, 4, 31);
const DEMO_SHIFT_DAYS = (() => {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - DEMO_BASE_DATE) / 86400000 / 7) * 7;
})();
const demoDate = (iso: string): string => {
  const [datePart, ...rest] = iso.split(' ');
  const [y, mo, day] = datePart.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, mo - 1, day) + DEMO_SHIFT_DAYS * 86400000).toISOString().slice(0, 10);
  return rest.length ? `${shifted} ${rest.join(' ')}` : shifted;
};

export const mockCompanies: Company[] = [
  {
    id: 'co-1',
    name: 'IMEX POLSKA Sp. z o.o.',
    krs: '0000123456',
    nip: '5250000009',
    regon: '012345675',
    address: 'ul. Marszałkowska 100, 00-017 Warszawa',
    status: 'Aktywna',
    shareholders: [
      { name: 'Jan Kowalski', shares: 60, shareValue: 500 },
      { name: 'Anna Nowak', shares: 40, shareValue: 500 },
    ],
    board: [
      { name: 'Jan Kowalski', role: 'Prezes Zarządu' },
      { name: 'Anna Nowak', role: 'Członek Zarządu' },
    ],
    documents: [
      { id: 'doc-1-1', name: 'Umowa spółki - akt notarialny.pdf', type: 'Umowa Spółki', date: '2022-03-10', fileSize: '4.2 MB' },
      { id: 'doc-1-2', name: 'Odpis pełny KRS 2026.pdf', type: 'Rejestrowe', date: demoDate('2026-01-15'), fileSize: '1.1 MB' },
      { id: 'doc-1-3', name: 'Bilans i RZiS za rok 2025.pdf', type: 'Sprawozdanie Finansowe', date: demoDate('2026-03-25'), fileSize: '2.8 MB' },
    ],
    // S11: demo — polisy i przeglądy (pokazują różne statusy gotowości)
    policies: [
      {
        id: 'pol-1-1',
        type: 'Mienie (majątek)',
        insurer: 'Towarzystwo Ubezpieczeń DEMO S.A.',
        number: 'MIE/2026/001234',
        startDate: demoDate('2025-07-01'),
        endDate: demoDate('2026-06-30'),
        sumInsured: 2500000,
        premium: 6200,
        bankAssignment: 'Bank DEMO — kredyt obrotowy',
        requiredInspections: ['gasnice', 'hydranty', 'ssp', 'pb_5letnia'],
      },
      {
        id: 'pol-1-2',
        type: 'OC działalności',
        insurer: 'Towarzystwo Ubezpieczeń DEMO S.A.',
        number: 'OC/2026/000777',
        startDate: demoDate('2026-02-01'),
        endDate: demoDate('2027-01-31'),
        sumInsured: 1000000,
        premium: 2400,
      },
    ],
    inspections: [
      { id: 'ins-1-1', kind: 'gasnice', label: 'Gaśnice — przegląd i konserwacja', objectName: 'Biuro Warszawa', lastDate: demoDate('2025-06-10'), intervalMonths: 12, contractor: 'PPOŻ Serwis DEMO' },
      { id: 'ins-1-2', kind: 'hydranty', label: 'Hydranty i zawory hydrantowe', objectName: 'Magazyn', lastDate: demoDate('2025-05-20'), intervalMonths: 12, contractor: 'PPOŻ Serwis DEMO' },
      { id: 'ins-1-3', kind: 'ssp', label: 'System sygnalizacji pożarowej (SSP)', objectName: 'Magazyn', lastDate: demoDate('2026-02-15'), intervalMonths: 12 },
      { id: 'ins-1-4', kind: 'pb_roczna', label: 'Kontrola roczna budynku (w tym instalacja gazowa i kominy)', lastDate: demoDate('2026-04-10'), intervalMonths: 12 },
      { id: 'ins-1-5', kind: 'pb_5letnia', label: 'Kontrola 5-letnia budynku i instalacji elektrycznej / piorunochronnej', lastDate: demoDate('2022-09-01'), intervalMonths: 60 },
      { id: 'ins-1-6', kind: 'bhp_szkolenia', label: 'Szkolenia okresowe BHP pracowników', lastDate: demoDate('2024-01-15'), intervalMonths: 36 },
      { id: 'ins-1-7', kind: 'ibp', label: 'Instrukcja bezpieczeństwa pożarowego — aktualizacja', intervalMonths: 24 },
    ],
    // S12: demo — sprawa notarialna w toku
    notarial: [
      {
        id: 'not-1-1',
        type: 'podwyzszenie',
        title: 'Podwyższenie kapitału zakładowego do 80 000 zł',
        status: 'umowiono',
        notary: 'Kancelaria Notarialna DEMO, Warszawa',
        appointmentDate: demoDate('2026-06-09'),
        appointmentTime: '10:00',
        checklist: [
          { id: 'chk-1', label: 'Aktualny odpis z KRS i umowa spółki', done: true },
          { id: 'chk-2', label: 'Projekt uchwały o podwyższeniu kapitału', done: true },
          { id: 'chk-3', label: 'Oświadczenia o objęciu udziałów (akt notarialny)', done: false },
          { id: 'chk-4', label: 'Wniesienie wkładów — potwierdzenie przelewu lub aportu', done: false },
          { id: 'chk-5', label: 'Oświadczenie zarządu o wniesieniu wkładów', done: false },
          { id: 'chk-6', label: 'Nowa lista wspólników', done: false },
          { id: 'chk-7', label: 'Podpisanie aktu u notariusza', done: false },
          { id: 'chk-8', label: 'Odbiór wypisu aktu i numeru w repozytorium (CREWAN)', done: false },
          { id: 'chk-9', label: 'Wniosek o wpis podwyższenia do KRS', done: false },
        ],
      },
    ],
  },
  {
    id: 'co-2',
    name: 'KAPITAŁ INVEST Sp. z o.o.',
    krs: '0000987654',
    nip: '1122334458',
    regon: '987654326',
    address: 'al. Pokoju 18, 31-564 Kraków',
    status: 'Aktywna',
    shareholders: [
      { name: 'Janusz Tracz', shares: 100, shareValue: 100 },
    ],
    board: [
      { name: 'Janusz Tracz', role: 'Jednoosobowy Zarząd' },
    ],
    documents: [
      { id: 'doc-2-1', name: 'Statut Spółki Kapitał Invest.pdf', type: 'Umowa Spółki', date: '2024-05-12', fileSize: '3.1 MB' },
    ],
  },
  {
    id: 'co-3',
    name: 'LOGISTYKA POLSKA Sp. z o.o.',
    krs: '0000554433',
    nip: '9988776655', // MF7.1: celowo błędna suma kontrolna — pokazuje status „Błędne” w panelu decyzyjnym
    regon: '112233447',
    address: 'ul. Portowa 12, 80-150 Gdańsk',
    status: 'Zawieszona',
    shareholders: [
      { name: 'Marek Nowak', shares: 50, shareValue: 100 },
      { name: 'Helena Wiśniewska', shares: 50, shareValue: 100 },
    ],
    board: [
      { name: 'Marek Nowak', role: 'Wiceprezes Zarządu' },
    ],
    documents: [],
  },
];

export const mockCases: Case[] = [
  {
    id: 'case-1',
    company_id: 'co-1',
    title: 'Decyzja Środowiskowa na biogazownię',
    authority_name: 'Wójt Gminy Koziegłowy',
    case_type: 'Decyzja środowiskowa',
    status: 'w toku',
    rule_code: 'skomplikowany',
    filing_date: demoDate('2026-04-10'),
    effective_date: demoDate('2026-04-10'),
    deadline_date: demoDate('2026-06-10'), // Wyliczane: 2 miesiące. 10 czerwca (środa, roboczy)
    is_overdue_by_authority: false,
    notes: 'Kluczowe pozwolenie pod inwestycję OZE. Sprawa zakwalifikowana jako szczególnie skomplikowana.',
    signature: 'OŚ.6220.12.2026',
    delivery_channel: 'ePUAP',
  },
  {
    id: 'case-2',
    company_id: 'co-1',
    title: 'Zezwolenie na lokalizację zjazdu z drogi krajowej',
    authority_name: 'Generalna Dyrekcja Dróg Krajowych i Autostrad (GDDKiA)',
    case_type: 'Pozwolenie drogowe',
    status: 'czeka na użytkownika',
    rule_code: 'ogolny',
    filing_date: demoDate('2026-05-11'),
    effective_date: demoDate('2026-05-11'),
    deadline_date: demoDate('2026-06-11'), // Wyliczane: 1 miesiąc. 11 czerwca (czwartek, roboczy)
    is_overdue_by_authority: false,
    notes: 'Urząd wezwał do uzupełnienia braków formalnych – brak opłaty skarbowej oraz brak odpisu z KRS.',
    signature: 'GDDKiA-O-WA.Z.401.123/2026',
    delivery_channel: 'papier',
  },
  {
    id: 'case-3',
    company_id: 'co-2',
    title: 'Pozwolenie na budowę hali magazynowej',
    authority_name: 'Starosta Krakowski',
    case_type: 'Pozwolenie na budowę',
    status: 'urząd się spóźnia',
    rule_code: 'ogolny',
    filing_date: demoDate('2026-03-20'),
    effective_date: demoDate('2026-03-20'),
    deadline_date: demoDate('2026-04-20'), // Wyliczane: 1 miesiąc.
    is_overdue_by_authority: true,
    notes: 'Termin minął bez zawiadomienia o zwłoce ze strony urzędu. Dnia 2026-04-30 wpłynęło dopiero ogólne pismo o przedłużeniu (Art. 36 KPA), ale bez konkretnego umotywowania.',
    signature: 'AB.6740.1.45.2026',
    delivery_channel: 'e-Doręczenia',
  },
  {
    id: 'case-4',
    company_id: 'co-1',
    title: 'Wniosek o udzielenie koncesji na obrót paliwami',
    authority_name: 'Prezes Urzędu Regulacji Energetyki',
    case_type: 'Koncesja URE',
    status: 'zakończona',
    rule_code: 'skomplikowany',
    filing_date: demoDate('2026-01-15'),
    effective_date: demoDate('2026-01-22'),
    deadline_date: demoDate('2026-03-23'), // 22 marca to niedziela, przesunięcie na 23 marca
    is_overdue_by_authority: false,
    notes: 'Koncesja przyznana na okres 10 lat od dnia 18 marca 2026.',
    signature: 'DPE.4111.9.2026.KS',
    delivery_channel: 'ePUAP',
  },
];

export const mockTimelineEvents: TimelineEvent[] = [
  // Sprawa 1 (Biogazownia)
  {
    id: 'ev-1',
    case_id: 'case-1',
    event_type: 'zlozenie',
    event_date: demoDate('2026-04-10'),
    source_channel: 'ePUAP',
    legal_effect: 'brak',
    notes: 'Złożenie wniosku o wydanie decyzji o środowiskowych uwarunkowaniach wraz z Kartą Informacyjną Przedsięwzięcia (KIP).',
    legal_basis: 'Art. 61 § 1 KPA',
    attachmentName: 'Wniosek_Srodowiskowy_Biogazownia.pdf',
  },
  {
    id: 'ev-2',
    case_id: 'case-1',
    event_type: 'skuteczne_wniesienie',
    event_date: demoDate('2026-04-10'),
    legal_effect: 'brak',
    notes: 'Urzędowe Poświadczenie Przedłożenia (UPP) wygenerowane przez platformę ePUAP.',
    legal_basis: 'Art. 61 § 3a KPA',
    attachmentName: 'UPP_wniosku.xml',
  },
  {
    id: 'ev-3',
    case_id: 'case-1',
    event_type: 'zwloka_art36',
    event_date: demoDate('2026-05-18'),
    source_channel: 'e-Doręczenia',
    legal_effect: 'zawieszenie',
    notes: 'Zawiadomienie wójta o konieczności zasięgnięcia opinii RDOŚ, sanepidu oraz Wód Polskich i przedłużeniu postępowania do dnia 30 lipca 2026.',
    legal_basis: 'Art. 36 KPA',
    attachmentName: 'Zawiadomienie_Art_36_KPA.pdf',
  },

  // Sprawa 2 (Zjazd drogowy)
  {
    id: 'ev-4',
    case_id: 'case-2',
    event_type: 'zlozenie',
    event_date: demoDate('2026-05-11'),
    source_channel: 'papier',
    legal_effect: 'brak',
    notes: 'Fizyczne doręczenie wniosku na biurze podawczym GDDKiA w Warszawie.',
    legal_basis: 'Art. 61 § 1 KPA',
    attachmentName: 'Wniosek_zjazd_DK.pdf',
  },
  {
    id: 'ev-5',
    case_id: 'case-2',
    event_type: 'wezwanie',
    event_date: demoDate('2026-05-22'),
    source_channel: 'papier',
    legal_effect: 'zawieszenie',
    notes: 'Wezwanie do usunięcia braków formalnych pod rygorem pozostawienia wniosku bez rozpoznania. Termin na uzupełnienie: 7 dni.',
    legal_basis: 'Art. 64 § 2 KPA',
    attachmentName: 'Wezwanie_brak_oplaty.pdf',
  },

  // Sprawa 3 (Budowa hali)
  {
    id: 'ev-6',
    case_id: 'case-3',
    event_type: 'zlozenie',
    event_date: demoDate('2026-03-20'),
    source_channel: 'e-Doręczenia',
    legal_effect: 'brak',
    notes: 'Złożenie projektu budowlanego oraz wniosku o pozwolenie na budowę.',
    legal_basis: 'Art. 61 KPA / Art. 32 Prawo budowlane',
    attachmentName: 'Projekt_Budowlany_Hala.pdf',
  },
  {
    id: 'ev-7',
    case_id: 'case-3',
    event_type: 'zwloka_art36',
    event_date: demoDate('2026-04-28'),
    source_channel: 'papier',
    legal_effect: 'brak',
    notes: 'Pismo z urzędu informujące, że z uwagi na brak odpowiedzi od Konserwatora Zabytków termin zostanie przedłużony. Pomimo to urząd nie wyznaczył jednoznacznego terminu i dopuszcza się bezczynności.',
    legal_basis: 'Art. 36 KPA',
    attachmentName: 'Pismo_Starosty.pdf',
  },

  // Sprawa 4 (URE)
  {
    id: 'ev-8',
    case_id: 'case-4',
    event_type: 'zlozenie',
    event_date: demoDate('2026-01-15'),
    source_channel: 'ePUAP',
    legal_effect: 'brak',
    notes: 'Złożenie kompletnego wniosku o koncesję OPC (obrót paliwami ciekłymi).',
    legal_basis: 'Art. 61 KPA / ustawa Prawo Energetyczne',
  },
  {
    id: 'ev-9',
    case_id: 'case-4',
    event_type: 'wezwanie',
    event_date: demoDate('2026-01-20'),
    source_channel: 'ePUAP',
    legal_effect: 'zawieszenie',
    notes: 'Wezwanie do wyjaśnienia struktury kapitałowej spółki.',
    legal_basis: 'Art. 64 § 2 KPA',
  },
  {
    id: 'ev-10',
    case_id: 'case-4',
    event_type: 'uzupelnienie',
    event_date: demoDate('2026-01-22'),
    source_channel: 'ePUAP',
    legal_effect: 'reset',
    notes: 'Przedłożenie pełnej listy udziałowców z dokumentacją.',
    legal_basis: 'Art. 61a KPA',
  },
  {
    id: 'ev-11',
    case_id: 'case-4',
    event_type: 'decyzja',
    event_date: demoDate('2026-03-18'),
    source_channel: 'ePUAP',
    legal_effect: 'brak',
    notes: 'Wydanie pozytywnej decyzji koncesyjnej nr DPE/45/2026.',
    legal_basis: 'Art. 104 KPA',
    attachmentName: 'Decyzja_Koncesyjna_URE.pdf',
  },
  {
    id: 'ev-12',
    case_id: 'case-4',
    event_type: 'zakonczenie',
    event_date: demoDate('2026-03-24'),
    legal_effect: 'brak',
    notes: 'Zrzeczenie się prawa do odwołania skutkujące natychmiastową ostatecznością decyzji.',
    legal_basis: 'Art. 127a KPA',
  },
];

export const mockResolutions: Resolution[] = [
  {
    id: 'res-1',
    company_id: 'co-1',
    title: 'Uchwała Zarządu nr 1/2026 ws. zaciągnięcia kredytu obrotowego',
    body: 'Zarząd IMEX POLSKA Sp. z o.o. wyraża zgodę na zaciągnięcie kredytu obrotowego w banku PKO BP S.A. do kwoty 150 000,00 PLN ze stopą WIBOR 3M na sfinansowanie bieżącej działalności gospodarczej oraz upoważnia Prezesa Zarządu Jana Kowalskiego do podpisania stosownej umowy.',
    meeting_date: demoDate('2026-05-15'),
    status: 'przyjęta',
    votes_for: 2,
    votes_against: 0,
    abstained: 0,
    type: 'Zarządu',
    sign_date: demoDate('2026-05-15'),
  },
  {
    id: 'res-2',
    company_id: 'co-1',
    title: 'Uchwała Zgromadzenia Wspólników nr 3/2026 ws. przeznaczenia zysku za rok 2025',
    body: 'Zwyczajne Zgromadzenie Wspólników IMEX POLSKA Sp. z o.o. postanawia wynik finansowy netto za rok obrotowy 2025 w wysokości 85 412,00 PLN podzielić w następujący sposób: kwotę 50 000,00 PLN przeznaczyć na wypłatę dywidendy dla wspólników proporcjonalnie do posiadanych udziałów, a kwotę 35 412,00 PLN przeznaczyć na kapitał rezerwowy spółki.',
    meeting_date: demoDate('2026-06-15'),
    status: 'szkic',
    votes_for: 0,
    votes_against: 0,
    abstained: 0,
    type: 'Zgromadzenia Wspólników',
  },
  {
    id: 'res-3',
    company_id: 'co-2',
    title: 'Uchwała Zgromadzenia Wspólników nr 1/2026 ws. zmiany siedziby spółki',
    body: 'Nadzwyczajne Zgromadzenie Wspólników Kapitał Invest Sp. z o.o. uchwala zmianę § 2 Umowy Spółki, poprzez nadanie mu brzmienia: "Siedzibą spółki jest miasto Wrocław". Zgromadzenie upoważnia Zarząd do zgłoszenia zmiany do sądu rejestrowego.',
    meeting_date: demoDate('2026-05-20'),
    status: 'przyjęta',
    votes_for: 100, // Janusz ma 100 udziałów
    votes_against: 0,
    abstained: 0,
    type: 'Zgromadzenia Wspólników',
    sign_date: demoDate('2026-05-20'),
  },
];

export const mockMeetings: Meeting[] = [
  {
    id: 'meet-1',
    company_id: 'co-1',
    title: 'Zwyczajne Zgromadzenie Wspólników za rok 2025',
    meeting_date: demoDate('2026-06-15 11:00'),
    agenda: [
      '1. Otwarcie zgromadzenia i wybór Przewodniczącego.',
      '2. Stwierdzenie prawidłowości zwołania zgromadzenia i jego zdolności do podejmowania uchwał.',
      '3. Rozpatrzenie i zatwierdzenie sprawozdania finansowego spółki za rok obrotowy 2025.',
      '4. Podjęcie uchwały o przeznaczeniu zysku lub pokryciu straty.',
      '5. Udzielenie absolutorium członkom Zarządu z wykonania obowiązków w roku 2025.',
      '6. Zamknięcie obrad.',
    ],
    status: 'planowane',
    attendance_list: ['Jan Kowalski', 'Anna Nowak'],
  },
  {
    id: 'meet-2',
    company_id: 'co-2',
    title: 'Nadzwyczajne Zgromadzenie Wspólników - Zmiana Siedziby',
    meeting_date: demoDate('2026-05-20 14:00'),
    agenda: [
      '1. Otwarcie i sporządzenie listy obecności.',
      '2. Omówienie propozycji zmiany siedziby spółki do Wrocławia.',
      '3. Głosowanie nad zmianą umowy spółki w formie aktu notarialnego.',
      '4. Wolne wnioski i zamknięcie zgromadzenia.',
    ],
    status: 'odbyte',
    attendance_list: ['Janusz Tracz'],
    minutes: 'Zgromadzenie odbyło się w kancelarii notarialnej we Wrocławiu. Zgromadzenie jednogłośnie przyjęło uchwałę nr 1/2026 w sprawie zmiany siedziby spółki.',
  },
];

export const mockPowersOfAttorney: PowerOfAttorney[] = [
  {
    id: 'poa-1',
    company_id: 'co-1',
    name: 'Piotr Nowak',
    appointee: 'Kancelaria Radców Prawnych Nowak & Partnerzy',
    scope: 'Pełnomocnictwo ogólne do reprezentowania spółki przed wszystkimi organami administracji publicznej oraz sądami administracyjnymi w sprawach KPA.',
    valid_from: '2025-01-01',
    valid_to: '',
    status: 'Aktywne',
  },
  {
    id: 'poa-2',
    company_id: 'co-2',
    name: 'Marek Grabowski',
    appointee: 'Osoba fizyczna - prokurent samoistny',
    scope: 'Prokura samoistna wpisana do rejestru przedsiębiorców KRS.',
    valid_from: '2024-06-10',
    valid_to: '',
    status: 'Aktywne',
  },
];

export const mockCyclicalDuties: CyclicalDuty[] = [
  {
    id: 'duty-1',
    company_id: 'co-1',
    title: 'Zatwierdzenie sprawozdania finansowego za 2025',
    category: 'Sprawozdanie Finansowe',
    due_date: demoDate('2026-06-30'),
    status: 'Oczekuje',
    frequency: 'Rocznie',
  },
  {
    id: 'duty-2',
    company_id: 'co-1',
    title: 'Złożenie deklaracji rocznej CIT-8',
    category: 'Podatki',
    due_date: demoDate('2026-03-31'),
    status: 'Zrobione',
    frequency: 'Rocznie',
  },
  {
    id: 'duty-3',
    company_id: 'co-2',
    title: 'Zgłoszenie/Aktualizacja danych w CRBR we Wrocławiu',
    category: 'Inne',
    due_date: demoDate('2026-06-05'), // Wymaga reakcji w ciągu 5 dni
    status: 'Oczekuje',
    frequency: 'Jednorazowo (zmiana siedziby)',
  },
  {
    id: 'duty-4',
    company_id: 'co-1',
    title: 'Opłata zaliczki na podatek dochodowy za maj',
    category: 'Podatki',
    due_date: demoDate('2026-06-20'),
    status: 'Oczekuje',
    frequency: 'Miesięcznie',
  },
  {
    id: 'duty-5',
    company_id: 'co-1',
    title: 'Opłata podatku od nieruchomości za II kwartał',
    category: 'Podatki',
    due_date: demoDate('2026-05-15'),
    status: 'Zrobione',
    frequency: 'Kwartalnie',
  },
];

export const mockTemplates: Template[] = [
  {
    id: 'temp-1',
    title: 'Ponaglenie na bezczynność urzędu (Art. 37 KPA)',
    description: 'Pismo na bezczynność (sprawa niezałatwiona w terminie z art. 35 KPA lub przepisu szczególnego) albo przewlekłość postępowania (art. 37 § 1 KPA). Składa się je do organu wyższego stopnia za pośrednictwem organu prowadzącego sprawę.',
    category: 'KPA',
    content: `Miejscowość: {miejscowosc}, Dnia: {data} r.

Wnoszący ponaglenie:
{spolka}
{krs_nip}
Adres siedziby: {adres_siedziby}

Do organu wyższego stopnia:
{organ_wyzszy}
(np. Samorządowe Kolegium Odwoławcze / Wojewoda)
za pośrednictwem organu prowadzącego sprawę:
{organ_prowadzacy}
(Organ, który dopuścił się zwłoki)

Sygnatura sprawy: {sygnatura}


PONAGLENIE
Na podstawie art. 37 § 1 pkt 1 i pkt 2 Kodeksu postępowania administracyjnego, wnoszę ponaglenie na:

[ ] bezczynność organu
[ ] przewlekłe prowadzenie postępowania

przez organ prowadzący sprawę tj. {organ_prowadzacy}, w sprawie dotyczącej {przedmiot_sprawy}, wniesionej w dniu {data_wniesienia} r.

UZASADNIENIE
Spółka złożyła wniosek wszczynający postępowanie w dniu {data_wniesienia} r. Zgodnie z art. 35 § 3 KPA sprawy powinny być załatwiane bez zbędnej zwłoki, nie później niż w ciągu miesiąca, a sprawy szczególnie skomplikowane nie później niż w ciągu dwóch miesięcy od dnia wszczęcia postępowania, chyba że przepis szczególny przewiduje inny termin.

Termin na załatwienie przedmiotowej sprawy upłynął w dniu {data_terminu} r. Do dnia dzisiejszego organ nie wydał merytorycznego rozstrzygnięcia, a także nie zawiadomił należycie w myśl art. 36 KPA o przyczynach zwłoki i nie wskazał nowego, uzasadnionego terminu załatwienia sprawy. Działanie organu narusza zasady ogólne KPA, w tym zasadę szybkości i prostoty postępowania (art. 12 KPA) oraz zasadę pogłębiania zaufania obywateli do organów państwa (art. 8 KPA).

Mając na uwadze powyższe, wnoszę o stwierdzenie, że organ dopuścił się bezczynności / przewlekłego prowadzenia postępowania, oraz o zobowiązanie organu do załatwienia sprawy w wyznaczonym terminie (art. 37 § 6 KPA).


..........................................................
(podpisy zarządu zgodnie z reprezentacją)`,
  },
  {
    id: 'temp-2',
    title: 'Odpowiedź na wezwanie do uzupełnienia braków',
    description: 'Przykładowe pismo przewodnie będące reakcją na wezwanie organu w trybie art. 64 § 2 KPA.',
    category: 'KPA',
    content: `Miejscowość: {miejscowosc}, Dnia: {data} r.

Nadawca:
{spolka}
(Spółka z o.o.)
Adres siedziby: {adres_siedziby}

Do organu:
{organ_prowadzacy}
(Nazwa urzędu, np. Starostwo Powiatowe)
Wydział: {wydzial}

Sygnatura sprawy: {sygnatura}


ODPOWIEDŹ NA WEZWANIE DO UZUPEŁNIENIA BRAKÓW FORMALNYCH

W odpowiedzi na wezwanie z dnia {data_wezwania} r. (doręczone dnia {data_doreczenia} r.) do usunięcia braków formalnych wniosku w sprawie {przedmiot_sprawy}, działając w imieniu spółki {spolka}, przedkładam w ustawowym terminie 7 dni:

1. {brak_1}
2. {brak_2}
3. {brak_3}

Wobec powyższego, wniosek spełnia wymogi o których mowa w odpowiednich przepisach i wnoszę o sprawne przystąpienie do merytorycznego rozstrzygnięcia sprawy.


..........................................................
(podpisy zarządu zgodnie z reprezentacją)`,
  },
  {
    id: 'temp-3',
    title: 'Zawiadomienie o Zgromadzeniu Wspólników Sp. z o.o.',
    description: 'Zawiadomienie wysyła się listami poleconymi lub przesyłkami kurierskimi co najmniej dwa tygodnie przed zgromadzeniem; pocztą elektroniczną wyłącznie do wspólnika, który uprzednio wyraził na to pisemną zgodę i podał adres e-mail (art. 238 § 1 KSH). Przy zmianie umowy spółki podaje się istotne postanowienia proponowanych zmian (art. 238 § 2 KSH).',
    category: 'Zgromadzenia',
    content: `{miejscowosc}, Dnia: {data} r.

Wspólnik Spółki:
Szanowny Pan / Szanowna Pani
{nadawca_imie}
Adres: {nadawca_adres}


ZAWIADOMIENIE
O ZWOŁANIU ZWYCZAJNEGO / NADZWYCZAJNEGO ZGROMADZENIA WSPÓLNIKÓW

Działając na podstawie art. 238 Kodeksu spółek handlowych oraz zgodnie z postanowieniami Umowy Spółki, Zarząd spółki {spolka} z siedzibą w {adres_siedziby} wpisanej do rejestru przedsiębiorców KRS pod nr {krs_nr}, zwołuje:

Zwyczajne / Nadzwyczajne Zgromadzenie Wspólników,
które odbędzie się w dniu {data_zgromadzenia} r. o godzinie {godzina_zgromadzenia} w {miejsce_zgromadzenia}.

Proponowany porządek obrad:
1. Otwarcie obrad Zgromadzenia Wspólników.
2. Wybór Przewodniczącego Zgromadzenia.
3. Stwierdzenie prawidłowości zwołania Zgromadzenia oraz jego zdolności do podejmowania uchwał.
4. Przedstawienie i rozpatrzenie sprawozdania finansowego spółki za ubiegły rok obrotowy.
5. Podjęcie uchwały ws. przeznaczenia zysku wygenerowanego przez Spółkę.
6. Podjęcie uchwał w sprawie udzielenia absolutorium Zarządowi.
7. Wolne wnioski.
8. Zamknięcie obrad Zgromadzenia.

Istotne postanowienia proponowanych zmian umowy spółki (wypełnić, jeżeli porządek obrad obejmuje zmianę umowy spółki — art. 238 § 2 KSH):
{zmiany_umowy}


..........................................................
Za Zarząd Spółki (podpisy)`,
  },
  {
    id: 'temp-4',
    title: 'Uchwała ZZW w sprawie zatwierdzenia sprawozdania finansowego',
    description: 'Uchwała zwyczajnego zgromadzenia wspólników w sprawie zatwierdzenia sprawozdania finansowego (art. 231 § 2 pkt 1 KSH). ZZW odbywa się w ciągu 6 miesięcy po zakończeniu roku obrotowego; zatwierdzone sprawozdanie składa się do Repozytorium Dokumentów Finansowych KRS w ciągu 15 dni od zatwierdzenia (art. 69 ust. 1 ustawy o rachunkowości).',
    category: 'Korporacyjne',
    content: `UCHWAŁA NR {nr_uchwaly}/{rok_uchwaly}
Zwyczajnego Zgromadzenia Wspólników spółki
{spolka}
z dnia {data} r.

w sprawie zatwierdzenia sprawozdania finansowego spółki za rok obrotowy {rok_obrotowy}

Działając na podstawie art. 231 § 2 pkt 1 Kodeksu spółek handlowych oraz postanowień Umowy Spółki, Zwyczajne Zgromadzenie Wspólników uchwala, co następuje:

§ 1
Zatwierdza się sprawozdanie finansowe Spółki za rok obrotowy {rok_obrotowy} obejmujące:
1. Bilans sporządzony na dzień {data_bilansu} r. wykazujący sumę aktywów i pasywów w wysokości {suma_aktywow} PLN.
2. Rachunek zysków i strat za rok obrotowy wykazujący zysk/stratę netto w wysokości {zysk_strata} PLN.
3. Informację dodatkową.

§ 2
Uchwała wchodzi w życie z dniem podjęcia.

Głosowanie:
głosów „za”: {glosy_za}
głosów „przeciw”: {glosy_przeciw}
głosów „wstrzymujących się”: {glosy_wstrzymane}
Uchwała została podjęta / nie została podjęta.


Przewodniczący Zgromadzenia:                           Protokolant:
................................................        ................................`,
  },
];
