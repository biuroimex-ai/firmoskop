/**
 * S5: Baner trybu podglądu oraz tabela ról i uprawnień.
 */
import React, { useEffect, useState } from 'react';
import { Eye, ShieldAlert, ShieldCheck } from 'lucide-react';
import { UserRole } from '../types';
import { MODULES, ROLES, PERMISSIONS, ACCESS_LABEL, AccessLevel, getAccess, getRoleLabel, ROLE_BLOCKED_EVENT } from '../utils/roles';

interface BannerProps {
  role: UserRole;
  module: string;
  isDarkMode: boolean;
}

export function RoleAccessBanner({ role, module, isDarkMode }: BannerProps) {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const onBlocked = () => {
      setBlocked(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setBlocked(false), 2500);
    };
    window.addEventListener(ROLE_BLOCKED_EVENT, onBlocked);
    return () => {
      window.removeEventListener(ROLE_BLOCKED_EVENT, onBlocked);
      window.clearTimeout(timer);
    };
  }, []);

  if (getAccess(role, module) !== 'podglad') return null;

  const tone = blocked
    ? 'border-red-500/40 bg-red-500/10 text-red-500'
    : isDarkMode
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
      : 'border-indigo-300 bg-indigo-50 text-indigo-800';

  return (
    <div role="status" aria-live="polite" className={'flex items-start gap-3 p-3 rounded-xl border text-xs ' + tone}>
      {blocked ? <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" /> : <Eye className="w-4 h-4 shrink-0 mt-0.5" />}
      <div>
        <p className="font-bold">{blocked ? 'Brak uprawnień do zmian' : 'Tryb podglądu'}</p>
        <p>Rola „{getRoleLabel(role)}” może przeglądać ten moduł, ale nie może zapisywać zmian.</p>
      </div>
    </div>
  );
}

const levelClass = (level: AccessLevel, isDarkMode: boolean): string => {
  switch (level) {
    case 'pelny':
      return isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-800';
    case 'edycja':
      return isDarkMode ? 'bg-amber-500/15 text-amber-300' : 'bg-indigo-100 text-indigo-800';
    case 'podglad':
      return isDarkMode ? 'bg-zinc-500/15 text-zinc-300' : 'bg-zinc-100 text-zinc-700';
    default:
      return isDarkMode ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700';
  }
};

interface MatrixProps {
  currentRole: UserRole;
  isDarkMode: boolean;
}

export function RolesMatrix({ currentRole, isDarkMode }: MatrixProps) {
  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const rowLine = isDarkMode ? 'border-white/5' : 'border-slate-100';
  const highlight = isDarkMode ? 'bg-amber-500/5' : 'bg-indigo-50/60';

  return (
    <section className={'p-5 rounded-2xl border shadow-sm ' + card}>
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck className="w-4 h-4 text-amber-500" />
        <h3 className="text-base font-bold">Role i uprawnienia</h3>
      </div>
      <p className={'text-xs mb-4 ' + muted}>
        Aktualna rola: <strong>{getRoleLabel(currentRole)}</strong>. W trybie demonstracyjnym (bez konta) możesz ją zmienić w „Symulatorze roli” w menu i sprawdzić, co widzi każda rola. Zapraszanie użytkowników z rolami pojawi się w planie Pro.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className={muted}>
              <th className="text-left font-semibold py-2 pr-3">Rola</th>
              {MODULES.map((m) => (
                <th key={m.key} className="text-center font-semibold py-2 px-1">{m.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROLES.map((r) => (
              <tr key={r.value} className={'border-t ' + rowLine + (r.value === currentRole ? ' ' + highlight : '')}>
                <td className="py-2 pr-3">
                  <span className="font-semibold block">{r.label}</span>
                  <span className={'text-[10px] ' + muted}>{r.desc}</span>
                </td>
                {MODULES.map((m) => {
                  const level = PERMISSIONS[r.value][m.key];
                  return (
                    <td key={m.key} className="text-center py-2 px-1">
                      <span className={'inline-block px-2 py-0.5 rounded-md font-semibold ' + levelClass(level, isDarkMode)}>
                        {ACCESS_LABEL[level]}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
