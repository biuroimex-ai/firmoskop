/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { showNotice } from './AppDialog';
import {
  Building2,
  Users,
  Shield,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
  FileCode,
  Download,
  AlertCircle,
  Hash,
  MapPin,
  CheckCircle,
  X,
} from 'lucide-react';
import { Company, Shareholder, BoardMember, CompanyDocument, CompanyStatus } from '../types';
import DecisionPanel from './DecisionPanel';
import { assessCompany } from '../utils/dataQuality';
import RegistryLookup from './RegistryLookup';
import { Database } from 'lucide-react';

interface CompanyManagerProps {
  companies: Company[];
  selectedCompanyId: string | null;
  setSelectedCompanyId: (id: string | null) => void;
  addNewCompany: (company: Company) => void;
  deleteCompany: (id: string) => void;
  isDarkMode: boolean;
  addDocumentToCompany: (companyId: string, doc: CompanyDocument) => void;
}

export default function CompanyManager({
  companies,
  selectedCompanyId,
  setSelectedCompanyId,
  addNewCompany,
  deleteCompany,
  isDarkMode,
  addDocumentToCompany,
}: CompanyManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  // S10: okno pobierania danych z KRS / białej listy
  const [registryMode, setRegistryMode] = useState<null | 'new' | 'refresh'>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'shareholders' | 'board' | 'docs'>('info');
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);

  // Formularz nowej spółki
  const [newName, setNewName] = useState('');
  const [newKrs, setNewKrs] = useState('');
  const [newNip, setNewNip] = useState('');
  const [newRegon, setNewRegon] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newStatus, setNewStatus] = useState<CompanyStatus>('Aktywna');

  // Formularz wspólników i zarządu przy tworzeniu
  const [tempShareholders, setTempShareholders] = useState<Shareholder[]>([
    { name: '', shares: 50, shareValue: 50 },
  ]);
  const [tempBoard, setTempBoard] = useState<BoardMember[]>([
    { name: '', role: 'Prezes Zarządu' },
  ]);

  // Symulator drag-and-drop dla dokumentów
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCompany = companies.find((c) => c.id === selectedCompanyId) || null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0] && activeCompany) {
      const file = e.dataTransfer.files[0];
      simulateAddDocument(file.name, file.size);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && activeCompany) {
      const file = e.target.files[0];
      simulateAddDocument(file.name, file.size);
    }
  };

  const simulateAddDocument = (fileName: string, bytes: number) => {
    if (!activeCompany) return;
    const sizeStr = (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    const newDoc: CompanyDocument = {
      id: 'doc-' + Date.now(),
      name: fileName,
      type: fileName.endsWith('.pdf') ? 'Dokument przesłany' : 'Inny załącznik',
      date: new Date().toISOString().split('T')[0],
      fileSize: sizeStr === '0.00 MB' ? '0.12 MB' : sizeStr,
    };
    addDocumentToCompany(activeCompany.id, newDoc);
  };

  const submitNewCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newKrs || !newNip) return;

    const filteredShareholders = tempShareholders.filter((s) => s.name.trim() !== '');
    const filteredBoard = tempBoard.filter((b) => b.name.trim() !== '');

    const newCompany: Company = {
      id: 'co-' + Date.now(),
      name: newName,
      krs: newKrs,
      nip: newNip,
      regon: newRegon,
      address: newAddress,
      status: newStatus,
      shareholders: filteredShareholders.length > 0 ? filteredShareholders : [{ name: 'Fundator Główny', shares: 100, shareValue: 50 }],
      board: filteredBoard.length > 0 ? filteredBoard : [{ name: 'Zarząd Tymczasowy', role: 'Prezes Zarządu' }],
      documents: [],
    };

    addNewCompany(newCompany);
    setSelectedCompanyId(newCompany.id);
    setIsAdding(false);

    // Reset pól
    setNewName('');
    setNewKrs('');
    setNewNip('');
    setNewRegon('');
    setNewAddress('');
    setNewStatus('Aktywna');
    setTempShareholders([{ name: '', shares: 50, shareValue: 50 }]);
    setTempBoard([{ name: '', role: 'Prezes Zarządu' }]);
  };

  const addShareholderRow = () => {
    setTempShareholders([...tempShareholders, { name: '', shares: 10, shareValue: 50 }]);
  };

  const addBoardRow = () => {
    setTempBoard([...tempBoard, { name: '', role: 'Członek Zarządu' }]);
  };

  // Łączna wartość kapitału zakładowego z udziałów wspólników
  const calculateTotalCapital = (co: Company) => {
    return co.shareholders.reduce((sum, s) => sum + s.shares * s.shareValue, 0);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Lista spółek */}
      <div
        className={`xl:col-span-5 p-5 rounded-2xl border ${
          isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
        } shadow-xs space-y-4`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-zinc-100">Nasze Spółki z o.o.</h3>
            <p className="text-xs text-zinc-400">Wykaz podmiotów zarejestrowanych w KRS</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRegistryMode('new')}
            title="Dodaj spółkę na podstawie numeru KRS lub NIP"
            className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 border transition-all ${
              isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Database className="w-4 h-4" /> Z KRS
          </button>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
              isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            <Plus className="w-4 h-4" /> Dodaj spółkę
          </button>
          </div>
        </div>

        {/* Formularz dodawania nowej spółki */}
        {isAdding && (
          <form
            onSubmit={submitNewCompany}
            className={`p-4 rounded-xl border space-y-4 ${
              isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <h4 className="text-sm font-bold text-amber-500">Karta nowej spółki</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Pełna nazwa spółki *
                </label>
                <input aria-label="Pełna nazwa spółki"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="np. KRAK-BUD Sp. z o.o."
                  className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    KRS * (10 cyfr)
                  </label>
                  <input aria-label="KRS (10 cyfr)"
                    type="text"
                    required
                    maxLength={10}
                    value={newKrs}
                    onChange={(e) => setNewKrs(e.target.value.replace(/\D/g, ''))}
                    placeholder="0000123456"
                    className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    NIP * (10 cyfr)
                  </label>
                  <input aria-label="NIP (10 cyfr)"
                    type="text"
                    required
                    maxLength={10}
                    value={newNip}
                    onChange={(e) => setNewNip(e.target.value.replace(/\D/g, ''))}
                    placeholder="5213456789"
                    className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    REGON (9 cyfr)
                  </label>
                  <input aria-label="REGON (9 cyfr)"
                    type="text"
                    maxLength={9}
                    value={newRegon}
                    onChange={(e) => setNewRegon(e.target.value.replace(/\D/g, ''))}
                    placeholder="142345678"
                    className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                    Status
                  </label>
                  <select aria-label="Status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CompanyStatus)}
                    className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none"
                  >
                    <option value="Aktywna">Aktywna</option>
                    <option value="W likwidacji">W likwidacji</option>
                    <option value="Zawieszona">Zawieszona</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1">
                  Adres rejestrowy spółki
                </label>
                <input aria-label="Adres rejestrowy spółki"
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="ul. Piękna 23, 00-677 Warszawa"
                  className="w-full text-xs rounded p-2 bg-zinc-900 border border-zinc-700 text-white outline-none"
                />
              </div>

              {/* Sekcja dodawania wspólników bezpośrednio w formularzu */}
              <div className="pt-2">
                <span className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
                  Zarząd i Wspólnicy (Karta startowa)
                </span>
                <div className="space-y-2">
                  <input aria-label="Wspólnik: Nazwisko / Nazwa firmy"
                    type="text"
                    placeholder="Wspólnik: Nazwisko / Nazwa firmy"
                    value={tempShareholders[0].name}
                    onChange={(e) => {
                      const updated = [...tempShareholders];
                      updated[0].name = e.target.value;
                      setTempShareholders(updated);
                    }}
                    className="w-full text-xs rounded p-1.5 bg-zinc-900 border border-zinc-700 text-white"
                  />
                  <input aria-label="Członek zarządu: Nazwisko"
                    type="text"
                    placeholder="Członek zarządu: Nazwisko"
                    value={tempBoard[0].name}
                    onChange={(e) => {
                      const updated = [...tempBoard];
                      updated[0].name = e.target.value;
                      setTempBoard(updated);
                    }}
                    className="w-full text-xs rounded p-1.5 bg-zinc-900 border border-zinc-700 text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 bg-zinc-800 text-zinc-300 rounded text-xs font-semibold"
              >
                Anuluj
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold"
              >
                Zatwierdź podmiot
              </button>
            </div>
          </form>
        )}

        {/* Lista spółek */}
        <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
          {companies.map((co) => {
            const isSelected = co.id === selectedCompanyId;
            return (
              <div
                key={co.id}
                onClick={() => {
                  setSelectedCompanyId(co.id);
                  setActiveTab('info');
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? isDarkMode
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/5'
                    : isDarkMode
                    ? 'border-white/10 bg-[#0A0A0A]/40 hover:border-white/20'
                    : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100 group-hover:text-indigo-400">
                        {co.name}
                      </h4>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-md font-semibold border ${
                          co.status === 'Aktywna'
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            : co.status === 'Zawieszona'
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                            : 'bg-red-500/10 text-red-500 border-red-500/20'
                        }`}
                      >
                        {co.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 font-mono break-all">
                      KRS: {co.krs} • NIP: {co.nip}
                    </p>
                    <p className="text-xs text-zinc-400 max-w-[280px] truncate">{co.address}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCompanyToDelete(co);
                    }}
                    className="shrink-0 p-1.5 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all self-start shrink-0"
                    title="Usuń spółkę z rejestru systemu"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Karta szczegółów wybranej spółki */}
      <div className="xl:col-span-7">
        {!activeCompany ? (
          <div
            className={`p-12 text-center rounded-2xl border ${
              isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
            }`}
          >
            <Building2 className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <p className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>Nie wybrano żadnej spółki</p>
            <p className="text-xs text-zinc-400 mt-1">Wybierz spółkę z listy po lewej stronie.</p>
          </div>
        ) : (
          <div
            className={`rounded-2xl border flex flex-col overflow-hidden ${
              isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
            } shadow-xs min-h-[500px]`}
          >
            {/* Header karty */}
            <div className={`p-6 border-b ${isDarkMode ? 'border-white/10 bg-[#0A0A0A]/30' : 'border-slate-100 bg-slate-50/40'}`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] px-2 py-0.5 font-bold rounded-md ${isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                      SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ
                    </span>
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase border ${
                        activeCompany.status === 'Aktywna'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : 'bg-red-500/10 text-red-500 border-red-500/20'
                      }`}
                    >
                      {activeCompany.status}
                    </span>
                  </div>
                  <h3 className={`text-xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>{activeCompany.name}</h3>
                </div>
                <div className="text-xs font-mono text-zinc-500 text-left md:text-right">
                  Kapitał Zakładowy:{' '}
                  <span className={`font-extrabold text-sm ${isDarkMode ? 'text-amber-500' : 'text-indigo-650'}`}>
                    {calculateTotalCapital(activeCompany).toLocaleString('pl-PL', {
                      style: 'currency',
                      currency: 'PLN',
                      maximumFractionDigits: 0,
                    })}
                  </span>
                </div>
              </div>

              {/* S10: dane z rejestrów publicznych */}
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                <span className={isDarkMode ? 'text-zinc-400' : 'text-slate-600'}>
                  {activeCompany.registry
                    ? 'Dane z rejestrów pobrano ' + activeCompany.registry.fetchedAt.slice(0, 10) + (activeCompany.registry.vatStatus ? ' · VAT: ' + activeCompany.registry.vatStatus : '') + (activeCompany.registry.eDeliveryAddress ? ' · e-Doręczenia: ' + activeCompany.registry.eDeliveryAddress : '')
                    : 'Dane nie były jeszcze sprawdzane w KRS ani na białej liście MF.'}
                </span>
                <button
                  type="button"
                  onClick={() => setRegistryMode('refresh')}
                  className={`self-start sm:self-auto px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 border cursor-pointer ${
                    isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" /> Aktualizuj z KRS
                </button>
              </div>
              {registryMode && (
                <RegistryLookup
                  isDarkMode={isDarkMode}
                  mode={registryMode}
                  company={registryMode === 'refresh' ? activeCompany : null}
                  existing={companies}
                  onClose={() => setRegistryMode(null)}
                  onSave={(c) => {
                    addNewCompany(c);
                    setSelectedCompanyId(c.id);
                  }}
                />
              )}

              {/* S7: jakość danych spółki i gotowość do decyzji */}
              <div className="mt-5">
                <DecisionPanel assessment={assessCompany(activeCompany)} isDarkMode={isDarkMode} />
              </div>

              {/* Tabs */}
              <div className="flex gap-4 mt-6 border-b border-white/10 pb-px text-xs">
                <button
                  onClick={() => setActiveTab('info')}
                  className={`pb-2.5 font-bold border-b-2 transition-all ${
                    activeTab === 'info'
                      ? isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-500 text-indigo-500'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Metryka sp. z o.o.
                </button>
                <button
                  onClick={() => setActiveTab('shareholders')}
                  className={`pb-2.5 font-bold border-b-2 transition-all ${
                    activeTab === 'shareholders'
                      ? isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-500 text-indigo-500'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Wspólnicy ({activeCompany.shareholders.length})
                </button>
                <button
                  onClick={() => setActiveTab('board')}
                  className={`pb-2.5 font-bold border-b-2 transition-all ${
                    activeTab === 'board'
                      ? isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-500 text-indigo-500'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Zarząd ({activeCompany.board.length})
                </button>
                <button
                  onClick={() => setActiveTab('docs')}
                  className={`pb-2.5 font-bold border-b-2 transition-all ${
                    activeTab === 'docs'
                      ? isDarkMode ? 'border-amber-500 text-amber-500' : 'border-indigo-500 text-indigo-500'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Repozytorium ({activeCompany.documents.length})
                </button>
              </div>
            </div>

            {/* Treść zakładki */}
            <div className="p-6 flex-1">
              
              {/* Zakładka 1: Metryka */}
              {activeTab === 'info' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div
                      className={`p-4 rounded-xl border space-y-3 ${
                        isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <h4 className={`text-xs font-bold flex items-center gap-1.5 uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
                        <Building2 className="w-4 h-4 text-zinc-400" /> Dane rejestrowe KRS
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-zinc-800/20 dark:border-zinc-800/10">
                          <span className="text-zinc-500">Numer KRS</span>
                          <span className="font-mono font-semibold">{activeCompany.krs}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-zinc-800/20 dark:border-zinc-800/10">
                          <span className="text-zinc-500">NIP (Identyfikator Podatkowy)</span>
                          <span className="font-mono font-semibold">{activeCompany.nip}</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-zinc-500">REGON (Urzędowy Rejestr)</span>
                          <span className="font-mono font-semibold">{activeCompany.regon || 'Brak'}</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`p-4 rounded-xl border space-y-3 ${
                        isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <h4 className={`text-xs font-bold flex items-center gap-1.5 uppercase ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
                        <MapPin className="w-4 h-4 text-zinc-400" /> Adres rejestrowy
                      </h4>
                      <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-300">
                        {activeCompany.address}
                      </p>
                      <p className="text-[11px] text-zinc-400 italic">
                        Wszelka korespondencja urzędowa (w tym poprzez e-Doręczenia i ePUAP) powinna być kierowana wskazując ten adres jako adres siedziby spółki.
                      </p>
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border flex items-center gap-3 ${
                      isDarkMode ? 'bg-amber-500/5 border-amber-500/20' : 'bg-indigo-50/30 border-indigo-100'
                    }`}
                  >
                    <AlertCircle className={`w-5 h-5 shrink-0 ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`} />
                    <p className={`text-xs font-medium ${isDarkMode ? 'text-amber-400' : 'text-indigo-400'}`}>
                      Wszystkie dane spółki są zsynchronizowane. Pamiętaj, aby każdą zmianę zarządu lub wspólników zgłosić do KRS w ustawowym terminie 7 dni od dnia podjęcia uchwały.
                    </p>
                  </div>
                </div>
              )}

              {/* Zakładka 2: Wspólnicy */}
              {activeTab === 'shareholders' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase text-zinc-400 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-indigo-500" /> Księga udziałów wspólników
                    </h4>
                    <span className="text-xs font-bold text-zinc-500">Kapitał zakładowy</span>
                  </div>

                  <div className="space-y-2">
                    {activeCompany.shareholders.map((sh, idx) => {
                      const totalNominal = sh.shares * sh.shareValue;
                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                            isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <div>
                            <span className="font-bold text-zinc-800 dark:text-zinc-100 block">{sh.name}</span>
                            <span className="text-[10px] text-zinc-400">
                              Liczba udziałów: {sh.shares} ({sh.shareValue} PLN/udział)
                            </span>
                          </div>
                          <div className="text-right">
                            <span className={`font-bold block pb-0.5 ${isDarkMode ? 'text-amber-500' : 'text-indigo-500 dark:text-indigo-400'}`}>
                              {totalNominal.toLocaleString('pl-PL')} PLN
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'
                            }`}>
                              Udz.: {sh.shares}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Zakładka 3: Zarząd */}
              {activeTab === 'board' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase text-zinc-400 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-indigo-500" /> Skład zarządu i reprezentacja
                  </h4>

                  <div className="space-y-2">
                    {activeCompany.board.map((bm, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                          isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center ${
                            isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'
                          }`}>
                            {bm.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-zinc-800 dark:text-zinc-100 block">{bm.name}</span>
                            <span className="text-[11px] text-zinc-400">Organ uprawniony do reprezentacji spółki</span>
                          </div>
                        </div>
                        <div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            isDarkMode ? 'bg-amber-500 text-black' : 'bg-indigo-600 text-white'
                          }`}>
                            {bm.role}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-zinc-500 italic mt-2">
                    Sposób reprezentacji spółki: Jeżeli zarząd jest wieloosobowy, do składania oświadczeń w imieniu spółki wymagane jest współdziałanie dwóch członków zarządu albo jednego członka zarządu łącznie z prokurentem (chyba że umowa spółki stanowi inaczej).
                  </p>
                </div>
              )}

              {/* Zakładka 4: Repozytorium */}
              {activeTab === 'docs' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase text-zinc-400">
                      Zbiór dokumentów korporacyjnych
                    </h4>
                  </div>

                  {/* Drag and Drop Zone */}
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 rounded-xl border-2 border-dashed text-center cursor-pointer transition-all ${
                      dragActive
                        ? isDarkMode ? 'border-amber-500 bg-amber-500/10 text-amber-500' : 'border-indigo-500 bg-indigo-500/10 text-indigo-500'
                        : isDarkMode
                        ? 'border-white/10 hover:border-white/20 bg-[#0A0A0A] hover:bg-[#0A0A0A]/80'
                        : 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/10'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.xml"
                    />
                    <UploadCloud className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
                    <p className="text-xs font-bold">
                      Przeciągnij i upuść pliki tutaj lub <span className={isDarkMode ? 'text-amber-500 hover:underline' : 'text-indigo-400 hover:underline'}>wybierz z dysku</span>
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-1">
                      Wspierane formaty: PDF, XML (KRS/ePUAP), DOCX, XLSX (Maks. 15MB)
                    </p>
                  </div>

                  {/* Dokumenty */}
                  <div className="space-y-2">
                    {activeCompany.documents.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic text-center py-4">
                        Brak zgromadzonych dokumentów w repozytorium. Prześlij pierwszy dokument!
                      </p>
                    ) : (
                      activeCompany.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs hover:border-zinc-700 transition-all ${
                            isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="font-semibold block truncate max-w-[240px] text-zinc-800 dark:text-zinc-100">
                                {doc.name}
                              </span>
                              <span className="text-[10px] text-zinc-400">
                                Dodano: {doc.date} • {doc.fileSize}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-md">
                              {doc.type}
                            </span>
                            <button
                              onClick={() => {
                                showNotice('Dokument w karcie spółki', 'W karcie spółki zapisany jest wpis o dokumencie „' + doc.name + '”. Sam plik (skan lub PDF) dodasz, podejrzysz i pobierzesz w module „Dokumenty i skany”.');
                              }}
                              className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white"
                              title="Gdzie znajdę plik?"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CONFIRMATION MODAL FOR DELETING COMPANY */}
      {companyToDelete && (
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
            isDarkMode ? 'bg-[#141414] text-white border-white/10' : 'bg-white text-slate-900 border-slate-200'
          }`}>
            <div className={`flex items-center justify-between border-b pb-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <h3 className="font-extrabold text-sm uppercase text-red-500 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                Potwierdź usunięcie spółki
              </h3>
              <button
                type="button"
                onClick={() => setCompanyToDelete(null)}
                className={`p-1 rounded cursor-pointer ${isDarkMode ? 'text-zinc-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">
                Czy na pewno chcesz usunąć spółkę <span className="font-mono text-red-500 font-bold">{companyToDelete.name}</span>?
              </p>
              <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
                Usunięcie spółki jest nieodwracalne i może objąć wszystkie powiązane dane korporacyjne, uchwały i sprawy KPA w toku.
              </p>
            </div>

            <div className={`flex justify-end gap-2.5 pt-3 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-100'}`}>
              <button
                type="button"
                onClick={() => setCompanyToDelete(null)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  isDarkMode ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCompany(companyToDelete.id);
                  if (selectedCompanyId === companyToDelete.id) {
                    const fallbackCo = companies.find((x) => x.id !== companyToDelete.id);
                    setSelectedCompanyId(fallbackCo ? fallbackCo.id : null);
                  }
                  setCompanyToDelete(null);
                }}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold cursor-pointer"
              >
                Usuń
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
