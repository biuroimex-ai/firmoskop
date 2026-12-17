/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Copy,
  CheckCircle,
  FileDown,
  RefreshCw,
  Building,
  Info,
  Scale,
  Sparkles,
  PenTool,
} from 'lucide-react';
import { PrepareForSigning } from './SigningView';
import { mockTemplates } from '../data/mockData';
import { Template } from '../types';

interface TemplatesViewProps {
  isDarkMode: boolean;
  companies: any[];
  cases: any[];
  testDateStr: string; // S2C: data systemowa KPA
}

export default function TemplatesView({ isDarkMode, companies, cases, testDateStr }: TemplatesViewProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<Template>(mockTemplates[0]);
  const [compiledText, setCompiledText] = useState(mockTemplates[0].content);
  const [isCopied, setIsCopied] = useState(false);
  const [showSigning, setShowSigning] = useState(false); // S14

  // Zmienne dynamiczne szablonów
  const [placePlace, setPlacePlace] = useState('Warszawa');
  const [companyName, setCompanyName] = useState(companies[0]?.name || 'IMEX POLSKA Sp. z o.o.');
  const [authorityName, setAuthorityName] = useState(cases[0]?.authority_name || 'Główny Inspektorat Ochrony Środowiska');
  const [signature, setSignature] = useState(cases[0]?.signature || 'OŚ.4111.12.2026');
  const [filingDate, setFilingDate] = useState(cases[0]?.filing_date || '2026-04-10');
  const [customTerm, setCustomTerm] = useState('2026-05-10');

  // S2C: kompilacja szablonu przez podstawianie placeholderów {key}
  const compileTemplate = () => {
    const tokens: Record<string, string> = {
      miejscowosc: placePlace || '[uzupełnij – miejscowość]',
      data: testDateStr || '[uzupełnij – data]',
      spolka: companyName || '[uzupełnij – nazwa spółki]',
      krs_nip: '[uzupełnij – KRS / NIP]',
      krs_nr: '[uzupełnij – numer KRS]',
      adres_siedziby: '[uzupełnij – adres siedziby]',
      organ_wyzszy: '[uzupełnij – organ wyższego stopnia]',
      organ_prowadzacy: authorityName || '[uzupełnij – organ prowadzący]',
      sygnatura: signature || '[uzupełnij – sygnatura sprawy]',
      przedmiot_sprawy: '[uzupełnij – przedmiot sprawy]',
      data_wniesienia: filingDate || '[uzupełnij – data wniesienia]',
      data_terminu: customTerm || '[uzupełnij – data upływu terminu]',
      data_wezwania: '[uzupełnij – data wezwania]',
      data_doreczenia: '[uzupełnij – data doręczenia]',
      nadawca_imie: '[uzupełnij – imię i nazwisko wspólnika]',
      nadawca_adres: '[uzupełnij – adres wspólnika]',
      wydzial: '[uzupełnij – wydział]',
      brak_1: '[uzupełnij – brakujący element]',
      brak_2: '[uzupełnij – brakujący element]',
      brak_3: '[uzupełnij – brakujący element]',
      data_zgromadzenia: '[uzupełnij – data zgromadzenia]',
      godzina_zgromadzenia: '[uzupełnij – godzina zgromadzenia]',
      miejsce_zgromadzenia: '[uzupełnij – miejsce zgromadzenia]',
      nr_uchwaly: '[uzupełnij – numer uchwały]',
      rok_uchwaly: '[uzupełnij – rok uchwały]',
      rok_obrotowy: '[uzupełnij – rok obrotowy]',
      data_bilansu: '[uzupełnij – data bilansu]',
      suma_aktywow: '[uzupełnij – suma aktywów]',
      zysk_strata: '[uzupełnij – zysk/strata netto]',
      glosy_za: '[uzupełnij – głosy za]',
      glosy_przeciw: '[uzupełnij – głosy przeciw]',
      glosy_wstrzymane: '[uzupełnij – głosy wstrzymane]',
    };
    let content = selectedTemplate.content;
    for (const [key, value] of Object.entries(tokens)) {
      content = content.split(`{${key}}`).join(value);
    }
    setCompiledText(content);
  };

  useEffect(() => {
    compileTemplate();
  }, [selectedTemplate, placePlace, companyName, authorityName, signature, filingDate, customTerm, testDateStr]);

  const handleCopyClipboard = () => {
    navigator.clipboard.writeText(compiledText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const simulateDownloadText = () => {
    const element = document.createElement('a');
    const file = new Blob([compiledText], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${selectedTemplate.title.replace(/\s+/g, '_')}_firmoskop.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Lewa: Lista Szablonów i Formularz zmiennych */}
      <div className="lg:col-span-5 space-y-4">
        
        {/* Lista szablonów */}
        <div
          className={`p-5 rounded-2xl border space-y-3 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          } shadow-xs`}
        >
          <div className="border-b border-white/10 pb-2">
            <h3 className="font-bold text-base text-slate-800 dark:text-zinc-100">Baza szablonów pism</h3>
            <p className="text-xs text-zinc-400">Artykuły KPA i KSH sformatowane pod spółki z o.o.</p>
          </div>

          <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
            {mockTemplates.map((temp) => {
              const isSelected = temp.id === selectedTemplate.id;
              return (
                <div
                  key={temp.id}
                  onClick={() => setSelectedTemplate(temp)}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? isDarkMode ? 'border-amber-500 bg-amber-500/10' : 'border-indigo-500 bg-indigo-500/10'
                      : isDarkMode
                      ? 'border-white/10 bg-[#0A0A0A]/40 hover:border-white/20'
                      : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <span className={`font-bold text-xs block transition-colors ${
                      isSelected ? 'text-amber-500' : 'text-slate-800 dark:text-zinc-100'
                    }`}>
                      {temp.title}
                    </span>
                    <p className="text-[10px] text-zinc-400 line-clamp-1">{temp.description}</p>
                  </div>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    temp.category === 'KPA'
                      ? 'bg-red-500/10 text-red-500'
                      : isDarkMode
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-indigo-500/10 text-indigo-500'
                  }`}>
                    {temp.category}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamiczny generator zmiennych */}
        <div
          className={`p-5 rounded-2xl border space-y-3.5 ${
            isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200'
          } shadow-xs`}
        >
          <div>
            <h4 className={`text-xs font-bold uppercase flex items-center gap-1 ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`}>
              <Sparkles className="w-4 h-4 text-amber-500" /> Autouzupełnianie pól merytorycznych
            </h4>
            <p className="text-[11px] text-zinc-400 mt-0.5">Wpisz dane, aby automatycznie zastąpić kropki w piśmie</p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Miejsce sporządzenia</label>
                <input aria-label="Miejsce sporządzenia"
                  type="text"
                  value={placePlace}
                  onChange={(e) => setPlacePlace(e.target.value)}
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Data upływu terminu</label>
                <input aria-label="Data upływu terminu"
                  type="date"
                  value={customTerm}
                  onChange={(e) => setCustomTerm(e.target.value)}
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Spółka z o.o. (Nadawca)</label>
              <input aria-label="Spółka z o.o. (Nadawca)"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Urząd prowadzący (Odbiorca)</label>
              <input aria-label="Urząd prowadzący (Odbiorca)"
                type="text"
                value={authorityName}
                onChange={(e) => setAuthorityName(e.target.value)}
                className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Sygnatura sprawy</label>
                <input aria-label="Sygnatura sprawy"
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Data wniesienia</label>
                <input aria-label="Data wniesienia"
                  type="date"
                  value={filingDate}
                  onChange={(e) => setFilingDate(e.target.value)}
                  className="w-full text-xs rounded p-2 bg-zinc-950 border border-zinc-800 text-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Prawa: Podgląd wygenerowanego dokumentu z edytorem tekstu */}
      <div className="lg:col-span-7">
        <div
          className={`rounded-2xl border overflow-hidden ${
            isDarkMode ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
          } shadow-sm min-h-[500px] flex flex-col`}
        >
          {/* Header paska pisma */}
          <div className={`p-4 border-b flex items-center justify-between flex-wrap gap-2 ${
            isDarkMode ? 'border-white/10 bg-[#0A0A0A]/30' : 'border-zinc-800 bg-zinc-950/20'
          }`}>
            <div className="flex items-center gap-2">
              <FileText className={`w-5 h-5 ${isDarkMode ? 'text-amber-500' : 'text-indigo-500'}`} />
              <div>
                <h3 className="font-bold text-sm text-slate-800 dark:text-zinc-100">{selectedTemplate.title}</h3>
                <span className="text-[10px] text-slate-600 dark:text-zinc-400 font-mono">Wzór pisma do uzupełnienia</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleCopyClipboard}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-800 text-zinc-200 hover:text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                title="Kopiuj do schowka"
              >
                {isCopied ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-500" /> Skopiowano
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-zinc-400" /> Kopiuj treść
                  </>
                )}
              </button>

              <button
                onClick={simulateDownloadText}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                title="Eksportuj do txt"
              >
                <FileDown className="w-4 h-4" /> Eksportuj (.txt)
              </button>

              {/* S14: PDF do podpisu (mObywatel lub podpis kwalifikowany) */}
              <button
                onClick={() => setShowSigning(true)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border ${
                  isDarkMode ? 'border-amber-500/50 text-amber-400 hover:bg-amber-500/10' : 'border-indigo-300 text-indigo-700 hover:bg-indigo-50'
                }`}
                title="Utwórz PDF do podpisu i przypnij do sprawy"
              >
                <PenTool className="w-4 h-4" /> PDF do podpisu
              </button>
              <PrepareForSigning
                open={showSigning}
                onClose={() => setShowSigning(false)}
                isDarkMode={isDarkMode}
                text={compiledText}
                defaultTitle={selectedTemplate.title}
                cases={cases}
                defaultCaseId={cases.find((c) => c.signature === signature)?.id}
              />
            </div>
          </div>

          {/* Edytor / Podgląd tekstu */}
          <div className="p-6 flex-1 flex flex-col">
            <textarea aria-label="Treść pisma"
              value={compiledText}
              onChange={(e) => setCompiledText(e.target.value)}
              className="w-full flex-1 min-h-[400px] bg-zinc-950/35 border-0 text-xs font-mono p-4 rounded-xl leading-relaxed outline-none resize-none overflow-y-auto"
            />
            <p className="text-[10px] text-zinc-500 italic mt-3 flex items-center gap-1">
              <Info className="w-3.5 h-3.5" /> Wzór ma charakter pomocniczy i nie stanowi porady prawnej. Przed wysłaniem sprawdź treść lub skonsultuj ją z radcą prawnym albo adwokatem.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
