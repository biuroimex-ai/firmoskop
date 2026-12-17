/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// K1: Ustawienia bez atrap — tylko działające funkcje (konto, hasło, wygląd, pomoc i dokumenty).
// Instalacja, kopia danych, klucz sprzętowy i macierz ról są renderowane pod tym widokiem w App.tsx.

import React, { useState } from 'react';
import { UserCircle, KeyRound, Sun, Moon, LifeBuoy, Rocket, FileText, HardDrive, Cloud, Loader2, Trash2 } from 'lucide-react';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { auth } from '../utils/firebase';
import { isLocalMode } from '../utils/dataStore';
import { Company, Case, UserRole } from '../types';
import { getRoleLabel } from '../utils/roles';
import { openLegal, CONTACT_EMAIL } from '../utils/legal';

interface SettingsViewProps {
  isDarkMode: boolean;
  setIsDarkMode?: (dark: boolean) => void;
  companies: Company[];
  cases: Case[];
  currentRole: string;
  onShowGuide?: () => void;
}

function passwordError(code: string): string {
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Obecne hasło jest nieprawidłowe.';
    case 'auth/weak-password':
      return 'Nowe hasło jest za słabe. Użyj co najmniej 8 znaków.';
    case 'auth/too-many-requests':
      return 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.';
    case 'auth/network-request-failed':
      return 'Brak połączenia z internetem.';
    default:
      return 'Nie udało się zmienić hasła (' + code + ').';
  }
}

