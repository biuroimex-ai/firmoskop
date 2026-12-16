// K1: Polityka prywatności i Regulamin Firmoskop.
// Wersja obowiązująca (audyt 15.12.2026: RODO art. 13/28, płatności Stripe, przedsiębiorca na prawach konsumenta).
// Zalecany przegląd przez prawnika przy kolejnych zmianach usługi.
// Format: „## ” nagłówek, „- ” punkt listy, pusta linia = nowy akapit.

export const LEGAL_DRAFT = false;
/** Wersja Regulaminu zapisywana przy rejestracji jako dowód akceptacji (audyt 16.12). */
export const TERMS_VERSION = '2026-12-16';
export const LEGAL_VERSION = 'Obowiązuje od 16 grudnia 2026 r.';
export const CONTACT_EMAIL = 'kontakt@firmoskop.com';

const PROVIDER = 'IMEX BUSINESS spółka z ograniczoną odpowiedzialnością z siedzibą w Świerklanach, ul. Szerocka 14, 44-266 Świerklany, wpisana do rejestru przedsiębiorców KRS prowadzonego przez Sąd Rejonowy w Gliwicach, X Wydział Gospodarczy KRS, pod numerem 0000456956, NIP 9880293877, REGON 022165528, kapitał zakładowy 5 000,00 zł';

export type LegalDocKey = 'privacy' | 'terms';

export const LEGAL_TITLES: Record<LegalDocKey, string> = {
  privacy: 'Polityka prywatności',
  terms: 'Regulamin',
};

