/**
 * S10: Pobieranie danych spółki z rejestrów publicznych:
 *  - KRS (Ministerstwo Sprawiedliwości, Otwarte API KRS — odpis aktualny),
 *  - Wykaz podatników VAT („biała lista”, Ministerstwo Finansów).
 * Do rejestrów wysyłany jest wyłącznie numer KRS lub NIP. Oba API są publiczne i bezpłatne.
 * Uwaga: API KRS anonimizuje dane osób fizycznych (np. „M****** P***”) — te pola trzeba uzupełnić ręcznie.
 */
import { BoardMember, Shareholder } from '../types';

export interface RegistryInfo {
  fetchedAt: string;
  sources: ('KRS' | 'MF')[];
  stateAsOf?: string;
  legalForm?: string;
  representation?: string;
  eDeliveryAddress?: string;
  vatStatus?: string;
  bankAccounts?: string[];
  registrationDate?: string;
  lastEntryDate?: string;
  fiscalYearEnd?: string;
  personalDataMasked?: boolean;
}

export interface RegistryCompany {
  name?: string;
  krs?: string;
  nip?: string;
  regon?: string;
  address?: string;
  capital?: number;
  shareholders: Shareholder[];
  board: BoardMember[];
  registry: RegistryInfo;
  warnings: string[];
}

const KRS_URL = 'https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/';
const MF_URL = 'https://wl-api.mf.gov.pl/api/search/nip/';

/**
 * Zapytanie GET zwracające JSON. Celowo XMLHttpRequest zamiast fetch: środowisko podglądu
 * AI Studio podmienia fetch na własny pośrednik, który nie obsługuje zewnętrznych rejestrów.
 */
function getJson(url: string, timeoutMs = 15000): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.onload = () => {
      let json: any = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* odpowiedź nie jest JSON */
      }
      resolve({ status: xhr.status, json });
    };
    xhr.onerror = () => reject(new Error('Brak połączenia z rejestrem. Sprawdź internet.'));
    xhr.ontimeout = () => reject(new Error('Rejestr nie odpowiedział w ciągu ' + Math.round(timeoutMs / 1000) + ' s. Spróbuj ponownie.'));
    xhr.send();
  });
}

export const digitsOnly = (v: string): string => (v || '').replace(/\D/g, '');

/** Ustala, czy wpisany numer to KRS czy NIP. */
export function detectIdType(raw: string): 'KRS' | 'NIP' | null {
  const d = digitsOnly(raw);
  if (d.length > 10 || d.length === 0) return null;
  if (d.length < 10 || d.startsWith('0000')) return 'KRS';
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = w.reduce((acc, wi, i) => acc + wi * Number(d[i]), 0);
  return sum % 11 === Number(d[9]) ? 'NIP' : 'KRS';
}

const LEGAL_FORMS: [RegExp, string][] = [
  [/SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ SPÓŁKA KOMANDYTOWA/i, 'Sp. z o.o. Sp.k.'],
  [/SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ/i, 'Sp. z o.o.'],
  [/PROSTA SPÓŁKA AKCYJNA/i, 'P.S.A.'],
  [/SPÓŁKA KOMANDYTOWO-AKCYJNA/i, 'S.K.A.'],
  [/SPÓŁKA AKCYJNA/i, 'S.A.'],
  [/SPÓŁKA KOMANDYTOWA/i, 'Sp.k.'],
  [/SPÓŁKA JAWNA/i, 'Sp.j.'],
  [/SPÓŁKA PARTNERSKA/i, 'Sp.p.'],
];

export function shortenName(name: string): string {
  let n = (name || '').trim();
  for (const [re, short] of LEGAL_FORMS) {
    if (re.test(n)) {
      n = n.replace(re, short);
      break;
    }
  }
  return n.replace(/\s+/g, ' ');
}

const ACRONYMS: Record<string, string> = { llc: 'LLC', ltd: 'Ltd', inc: 'Inc.', gmbh: 'GmbH', bv: 'B.V.', ag: 'AG', se: 'SE', plc: 'PLC', sarl: 'SARL', nv: 'N.V.', sa: 'S.A.' };

