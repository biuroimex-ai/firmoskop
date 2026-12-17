import React, { useState } from 'react';
import { KeyRound, ShieldCheck, ShieldAlert, Plus, Trash2, LogOut, ExternalLink, Copy, Download, RefreshCw, Loader2 } from 'lucide-react';
import { ConfirmDialog, showNotice } from './AppDialog';
import {
  loadConfig, saveConfig, supportState, supportMessage, explainError,
  registerKey, verifyWithKey, generateRecoveryCodes, redeemRecoveryCode, SecondFactorConfig,
} from '../utils/webauthn';

const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ';

function styles(isDarkMode: boolean) {
  return {
    card: isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]',
    muted: isDarkMode ? 'text-zinc-400' : 'text-slate-600',
    accent: isDarkMode ? 'text-amber-500' : 'text-indigo-600',
    primary: isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white',
    secondary: isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100',
    input: isDarkMode ? 'bg-black/40 border-white/15 text-slate-100' : 'bg-white border-slate-300 text-slate-900',
  };
}

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' }) : '—');

function openInNewTab() {
  window.open(window.location.href, '_blank', 'noopener');
}

/* ===================== Ekran drugiego składnika po zalogowaniu ===================== */

interface GateProps {
  uid: string;
  isDarkMode: boolean;
  onVerified: () => void;
  onSignOut: () => void;
}

export function SecurityKeyGate({ uid, isDarkMode, onVerified, onSignOut }: GateProps) {
  const s = styles(isDarkMode);
  const support = supportState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState('');

  const verifyKey = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await verifyWithKey(uid);
      if (r.cloneWarning) {
        setTimeout(() => showNotice('Uwaga: możliwa kopia klucza', 'Licznik użyć klucza „' + r.key.name + '” nie wzrósł. Może to oznaczać sklonowany klucz. Jeśli go nie zgubiłeś, usuń go w Ustawieniach i dodaj ponownie.'), 800); // po przejściu do aplikacji
      }
      onVerified();
    } catch (e) {
      setError(explainError(e));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const ok = await redeemRecoveryCode(uid, code);
    setBusy(false);
    if (ok) {
      const left = loadConfig(uid).recoveryHashes.length;
      onVerified();
      setTimeout(() => showNotice('Użyto kodu zapasowego', 'Ten kod jest już nieważny. Zostało kodów: ' + left + '. Jeśli zgubiłeś klucz, usuń go w Ustawieniach i dodaj nowy.'), 800); // po przejściu do aplikacji
    } else {
      setError('Nieprawidłowy lub już wykorzystany kod zapasowy.');
    }
  };

  return (
    <div className={'min-h-screen flex items-center justify-center p-4 ' + (isDarkMode ? 'bg-[#0A0A0A]' : 'bg-slate-50')}>
      <div className={'w-full max-w-md p-6 sm:p-8 rounded-2xl border shadow-sm ' + s.card}>
        <div className="flex items-center gap-3 mb-2">
          <KeyRound className={'w-7 h-7 ' + s.accent} />
          <h1 className="text-lg font-bold">Potwierdź kluczem sprzętowym</h1>
        </div>
        <p className={'text-sm mb-5 ' + s.muted}>
          Konto jest chronione drugim składnikiem. Włóż klucz (np. YubiKey) do portu USB lub przyłóż go do telefonu (NFC) i dotknij go, gdy zacznie migać.
        </p>

        {support !== 'ok' ? (
          <div className="mb-4 p-3 rounded-lg border border-orange-500/40 bg-orange-500/10 text-sm">
            <div className="flex gap-2"><ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-orange-500" /><span>{supportMessage(support)}</span></div>
            {support === 'blocked-frame' && (
              <button type="button" onClick={openInNewTab} className={btn + 'mt-3 border ' + s.secondary}>
                <ExternalLink className="w-4 h-4" /> Otwórz w nowej karcie
              </button>
            )}
          </div>
        ) : (
          <button type="button" onClick={verifyKey} disabled={busy} className={btn + 'w-full py-3 text-sm ' + s.primary}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            {busy ? 'Czekam na dotknięcie klucza…' : 'Użyj klucza'}
          </button>
        )}

        {error && <p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-5">
          {!showCode ? (
            <button type="button" onClick={() => setShowCode(true)} className={'text-xs underline ' + s.muted}>
              Nie mam klucza — użyj kodu zapasowego
            </button>
          ) : (
            <form onSubmit={submitCode} className="flex flex-col sm:flex-row gap-2">
              <label className="sr-only" htmlFor="eisma-rc">Kod zapasowy</label>
              <input aria-label="Kod zapasowy"
                id="eisma-rc"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="XXXXX-XXXXX"
                autoComplete="one-time-code"
                className={'flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm font-mono uppercase ' + s.input}
              />
              <button type="submit" disabled={busy || code.trim().length < 10} className={btn + 'border ' + s.secondary}>Potwierdź kod</button>
            </form>
          )}
        </div>

        <button type="button" onClick={onSignOut} className={btn + 'mt-6 border ' + s.secondary}>
          <LogOut className="w-4 h-4" /> Wyloguj
        </button>
      </div>
    </div>
  );
}

