// K1: Polityka prywatności i Regulamin Firmoskop.
// WERSJA ROBOCZA do przeglądu przez prawnika. Pola w nawiasach kwadratowych trzeba uzupełnić przed publikacją.
// Format: „## ” nagłówek, „- ” punkt listy, pusta linia = nowy akapit.

export const LEGAL_DRAFT = true;
export const LEGAL_VERSION = 'Projekt z 5 grudnia 2026 r.';
export const CONTACT_EMAIL = 'kontakt@firmoskop.com';

const PROVIDER = 'IMEX BUSINESS spółka z ograniczoną odpowiedzialnością, ul. Szerocka 14, 44-266 Świerklany, NIP 9880293877, KRS 0000456956';

export type LegalDocKey = 'privacy' | 'terms';

export const LEGAL_TITLES: Record<LegalDocKey, string> = {
  privacy: 'Polityka prywatności',
  terms: 'Regulamin',
};

export const PRIVACY_TEXT = `Firmoskop działa w dwóch trybach: w trybie lokalnym dane zostają tylko na urządzeniu użytkownika, a w trybie chmurowym są przechowywane w usłudze Google Firebase.

## §1. Usługodawca i kontakt
Usługodawcą aplikacji Firmoskop (firmoskop.com) jest ${PROVIDER}. Kontakt w sprawach danych osobowych: ${CONTACT_EMAIL}.

## §2. Dwa tryby pracy
- Tryb lokalny (bez konta): wszystkie dane, skany i pliki są zapisywane wyłącznie w pamięci przeglądarki na urządzeniu użytkownika (localStorage, IndexedDB). Usługodawca nie ma do nich dostępu i ich nie przetwarza. Wyczyszczenie danych przeglądarki, odinstalowanie aplikacji lub utrata urządzenia usuwa te dane — należy robić kopie (Ustawienia → Pobierz kopię danych).
- Tryb chmurowy (z kontem): dane konta i dane wprowadzone do aplikacji (spółki, sprawy, terminy, uchwały, pełnomocnictwa, polisy, przeglądy, sprawy notarialne) są zapisywane w bazie Google Cloud Firestore w projekcie Firebase usługodawcy. Skany, pliki PDF, podpisane dokumenty i dowody doręczeń zostają w pamięci przeglądarki na urządzeniu — nie są wysyłane do chmury.

## §3. Jakie dane przetwarzamy
- W trybie chmurowym: adres e-mail i identyfikator konta (Firebase Authentication), hasło przechowywane przez Google w postaci zabezpieczonej (usługodawca go nie zna), dane wprowadzone do aplikacji, techniczne dane logowania prowadzone przez Google (np. adres IP, czas logowania).
- W obu trybach: ustawienia aplikacji (motyw, tryb pracy, rola w symulatorze, konfiguracja klucza sprzętowego) zapisane na urządzeniu.
- Klucz sprzętowy (np. YubiKey): na urządzeniu zapisywany jest tylko klucz publiczny i identyfikator klucza. Klucz prywatny nigdy nie opuszcza urządzenia FIDO2.

## §4. Cele i podstawy prawne
- Założenie i prowadzenie konta, świadczenie usługi — art. 6 ust. 1 lit. b RODO (umowa), do usunięcia konta.
- Bezpieczeństwo i zapobieganie nadużyciom, logi techniczne — art. 6 ust. 1 lit. f RODO (uzasadniony interes), nie dłużej niż 12 miesięcy.
- Obsługa reklamacji i zapytań — art. 6 ust. 1 lit. b i f RODO, do zakończenia sprawy i upływu terminu przedawnienia roszczeń.
- Obowiązki prawne (np. podatkowe przy usłudze płatnej) — art. 6 ust. 1 lit. c RODO, przez okres wymagany przepisami.

Dane osób trzecich wprowadzane przez użytkownika (wspólnicy, członkowie zarządu, pracownicy, pełnomocnicy) przetwarzamy w imieniu użytkownika jako podmiot przetwarzający — zasady opisuje §7 Regulaminu.

## §5. Odbiorcy danych
- Google Ireland Ltd / Google LLC (Firebase) — hosting bazy danych i logowanie, jako podmiot przetwarzający na podstawie Firebase Data Processing and Security Terms. Lokalizacja bazy: europe-west2 (Londyn, Wielka Brytania — państwo objęte decyzją Komisji Europejskiej stwierdzającą odpowiedni stopień ochrony danych).
- jsDelivr (cdn.jsdelivr.net) — przy pierwszym użyciu OCR, PDF, kodów QR lub odczytu DOCX przeglądarka pobiera z tej sieci biblioteki programowe. Dokumenty użytkownika nie są wysyłane; dostawca widzi adres IP i dane przeglądarki.
- Rejestry publiczne — po kliknięciu „Pobierz z KRS” lub sprawdzeniu białej listy przeglądarka wysyła numer KRS lub NIP do API KRS Ministerstwa Sprawiedliwości (api-krs.ms.gov.pl) i Wykazu podatników VAT Ministerstwa Finansów (wl-api.mf.gov.pl).
- Linki zewnętrzne (podpis.gov.pl, e-Doręczenia, mObywatel) otwierają strony innych podmiotów, które mają własne polityki prywatności.

## §6. Przekazywanie danych poza EOG
Google i dostawcy sieci CDN mogą przetwarzać dane także w USA. Google stosuje ramy ochrony danych UE–USA (EU-U.S. Data Privacy Framework) oraz standardowe klauzule umowne zatwierdzone przez Komisję Europejską.

## §7. Pamięć urządzenia (cookies i podobne)
Aplikacja nie używa plików cookies reklamowych ani analitycznych i nie śledzi użytkownika. Korzysta z pamięci przeglądarki (localStorage, sessionStorage, IndexedDB) i pamięci podręcznej aplikacji (service worker) wyłącznie do działania usługi, o którą użytkownik prosi: zapisu danych w trybie lokalnym, ustawień, pracy offline i logowania. Na podstawie art. 399 ust. 3 pkt 2 Prawa komunikacji elektronicznej nie wymaga to zgody. Dane te można usunąć w ustawieniach przeglądarki lub przyciskiem „Usuń wszystkie dane z tego urządzenia”.

## §8. Prawa użytkownika
Użytkownik ma prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia (eksport w Ustawieniach) oraz sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie. Ma też prawo wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa). Usługodawca nie podejmuje decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu i nie profiluje użytkowników.

## §9. Bezpieczeństwo i zmiany
Dostęp do danych w chmurze ma tylko zalogowany właściciel konta (reguły bezpieczeństwa Firestore). Konto można dodatkowo chronić kluczem sprzętowym FIDO2. Zmiany polityki publikujemy w aplikacji z datą obowiązywania. Pytania: ${CONTACT_EMAIL}.`;

