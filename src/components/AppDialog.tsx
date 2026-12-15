/**
 * Okna aplikacji zamiast systemowych alert()/confirm().
 * Systemowe okna są blokowane m.in. w okienku podglądu i w niektórych aplikacjach zainstalowanych,
 * więc Firmoskop używa własnych, dostępnych okien (klawisz Esc zamyka, fokus na przycisku).
 */
import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';

const NOTICE_EVENT = 'eisma-notice';

/** Pokazuje komunikat w oknie aplikacji (zamiennik alert). */
export function showNotice(title: string, text: string): void {
  window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: { title, text } }));
}

const overlayClass = 'fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4';
const panelClass = (dark: boolean): string =>
  'w-full max-w-md rounded-2xl border shadow-xl p-5 ' + (dark ? 'bg-[#141414] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-[#111827]');
const primaryClass = (dark: boolean): string =>
  'px-4 py-2 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ' +
  (dark ? 'bg-amber-500 hover:bg-amber-600 text-black' : 'bg-indigo-600 hover:bg-indigo-700 text-white');
const secondaryClass = (dark: boolean): string =>
  'px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer ' + (dark ? 'border-white/15 text-zinc-200 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-100');

function useEscape(active: boolean, onEscape: () => void): void {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onEscape]);
}

/** Umieść raz w aplikacji — wyświetla komunikaty z showNotice(). */
export function NoticeHost({ isDarkMode }: { isDarkMode: boolean }) {
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  const okRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onNotice = (e: Event) => setNotice((e as CustomEvent).detail);
    window.addEventListener(NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(NOTICE_EVENT, onNotice);
  }, []);
  useEffect(() => {
    if (notice) okRef.current?.focus();
  }, [notice]);
  useEscape(!!notice, () => setNotice(null));

  if (!notice) return null;
  return (
    <div className={overlayClass} onClick={() => setNotice(null)}>
      <div role="dialog" aria-modal="true" aria-labelledby="eisma-notice-title" className={panelClass(isDarkMode)} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-sky-500 shrink-0" />
            <h3 id="eisma-notice-title" className="text-base font-bold">{notice.title}</h3>
          </div>
          <button type="button" aria-label="Zamknij" onClick={() => setNotice(null)} className="p-1 rounded cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm mt-3 whitespace-pre-line leading-relaxed">{notice.text}</p>
        <div className="mt-5 flex justify-end">
          <button ref={okRef} type="button" onClick={() => setNotice(null)} className={primaryClass(isDarkMode)}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  isDarkMode: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
  /** Dwa kroki: najpierw ostrzeżenie, potem pytanie „Czy na pewno?”. */
  secondStep?: { title: string; message: string };
  /** Pole wyboru, które trzeba zaznaczyć w pierwszym kroku. */
  acknowledge?: string;
}

/** Okno potwierdzenia (zamiennik confirm), opcjonalnie dwustopniowe. */
export function ConfirmDialog({
  open,
  isDarkMode,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
  secondStep,
  acknowledge,
}: ConfirmDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [ack, setAck] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setAck(false);
    }
  }, [open]);
  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open, step]);
  useEscape(open, onCancel);

  if (!open) return null;

  const isFinal = !secondStep || step === 2;
  const currentTitle = step === 2 && secondStep ? secondStep.title : title;
  const currentMessage = step === 2 && secondStep ? secondStep.message : message;
  const blocked = step === 1 && !!acknowledge && !ack;
  const dangerBtn = 'px-4 py-2 rounded-lg text-sm font-bold cursor-pointer bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className={overlayClass} onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="eisma-confirm-title" className={panelClass(isDarkMode)} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <AlertTriangle className={'w-5 h-5 shrink-0 ' + (danger ? 'text-red-500' : 'text-orange-500')} />
          <h3 id="eisma-confirm-title" className="text-base font-bold">{currentTitle}</h3>
        </div>
        {secondStep && <p className="text-[11px] mt-1 opacity-70">Krok {step} z 2</p>}
        <p className="text-sm mt-3 whitespace-pre-line leading-relaxed">{currentMessage}</p>
        {step === 1 && acknowledge && (
          <label className="flex items-start gap-2 mt-4 text-sm cursor-pointer">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1" />
            <span>{acknowledge}</span>
          </label>
        )}
        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className={secondaryClass(isDarkMode)}>
            Anuluj
          </button>
          <button
            type="button"
            disabled={blocked}
            onClick={() => (isFinal ? onConfirm() : setStep(2))}
            className={danger && isFinal ? dangerBtn : primaryClass(isDarkMode)}
          >
            {isFinal ? confirmLabel : 'Rozumiem, dalej'}
          </button>
        </div>
      </div>
    </div>
  );
}
