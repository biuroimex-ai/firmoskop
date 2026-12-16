import React, { useState } from 'react';
import { auth } from '../utils/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { openLegal, TERMS_VERSION } from '../utils/legal';
import { LogIn, UserPlus, ShieldAlert, CheckCircle, Briefcase, Sparkles, HardDrive } from 'lucide-react';
import { setStorageMode, LOCAL_UID } from '../utils/dataStore';
import { requestSampleData } from '../utils/onboarding';
import { LegalHost, LegalLinks } from './LegalDialog';

interface LoginProps {
  isDarkMode: boolean;
  initialRegister?: boolean; // S17: wejście ze strony startowej („Wypróbuj 14 dni”)
}

export default function Login({ isDarkMode, initialRegister = false }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(initialRegister);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // S2A: walidacja inline pól
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false); // K1
  // Audyt 16.12: oświadczenie B2B i status przedsiębiorcy na prawach konsumenta (Regulamin §1, §11)
  const [acceptB2B, setAcceptB2B] = useState(false);
  const [consumerLike, setConsumerLike] = useState(false);

  const handleResetPassword = async () => {
    setError(null); setSuccess(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setEmailError('Wpisz adres e-mail konta, aby zresetować hasło.'); return; }
    try { await sendPasswordResetEmail(auth, email.trim()); } catch (e) { console.warn(e); }
    // Ta sama odpowiedź niezależnie od tego, czy konto istnieje (ochrona przed sprawdzaniem adresów)
    setSuccess('Jeśli konto z tym adresem istnieje, wysłaliśmy link do ustawienia nowego hasła.');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // M2: blokada podwójnego kliknięcia
    setEmailError(null); setPasswordError(null);
    let hasFieldError = false;
    if (!email.trim()) { setEmailError('Podaj adres e-mail.'); hasFieldError = true; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setEmailError('Nieprawidłowy format adresu e-mail.'); hasFieldError = true; }
    if (!password.trim()) { setPasswordError('Podaj hasło.'); hasFieldError = true; }
    // K1: przy rejestracji — akceptacja Regulaminu i hasło min. 8 znaków
    if (isRegistering && password && password.length < 12) { setPasswordError('Hasło musi mieć co najmniej 12 znaków.'); hasFieldError = true; }
    if (isRegistering && !acceptTerms) {
      setError('Aby założyć konto, zaakceptuj Regulamin.');
      return;
    }
    if (isRegistering && !acceptB2B) {
      setError('Usługa jest przeznaczona dla przedsiębiorców — potwierdź oświadczenie.');
      return;
    }
    if (hasFieldError) {
      setError('Sprawdź podświetlone pola i spróbuj ponownie.');
      return;
    }
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (isRegistering) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        // Dowód zawarcia umowy: wersja Regulaminu, data akceptacji, oświadczenie B2B (Regulamin §5)
        await setDoc(doc(db, 'users', cred.user.uid), {
          termsVersion: TERMS_VERSION,
          acceptedAt: new Date().toISOString(),
          b2bDeclaration: true,
          consumerLikeEntrepreneur: consumerLike,
        }, { merge: true }).catch((e) => console.warn('Zapis akceptacji Regulaminu nie powiódł się', e));
        sendEmailVerification(cred.user).catch((e) => console.warn(e));
        setSuccess('Konto zostało utworzone pomyślnie! Logowanie...');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error(err);
      let translatedError = 'Błąd autoryzacji. Spróbuj ponownie.';
      if (err.code === 'auth/invalid-credential') {
        translatedError = 'Nieprawidłowy e-mail lub hasło.';
      } else if (err.code === 'auth/email-already-in-use') {
        translatedError = 'Ten adres e-mail jest już zarejestrowany.';
      } else if (err.code === 'auth/weak-password') {
        translatedError = 'Hasło musi mieć co najmniej 12 znaków.';
      } else if (err.code === 'auth/invalid-email') {
        translatedError = 'Niepoprawny format adresu e-mail.';
      } else if (err.code === 'auth/operation-not-allowed') {
        translatedError = 'Logowanie jest chwilowo niedostępne. Spróbuj później lub napisz na kontakt@firmoskop.com.';
      }
      setError(translatedError);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div
      className={`min-h-screen flex items-center justify-center p-6 ${
        isDarkMode ? 'bg-[#0A0A0A] text-slate-100' : 'bg-slate-50 text-slate-800'
      }`}
    >
      <div
        className={`w-full max-w-md p-8 rounded-3xl border transition-all duration-300 ${
          isDarkMode
            ? 'bg-[#141414] border-white/10 shadow-2xl shadow-black/40'
            : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'
        }`}
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className={`p-4 rounded-2xl mb-4 ${
              isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-600'
            }`}
          >
            <Briefcase className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight font-sans">
            Firmoskop
          </h1>
          <p className="text-xs text-zinc-400 mt-1 uppercase tracking-wider font-semibold">
            Monitoring aktywów firmy
          </p>
        </div>

        {error && (
          <div className="flex flex-col gap-2 p-3.5 mb-4 rounded-xl border border-red-500/20 bg-red-500/5 text-xs text-red-500">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="font-bold uppercase tracking-wider text-[10px]">Komunikat systemowy</span>
            </div>
            <p className="leading-relaxed">
              {error.includes('https://') ? (
                <>
                  {error.split('https://')[0]}
                  <a
                    href={'https://' + error.split('https://')[1]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-amber-500 hover:text-amber-400 font-extrabold block mt-1.5 break-all"
                  >
                    https://{error.split('https://')[1]}
                  </a>
                </>
              ) : (
                error
              )}
            </p>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-500">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleAuth} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-[10px] font-black tracking-wider uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
              Adres e-mail
            </label>
            <input
              type="email"
              required
              className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none ${
                isDarkMode
                  ? 'bg-[#0D0D0D] border-white/10 text-white focus:border-amber-500/50'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
              }`}
              id="login-email"
              autoComplete="email"
              placeholder="np. biuro@firma.pl"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(null); }}
              aria-invalid={!!emailError}
            />
            {emailError && (
              <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" /> {emailError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[10px] font-black tracking-wider uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
              Hasło
            </label>
            <input
              type="password"
              id="login-password"
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              required
              className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none ${
                isDarkMode
                  ? 'bg-[#0D0D0D] border-white/10 text-white focus:border-amber-500/50'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
              }`}
              placeholder="••••••••"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (passwordError) setPasswordError(null); }}
              aria-invalid={!!passwordError}
            />
            {passwordError && (
              <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" /> {passwordError}
              </p>
            )}
          </div>

            {/* Audyt 16.12: reset hasła, zgody i oświadczenie B2B */}
            {!isRegistering && (
              <button type="button" onClick={handleResetPassword} className="text-xs underline text-slate-600 dark:text-zinc-400">Nie pamiętasz hasła?</button>
            )}
            {isRegistering && (
              <p className="text-xs text-slate-600 dark:text-zinc-400">Hasło: co najmniej 12 znaków. Najlepiej użyj menedżera haseł.</p>
            )}
            {isRegistering && (
              <div className="space-y-2 text-xs text-slate-700 dark:text-zinc-300">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 w-4 h-4" />
                  <span>Akceptuję <a href="/regulamin" onClick={(e) => { e.preventDefault(); openLegal('terms'); }} className="underline">Regulamin</a> i potwierdzam zapoznanie się z <a href="/polityka-prywatnosci" onClick={(e) => { e.preventDefault(); openLegal('privacy'); }} className="underline">Polityką prywatności</a>. <span className="text-red-500">*</span></span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={acceptB2B} onChange={(e) => setAcceptB2B(e.target.checked)} className="mt-0.5 w-4 h-4" />
                  <span>Oświadczam, że zakładam konto jako przedsiębiorca lub w imieniu przedsiębiorcy. <span className="text-red-500">*</span></span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={consumerLike} onChange={(e) => setConsumerLike(e.target.checked)} className="mt-0.5 w-4 h-4" />
                  <span>Jestem przedsiębiorcą na prawach konsumenta (jednoosobowa działalność, umowa nie ma dla mnie charakteru zawodowego) — opcjonalnie.</span>
                </label>
              </div>
            )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer ${
              loading ? 'opacity-50 cursor-not-allowed' : ''
            } ${
              isDarkMode
                ? 'bg-amber-500 hover:bg-amber-600 text-black font-extrabold'
                : 'bg-indigo-650 hover:bg-indigo-700 text-white'
            }`}
          >
            {loading ? (
              <span>Autoryzacja...</span>
            ) : isRegistering ? (
              <>
                <UserPlus className="w-4 h-4" /> Załóż konto
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Zaloguj się
              </>
            )}
          </button>
        </form>

            {/* K1: wypróbowanie na danych przykładowych — bez konta, wszystko na tym urządzeniu */}
            <button
              type="button"
              onClick={() => {
                setStorageMode('local');
                requestSampleData(LOCAL_UID);
                window.location.reload();
              }}
              disabled={loading}
              className={`w-full mt-3 py-3 rounded-xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              } ${
                isDarkMode
                  ? 'border-amber-500/40 text-amber-400 hover:bg-amber-500/10'
                  : 'border-indigo-300 text-indigo-700 hover:bg-indigo-50'
              }`}
            >
              <Sparkles className="w-4 h-4" /> Wypróbuj na przykładowych danych
            </button>
            <p className="text-[11px] text-zinc-500 text-center mt-2 leading-relaxed">
              Bez zakładania konta: przykładowe spółki i sprawy zapiszemy tylko w tej przeglądarce. Usuniesz je jednym przyciskiem w Ustawieniach.
            </p>

        {/* S8b: praca bez konta — dane wyłącznie na tym urządzeniu */}
        <button
          type="button"
          onClick={() => {
            setStorageMode('local');
            window.location.reload();
          }}
          disabled={loading}
          className={'w-full mt-3 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 border cursor-pointer ' + (isDarkMode ? 'border-white/10 text-zinc-300 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-50')}
        >
          <HardDrive className="w-4 h-4" /> Używaj bez konta — dane tylko na tym urządzeniu
        </button>
            <p className="text-[11px] text-zinc-500 text-center mt-3 leading-relaxed">
              Zasady korzystania: <LegalLinks />
            </p>
            <LegalHost isDarkMode={isDarkMode} />

        <div className="border-t border-white/10 mt-6 pt-4 text-center">
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError(null);
              setSuccess(null);
            }}
            className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            {isRegistering
              ? 'Posiadasz już konto? Zaloguj się teraz'
              : 'Nie masz konta? Zarejestruj się bezpłatnie'}
          </button>
        </div>
      </div>
    </div>
  );
}
