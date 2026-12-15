/**
 * S8 + S8b: Instalacja aplikacji (PWA), tryb pracy (chmura / wyłącznie lokalny)
 * oraz kopia danych. Teksty opisują stan faktyczny dla aktualnego trybu.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, MonitorSmartphone, ShieldCheck, Wifi, WifiOff, CheckCircle2, HardDrive, Cloud, Trash2 } from 'lucide-react';
import { isLocalMode, setStorageMode, setDoc, doc, clearLocalData, localDataSizeKB, LOCAL_UID } from '../utils/dataStore';
import { ConfirmDialog } from './AppDialog';
import { deleteSigningStore } from '../utils/signing';

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

declare global {
  interface Window {
    __eismaInstallPrompt?: InstallPromptEvent | null;
  }
}

interface DeviceAndPrivacyProps {
  isDarkMode: boolean;
  uid: string;
  data: Record<string, unknown[]>;
}

// Klucz w pliku kopii -> nazwa kolekcji w bazie
const COLLECTIONS: Record<string, string> = {
  companies: 'companies',
  cases: 'cases',
  events: 'events',
  resolutions: 'resolutions',
  meetings: 'meetings',
  powersOfAttorney: 'poas',
  duties: 'duties',
};

const isStandalone = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true);

const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

async function writeAll(uid: string, data: Record<string, unknown[]>): Promise<number> {
  let count = 0;
  for (const [key, col] of Object.entries(COLLECTIONS)) {
    const list = (data[key] || []) as { id?: string }[];
    for (const item of list) {
      if (!item || !item.id) continue;
      await setDoc(doc(null, 'users', uid, col, item.id), item);
      count++;
    }
  }
  return count;
}

export default function DeviceAndPrivacy({ isDarkMode, uid, data }: DeviceAndPrivacyProps) {
  const local = isLocalMode();
  const [canInstall, setCanInstall] = useState<boolean>(() => !!window.__eismaInstallPrompt);
  const [installed, setInstalled] = useState<boolean>(isStandalone);
  const [online, setOnline] = useState<boolean>(() => navigator.onLine);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Okna potwierdzeń aplikacji (systemowe confirm() bywa blokowane, np. w podglądzie)
  const [dialog, setDialog] = useState<null | 'toLocal' | 'toCloud' | 'wipe'>(null);

  useEffect(() => {
    const onAvailable = () => setCanInstall(!!window.__eismaInstallPrompt);
    const onInstalled = () => {
      setInstalled(true);
      setCanInstall(false);
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('eisma-install-available', onAvailable);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('eisma-install-available', onAvailable);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const install = async () => {
    const ev = window.__eismaInstallPrompt;
    if (!ev) return;
    await ev.prompt();
    const choice = await ev.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    window.__eismaInstallPrompt = null;
    setCanInstall(false);
  };

  const exportData = () => {
    const now = new Date();
    const payload = { app: 'Firmoskop', format: 1, mode: local ? 'local' : 'cloud', exportedAt: now.toISOString(), data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Firmoskop_kopia_danych_' + now.toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMessage({ ok: true, text: 'Pobrano kopię danych. Przechowuj plik w bezpiecznym miejscu.' });
  };

  const importData = async (file: File) => {
    setBusy(true);
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || (parsed.app !== 'Firmoskop' && parsed.app !== 'E' + '-ISMA') || typeof parsed.data !== 'object') {
        throw new Error('To nie jest plik kopii Firmoskopu.');
      }
      const count = await writeAll(uid, parsed.data);
      setMessage({ ok: true, text: 'Wczytano ' + count + ' rekordów z kopii z dnia ' + String(parsed.exportedAt || '').slice(0, 10) + '.' });
    } catch (err) {
      setMessage({ ok: false, text: 'Nie udało się wczytać kopii: ' + (err instanceof Error ? err.message : 'nieznany błąd') });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const switchToLocal = async () => {
    setBusy(true);
    try {
      setStorageMode('local');
      await writeAll(LOCAL_UID, data);
      window.location.reload();
    } catch (err) {
      setStorageMode('cloud');
      setMessage({ ok: false, text: 'Nie udało się skopiować danych na urządzenie. Tryb nie został zmieniony.' });
      setBusy(false);
    }
  };

  const switchToCloud = () => {
    // Najpierw kopia danych z urządzenia — po zalogowaniu można ją wczytać do konta
    exportData();
    setStorageMode('cloud');
    window.setTimeout(() => window.location.reload(), 800);
  };

  const wipeLocal = async () => {
    clearLocalData();
    await deleteSigningStore(); // S14: pliki do podpisu, podpisane dokumenty i dowody
    setStorageMode('cloud');
    window.location.reload();
  };

  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const accent = isDarkMode ? 'text-amber-500' : 'text-indigo-600';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ';
  const total = Object.values(data).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Instalacja */}
      <section className={'p-5 rounded-2xl border shadow-sm ' + card}>
        <div className="flex items-center gap-2 mb-1">
          <MonitorSmartphone className={'w-4 h-4 ' + accent} />
          <h3 className="text-base font-bold">Instalacja na urządzeniu</h3>
        </div>
        <p className={'text-xs mb-4 ' + muted}>
          Firmoskop działa jak zwykły program: ikona na pulpicie lub ekranie telefonu, własne okno i praca bez internetu.
        </p>
        <div className={'flex items-center gap-2 text-xs mb-4 ' + (online ? 'text-emerald-500' : 'text-orange-500')}>
          {online ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          {online ? 'Połączono z internetem' : local ? 'Brak internetu — w trybie lokalnym wszystko działa normalnie' : 'Tryb offline — zmiany zostaną wysłane po odzyskaniu połączenia'}
        </div>
        {installed ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-500">
            <CheckCircle2 className="w-4 h-4" /> Aplikacja jest zainstalowana na tym urządzeniu.
          </p>
        ) : canInstall ? (
          <button type="button" onClick={install} className={'w-full sm:w-auto px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ' + primary}>
            <Download className="w-4 h-4" /> Zainstaluj Firmoskop na tym urządzeniu
          </button>
        ) : (
          <div className={'rounded-lg border p-3 text-xs space-y-2 ' + inner}>
            {isInIframe() && (
              <p className="font-semibold text-orange-500">Instalacja nie działa w okienku podglądu. Otwórz aplikację pod jej własnym adresem w nowej karcie.</p>
            )}
            <p><strong>Windows (Chrome lub Edge):</strong> kliknij ikonę „Zainstaluj” na końcu paska adresu albo menu ⋮ → „Zainstaluj Firmoskop”.</p>
            <p><strong>Android (Chrome):</strong> menu ⋮ → „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</p>
            <p><strong>iPhone / iPad (Safari):</strong> przycisk „Udostępnij” → „Do ekranu początkowego”.</p>
          </div>
        )}
      </section>

      {/* Prywatność i tryb pracy */}
      <section className={'p-5 rounded-2xl border shadow-sm ' + card}>
        <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <h3 className="text-base font-bold">Twoje dane i prywatność</h3>
          </div>
          <span className={'text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ' + (local ? 'border-emerald-500/40 text-emerald-500' : 'border-sky-500/40 text-sky-500')}>
            {local ? <HardDrive className="w-3 h-3" /> : <Cloud className="w-3 h-3" />}
            {local ? 'Tryb lokalny' : 'Tryb chmurowy'}
          </span>
        </div>

        {local ? (
          <ul className={'text-xs space-y-2 mt-3 list-disc pl-4 ' + muted}>
            <li><strong>Wszystkie dane zostają na tym urządzeniu</strong> — w pamięci tej przeglądarki ({localDataSizeKB()} KB). Nie są wysyłane do chmury Firmoskop ani nikomu innemu.</li>
            <li>Nie potrzebujesz konta. Kopie robisz sam: pobierz plik i trzymaj go na swoim dysku, pendrive lub we własnej chmurze.</li>
            <li className="text-orange-500">Wyczyszczenie danych przeglądarki, odinstalowanie aplikacji lub utrata urządzenia usuwa dane. Rób regularne kopie.</li>
          </ul>
        ) : (
          <ul className={'text-xs space-y-2 mt-3 list-disc pl-4 ' + muted}>
            <li>Dane spółek, spraw i dokumentów są zapisywane na <strong>Twoim koncie Firmoskop</strong> (baza Google Firebase) oraz w pamięci offline tego urządzenia.</li>
            <li>Firmoskop nie sprzedaje danych i nie przekazuje ich reklamodawcom. Aplikacja nie zawiera reklam ani narzędzi śledzących.</li>
            <li>Chcesz, żeby dane zostały wyłącznie u Ciebie? Przejdź na tryb lokalny poniżej.</li>
          </ul>
        )}

        <div className={'mt-4 rounded-lg border p-3 space-y-3 ' + inner}>
          <p className="text-xs font-semibold">Kopia danych · {total} rekordów</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportData} disabled={busy} className={btn + primary}>
              <Download className="w-4 h-4" /> Pobierz kopię danych
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={btn + 'border ' + secondary}>
              <Upload className="w-4 h-4" /> Wczytaj kopię z pliku
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (f) importData(f);
              }}
            />
          </div>
          {local ? (
            <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDialog('toCloud')} disabled={busy} className={btn + 'border border-sky-500/40 text-sky-500 hover:bg-sky-500/10'}>
              <Cloud className="w-4 h-4" /> Przejdź na tryb chmurowy (z kontem)
            </button>
            <button type="button" onClick={() => setDialog('wipe')} disabled={busy} className={btn + 'border border-red-500/40 text-red-500 hover:bg-red-500/10'}>
              <Trash2 className="w-4 h-4" /> Usuń wszystkie dane z tego urządzenia
            </button>
            </div>
          ) : (
            <button type="button" onClick={() => setDialog('toLocal')} disabled={busy} className={btn + 'border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'}>
              <HardDrive className="w-4 h-4" /> Przejdź na tryb lokalny (skopiuj dane na to urządzenie)
            </button>
          )}
          {message && <p className={'text-xs ' + (message.ok ? 'text-emerald-500' : 'text-red-500')}>{message.text}</p>}
        </div>
      </section>
      <ConfirmDialog
        open={dialog === 'toLocal'}
        isDarkMode={isDarkMode}
        title="Przejść na tryb lokalny?"
        message={'Twoje obecne dane (' + total + ' rekordów) zostaną skopiowane na to urządzenie. Od tej chwili Firmoskop nie będzie zapisywać niczego w chmurze.\n\nKopia na Twoim koncie w chmurze pozostanie bez zmian.'}
        confirmLabel="Przejdź na tryb lokalny"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          switchToLocal();
        }}
      />
      <ConfirmDialog
        open={dialog === 'toCloud'}
        isDarkMode={isDarkMode}
        title="Przejść na tryb chmurowy?"
        message={'Najpierw pobierzemy plik z kopią danych z tego urządzenia. Potem zobaczysz ekran logowania.\n\nPo zalogowaniu otwórz Ustawienia → „Wczytaj kopię z pliku”, aby przenieść dane na konto. Dane na tym urządzeniu nie zostaną usunięte.'}
        confirmLabel="Pobierz kopię i przejdź"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          switchToCloud();
        }}
      />
      <ConfirmDialog
        open={dialog === 'wipe'}
        isDarkMode={isDarkMode}
        danger
        title="Ostrzeżenie: usunięcie danych"
        message={'Ta operacja usunie z tego urządzenia WSZYSTKIE dane Firmoskop: spółki, sprawy, terminy i dokumenty (' + total + ' rekordów).\n\nNie da się tego cofnąć. Jeśli nie masz kopii, anuluj i najpierw kliknij „Pobierz kopię danych”.'}
        acknowledge="Mam aktualną kopię danych albo świadomie z niej rezygnuję."
        secondStep={{
          title: 'Czy na pewno?',
          message: 'To ostatnie potwierdzenie. Po kliknięciu „Tak, usuń trwale” dane znikną z tego urządzenia i aplikacja wróci do ekranu logowania.',
        }}
        confirmLabel="Tak, usuń trwale"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          wipeLocal();
        }}
      />
    </div>
  );
}