export const TERMS_TEXT = `Regulamin określa zasady korzystania z aplikacji Firmoskop zgodnie z art. 8 ustawy o świadczeniu usług drogą elektroniczną.

## §1. Usługodawca i definicje
Usługodawcą jest ${PROVIDER}, e-mail ${CONTACT_EMAIL}. Użytkownik to przedsiębiorca lub osoba działająca w imieniu przedsiębiorcy, korzystająca z aplikacji. Tryb lokalny i tryb chmurowy mają znaczenie opisane w Polityce prywatności.

## §2. Rodzaje i zakres usług
Firmoskop to narzędzie do porządkowania informacji o aktywach firmy: rejestr spółek i ich organów, sprawy administracyjne z terminami KPA, uchwały i zgromadzenia, pełnomocnictwa, ubezpieczenia i przeglądy, sprawy notarialne, dokumenty i skany z odczytem tekstu (OCR), przygotowanie pism w PDF do podpisu oraz przechowywanie podpisanych plików i dowodów doręczeń.

Aplikacja nie świadczy pomocy prawnej, nie składa podpisów elektronicznych, nie wysyła pism do urzędów i nie zastępuje doradcy. Wyliczone terminy, oceny gotowości i podpowiedzi mają charakter pomocniczy — użytkownik sam weryfikuje je z przepisami i dokumentami.

## §3. Warunki techniczne i odpłatność
- Wymagana aktualna przeglądarka (Chrome, Edge, Firefox lub Safari) z włączoną obsługą JavaScript i pamięci przeglądarki; do trybu chmurowego — dostęp do internetu.
- Klucz sprzętowy wymaga przeglądarki obsługującej WebAuthn i otwarcia aplikacji pod adresem firmoskop.com lub jako aplikacji zainstalowanej.
- Odpłatność: [CENA / PLAN — w pilotażu bezpłatnie].

## §4. Zawarcie i rozwiązanie umowy
- Tryb lokalny: umowa zostaje zawarta z chwilą rozpoczęcia korzystania z aplikacji bez konta i ustaje z chwilą zaprzestania korzystania.
- Tryb chmurowy: umowa zostaje zawarta z chwilą założenia konta po akceptacji Regulaminu. Użytkownik może ją rozwiązać w każdej chwili, wysyłając prośbę o usunięcie konta na ${CONTACT_EMAIL}; usługodawca usuwa konto i dane w ciągu 30 dni.
- Usługodawca może rozwiązać umowę z 30-dniowym wypowiedzeniem, a bez wypowiedzenia — przy rażącym naruszeniu Regulaminu.

## §5. Obowiązki użytkownika
- Zakaz dostarczania treści o charakterze bezprawnym.
- Wprowadzanie danych osób trzecich tylko na podstawie prawa (np. obowiązku prowadzenia dokumentacji spółki).
- Ochrona hasła i klucza sprzętowego; robienie kopii danych w trybie lokalnym.

## §6. Odpowiedzialność
Usługodawca dokłada starań, by aplikacja działała bez przerw, ale nie gwarantuje ciągłej dostępności. Nie odpowiada za utratę danych zapisanych wyłącznie na urządzeniu użytkownika ani za skutki decyzji podjętych na podstawie podpowiedzi aplikacji. Odpowiedzialność wobec przedsiębiorców ograniczona jest do szkody rzeczywistej, w granicach dopuszczalnych przez prawo.

## §7. Powierzenie przetwarzania danych (tryb chmurowy)
W zakresie danych osobowych wprowadzanych przez użytkownika użytkownik jest administratorem, a usługodawca podmiotem przetwarzającym (art. 28 RODO). Usługodawca:
- przetwarza dane wyłącznie w celu świadczenia usługi i na udokumentowane polecenie użytkownika, którym jest korzystanie z aplikacji;
- zapewnia poufność i środki bezpieczeństwa (szyfrowane połączenie, reguły dostępu tylko dla właściciela konta);
- korzysta z dalszego podmiotu przetwarzającego Google (Firebase), na co użytkownik wyraża zgodę;
- pomaga użytkownikowi w realizacji praw osób, których dane dotyczą, i zgłasza naruszenia bez zbędnej zwłoki, nie później niż w 48 godzin od ich wykrycia;
- po zakończeniu umowy usuwa dane, chyba że prawo wymaga ich przechowywania.

## §8. Zgłaszanie treści i punkt kontaktowy
Punktem kontaktowym dla użytkowników i organów jest ${CONTACT_EMAIL}. Zgłoszenia treści bezprawnych przyjmujemy na ten adres; zgłoszenie powinno wskazywać treść i uzasadnienie. Kontakt prowadzimy w języku polskim.

## §9. Reklamacje
Reklamacje można składać na ${CONTACT_EMAIL}, opisując problem i podając adres e-mail konta (jeśli jest). Usługodawca odpowiada w ciągu 14 dni.

## §10. Zmiany Regulaminu i prawo właściwe
O zmianach usługodawca informuje w aplikacji co najmniej 14 dni przed ich wejściem w życie; użytkownik, który się nie zgadza, może rozwiązać umowę. Prawem właściwym jest prawo polskie. Regulamin jest dostępny bezpłatnie w aplikacji przed założeniem konta i można go pobrać jako plik.`;

export const LEGAL_TEXTS: Record<LegalDocKey, string> = { privacy: PRIVACY_TEXT, terms: TERMS_TEXT };

/** Otwiera okno z dokumentem prawnym z dowolnego miejsca aplikacji. */
export const LEGAL_EVENT = 'eisma-open-legal';
export function openLegal(doc: LegalDocKey): void {
  window.dispatchEvent(new CustomEvent(LEGAL_EVENT, { detail: doc }));
}