export default function SettingsView({ isDarkMode, setIsDarkMode, companies, cases, currentRole, onShowGuide }: SettingsViewProps) {
  const local = isLocalMode();
  const email = auth.currentUser?.email || '';
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [repeatPw, setRepeatPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const accent = isDarkMode ? 'text-amber-500' : 'text-indigo-600';
  const input = isDarkMode ? 'bg-black/40 border-white/15 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const btn = 'px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ';

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) return setPwMsg({ ok: false, text: 'Nowe hasło musi mieć co najmniej 8 znaków.' });
    if (newPw !== repeatPw) return setPwMsg({ ok: false, text: 'Nowe hasła nie są identyczne.' });
    const user = auth.currentUser;
    if (!user || !user.email) return setPwMsg({ ok: false, text: 'Brak zalogowanego konta.' });
    setBusy(true);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPw));
      await updatePassword(user, newPw);
      setCurrentPw('');
      setNewPw('');
      setRepeatPw('');
      setPwMsg({ ok: true, text: 'Hasło zostało zmienione.' });
    } catch (err) {
      setPwMsg({ ok: false, text: passwordError((err as { code?: string }).code || 'unknown') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 mb-6">
      <h2 className={'text-2xl font-black tracking-tight ' + (isDarkMode ? 'text-white' : 'text-[#111827]')}>Ustawienia</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Konto */}
        <section className={'p-5 rounded-2xl border shadow-sm ' + card} aria-labelledby="st-account">
          <div className="flex items-center gap-2 mb-3">
            <UserCircle className={'w-4 h-4 ' + accent} />
            <h3 id="st-account" className="text-base font-bold">Konto</h3>
          </div>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between gap-3">
              <dt className={muted}>Tryb danych</dt>
              <dd className="flex items-center gap-1 font-semibold text-right">
                {local ? <HardDrive className="w-4 h-4 text-emerald-500" /> : <Cloud className="w-4 h-4 text-sky-500" />}
                {local ? 'Lokalny — dane na tym urządzeniu' : 'Chmurowy — konto Firebase'}
              </dd>
            </div>
            {!local && (
              <div className="flex justify-between gap-3">
                <dt className={muted}>E-mail</dt>
                <dd className="font-semibold break-all text-right">{email}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className={muted}>Rola</dt>
              <dd className="font-semibold text-right">{getRoleLabel(currentRole as UserRole)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className={muted}>Dane</dt>
              <dd className="font-semibold text-right">{companies.length} spółek · {cases.length} spraw</dd>
            </div>
          </dl>
        </section>

        {/* Wygląd */}
        <section className={'p-5 rounded-2xl border shadow-sm ' + card} aria-labelledby="st-look">
          <div className="flex items-center gap-2 mb-3">
            {isDarkMode ? <Moon className={'w-4 h-4 ' + accent} /> : <Sun className={'w-4 h-4 ' + accent} />}
            <h3 id="st-look" className="text-base font-bold">Wygląd</h3>
          </div>
          <div className="flex gap-2" role="radiogroup" aria-label="Motyw kolorów">
            <button type="button" role="radio" aria-checked={!isDarkMode} onClick={() => setIsDarkMode?.(false)} className={btn + 'flex-1 border ' + (!isDarkMode ? primary + ' border-transparent' : secondary)}>
              <Sun className="w-4 h-4" /> Jasny
            </button>
            <button type="button" role="radio" aria-checked={isDarkMode} onClick={() => setIsDarkMode?.(true)} className={btn + 'flex-1 border ' + (isDarkMode ? primary + ' border-transparent' : secondary)}>
              <Moon className="w-4 h-4" /> Ciemny
            </button>
          </div>
          <p className={'text-xs mt-3 ' + muted}>Motyw jest zapamiętywany na tym urządzeniu.</p>
        </section>

        {/* Hasło — tylko konto w chmurze */}
        {!local && (
          <section data-own-account className={'p-5 rounded-2xl border shadow-sm ' + card} aria-labelledby="st-pw">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className={'w-4 h-4 ' + accent} />
              <h3 id="st-pw" className="text-base font-bold">Zmiana hasła</h3>
            </div>
            <form onSubmit={changePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="st-pw-cur">Obecne hasło</label>
                <input aria-label="Obecne hasło" id="st-pw-cur" type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className={'w-full px-3 py-2 rounded-lg border text-sm ' + input} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="st-pw-new">Nowe hasło (min. 8 znaków)</label>
                  <input aria-label="Nowe hasło (min. 8 znaków)" id="st-pw-new" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className={'w-full px-3 py-2 rounded-lg border text-sm ' + input} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="st-pw-rep">Powtórz nowe hasło</label>
                  <input aria-label="Powtórz nowe hasło" id="st-pw-rep" type="password" autoComplete="new-password" value={repeatPw} onChange={(e) => setRepeatPw(e.target.value)} className={'w-full px-3 py-2 rounded-lg border text-sm ' + input} />
                </div>
              </div>
              {pwMsg && <p role="status" className={'text-sm ' + (pwMsg.ok ? 'text-emerald-500' : 'text-red-500')}>{pwMsg.text}</p>}
              <button type="submit" disabled={busy || !currentPw || !newPw || !repeatPw} className={btn + primary}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Zmień hasło
              </button>
            </form>
          </section>
        )}

        {/* Pomoc i dokumenty */}
        <section className={'p-5 rounded-2xl border shadow-sm ' + card} aria-labelledby="st-help">
          <div className="flex items-center gap-2 mb-3">
            <LifeBuoy className={'w-4 h-4 ' + accent} />
            <h3 id="st-help" className="text-base font-bold">Pomoc i dokumenty</h3>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {onShowGuide && (
              <button type="button" onClick={onShowGuide} className={btn + 'border ' + secondary}><Rocket className="w-4 h-4" /> Pokaż „Jak zacząć”</button>
            )}
            <button type="button" onClick={() => openLegal('privacy')} className={btn + 'border ' + secondary}><FileText className="w-4 h-4" /> Polityka prywatności</button>
            <button type="button" onClick={() => openLegal('terms')} className={btn + 'border ' + secondary}><FileText className="w-4 h-4" /> Regulamin</button>
          </div>
          <div className={'p-3 rounded-lg border text-xs ' + inner}>
            <div className="flex items-center gap-2 font-bold mb-1"><Trash2 className="w-4 h-4 text-red-500" /> Usunięcie danych</div>
            {local ? (
              <p className={muted}>Dane są tylko na tym urządzeniu. Usuniesz je przyciskiem „Usuń wszystkie dane z tego urządzenia” w sekcji „Twoje dane i prywatność” poniżej.</p>
            ) : (
              <p className={muted}>
                Aby usunąć konto i wszystkie dane z chmury, napisz z adresu konta na {CONTACT_EMAIL}. Konto i dane usuniemy w ciągu 30 dni. Wcześniej pobierz kopię danych poniżej.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