const titleCase = (s: string): string =>
  (s || '')
    .toLowerCase()
    .replace(/(^|[\s\-(\/])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase())
    .replace(/\b(\p{L}+)\b/gu, (w) => ACRONYMS[w.toLowerCase()] || w);

function formatAddress(a: any): string | undefined {
  if (!a) return undefined;
  let street = a.ulica ? titleCase(a.ulica) : '';
  if (street && !/^(ul\.|al\.|pl\.|os\.|rondo|aleja|plac|osiedle|skwer|bulwar)/i.test(street)) street = 'ul. ' + street;
  street = street.replace(/^Ul\. /, 'ul. ').replace(/^Al\. /, 'al. ').replace(/^Pl\. /, 'pl. ').replace(/^Os\. /, 'os. ');
  const number = [a.nrDomu, a.nrLokalu].filter(Boolean).join('/');
  const city = titleCase(a.miejscowosc || a.poczta || '');
  const first = street ? street + ' ' + number : titleCase(a.miejscowosc || '') + ' ' + number;
  return (first.trim() + ', ' + [a.kodPocztowy, city].filter(Boolean).join(' ')).trim();
}

const parseAmount = (s: string): number => Number(String(s || '0').replace(/[\s.]/g, '').replace(',', '.')) || 0;

function parseShares(text: string): { shares: number; total: number } {
  const m = String(text || '').match(/(\d[\d\s.]*)\s+UDZIA\S*.*?WARTO\S*\s+([\d\s.]+,\d{2})/i);
  if (!m) return { shares: 0, total: 0 };
  return { shares: Number(m[1].replace(/[\s.]/g, '')) || 0, total: parseAmount(m[2]) };
}

const isMasked = (s: string): boolean => /\*/.test(s || '');

const krsDate = (s?: string): string | undefined => {
  const m = String(s || '').match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  return m ? m[3] + '-' + m[2] + '-' + m[1] : undefined;
};

async function fetchKrsRaw(krs: string): Promise<any> {
  for (const rejestr of ['P', 'S']) {
    const res = await getJson(KRS_URL + krs + '?rejestr=' + rejestr + '&format=json');
    if (res.status === 200 && res.json) return res.json;
    if (res.status !== 404) throw new Error('Rejestr KRS odpowiedział błędem (' + res.status + '). Spróbuj ponownie później.');
  }
  throw new Error('Nie znaleziono podmiotu o numerze KRS ' + krs + '.');
}

async function fetchMfRaw(nip: string): Promise<any> {
  const today = new Date().toISOString().slice(0, 10);
  const res = await getJson(MF_URL + nip + '?date=' + today);
  const json = res.json || {};
  if (res.status !== 200) throw new Error(json.message || 'Biała lista MF odpowiedziała błędem (' + res.status + ').');
  return json.result;
}

/** Pobiera dane z KRS i białej listy MF na podstawie numeru KRS lub NIP. */
export async function lookupCompany(raw: string): Promise<RegistryCompany> {
  const type = detectIdType(raw);
  if (!type) throw new Error('Wpisz numer KRS (do 10 cyfr) albo NIP (10 cyfr).');
  const out: RegistryCompany = { shareholders: [], board: [], registry: { fetchedAt: new Date().toISOString(), sources: [] }, warnings: [] };
  let krs = type === 'KRS' ? digitsOnly(raw).padStart(10, '0') : '';
  let nip = type === 'NIP' ? digitsOnly(raw) : '';

  // 1) Biała lista (gdy znamy NIP) — podaje też numer KRS
  let mf: any = null;
  if (nip) {
    try {
      mf = await fetchMfRaw(nip);
      if (mf && mf.subject && mf.subject.krs) krs = mf.subject.krs;
    } catch (e) {
      out.warnings.push('Biała lista MF: ' + (e instanceof Error ? e.message : 'brak odpowiedzi'));
    }
  }

  // 2) KRS
  if (krs) {
    try {
      const j = await fetchKrsRaw(krs);
      const head = j.odpis.naglowekA || {};
      const d = j.odpis.dane || {};
      const d1 = d.dzial1 || {};
      const p = d1.danePodmiotu || {};
      out.registry.sources.push('KRS');
      out.krs = head.numerKRS || krs;
      out.name = shortenName(p.nazwa || '');
      out.registry.legalForm = p.formaPrawna ? p.formaPrawna.charAt(0) + p.formaPrawna.slice(1).toLowerCase() : undefined;
      out.nip = (p.identyfikatory && p.identyfikatory.nip) || out.nip;
      const regon = (p.identyfikatory && p.identyfikatory.regon) || '';
      out.regon = regon.length === 14 && regon.endsWith('00000') ? regon.slice(0, 9) : regon || undefined;
      const sa = d1.siedzibaIAdres || {};
      out.address = formatAddress(sa.adres);
      out.registry.eDeliveryAddress = sa.adresDoDoreczenElektronicznychWpisanyDoBAE || undefined;
      out.capital = d1.kapital && d1.kapital.wysokoscKapitaluZakladowego ? parseAmount(d1.kapital.wysokoscKapitaluZakladowego.wartosc) : undefined;
      out.registry.stateAsOf = krsDate(head.stanZDnia);
      out.registry.registrationDate = krsDate(head.dataRejestracjiWKRS);
      out.registry.lastEntryDate = krsDate(head.dataOstatniegoWpisu);

      let masked = false;
      for (const w of d1.wspolnicySpzoo || []) {
        const personName = w.nazwa || [w.imiona && w.imiona.imie, w.nazwisko && w.nazwisko.nazwiskoICzlon].filter(Boolean).join(' ');
        if (isMasked(personName)) masked = true;
        const { shares, total } = parseShares(w.posiadaneUdzialy);
        out.shareholders.push({ name: isMasked(personName) ? personName : titleCase(personName), shares, shareValue: shares ? Math.round((total / shares) * 100) / 100 : 0 });
      }
      const repr = (d.dzial2 && d.dzial2.reprezentacja) || {};
      out.registry.representation = repr.sposobReprezentacji ? repr.sposobReprezentacji.charAt(0) + repr.sposobReprezentacji.slice(1).toLowerCase() : undefined;
      for (const m of repr.sklad || []) {
        const nm = [m.imiona && m.imiona.imie, m.nazwisko && m.nazwisko.nazwiskoICzlon].filter(Boolean).join(' ');
        if (isMasked(nm)) masked = true;
        out.board.push({ name: isMasked(nm) ? nm : titleCase(nm), role: titleCase(m.funkcjaWOrganie || 'Członek zarządu') });
      }
      out.registry.personalDataMasked = masked;
      if (masked) out.warnings.push('KRS ukrywa imiona i nazwiska osób fizycznych (zarząd, wspólnicy). Uzupełnij je ręcznie.');
      if (!nip && out.nip) nip = out.nip;
    } catch (e) {
      out.warnings.push('KRS: ' + (e instanceof Error ? e.message : 'brak odpowiedzi'));
    }
  }

  // 3) Biała lista (gdy NIP poznaliśmy dopiero z KRS)
  if (!mf && nip) {
    try {
      mf = await fetchMfRaw(nip);
    } catch (e) {
      out.warnings.push('Biała lista MF: ' + (e instanceof Error ? e.message : 'brak odpowiedzi'));
    }
  }
  if (mf && mf.subject) {
    const s = mf.subject;
    out.registry.sources.push('MF');
    out.nip = out.nip || s.nip;
    out.regon = out.regon || s.regon || undefined;
    out.name = out.name || shortenName(s.name || '');
    out.registry.vatStatus = s.statusVat || 'Niezarejestrowany jako podatnik VAT';
    out.registry.bankAccounts = s.accountNumbers || [];
    if (!out.address && (s.workingAddress || s.residenceAddress)) out.address = titleCase(s.workingAddress || s.residenceAddress).replace(/^Ul\. /, 'ul. ');
    if (!out.board.length && Array.isArray(s.representatives)) {
      for (const r of s.representatives) {
        const nm = [r.firstName, r.lastName].filter(Boolean).join(' ') || r.companyName;
        if (nm) out.board.push({ name: titleCase(nm), role: 'Reprezentant' });
      }
    }
  } else if (mf && !mf.subject) {
    out.warnings.push('Biała lista MF: podmiot nie figuruje w wykazie podatników VAT.');
  }

  if (!out.registry.sources.length) {
    throw new Error(out.warnings.join(' ') || 'Nie udało się pobrać danych z rejestrów.');
  }
  return out;
}

/** Usuwa pola undefined (wymaganie Firestore). */
export const clean = <T,>(obj: T): T => JSON.parse(JSON.stringify(obj));