export const PRIVACY_TEXT = `Firmoskop działa w dwóch trybach: w trybie lokalnym dane zostają tylko na urządzeniu użytkownika, a w trybie chmurowym są przechowywane w usłudze Google Firebase. Ta polityka wyjaśnia, jakie dane przetwarzamy, w jakim celu i jakie prawa przysługują użytkownikom (art. 13 i 14 RODO).

## §1. Administrator danych i kontakt
Administratorem danych osobowych użytkowników aplikacji i strony Firmoskop (firmoskop.com) jest ${PROVIDER}. Kontakt w sprawach danych osobowych: ${CONTACT_EMAIL} lub listownie na adres siedziby. Administrator nie wyznaczył inspektora ochrony danych (nie ma takiego obowiązku).

## §2. Dwa tryby pracy
- Tryb lokalny (bez konta): wszystkie dane, skany i pliki są zapisywane wyłącznie w pamięci przeglądarki na urządzeniu użytkownika (localStorage, IndexedDB). Administrator nie ma do nich dostępu i ich nie przetwarza. Wyczyszczenie danych przeglądarki, odinstalowanie aplikacji lub utrata urządzenia usuwa te dane — należy robić kopie (Ustawienia → Pobierz kopię danych).
- Tryb chmurowy (z kontem): dane konta i dane wprowadzone do aplikacji (spółki, sprawy, terminy, uchwały, pełnomocnictwa, polisy, przeglądy, sprawy notarialne) oraz informacja o planie subskrypcji są zapisywane w bazie Google Cloud Firestore w projekcie Firebase administratora. Skany, pliki PDF, podpisane dokumenty i dowody doręczeń zostają w pamięci przeglądarki na urządzeniu — nie są wysyłane do chmury.

## §3. Jakie dane przetwarzamy
- Konto (tryb chmurowy): adres e-mail i identyfikator konta (Firebase Authentication), hasło przechowywane przez Google w postaci zabezpieczonej (administrator go nie zna), data założenia konta, plan i okres subskrypcji, dane wprowadzone do aplikacji, techniczne dane logowania prowadzone przez Google (np. adres IP, czas logowania).
- Płatności: imię i nazwisko lub nazwa firmy, adres rozliczeniowy, NIP, adres e-mail, identyfikator konta Firmoskop, wybrany plan oraz informacje o transakcjach (kwota, data, status, ostatnie cyfry i typ karty). Pełne dane karty płatniczej przetwarza wyłącznie Stripe — administrator ich nie otrzymuje.
- Korespondencja: adres e-mail, treść wiadomości i dane podane w zgłoszeniu (kontakt, reklamacje).
- Strona internetowa: adres IP i dane przeglądarki zapisywane w logach serwera przez dostawcę hostingu.
- Na urządzeniu (oba tryby): ustawienia aplikacji (motyw, tryb pracy, rola w symulatorze, konfiguracja klucza sprzętowego).
- Transkrypcje i podsumowania spotkań (np. eksport z Plaud): to dane osobowe uczestników spotkania. Aplikacja nie łączy się z serwisem Plaud i nie przyjmuje nagrań audio — użytkownik wgrywa plik tekstowy, który wraz z odczytanym tekstem pozostaje na urządzeniu. Tekst trafia do chmury tylko wtedy, gdy użytkownik przeniesie go do danych sprawy. Użytkownik jako administrator tych danych odpowiada za poinformowanie uczestników o nagrywaniu (art. 13 RODO).
- Klucz sprzętowy (np. YubiKey): na urządzeniu zapisywany jest tylko klucz publiczny i identyfikator klucza. Klucz prywatny nigdy nie opuszcza urządzenia FIDO2.

Podanie danych jest dobrowolne, ale niezbędne do założenia konta, zawarcia umowy i dokonania płatności. Bez konta można korzystać z trybu lokalnego.

## §4. Cele, podstawy prawne i okres przechowywania
- Założenie i prowadzenie konta, świadczenie usługi, okres próbny i subskrypcja — art. 6 ust. 1 lit. b RODO (umowa); do usunięcia konta.
- Obsługa płatności, wystawianie faktur i prowadzenie księgowości — art. 6 ust. 1 lit. b i c RODO (umowa i obowiązki podatkowo-rachunkowe); dokumenty księgowe przez 5 lat od końca roku, w którym upłynął termin płatności podatku.
- Konto bez aktywnego planu i bez logowania przez 12 miesięcy usuwamy po wcześniejszym powiadomieniu e-mailem (z 30-dniowym wyprzedzeniem). Po usunięciu konta dane mogą pozostawać w kopiach i systemach Google Cloud nie dłużej niż przewiduje Firebase Data Processing and Security Terms (do 180 dni), bez dostępu do nich z aplikacji.
- Bezpieczeństwo, zapobieganie nadużyciom i logi techniczne — art. 6 ust. 1 lit. f RODO (uzasadniony interes); nie dłużej niż 12 miesięcy.
- Odpowiedzi na wiadomości, reklamacje, dochodzenie i obrona roszczeń — art. 6 ust. 1 lit. b i f RODO; do zakończenia sprawy i upływu terminu przedawnienia roszczeń.

Dane osób trzecich wprowadzane przez użytkownika (wspólnicy, członkowie zarządu, pracownicy, pełnomocnicy) przetwarzamy w imieniu użytkownika jako podmiot przetwarzający — zasady opisuje §8 Regulaminu.

## §5. Odbiorcy danych
- Google Ireland Ltd / Google LLC (Firebase) — baza danych i logowanie, jako podmiot przetwarzający na podstawie Firebase Data Processing and Security Terms. Lokalizacja bazy: europe-west2 (Londyn, Wielka Brytania — państwo objęte decyzją Komisji Europejskiej stwierdzającą odpowiedni stopień ochrony danych).
- Stripe Payments Europe Ltd (Irlandia) — obsługa płatności, subskrypcji, potwierdzeń i portalu klienta. W zakresie wymaganym przepisami o usługach płatniczych i przeciwdziałaniu praniu pieniędzy Stripe działa jako samodzielny administrator (polityka prywatności: stripe.com/pl/privacy). Przy przejściu do płatności przekazujemy do Stripe adres e-mail i identyfikator konta Firmoskop, aby przypisać płatność do konta.
- GitHub Inc. (GitHub Pages) — hosting strony firmoskop.com; przetwarza adres IP i dane przeglądarki odwiedzających.
- OVH SAS (Francja) — domena firmoskop.com i przekierowanie poczty; Google (Gmail) — skrzynka, do której trafia korespondencja wysłana na ${CONTACT_EMAIL}.
- jsDelivr (cdn.jsdelivr.net) — przy pierwszym użyciu OCR, PDF, kodów QR lub odczytu DOCX przeglądarka pobiera z tej sieci biblioteki programowe. Dokumenty użytkownika nie są wysyłane; dostawca widzi adres IP i dane przeglądarki.
- Rejestry publiczne — po kliknięciu „Pobierz z KRS” lub sprawdzeniu białej listy przeglądarka wysyła numer KRS lub NIP do API KRS Ministerstwa Sprawiedliwości (api-krs.ms.gov.pl) i Wykazu podatników VAT Ministerstwa Finansów (wl-api.mf.gov.pl).
- Biuro rachunkowe administratora (dane z faktur) oraz organy publiczne, gdy wymagają tego przepisy.
- Linki zewnętrzne (podpis.gov.pl, e-Doręczenia, mObywatel) otwierają strony innych podmiotów, które mają własne polityki prywatności.

## §6. Przekazywanie danych poza EOG
Dane mogą być przetwarzane w Wielkiej Brytanii (decyzja Komisji Europejskiej o odpowiednim stopniu ochrony) oraz w USA przez Google, Stripe, GitHub i dostawców sieci CDN. W przypadku USA podstawą są ramy ochrony danych UE–USA (EU-U.S. Data Privacy Framework) lub standardowe klauzule umowne zatwierdzone przez Komisję Europejską. Informację o zastosowanych zabezpieczeniach można uzyskać, pisząc na ${CONTACT_EMAIL}.

## §7. Pamięć urządzenia (cookies i podobne)
Aplikacja nie używa plików cookies reklamowych ani analitycznych i nie śledzi użytkownika. Korzysta z pamięci przeglądarki (localStorage, sessionStorage, IndexedDB) i pamięci podręcznej aplikacji (service worker) wyłącznie do działania usługi, o którą użytkownik prosi: zapisu danych w trybie lokalnym, ustawień, pracy offline i logowania. Na podstawie art. 399 ust. 3 pkt 2 Prawa komunikacji elektronicznej nie wymaga to zgody. Strony płatności i portal klienta działają w serwisie Stripe, który stosuje własne pliki cookies opisane w swojej polityce. Dane z pamięci urządzenia można usunąć w ustawieniach przeglądarki lub przyciskiem „Usuń wszystkie dane z tego urządzenia”.

## §8. Prawa użytkownika
Użytkownik ma prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia (eksport w Ustawieniach) oraz sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie. Wnioski można kierować na ${CONTACT_EMAIL}; odpowiadamy bez zbędnej zwłoki, nie później niż w ciągu miesiąca. Użytkownik ma też prawo wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa). Administrator nie podejmuje decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu i nie profiluje użytkowników.

## §9. Bezpieczeństwo
Połączenia są szyfrowane (HTTPS), a baza Firestore szyfruje dane w spoczynku. Przez aplikację dostęp do danych w chmurze ma zalogowany właściciel konta (reguły bezpieczeństwa Firestore). Gdy w planie Pro zostanie udostępnione zapraszanie innych użytkowników, dostęp będą mieć także osoby zaproszone przez właściciela, w zakresie nadanej roli; za nadawanie i odbieranie dostępu odpowiada właściciel konta. Administrator ma dostęp techniczny przez konsolę Firebase i korzysta z niego wyłącznie w niezbędnym zakresie: aktywacja planu, obsługa zgłoszenia na prośbę użytkownika, usunięcie konta lub usunięcie awarii. Konto można dodatkowo chronić kluczem sprzętowym FIDO2.

## §10. Zmiany polityki
Zmiany polityki publikujemy w aplikacji i na stronie firmoskop.com z datą obowiązywania. O istotnych zmianach informujemy użytkowników z kontem w aplikacji. Pytania: ${CONTACT_EMAIL}.

Polityka obowiązuje od 16 grudnia 2026 r.`;