/* ===================== Sekcja w Ustawieniach ===================== */

interface SettingsProps {
  uid: string;
  userLabel: string;
  isDarkMode: boolean;
}

export function SecurityKeySettings({ uid, userLabel, isDarkMode }: SettingsProps) {
  const s = styles(isDarkMode);
  const support = supportState();
  const [cfg, setCfg] = useState<SecondFactorConfig>(() => loadConfig(uid));
  const [busy, setBusy] = useState(false);
  const [keyName, setKeyName] = useState('YubiKey');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);
  const [confirmDisable, setConfirmDisable] = useState(false);

  const refresh = () => setCfg(loadConfig(uid));

  const addKey = async () => {
    setBusy(true);
    try {
      const first = loadConfig(uid).keys.length === 0;
      const k = await registerKey(uid, userLabel, keyName);
      if (first && loadConfig(uid).recoveryHashes.length === 0) {
        setCodes(await generateRecoveryCodes(uid));
      }
      refresh();
      showNotice('Dodano klucz', '„' + k.name + '” jest przypisany do tego konta na tym urządzeniu. Włącz „Wymagaj klucza przy logowaniu”, aby go używać.');
    } catch (e) {
      showNotice('Nie dodano klucza', explainError(e));
    } finally {
      setBusy(false);
    }
  };

  const testKey = async () => {
    setBusy(true);
    try {
      const r = await verifyWithKey(uid);
      refresh();
      showNotice('Klucz działa', 'Podpis klucza „' + r.key.name + '” jest prawidłowy.' + (r.cloneWarning ? ' Uwaga: licznik użyć nie wzrósł — możliwa kopia klucza.' : ''));
    } catch (e) {
      showNotice('Test nieudany', explainError(e));
    } finally {
      setBusy(false);
    }
  };

  const setRequired = (v: boolean) => {
    const c = loadConfig(uid);
    c.required = v && c.keys.length > 0;
    saveConfig(uid, c);
    refresh();
  };

  const removeKey = (id: string) => {
    const c = loadConfig(uid);
    c.keys = c.keys.filter((k) => k.id !== id);
    saveConfig(uid, c);
    refresh();
  };

  const newCodes = async () => setCodes(await generateRecoveryCodes(uid));

  const codesText = () =>
    'Firmoskop — kody zapasowe (każdy działa jeden raz)\nKonto: ' + userLabel + '\nWygenerowano: ' + new Date().toLocaleString('pl-PL') + '\n\n' + (codes || []).join('\n') + '\n';

  const downloadCodes = () => {
    const url = URL.createObjectURL(new Blob([codesText()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Firmoskop_kody_zapasowe.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const removing = cfg.keys.find((k) => k.id === toRemove);
  const lastKey = cfg.keys.length === 1;

  return (
    <section data-own-account className={'p-5 rounded-2xl border shadow-sm ' + s.card} aria-labelledby="eisma-2fa-title">
      <div className="flex items-center gap-2 mb-1">
        <KeyRound className={'w-4 h-4 ' + s.accent} />
        <h3 id="eisma-2fa-title" className="text-base font-bold">Klucz sprzętowy (YubiKey)</h3>
      </div>
      <p className={'text-xs mb-4 ' + s.muted}>
        Drugi składnik logowania w standardzie FIDO2 / WebAuthn. Po haśle (lub otwarciu trybu lokalnego) aplikacja poprosi o dotknięcie klucza.
      </p>

      <div className={'flex items-center gap-2 text-xs mb-4 ' + (cfg.required ? 'text-emerald-500' : 'text-orange-500')}>
        {cfg.required ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
        {cfg.required ? 'Klucz wymagany przy każdym otwarciu aplikacji' : cfg.keys.length ? 'Klucz dodany, ale jeszcze niewymagany' : 'Brak drugiego składnika'}
      </div>

      {support !== 'ok' && (
        <div className="mb-4 p-3 rounded-lg border border-orange-500/40 bg-orange-500/10 text-xs">
          {supportMessage(support)}
          {support === 'blocked-frame' && (
            <button type="button" onClick={openInNewTab} className={btn + 'mt-2 border ' + s.secondary}>
              <ExternalLink className="w-4 h-4" /> Otwórz w nowej karcie
            </button>
          )}
        </div>
      )}

      {cfg.keys.length > 0 && (
        <ul className="mb-4 space-y-2">
          {cfg.keys.map((k) => (
            <li key={k.id} className={'flex items-center gap-3 p-3 rounded-lg border ' + (isDarkMode ? 'border-white/10' : 'border-slate-200')}>
              <KeyRound className={'w-4 h-4 shrink-0 ' + s.accent} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{k.name}</div>
                <div className={'text-[11px] ' + s.muted}>Dodano {fmt(k.createdAt)} · ostatnio użyty {fmt(k.lastUsed)} · {k.alg === -7 ? 'ES256' : 'RS256'}</div>
              </div>
              <button type="button" onClick={() => setToRemove(k.id)} aria-label={'Usuń klucz ' + k.name} className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <label className="sr-only" htmlFor="eisma-keyname">Nazwa klucza</label>
        <input aria-label="Nazwa klucza"
          id="eisma-keyname"
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          maxLength={40}
          placeholder="Nazwa klucza, np. YubiKey biuro"
          className={'flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm ' + s.input}
        />
        <button type="button" onClick={addKey} disabled={busy || support !== 'ok'} className={btn + s.primary}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Dodaj klucz
        </button>
      </div>

      {cfg.keys.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer mr-auto">
            <input
              type="checkbox"
              checked={cfg.required}
              onChange={(e) => (e.target.checked ? setRequired(true) : setConfirmDisable(true))}
              className="w-4 h-4"
            />
            Wymagaj klucza przy logowaniu
          </label>
          <button type="button" onClick={testKey} disabled={busy || support !== 'ok'} className={btn + 'border ' + s.secondary}>
            <ShieldCheck className="w-4 h-4" /> Sprawdź klucz
          </button>
          <button type="button" onClick={newCodes} className={btn + 'border ' + s.secondary}>
            <RefreshCw className="w-4 h-4" /> Nowe kody zapasowe
          </button>
        </div>
      )}

      {cfg.keys.length > 0 && !codes && (
        <p className={'text-xs mb-3 ' + s.muted}>Pozostałe kody zapasowe: {cfg.recoveryHashes.length} z 8.</p>
      )}

      {codes && (
        <div className="mb-4 p-3 rounded-lg border border-sky-500/40 bg-sky-500/10">
          <p className="text-xs font-bold mb-2">Kody zapasowe — zapisz je teraz, nie zobaczysz ich ponownie</p>
          <div className="grid grid-cols-2 gap-1 font-mono text-sm mb-3">
            {codes.map((c) => <span key={c}>{c}</span>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => navigator.clipboard?.writeText(codesText()).then(() => showNotice('Skopiowano', 'Kody są w schowku.'))} className={btn + 'border ' + s.secondary}>
              <Copy className="w-4 h-4" /> Kopiuj
            </button>
            <button type="button" onClick={downloadCodes} className={btn + 'border ' + s.secondary}>
              <Download className="w-4 h-4" /> Pobierz .txt
            </button>
            <button type="button" onClick={() => { setCodes(null); refresh(); }} className={btn + s.primary}>Zapisałem kody</button>
          </div>
        </div>
      )}

      <p className={'text-[11px] leading-relaxed ' + s.muted}>
        Jak to działa: klucz podpisuje losowe wyzwanie, a Firmoskop sprawdza podpis kluczem publicznym zapisanym na tym urządzeniu. Klucz prywatny nigdy nie opuszcza YubiKeya.
        Ograniczenie: Firmoskop nie ma własnego serwera, więc sprawdzenie odbywa się w przeglądarce. Chroni to dostęp do aplikacji na tym urządzeniu, ale nie szyfruje danych i nie zastępuje weryfikacji serwerowej.
        Ustawienie dotyczy tylko tej przeglądarki — na innym urządzeniu dodaj klucz osobno. Zalecamy dwa klucze (główny i zapasowy).
      </p>

      <ConfirmDialog
        open={!!removing}
        isDarkMode={isDarkMode}
        danger
        title="Usunąć klucz?"
        message={'Klucz „' + (removing?.name || '') + '” przestanie działać w Firmoskopie na tym urządzeniu.' + (lastKey ? ' To ostatni klucz — logowanie wróci do samego hasła.' : '')}
        confirmLabel="Usuń klucz"
        secondStep={lastKey ? { title: 'Czy na pewno?', message: 'Konto straci drugi składnik logowania.' } : undefined}
        onConfirm={() => { if (toRemove) removeKey(toRemove); setToRemove(null); }}
        onCancel={() => setToRemove(null)}
      />
      <ConfirmDialog
        open={confirmDisable}
        isDarkMode={isDarkMode}
        danger
        title="Wyłączyć wymaganie klucza?"
        message="Aplikacja przestanie prosić o klucz sprzętowy. Klucze zostaną zapisane i możesz włączyć ochronę ponownie."
        confirmLabel="Wyłącz"
        onConfirm={() => { setRequired(false); setConfirmDisable(false); }}
        onCancel={() => setConfirmDisable(false)}
      />
    </section>
  );
}
