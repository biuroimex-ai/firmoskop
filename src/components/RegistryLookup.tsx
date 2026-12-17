/**
 * S10: Okno „Pobierz z KRS / białej listy”.
 *  - tryb 'new'     — wpisz KRS lub NIP, sprawdź dane i dodaj spółkę,
 *  - tryb 'refresh' — porównaj dane spółki z rejestrem i zastosuj wybrane zmiany.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Database, Loader2, AlertTriangle, X, CheckCircle2, Search } from 'lucide-react';
import { Company } from '../types';
import { lookupCompany, detectIdType, RegistryCompany, clean } from '../utils/registry';

interface RegistryLookupProps {
  isDarkMode: boolean;
  mode: 'new' | 'refresh';
  company?: Company | null;
  existing: Company[];
  onClose: () => void;
  onSave: (company: Company) => void;
}

type FieldKey = 'name' | 'krs' | 'nip' | 'regon' | 'address' | 'shareholders' | 'board';

const capitalOf = (list: { shares: number; shareValue: number }[]): number => list.reduce((s, x) => s + (Number(x.shares) || 0) * (Number(x.shareValue) || 0), 0);
const describeHolders = (list: { name: string; shares: number; shareValue: number }[], capital?: number): string =>
  list.length ? list.map((s) => s.name + ' (' + s.shares + ' udz.)').join(', ') + ' · kapitał ' + pln(capital ?? capitalOf(list)) : 'brak danych w KRS';

const pln = (n: number): string => n.toLocaleString('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 0 });

export default function RegistryLookup({ isDarkMode, mode, company, existing, onClose, onSave }: RegistryLookupProps) {
  const [query, setQuery] = useState<string>(mode === 'refresh' && company ? company.krs || company.nip || '' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegistryCompany | null>(null);
  const [selected, setSelected] = useState<Record<FieldKey, boolean>>({ name: true, krs: true, nip: true, regon: true, address: true, shareholders: true, board: true });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async () => {
    setError(null);
    setResult(null);
    if (!detectIdType(query)) {
      setError('Wpisz numer KRS (do 10 cyfr) albo NIP (10 cyfr).');
      return;
    }
    setLoading(true);
    try {
      const r = await lookupCompany(query);
      setResult(r);
      // W trybie odświeżania domyślnie nie nadpisujemy danych osób ukrytych w KRS
      if (r.registry.personalDataMasked) setSelected((s) => ({ ...s, board: false, shareholders: false }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nie udało się pobrać danych.');
    } finally {
      setLoading(false);
    }
  };

  // Automatyczne pobranie przy odświeżaniu
  useEffect(() => {
    if (mode === 'refresh' && query) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const duplicate = result && mode === 'new' ? existing.find((c) => (result.krs && c.krs === result.krs) || (result.nip && c.nip === result.nip)) : undefined;

  const rows: { key: FieldKey; label: string; current: string; incoming: string }[] = result
    ? [
        { key: 'name', label: 'Nazwa', current: company?.name || '', incoming: result.name || '' },
        { key: 'krs', label: 'Numer KRS', current: company?.krs || '', incoming: result.krs || '' },
        { key: 'nip', label: 'NIP', current: company?.nip || '', incoming: result.nip || '' },
        { key: 'regon', label: 'REGON', current: company?.regon || '', incoming: result.regon || '' },
        { key: 'address', label: 'Adres siedziby', current: company?.address || '', incoming: result.address || '' },
        {
          key: 'shareholders',
          label: 'Wspólnicy',
          current: company ? describeHolders(company.shareholders) : '',
          incoming: describeHolders(result.shareholders, result.capital),
        },
        {
          key: 'board',
          label: 'Zarząd',
          current: company ? company.board.map((b) => b.name + ' — ' + b.role).join(', ') : '',
          incoming: result.board.length ? result.board.map((b) => b.name + ' — ' + b.role).join(', ') : 'brak danych',
        },
      ]
    : [];

  const changed = (r: { current: string; incoming: string }) => mode === 'refresh' && r.current !== r.incoming;

  const save = () => {
    if (!result) return;
    if (mode === 'new') {
      const c: Company = {
        id: 'co-' + Date.now().toString(36),
        name: result.name || 'Nowa spółka',
        krs: result.krs || '',
        nip: result.nip || '',
        regon: result.regon || '',
        address: result.address || '',
        status: 'Aktywna',
        shareholders: result.shareholders,
        board: result.board,
        documents: [],
        registry: result.registry,
      } as Company;
      onSave(clean(c));
    } else if (company) {
      const u: Company = { ...company, registry: result.registry } as Company;
      if (selected.name && result.name) u.name = result.name;
      if (selected.krs && result.krs) u.krs = result.krs;
      if (selected.nip && result.nip) u.nip = result.nip;
      if (selected.regon && result.regon) u.regon = result.regon;
      if (selected.address && result.address) u.address = result.address;
      if (selected.shareholders && result.shareholders.length) u.shareholders = result.shareholders;
      if (selected.board && result.board.length) u.board = result.board;
      onSave(clean(u));
    }
    onClose();
  };

  const card = isDarkMode ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]';
  const inner = isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-slate-50 border-slate-200';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const primary = isDarkMode ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const secondary = isDarkMode ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100';
  const input = 'flex-1 min-w-0 text-sm rounded-lg p-2 border outline-none font-mono ' + (isDarkMode ? 'bg-zinc-900 border-white/10 text-white' : 'bg-white border-slate-300 text-[#111827]');
  const btn = 'px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ';
  const info = result?.registry;

  return (
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-3 sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="registry-title" className={'w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border shadow-xl ' + card} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 p-4 border-b border-inherit">
          <div className="flex items-center gap-2">
            <Database className={'w-5 h-5 ' + (isDarkMode ? 'text-amber-500' : 'text-indigo-600')} />
            <h3 id="registry-title" className={'text-base font-bold ' + strong}>
              {mode === 'new' ? 'Dodaj spółkę z KRS / białej listy' : 'Aktualizuj dane z KRS / białej listy'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className={'p-2 rounded-lg border cursor-pointer ' + secondary} aria-label="Zamknij">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-auto">
          <form
            className="space-y-1"
            onSubmit={(e) => {
              e.preventDefault();
              run();
            }}
          >
            <label htmlFor="registry-id" className={'text-xs font-semibold ' + muted}>Numer KRS lub NIP</label>
            <div className="flex gap-2">
              <input aria-label="Numer KRS lub NIP" id="registry-id" ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="np. 0000123456 lub 5250000009" inputMode="numeric" className={input} />
              <button type="submit" disabled={loading} className={btn + primary}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Pobierz
              </button>
            </div>
            <p className={'text-[11px] ' + muted}>
              Do rejestrów wysyłany jest tylko numer. Źródła: Otwarte API KRS (Ministerstwo Sprawiedliwości) i wykaz podatników VAT (Ministerstwo Finansów).
            </p>
          </form>

          {error && (
            <p className="text-sm text-red-500 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </p>
          )}

          {result && (
            <>
              <div className="flex flex-wrap gap-2 items-center">
                {result.registry.sources.map((s) => (
                  <span key={s} className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/40 text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {s === 'KRS' ? 'KRS' : 'Biała lista MF'}
                  </span>
                ))}
                {info?.stateAsOf && <span className={'text-[11px] ' + muted}>Stan KRS na dzień {info.stateAsOf}</span>}
              </div>

              {result.warnings.map((w) => (
                <p key={w} className="text-xs text-orange-500 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {w}
                </p>
              ))}
              {duplicate && (
                <p className="text-xs text-orange-500 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> Ta spółka jest już w Firmoskopie („{duplicate.name}”). Użyj „Aktualizuj z KRS” w jej karcie.
                </p>
              )}

              <div className={'rounded-xl border overflow-x-auto ' + inner}>
                <table className={'w-full text-xs ' + (mode === 'refresh' ? 'min-w-[560px]' : '')}>
                  <thead>
                    <tr className={muted}>
                      {mode === 'refresh' && <th className="p-2 w-8" aria-label="Zastosuj" />}
                      <th className="text-left p-2">Pole</th>
                      {mode === 'refresh' && <th className="text-left p-2">Obecnie w Firmoskopie</th>}
                      <th className="text-left p-2">W rejestrze</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key} className={'border-t ' + (isDarkMode ? 'border-white/5' : 'border-slate-200') + (changed(r) ? (isDarkMode ? ' bg-amber-500/5' : ' bg-indigo-50/60') : '')}>
                        {mode === 'refresh' && (
                          <td className="p-2 align-top">
                            <input
                              type="checkbox"
                              aria-label={'Zastosuj: ' + r.label}
                              checked={selected[r.key]}
                              disabled={!r.incoming || r.incoming === 'brak danych' || r.incoming === 'brak danych w KRS'}
                              onChange={(e) => setSelected((s) => ({ ...s, [r.key]: e.target.checked }))}
                            />
                          </td>
                        )}
                        <td className={'p-2 align-top font-semibold whitespace-nowrap ' + strong}>{r.label}</td>
                        {mode === 'refresh' && <td className={'p-2 align-top break-words ' + muted}>{r.current || '—'}</td>}
                        <td className={'p-2 align-top break-words ' + (changed(r) ? 'font-semibold ' + strong : muted)}>{r.incoming || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {info && (
                <dl className={'grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs p-3 rounded-xl border ' + inner}>
                  {info.legalForm && (<div><dt className={muted}>Forma prawna</dt><dd className={strong}>{info.legalForm}</dd></div>)}
                  {info.representation && (<div><dt className={muted}>Sposób reprezentacji</dt><dd className={strong}>{info.representation}</dd></div>)}
                  {info.eDeliveryAddress && (<div><dt className={muted}>Adres do e-Doręczeń</dt><dd className={'font-mono break-all ' + strong}>{info.eDeliveryAddress}</dd></div>)}
                  {info.vatStatus && (<div><dt className={muted}>Status VAT (biała lista)</dt><dd className={strong}>{info.vatStatus}</dd></div>)}
                  {info.bankAccounts && info.bankAccounts.length > 0 && (
                    <div className="sm:col-span-2"><dt className={muted}>Rachunki na białej liście ({info.bankAccounts.length})</dt><dd className={'font-mono break-all ' + strong}>{info.bankAccounts.slice(0, 3).join(', ')}{info.bankAccounts.length > 3 ? '…' : ''}</dd></div>
                  )}
                  {info.registrationDate && (<div><dt className={muted}>Wpis do KRS</dt><dd className={strong}>{info.registrationDate}</dd></div>)}
                  {info.lastEntryDate && (<div><dt className={muted}>Ostatni wpis w KRS</dt><dd className={strong}>{info.lastEntryDate}</dd></div>)}
                </dl>
              )}
            </>
          )}
        </div>

        <div className="p-4 border-t border-inherit flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" onClick={onClose} className={btn + 'border ' + secondary}>
            Anuluj
          </button>
          <button type="button" disabled={!result || !!duplicate} onClick={save} className={btn + primary}>
            {mode === 'new' ? 'Dodaj spółkę' : 'Zastosuj zaznaczone'}
          </button>
        </div>
      </div>
    </div>
  );
}
