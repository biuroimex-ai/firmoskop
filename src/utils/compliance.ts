/**
 * S11: E-ubezpieczenia i e-przeglądy.
 * Katalog obowiązkowych przeglądów, obliczanie terminów i raport gotowości
 * dla ubezpieczyciela i banku (ochrona majątku jako warunek kredytu obrotowego).
 *
 * WAŻNE: okresy są domyślnymi minimami z przepisów ogólnych. Producent urządzenia,
 * ubezpieczyciel lub bank mogą wymagać częstszych przeglądów — okres zmienia się w każdym przeglądzie.
 */
import { Company, Inspection, InsurancePolicy } from '../types';

export interface CatalogItem {
  key: string;
  label: string;
  months: number;
  basis: string;
  group: 'ppoż.' | 'budynek' | 'BHP' | 'dozór' | 'inne';
}

export const INSPECTION_CATALOG: CatalogItem[] = [
  { key: 'gasnice', label: 'Gaśnice — przegląd i konserwacja', months: 12, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r. w sprawie ochrony ppoż. budynków: wg producenta, nie rzadziej niż raz w roku (wielu producentów wymaga co 6 mies.).' },
  { key: 'hydranty', label: 'Hydranty i zawory hydrantowe', months: 12, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r.: nie rzadziej niż raz w roku; węże — próba ciśnieniowa co 5 lat (PN-EN 671-3).' },
  { key: 'ssp', label: 'System sygnalizacji pożarowej (SSP)', months: 12, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r.: wg producenta, nie rzadziej niż raz w roku; producenci i ubezpieczyciele często wymagają przeglądów kwartalnych.' },
  { key: 'oswietlenie', label: 'Oświetlenie awaryjne i ewakuacyjne', months: 12, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r.: urządzenia ppoż. — nie rzadziej niż raz w roku.' },
  { key: 'oddymianie', label: 'Klapy dymowe, oddymianie, drzwi ppoż.', months: 12, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r.: urządzenia ppoż. — nie rzadziej niż raz w roku.' },
  { key: 'ibp', label: 'Instrukcja bezpieczeństwa pożarowego — aktualizacja', months: 24, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r.: aktualizacja instrukcji nie rzadziej niż raz na 2 lata.' },
  { key: 'ewakuacja', label: 'Praktyczne sprawdzenie ewakuacji (obiekty > 50 osób)', months: 24, group: 'ppoż.', basis: 'Rozp. MSWiA z 7.06.2010 r. (wytyczne KG PSP): co najmniej raz na 2 lata.' },
  { key: 'pb_roczna', label: 'Kontrola roczna budynku (w tym instalacja gazowa i kominy)', months: 12, group: 'budynek', basis: 'Prawo budowlane, art. 62 ust. 1 pkt 1: co najmniej raz w roku.' },
  { key: 'pb_5letnia', label: 'Kontrola 5-letnia budynku i instalacji elektrycznej / piorunochronnej', months: 60, group: 'budynek', basis: 'Prawo budowlane, art. 62 ust. 1 pkt 2: co najmniej raz na 5 lat.' },
  { key: 'pb_polroczna', label: 'Kontrola półroczna obiektu wielkopowierzchniowego', months: 6, group: 'budynek', basis: 'Prawo budowlane, art. 62 ust. 1 pkt 3: dwa razy w roku (do 31 maja i do 30 listopada) — budynki o powierzchni zabudowy > 2000 m² lub inne obiekty o powierzchni dachu > 1000 m².' },
  { key: 'kominy', label: 'Przewody kominowe i wentylacyjne (kominiarz)', months: 12, group: 'budynek', basis: 'Rozp. MSWiA z 7.06.2010 r.: wentylacyjne — raz w roku; dymowe i spalinowe częściej (paliwa stałe — co kwartał).' },
  { key: 'bhp_szkolenia', label: 'Szkolenia okresowe BHP pracowników', months: 36, group: 'BHP', basis: 'Rozp. MGiP w sprawie szkolenia BHP: stanowiska robotnicze co 3 lata (prace szczególnie niebezpieczne co rok), administracyjno-biurowe co 6 lat, pracodawcy i kierownicy co 5 lat.' },
  { key: 'bhp_badania', label: 'Badania okresowe pracowników', months: 24, group: 'BHP', basis: 'Kodeks pracy, art. 229: termin wskazuje lekarz medycyny pracy w orzeczeniu.' },
  { key: 'udt', label: 'Urządzenia pod dozorem UDT (wózki, dźwigi, zbiorniki)', months: 12, group: 'dozór', basis: 'Ustawa o dozorze technicznym: badania w terminach z decyzji UDT (zwykle co rok).' },
  { key: 'inne', label: 'Inny przegląd', months: 12, group: 'inne', basis: 'Okres według umowy, producenta lub wymogów ubezpieczyciela.' },
];

export const BASIC_SET = ['gasnice', 'hydranty', 'ibp', 'pb_roczna', 'pb_5letnia', 'bhp_szkolenia'];

export const POLICY_TYPES = ['Mienie (majątek)', 'OC działalności', 'Flota pojazdów', 'Utrata zysku (BI)', 'D&O (członkowie zarządu)', 'Cyber', 'Grupowe pracowników', 'Inne'];

export const catalogItem = (key: string): CatalogItem => INSPECTION_CATALOG.find((c) => c.key === key) || INSPECTION_CATALOG[INSPECTION_CATALOG.length - 1];

const toTime = (iso: string): number => Date.parse(iso.slice(0, 10) + 'T00:00:00Z');
export const daysUntil = (iso: string, today: string): number => Math.round((toTime(iso) - toTime(today)) / 86400000);

export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}

export type ItemStatus = 'aktualny' | 'wkrótce' | 'przeterminowany' | 'brak';

export const nextDue = (i: Inspection): string | null => (i.lastDate ? addMonths(i.lastDate, i.intervalMonths) : null);

export function inspectionStatus(i: Inspection, today: string): ItemStatus {
  const next = nextDue(i);
  if (!next) return 'brak';
  const d = daysUntil(next, today);
  if (d < 0) return 'przeterminowany';
  if (d <= 30) return 'wkrótce';
  return 'aktualny';
}

export function policyStatus(p: InsurancePolicy, today: string): ItemStatus {
  if (!p.endDate) return 'brak';
  const d = daysUntil(p.endDate, today);
  if (d < 0) return 'przeterminowany';
  if (d <= 30) return 'wkrótce';
  return 'aktualny';
}

export const STATUS_LABEL: Record<ItemStatus, string> = {
  aktualny: 'Aktualny',
  'wkrótce': 'Do 30 dni',
  przeterminowany: 'Przeterminowany',
  brak: 'Brak daty',
};

export interface Readiness {
  level: 'gotowa' | 'uwaga' | 'ryzyko';
  title: string;
  score: number;
  counts: Record<ItemStatus, number>;
  activePolicies: number;
  issues: string[];
}

/** Ocena gotowości spółki na kontrolę ubezpieczyciela / wymogi banku. */
export function assessReadiness(c: Company, today: string): Readiness {
  const inspections = c.inspections || [];
  const policies = c.policies || [];
  const counts: Record<ItemStatus, number> = { aktualny: 0, 'wkrótce': 0, przeterminowany: 0, brak: 0 };
  const issues: string[] = [];
  for (const i of inspections) {
    const s = inspectionStatus(i, today);
    counts[s]++;
    const where = i.objectName ? ' (' + i.objectName + ')' : '';
    if (s === 'przeterminowany') issues.push('Przeterminowany przegląd: ' + i.label + where + ' — termin minął ' + nextDue(i) + '.');
    if (s === 'brak') issues.push('Brak daty ostatniego przeglądu: ' + i.label + where + '.');
    if (s === 'wkrótce') issues.push('Zbliża się termin: ' + i.label + where + ' — do ' + nextDue(i) + '.');
  }
  const active = policies.filter((p) => policyStatus(p, today) !== 'przeterminowany' && (!p.startDate || daysUntil(p.startDate, today) <= 0));
  for (const p of policies) {
    const s = policyStatus(p, today);
    if (s === 'przeterminowany') issues.push('Polisa wygasła: ' + p.type + ' (' + p.insurer + ', nr ' + p.number + ') — ' + p.endDate + '.');
    if (s === 'wkrótce') issues.push('Polisa wygasa wkrótce: ' + p.type + ' (' + p.insurer + ') — ' + p.endDate + '. Rozpocznij wznowienie.');
    for (const key of p.requiredInspections || []) {
      const matching = inspections.filter((i) => i.kind === key);
      if (!matching.length) issues.push('Ubezpieczyciel (' + p.insurer + ') wymaga przeglądu „' + catalogItem(key).label + '”, którego nie ma w rejestrze.');
      else if (matching.some((i) => inspectionStatus(i, today) === 'przeterminowany' || inspectionStatus(i, today) === 'brak'))
        issues.push('Warunek polisy ' + p.insurer + ' niespełniony: „' + catalogItem(key).label + '” jest nieaktualny.');
    }
  }
  if (!policies.some((p) => /Mienie/.test(p.type) && policyStatus(p, today) !== 'przeterminowany')) {
    issues.unshift('Brak aktywnej polisy mienia — banki zwykle wymagają jej (z cesją praw) przy kredycie obrotowym.');
  }
  const total = inspections.length;
  const score = total ? Math.round(((counts.aktualny + counts['wkrótce'] * 0.5) / total) * 100) : 0;
  const hardIssues = counts.przeterminowany + counts.brak + policies.filter((p) => policyStatus(p, today) === 'przeterminowany').length;
  const missingProperty = !policies.some((p) => /Mienie/.test(p.type) && policyStatus(p, today) !== 'przeterminowany');
  let level: Readiness['level'] = 'gotowa';
  if (hardIssues > 0 || missingProperty || !total) level = 'ryzyko';
  else if (counts['wkrótce'] > 0 || policies.some((p) => policyStatus(p, today) === 'wkrótce')) level = 'uwaga';
  const title =
    level === 'gotowa' ? 'Gotowa do kontroli ubezpieczyciela i banku' : level === 'uwaga' ? 'Gotowa z zastrzeżeniem — zbliżają się terminy' : 'Ryzyko odmowy ochrony lub kredytu';
  return { level, title, score, counts, activePolicies: active.length, issues };
}

const esc = (s: string): string => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Raport gotowości w HTML — do wydruku lub zapisu jako PDF z przeglądarki. */
export function readinessReportHtml(c: Company, today: string): string {
  const r = assessReadiness(c, today);
  const color = r.level === 'gotowa' ? '#047857' : r.level === 'uwaga' ? '#b45309' : '#b91c1c';
  const pol = (c.policies || [])
    .map(
      (p) =>
        '<tr><td>' + esc(p.type) + '</td><td>' + esc(p.insurer) + '</td><td>' + esc(p.number) + '</td><td>' + esc(p.startDate || '') + ' – ' + esc(p.endDate || '') +
        '</td><td>' + (p.sumInsured ? p.sumInsured.toLocaleString('pl-PL') + ' zł' : '') + '</td><td>' + esc(p.bankAssignment || '') + '</td><td>' + STATUS_LABEL[policyStatus(p, today)] + '</td></tr>'
    )
    .join('');
  const ins = (c.inspections || [])
    .map(
      (i) =>
        '<tr><td>' + esc(i.label) + '</td><td>' + esc(i.objectName || '') + '</td><td>' + esc(i.lastDate || '—') + '</td><td>' + (nextDue(i) || '—') + '</td><td>' + esc(i.contractor || '') +
        '</td><td>' + STATUS_LABEL[inspectionStatus(i, today)] + '</td></tr>'
    )
    .join('');
  return (
    '<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Raport gotowości — ' + esc(c.name) + '</title>' +
    '<style>body{font-family:Arial,Helvetica,sans-serif;color:#111827;margin:32px;font-size:13px}h1{color:#003E7C;font-size:20px;margin:0}' +
    'h2{color:#02569A;font-size:15px;margin-top:24px}table{border-collapse:collapse;width:100%;margin-top:6px}th,td{border:1px solid #d1d5db;padding:6px;text-align:left;vertical-align:top}' +
    'th{background:#EAF5FC}.badge{display:inline-block;padding:4px 10px;border-radius:12px;color:#fff;background:' + color + ';font-weight:bold}.muted{color:#4b5563}</style></head><body>' +
    '<h1>Raport gotowości: ubezpieczenia i przeglądy</h1><p class="muted">Firmoskop · stan na ' + esc(today) + '</p>' +
    '<p><strong>' + esc(c.name) + '</strong><br>KRS ' + esc(c.krs) + ' · NIP ' + esc(c.nip) + ' · REGON ' + esc(c.regon) + '<br>' + esc(c.address) + '</p>' +
    '<p><span class="badge">' + esc(r.title) + '</span> &nbsp; Aktualność przeglądów: <strong>' + r.score + '%</strong> · aktywne polisy: <strong>' + r.activePolicies + '</strong></p>' +
    '<h2>Uwagi</h2>' + (r.issues.length ? '<ul>' + r.issues.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p>Brak uwag.</p>') +
    '<h2>Polisy</h2><table><tr><th>Rodzaj</th><th>Ubezpieczyciel</th><th>Nr polisy</th><th>Okres</th><th>Suma ubezp.</th><th>Cesja</th><th>Status</th></tr>' + (pol || '<tr><td colspan="7">Brak polis</td></tr>') + '</table>' +
    '<h2>Przeglądy i kontrole</h2><table><tr><th>Przegląd</th><th>Obiekt</th><th>Ostatni</th><th>Następny</th><th>Wykonawca</th><th>Status</th></tr>' + (ins || '<tr><td colspan="6">Brak przeglądów</td></tr>') + '</table>' +
    '<p class="muted" style="margin-top:24px">Okresy przeglądów wg przepisów ogólnych (rozp. MSWiA z 7.06.2010 r., Prawo budowlane art. 62, przepisy BHP). Producent, ubezpieczyciel lub bank mogą wymagać częstszych przeglądów. Raport ma charakter informacyjny.</p>' +
    '</body></html>'
  );
}
