/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  FolderLock,
  Scale,
  Calendar,
  FileText,
  UserCheck,
  CalendarDays,
  Sun,
  Moon,
  ShieldCheck,
  LogOut,
  Settings,
  ScanText,
  Umbrella,
  Stamp,
  PenTool,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { UserRole } from '../types';
import { ROLES, canView } from '../utils/roles';
import { auth } from '../utils/firebase';
import { signOut } from 'firebase/auth';
import { isLocalMode, setStorageMode } from '../utils/dataStore';
// S16: oznaczenie modułów spoza planu i blokada symulatora ról w planie Start
import { PlanId, lockReason, canUseRoles } from '../utils/plans';
import { ProBadge } from './PlanGate';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  testDateStr: string;
  setTestDateStr: (date: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  isMobileNavOpen?: boolean; // M1
  plan?: PlanId; // S16
}

// S5: lista ról pochodzi z jednej macierzy uprawnień (src/utils/roles.ts)
const roles = ROLES;

export default function Sidebar({
  activeTab,
  setActiveTab,
  currentRole,
  setCurrentRole,
  testDateStr,
  setTestDateStr,
  isDarkMode,
  setIsDarkMode,
  isMobileNavOpen = false,
  plan = 'pro',
}: SidebarProps) {
  const rolesAllowed = canUseRoles(plan);
  // Audyt 16.12: symulator roli i zmiana daty KPA tylko w trybie demonstracyjnym (lokalnym)
  const demoTools = isLocalMode();
  // Mobile: narzędzia (rola, data KPA, motyw) zwinięte, aby zostało jak najwięcej miejsca na menu
  const [toolsOpen, setToolsOpen] = useState(false);
  useEffect(() => {
    if (!isMobileNavOpen) setToolsOpen(false);
  }, [isMobileNavOpen]);

  const menuItems = [
    { id: 'dashboard', name: 'Dashboard główny', icon: LayoutDashboard },
    { id: 'companies', name: 'Zarządzanie Spółkami', icon: Building2 },
    { id: 'documents', name: 'Dokumenty i skany', icon: ScanText },
    { id: 'compliance', name: 'Ubezpieczenia i przeglądy', icon: Umbrella },
    { id: 'notary', name: 'E-notariusz', icon: Stamp },
    { id: 'cases', name: 'Sprawy i terminy KPA', icon: FolderLock },
    { id: 'signing', name: 'Podpis i e-Doręczenia', icon: PenTool },
    { id: 'corpgov', name: 'Ład Korporacyjny', icon: Scale },
    { id: 'calendar', name: 'Terminarz / Kalendarz', icon: Calendar },
    { id: 'templates', name: 'Szablony Pism', icon: FileText },
    { id: 'settings', name: 'Ustawienia', icon: Settings },
  ];

  return (
    <aside
      className={`w-72 max-w-[85vw] flex flex-col shrink-0 h-screen border-r transition-transform duration-200 fixed inset-y-0 left-0 z-50 lg:static lg:z-auto lg:translate-x-0 ${
        isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
      } ${
        isDarkMode
          ? 'bg-[#111111] text-slate-200 border-white/10'
          : 'bg-[#f3f4f6] text-[#111827] border-slate-200'
      }`}
    >
      {/* Brand Header */}
      <div className={`px-6 py-3 lg:p-6 border-b shrink-0 ${isDarkMode ? 'border-white/10 bg-[#111111]' : 'border-slate-200 bg-[#f3f4f6]'}`}>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-5 h-5 bg-amber-500 rounded flex items-center justify-center text-black">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <span className={`font-bold text-lg tracking-tight ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>Firmo<span className="text-amber-500">skop</span></span>
        </div>
        <p className={`text-[10px] uppercase tracking-widest font-semibold font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>Monitoring Aktywów</p>
      </div>

      {/* Role Switcher */}
      <div hidden={!demoTools} id="eisma-nav-tools-a" className={`${toolsOpen ? 'block' : 'hidden'} lg:block order-3 lg:order-none px-4 py-3 lg:py-4 border-b shrink-0 ${isDarkMode ? 'border-white/10 bg-[#111111]' : 'border-slate-200 bg-[#f3f4f6]'}`}>
        <label className={`block text-[11px] font-semibold tracking-wider uppercase mb-2 ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
          <span className="flex items-center gap-1">
            <UserCheck className="w-3 h-3 text-amber-500" /> Symulator Roli {!rolesAllowed && <ProBadge className="ml-1" />}
          </span>
        </label>
        <select aria-label="Symulator Roli"
          value={currentRole}
          onChange={(e) => setCurrentRole(e.target.value as UserRole)}
          disabled={!rolesAllowed}
          title={rolesAllowed ? undefined : 'Role i wielu użytkowników są dostępne w planie Pro'}
          className={`w-full text-xs rounded-md p-2 outline-none focus:ring-1 border font-medium ${
            isDarkMode 
              ? 'bg-zinc-900 border-white/10 text-white focus:ring-amber-500' 
              : 'bg-white border-[#9ca3af] text-[#111827] focus:ring-indigo-650'
          }`}
        >
          {roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <p className={`text-[10px] mt-1 font-mono italic ${isDarkMode ? 'text-zinc-400' : 'text-slate-600 font-medium'}`}>
          {roles.find((r) => r.value === currentRole)?.desc}
        </p>
      </div>

        {/* Mobile: przycisk rozwijający symulator roli, datę KPA i motyw */}
        <button
          type="button"
          onClick={() => setToolsOpen((v) => !v)}
          aria-expanded={toolsOpen}
          aria-controls="eisma-nav-tools-a eisma-nav-tools-b"
          className={`lg:hidden order-2 shrink-0 w-full flex items-center gap-2 px-4 py-2.5 border-t text-xs font-semibold cursor-pointer ${
            isDarkMode ? 'border-white/10 text-zinc-300 hover:bg-white/5' : 'border-slate-200 text-slate-700 hover:bg-slate-200/60'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="shrink-0">{demoTools ? 'Rola · data KPA · motyw' : 'Motyw'}</span>
          <span className={`ml-auto truncate font-mono text-[10px] ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
            {toolsOpen ? 'zwiń' : demoTools ? (roles.find((r) => r.value === currentRole)?.label || '') + ' · ' + testDateStr : ''}
          </span>
          <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
        </button>

      {/* Main Navigation Tab Items */}
      <nav className="flex-1 px-3 py-2 lg:py-4 space-y-1 overflow-y-auto order-1 lg:order-none">
        <span className={`block px-3 text-[10px] font-bold tracking-widest uppercase mb-2 ${isDarkMode ? 'text-slate-500' : 'text-slate-600 font-extrabold'}`}>
          Menu główne
        </span>
        {menuItems.filter((item) => canView(currentRole, item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? isDarkMode
                    ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-xs'
                    : 'bg-[#02569A] text-white shadow-xs font-bold border border-indigo-700'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  : 'text-[#4b5563] hover:bg-slate-200 hover:text-[#111827] border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? (isDarkMode ? 'text-amber-500' : 'text-white') : (isDarkMode ? 'text-slate-400' : 'text-[#4b5563]')}`} />
              <span className="truncate">{item.name}</span>
              {lockReason(plan, item.id) && (
                <ProBadge className="ml-auto shrink-0" label={lockReason(plan, item.id) === 'pro' ? 'PRO' : lockReason(plan, item.id) === 'account' ? 'KONTO' : 'PLAN'} />
              )}
            </button>
          );
        })}
      </nav>

      {/* Date & Settings Footer */}
      <div className={`p-3 lg:p-4 border-t space-y-3 shrink-0 order-4 lg:order-none ${isDarkMode ? 'border-white/10 bg-[#111111]' : 'border-slate-200 bg-[#f3f4f6]'}`}>
          {/* Mobile: data KPA i motyw chowają się razem z symulatorem roli */}
          <div id="eisma-nav-tools-b" className={`${toolsOpen ? 'block' : 'hidden'} lg:block space-y-3`}>
        {/* Data do symulacji terminów — tylko tryb demonstracyjny */}
        <div className="space-y-1.5" hidden={!demoTools}>
          <label className={`text-[11px] font-semibold tracking-wider uppercase flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
            <CalendarDays className="w-3 h-3 text-amber-500" /> Data symulacji (demo)
          </label>
          <input aria-label="Data symulacji (demo)"
            type="date"
            value={testDateStr}
            onChange={(e) => setTestDateStr(e.target.value)}
            className={`w-full text-xs rounded p-1.5 outline-none border ${
              isDarkMode 
                ? 'bg-zinc-900 text-white border-white/10 accent-amber-500' 
                : 'bg-white text-[#111827] border-[#9ca3af] accent-indigo-500'
            }`}
          />
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              setTestDateStr(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
            }}
            className={`w-full text-[11px] font-semibold rounded p-1 border cursor-pointer transition-colors ${isDarkMode ? 'border-white/10 text-amber-400 hover:bg-white/5' : 'border-[#9ca3af] text-indigo-600 hover:bg-indigo-50'}`}
          >
            Dziś
          </button>
          <p className="text-[9px] text-zinc-500">
            Domyślnie dzisiejsza data. Zmień ją, by sprawdzić terminy w innym dniu.
          </p>
        </div>

        {/* Dark/Light mode toggle */}
        <div className={`flex items-center justify-between pt-1 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
          <span className={`text-xs ${isDarkMode ? 'text-zinc-300' : 'text-[#111827] font-semibold'}`}>Motyw kolorów</span>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-1.5 rounded-md border transition-all hover:brightness-110 flex items-center gap-1.5 cursor-pointer ${
              isDarkMode
                ? 'bg-zinc-800 border-zinc-700 text-yellow-400'
                : 'bg-white hover:bg-slate-100 border-[#9ca3af] text-indigo-650'
            }`}
            title={isDarkMode ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span className="text-[10px] font-medium text-white">Jasny</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span className="text-[10px] font-semibold text-[#111827]">Ciemny</span>
              </>
            )}
          </button>
        </div>
          </div>

        {/* User context & log out */}
        <div className={`flex flex-col gap-1 ${toolsOpen ? 'pt-2 border-t' : ''} lg:pt-2 lg:border-t ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] truncate max-w-[190px] font-mono ${isDarkMode ? 'text-zinc-400' : 'text-slate-600 font-bold'}`} title={auth.currentUser?.email || ''}>
              {isLocalMode() ? 'Tryb lokalny · dane na tym urządzeniu' : 'Tryb chmurowy · ' + (auth.currentUser?.email || '')}
            </span>
            <button
              onClick={() => {
              // S8b: wyjście z trybu lokalnego wraca do ekranu logowania; dane zostają na urządzeniu
              if (isLocalMode()) {
                setStorageMode('cloud');
                window.location.reload();
              } else {
                signOut(auth);
              }
            }}
              className={`p-1 px-2 hover:bg-red-500/10 hover:text-red-500 rounded transition-all text-xs flex items-center gap-1 cursor-pointer font-bold ${isDarkMode ? 'text-[#a1a1aa]' : 'text-[#4b5563]'}`}
            >
              <LogOut className="w-3 h-3 shrink-0" />
              <span>Wyloguj</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