export const TERMS_TEXT = `Regulamin określa zasady korzystania z aplikacji Firmoskop, w tym warunki subskrypcji i płatności, zgodnie z art. 8 ustawy o świadczeniu usług drogą elektroniczną.

## §1. Usługodawca i definicje
Usługodawcą jest ${PROVIDER}, e-mail ${CONTACT_EMAIL}.
- Użytkownik — przedsiębiorca lub osoba działająca w imieniu przedsiębiorcy, korzystająca z aplikacji. Usługa nie jest przeznaczona dla konsumentów.
- Przedsiębiorca na prawach konsumenta — osoba fizyczna prowadząca jednoosobową działalność gospodarczą, dla której umowa nie ma charakteru zawodowego (art. 7aa ustawy o prawach konsumenta); przysługują jej uprawnienia opisane w §11.
- Tryb lokalny — korzystanie z aplikacji bez konta; dane zapisywane są wyłącznie w pamięci przeglądarki na urządzeniu użytkownika.
- Tryb chmurowy — korzystanie z aplikacji z kontem; dane zapisywane są w bazie Google Firebase prowadzonej przez usługodawcę.
- Plan — zakres usługi (Start lub Pro) opisany na stronie firmoskop.com oraz w aplikacji (Ustawienia → Plan i płatności).

## §2. Rodzaje i zakres usług
Firmoskop to narzędzie do porządkowania informacji o aktywach firmy: rejestr spółek i ich organów, sprawy administracyjne z terminami KPA, uchwały i zgromadzenia, pełnomocnictwa, ubezpieczenia i przeglądy, sprawy notarialne, dokumenty i skany z odczytem tekstu (OCR), przygotowanie pism w PDF do podpisu oraz przechowywanie podpisanych plików i dowodów doręczeń.

Aplikacja nie świadczy pomocy prawnej, nie składa podpisów elektronicznych, nie wysyła pism do urzędów i nie zastępuje doradcy. Wyliczone terminy, oceny gotowości i podpowiedzi mają charakter pomocniczy — użytkownik sam weryfikuje je z przepisami i dokumentami.

Zakres dostępnych modułów i limity (np. liczba spółek i użytkowników) zależą od planu. Aktualny opis planów jest dostępny na firmoskop.com i w aplikacji.

## §3. Warunki techniczne
- Wymagana aktualna przeglądarka (Chrome, Edge, Firefox lub Safari) z włączoną obsługą JavaScript i pamięci przeglądarki; do trybu chmurowego — dostęp do internetu.
- Klucz sprzętowy wymaga przeglądarki obsługującej WebAuthn i otwarcia aplikacji pod adresem firmoskop.com lub jako aplikacji zainstalowanej.

## §3a. Zagrożenia związane z korzystaniem z usługi
Korzystanie z internetu wiąże się z ryzykami, takimi jak złośliwe oprogramowanie, phishing (podszywanie się pod usługodawcę), przechwycenie danych w niezabezpieczonych sieciach oraz utrata danych zapisanych tylko na urządzeniu (art. 6 ustawy o świadczeniu usług drogą elektroniczną). Usługodawca nigdy nie prosi o hasło e-mailem ani telefonicznie. Zalecamy aktualne oprogramowanie, silne hasło, klucz sprzętowy i regularne kopie danych.

## §4. Okres próbny, subskrypcja i płatności
- Tryb lokalny jest bezpłatny i ma ograniczony zakres: jedna spółka, bez szablonów pism i bez modułów planu Pro. Służy do zapoznania się z aplikacją.
- Po założeniu konta w trybie chmurowym użytkownik otrzymuje bezpłatny okres próbny trwający 14 dni z pełnym zakresem planu Pro. Okres próbny nie wymaga podania karty i nie przechodzi automatycznie w płatną subskrypcję. Po jego zakończeniu, bez wykupionego planu, dostęp do modułów zostaje ograniczony; dane nie są usuwane.
- Ceny planów są podane na firmoskop.com i w aplikacji jako ceny netto, do których dolicza się podatek VAT; na stronie płatności widoczna jest kwota brutto do zapłaty.
- Subskrypcja jest zawierana na okres miesięczny lub roczny i odnawia się automatycznie na kolejne okresy, do czasu jej anulowania. Opłata jest pobierana z góry za każdy okres. Przy zakupie przez stronę płatności Stripe podaje się metodę płatności, a pierwsza opłata jest pobierana po 14 dniach od zakupu; do tego czasu subskrypcję można anulować bez opłat. Okres ten jest niezależny od bezpłatnego okresu próbnego w aplikacji opisanego wyżej.
- Płatności obsługuje Stripe Payments Europe Ltd. Dostępne metody (np. karta, Google Pay, Apple Pay) są pokazywane na stronie płatności.
- Promocje (np. rabat na pierwszy miesiąc) obowiązują na warunkach podanych przy zakupie i nie łączą się, chyba że zaznaczono inaczej.
- Dostęp do planu jest aktywowany niezwłocznie po płatności, nie później niż w ciągu 24 godzin.
- Usługodawca wystawia faktury VAT zgodnie z obowiązującymi przepisami, w tym w Krajowym Systemie e-Faktur, jeżeli jest to wymagane.
- O zmianie ceny usługodawca informuje co najmniej 30 dni przed jej wejściem w życie. Nowa cena obowiązuje od kolejnego okresu rozliczeniowego; użytkownik, który się nie zgadza, może anulować subskrypcję przed tym terminem.

## §5. Zawarcie, anulowanie i rozwiązanie umowy
- Tryb lokalny: umowa zostaje zawarta z chwilą rozpoczęcia korzystania z aplikacji bez konta i ustaje z chwilą zaprzestania korzystania.
- Tryb chmurowy: umowa zostaje zawarta z chwilą założenia konta po akceptacji Regulaminu.
- Subskrypcję można anulować w każdej chwili w portalu klienta (Ustawienia → Plan i płatności → Zarządzaj subskrypcją). Anulowanie działa na koniec opłaconego okresu; do tego czasu plan pozostaje aktywny. Za rozpoczęty okres opłata nie jest zwracana, z zastrzeżeniem §11.
- Użytkownik może w każdej chwili usunąć konto, wysyłając prośbę na ${CONTACT_EMAIL}; usługodawca usuwa konto i dane w ciągu 30 dni, z wyjątkiem danych, które musi przechowywać na podstawie przepisów (np. faktury). Przed usunięciem warto pobrać kopię danych (Ustawienia).
- Usługodawca może rozwiązać umowę z 30-dniowym wypowiedzeniem z ważnych przyczyn (np. zakończenie świadczenia usługi), a bez wypowiedzenia — przy rażącym naruszeniu Regulaminu. Przy wypowiedzeniu przez usługodawcę zwracana jest proporcjonalna część opłaty za niewykorzystany okres.

## §6. Obowiązki użytkownika
- Zakaz dostarczania treści o charakterze bezprawnym.
- Wprowadzanie danych osób trzecich tylko na podstawie prawa (np. obowiązku prowadzenia dokumentacji spółki).
- Ochrona hasła i klucza sprzętowego; robienie kopii danych w trybie lokalnym.
- Niewykorzystywanie aplikacji w sposób zakłócający jej działanie lub naruszający prawa innych osób.

## §7. Odpowiedzialność
Usługodawca dokłada starań, by aplikacja działała bez przerw, ale nie gwarantuje ciągłej dostępności; o planowanych pracach technicznych informuje z wyprzedzeniem, gdy to możliwe. Usługodawca nie odpowiada za utratę danych zapisanych wyłącznie na urządzeniu użytkownika ani za skutki decyzji podjętych na podstawie podpowiedzi aplikacji. Wobec przedsiębiorców odpowiedzialność ograniczona jest do szkody rzeczywistej i do wysokości opłat zapłaconych przez użytkownika w ostatnich 12 miesiącach, w granicach dopuszczalnych przez prawo. Ograniczenie nie dotyczy szkód wyrządzonych umyślnie ani przedsiębiorców na prawach konsumenta.

## §8. Powierzenie przetwarzania danych (tryb chmurowy)
W zakresie danych osobowych wprowadzanych do aplikacji użytkownik jest administratorem, a usługodawca podmiotem przetwarzającym (art. 28 RODO). Przedmiotem powierzenia są dane wspólników, członków organów, pracowników, pełnomocników i innych osób wpisywane przez użytkownika, przez czas trwania umowy, w celu świadczenia usługi. Usługodawca:
- przetwarza dane wyłącznie w celu świadczenia usługi i na udokumentowane polecenie użytkownika, którym jest korzystanie z aplikacji; niezwłocznie informuje użytkownika, jeżeli jego zdaniem polecenie narusza przepisy o ochronie danych (art. 28 ust. 3 RODO);
- zapewnia, że osoby upoważnione do przetwarzania zobowiązały się do zachowania poufności;
- stosuje środki bezpieczeństwa z art. 32 RODO (szyfrowane połączenie, szyfrowanie bazy, reguły dostępu tylko dla właściciela konta, kontrola dostępu administracyjnego);
- korzysta wyłącznie z jednego dalszego podmiotu przetwarzającego — Google (Firebase), na co użytkownik wyraża ogólną zgodę; dane osób trzecich nie są przekazywane innym podmiotom (pobieranie danych z KRS i Wykazu podatników VAT odbywa się bezpośrednio z przeglądarki użytkownika); o zamiarze zmiany lub dodania dalszego podmiotu informuje z 14-dniowym wyprzedzeniem, a użytkownik może wnieść sprzeciw i rozwiązać umowę;
- pomaga użytkownikowi w realizacji praw osób, których dane dotyczą, oraz w wywiązaniu się z obowiązków z art. 32–36 RODO;
- zgłasza naruszenia ochrony danych bez zbędnej zwłoki, nie później niż w ciągu 48 godzin od ich wykrycia;
- udostępnia informacje niezbędne do wykazania spełnienia obowiązków i umożliwia audyt po wcześniejszym uzgodnieniu terminu;
- po zakończeniu umowy, według wyboru użytkownika, umożliwia eksport danych, a następnie je usuwa, chyba że prawo wymaga ich przechowywania.

## §9. Zgłaszanie treści i punkt kontaktowy
Punktem kontaktowym dla użytkowników i organów jest ${CONTACT_EMAIL}. Zgłoszenia treści bezprawnych przyjmujemy na ten adres; zgłoszenie powinno wskazywać treść i uzasadnienie. Kontakt prowadzimy w języku polskim. Jeżeli usługodawca usunie treść użytkownika lub ograniczy do niej dostęp, informuje o tym użytkownika wraz z uzasadnieniem (art. 17 aktu o usługach cyfrowych).

## §10. Reklamacje
Reklamacje można składać na ${CONTACT_EMAIL}, opisując problem i podając adres e-mail konta (jeśli jest). Usługodawca odpowiada w ciągu 14 dni.

## §11. Przedsiębiorca na prawach konsumenta
Przedsiębiorcy na prawach konsumenta przysługuje prawo odstąpienia od umowy zawartej na odległość w ciągu 14 dni od jej zawarcia, bez podania przyczyny, przez oświadczenie wysłane na ${CONTACT_EMAIL}. Jeżeli na wyraźne żądanie użytkownika świadczenie usługi rozpoczęło się przed upływem tego terminu, użytkownik płaci za okres do chwili odstąpienia. Postanowienia Regulaminu nie wyłączają ani nie ograniczają uprawnień, które takiej osobie przysługują z mocy prawa.

## §12. Zmiany Regulaminu i prawo właściwe
O zmianach Regulaminu usługodawca informuje w aplikacji i na stronie firmoskop.com co najmniej 14 dni przed ich wejściem w życie; użytkownik, który się nie zgadza, może rozwiązać umowę. Prawem właściwym jest prawo polskie. Spory z przedsiębiorcami rozstrzyga sąd właściwy dla siedziby usługodawcy, z wyjątkiem przedsiębiorców na prawach konsumenta. Regulamin jest dostępny bezpłatnie w aplikacji i na stronie przed założeniem konta i można go pobrać jako plik.

Regulamin obowiązuje od 16 grudnia 2026 r.

## Załącznik — wzór formularza odstąpienia od umowy (dla przedsiębiorcy na prawach konsumenta)
Adresat: IMEX BUSINESS sp. z o.o., ul. Szerocka 14, 44-266 Świerklany, kontakt@firmoskop.com
Niniejszym informuję o moim odstąpieniu od umowy o świadczenie usługi Firmoskop.
Data zawarcia umowy: …
Imię i nazwisko / firma: …
Adres e-mail konta: …
Data i podpis (tylko w wersji papierowej): …`;

export const LEGAL_TEXTS: Record<LegalDocKey, string> = { privacy: PRIVACY_TEXT, terms: TERMS_TEXT };

/** Otwiera okno z dokumentem prawnym z dowolnego miejsca aplikacji. */
export const LEGAL_EVENT = 'eisma-open-legal';
export function openLegal(doc: LegalDocKey): void {
  window.dispatchEvent(new CustomEvent(LEGAL_EVENT, { detail: doc }));
}
