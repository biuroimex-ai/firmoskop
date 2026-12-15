/**
 * S8: Service worker Firmoskop — pozwala uruchomić zainstalowaną aplikację także bez internetu.
 * Zapamiętuje tylko pliki aplikacji z własnej domeny. Nie przechwytuje i nie zapisuje
 * zapytań do zewnętrznych usług (np. bazy danych) — te obsługuje pamięć offline Firestore.
 * Rejestrowany wyłącznie w wersji produkcyjnej (patrz src/main.tsx).
 */
const CACHE = 'eisma-shell-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).catch(() => undefined));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Strony: najpierw sieć (aktualna wersja), bez sieci — zapisana kopia
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Pliki aplikacji: kopia z pamięci od razu, w tle odświeżenie z sieci
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
