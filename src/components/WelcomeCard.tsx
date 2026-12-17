import React, { useState } from 'react';
import { Sparkles, X, LayoutDashboard, UserCheck, CalendarClock } from 'lucide-react';

interface WelcomeCardProps {
  isDarkMode: boolean;
}

const STORAGE_KEY = 'lexcorp_welcome_dismissed_v1';

export default function WelcomeCard({ isDarkMode }: WelcomeCardProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const close = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {}
    setDismissed(true);
  };

  return (
    <div
      className={`relative rounded-2xl border p-5 ${
        isDarkMode
          ? 'bg-amber-500/5 border-amber-500/20 text-slate-200'
          : 'bg-indigo-50 border-indigo-200 text-slate-800'
      }`}
    >
      <button
        type="button"
        aria-label="Zamknij powitanie"
        onClick={close}
        className={`absolute top-3 right-3 p-1.5 rounded-lg ${
          isDarkMode ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-black/5 text-slate-500'
        }`}
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-5 h-5 text-amber-500" />
        <h2 className="text-lg font-bold tracking-tight">Witaj w Firmoskopie</h2>
      </div>
      <p className="text-sm mb-3 opacity-90">
        To Twój pulpit do zarządzania spółkami i pilnowania terminów KPA. Trzy rzeczy na start:
      </p>
      <ul className="space-y-2 text-sm">
        <li className="flex items-start gap-2">
          <LayoutDashboard className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" />
          <span><b>Dashboard</b> zbiera najpilniejsze sprawy, terminy i obowiązki — tu zaczynaj każdego dnia.</span>
        </li>
        <li className="flex items-start gap-2">
          <UserCheck className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" />
          <span><b>Ustawienia</b> — kopia danych, klucz sprzętowy (YubiKey) oraz plan i płatności.</span>
        </li>
        <li className="flex items-start gap-2">
          <CalendarClock className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" />
          <span><b>Data systemowa (KPA)</b> u dołu menu steruje licznikami terminów — zmień ją, by przetestować scenariusze.</span>
        </li>
      </ul>
    </div>
  );
}
