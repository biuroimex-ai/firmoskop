/**
 * S7: Panel decyzyjny — pokazuje, czy dane pozwalają podjąć decyzję
 * (pełne / niepełne / błędne / brak) i co trzeba poprawić.
 */
import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, XOctagon, PauseCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Assessment, DataStatus, STATUS_LABEL } from '../utils/dataQuality';

interface DecisionPanelProps {
  assessment: Assessment;
  isDarkMode: boolean;
}

const chipClass = (s: DataStatus, dark: boolean): string => {
  switch (s) {
    case 'pelne':
      return dark ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'niepelne':
      return dark ? 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30' : 'bg-yellow-50 text-yellow-800 border-yellow-200';
    case 'brak':
      return dark ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' : 'bg-orange-50 text-orange-800 border-orange-200';
    default:
      return dark ? 'bg-red-500/15 text-red-400 border-red-500/30' : 'bg-red-50 text-red-800 border-red-200';
  }
};

const LEVEL_STATUS: Record<string, DataStatus> = { ok: 'pelne', warn: 'niepelne', hold: 'brak', block: 'bledne' };

export default function DecisionPanel({ assessment, isDarkMode }: DecisionPanelProps) {
  const [open, setOpen] = useState(false);
  const { decision, counts, fields, actions } = assessment;
  const tone = chipClass(LEVEL_STATUS[decision.level], isDarkMode);
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-600';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const rowLine = isDarkMode ? 'border-white/5' : 'border-slate-100';

  const Icon = decision.level === 'ok' ? CheckCircle2 : decision.level === 'warn' ? AlertTriangle : decision.level === 'hold' ? PauseCircle : XOctagon;

  return (
    <section aria-label="Jakość danych i gotowość do decyzji" className={'rounded-xl border p-4 ' + tone}>
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-bold">{decision.title}</p>
            <div className="flex gap-1.5 flex-wrap">
              {(['pelne', 'niepelne', 'bledne', 'brak'] as DataStatus[]).map((s) => (
                <span key={s} className={'text-[10px] font-semibold px-1.5 py-0.5 rounded border ' + chipClass(s, isDarkMode) + (counts[s] ? '' : ' opacity-40')}>
                  {STATUS_LABEL[s]}: {counts[s]}
                </span>
              ))}
            </div>
          </div>
          <p className={'text-xs mt-1 ' + strong}>{decision.text}</p>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="mt-2 text-[11px] font-semibold flex items-center gap-1 cursor-pointer underline-offset-2 hover:underline"
          >
            {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {open ? 'Ukryj szczegóły' : 'Pokaż szczegóły (' + fields.length + ' pól)'}
          </button>

          {open && (
            <div className={'mt-3 rounded-lg border overflow-hidden ' + (isDarkMode ? 'bg-[#0D0D0D] border-white/10' : 'bg-white border-slate-200')}>
              <ul>
                {fields.map((f) => (
                  <li key={f.key} className={'flex items-center justify-between gap-3 px-3 py-2 border-t first:border-t-0 text-xs ' + rowLine}>
                    <div className="min-w-0">
                      <span className={'font-semibold ' + strong}>{f.label}</span>
                      <span className={'block text-[10px] ' + muted}>{f.message}</span>
                    </div>
                    <span className={'shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded border ' + chipClass(f.status, isDarkMode)}>
                      {STATUS_LABEL[f.status]}
                    </span>
                  </li>
                ))}
              </ul>
              {actions.length > 0 && (
                <div className={'px-3 py-2 border-t text-[11px] ' + rowLine}>
                  <p className={'font-bold mb-1 ' + strong}>Co zrobić, w kolejności ważności:</p>
                  <ol className={'list-decimal pl-4 space-y-0.5 ' + muted}>
                    {actions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
