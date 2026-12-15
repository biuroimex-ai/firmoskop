/**
 * S6: Oś czasu Firmoskop.
 * - Poziomo (od lewej do prawej) na szerokich ekranach: skala czasu, miesiące, znacznik „Dziś”, termin.
 * - Pionowo na telefonie: czas biegnie od dołu do góry (najnowsze na górze).
 * - Orientację można przełączyć ręcznie.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowUpDown } from 'lucide-react';

export interface TimelineItem {
  id: string;
  date: string; // RRRR-MM-DD
  title: string;
  subtitle?: string;
  dotClass?: string; // klasy koloru punktu (np. z mapowania typów zdarzeń)
}

export interface TimelineMarker {
  date: string;
  label: string;
  overdue?: boolean;
}

interface TimelineProps {
  items: TimelineItem[];
  todayStr: string;
  isDarkMode: boolean;
  deadline?: TimelineMarker;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  title?: string;
  emptyText?: string;
}

const DAY = 86400000;
const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const MIN_GAP = 150;
const PAD = 80;
const AXIS_Y = 92;

const toTime = (s: string): number => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
};

const fmtDate = (s: string): string => {
  const t = new Date(toTime(s));
  return t.getUTCDate() + ' ' + MONTHS[t.getUTCMonth()] + ' ' + t.getUTCFullYear();
};

export const relativeDays = (s: string, today: string): string => {
  const d = Math.round((toTime(s) - toTime(today)) / DAY);
  if (d === 0) return 'dziś';
  if (d > 0) return 'za ' + d + (d === 1 ? ' dzień' : ' dni');
  const a = -d;
  return a + (a === 1 ? ' dzień' : ' dni') + ' temu';
};

function useIsWide(): boolean {
  const query = '(min-width: 768px)';
  const [wide, setWide] = useState<boolean>(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

type Entry =
  | { kind: 'item'; t: number; item: TimelineItem }
  | { kind: 'today'; t: number }
  | { kind: 'deadline'; t: number; marker: TimelineMarker };

export default function Timeline({
  items,
  todayStr,
  isDarkMode,
  deadline,
  selectedId,
  onSelect,
  title = 'Oś czasu',
  emptyText = 'Brak zdarzeń do pokazania.',
}: TimelineProps) {
  const isWide = useIsWide();
  const [mode, setMode] = useState<'auto' | 'horizontal' | 'vertical'>('auto');
  const horizontal = mode === 'auto' ? isWide : mode === 'horizontal';

  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapWidth, setWrapWidth] = useState(800);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWrapWidth(el.clientWidth || 800));
    ro.observe(el);
    setWrapWidth(el.clientWidth || 800);
    return () => ro.disconnect();
  }, [horizontal]);

  const sorted = useMemo(
    () => items.filter((i) => !!i.date).sort((a, b) => toTime(a.date) - toTime(b.date)),
    [items]
  );
  const todayT = toTime(todayStr);

  // Kolory
  const accent = isDarkMode ? 'bg-amber-500' : 'bg-indigo-600';
  const accentText = isDarkMode ? 'text-amber-400' : 'text-indigo-700';
  const axis = isDarkMode ? 'bg-zinc-700' : 'bg-slate-300';
  const muted = isDarkMode ? 'text-zinc-400' : 'text-slate-500';
  const strong = isDarkMode ? 'text-zinc-100' : 'text-[#111827]';
  const card = isDarkMode ? 'bg-[#141414] border-white/10' : 'bg-white border-slate-200';
  const btnBase = 'px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 border cursor-pointer transition-colors ';
  const btnOn = isDarkMode ? 'border-amber-500/40 bg-amber-500/10 text-amber-400' : 'border-indigo-300 bg-indigo-50 text-indigo-700';
  const btnOff = isDarkMode ? 'border-white/10 text-zinc-400 hover:text-white' : 'border-slate-200 text-slate-500 hover:text-slate-800';

  // ---------- Układ poziomy: skala czasu z minimalnym odstępem ----------
  const layout = useMemo(() => {
    const times = sorted.map((i) => toTime(i.date));
    const all = [...times, todayT, ...(deadline ? [toTime(deadline.date)] : [])];
    const min = Math.min(...all) - 3 * DAY;
    const max = Math.max(...all) + 3 * DAY;
    const span = Math.max(max - min, DAY);
    const inner = Math.max(wrapWidth - 2 * PAD, 200);
    const scale = inner / span;
    const xs: number[] = [];
    times.forEach((t, i) => {
      const prop = PAD + (t - min) * scale;
      xs.push(i === 0 ? prop : Math.max(prop, xs[i - 1] + MIN_GAP));
    });
    const xOf = (t: number): number => {
      if (!times.length) return PAD + (t - min) * scale;
      if (t <= times[0]) return xs[0] - (times[0] - t) * scale;
      const last = times.length - 1;
      if (t >= times[last]) return xs[last] + (t - times[last]) * scale;
      let k = 0;
      while (k < last && times[k + 1] < t) k++;
      const t0 = times[k];
      const t1 = times[k + 1];
      const ratio = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
      return xs[k] + ratio * (xs[k + 1] - xs[k]);
    };
    let lo = Math.min(xOf(min), ...xs, xOf(todayT));
    const shift = lo < PAD ? PAD - lo : 0;
    const X = (t: number) => xOf(t) + shift;
    const hi = Math.max(X(max), ...xs.map((x) => x + shift), X(todayT), deadline ? X(toTime(deadline.date)) : 0);
    const width = Math.max(wrapWidth, hi + PAD);
    const ticks: { x: number; label: string; key: string }[] = [];
    const start = new Date(min);
    let cur = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
    let lastX = -999;
    while (cur <= max) {
      const x = X(cur);
      const dt = new Date(cur);
      if (x - lastX >= 60) {
        ticks.push({ x, key: String(cur), label: MONTHS[dt.getUTCMonth()] + (dt.getUTCMonth() === 0 ? ' ' + dt.getUTCFullYear() : '') });
        lastX = x;
      }
      cur = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 1);
    }
    return { X, width, ticks, itemX: xs.map((x) => x + shift), firstX: xs.length ? xs[0] + shift : X(min) };
  }, [sorted, todayT, deadline, wrapWidth]);

  // Po otwarciu widoku poziomego przewiń oś tak, by „Dziś” było w pierwszej tercji
  useEffect(() => {
    const el = wrapRef.current;
    if (!horizontal || !el) return;
    el.scrollLeft = Math.max(0, layout.X(todayT) - el.clientWidth / 3);
  }, [horizontal, layout, todayT]);

  // ---------- Wpisy (wspólne dla obu orientacji) ----------
  const entries: Entry[] = useMemo(() => {
    const list: Entry[] = sorted.map((item) => ({ kind: 'item', t: toTime(item.date), item }));
    list.push({ kind: 'today', t: todayT });
    if (deadline) list.push({ kind: 'deadline', t: toTime(deadline.date), marker: deadline });
    return list.sort((a, b) => a.t - b.t || (a.kind === 'today' ? 1 : -1));
  }, [sorted, todayT, deadline]);

  const header = (
    <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
      <h4 className={'text-sm font-bold ' + strong}>{title}</h4>
      <div className="flex items-center gap-1.5" role="group" aria-label="Orientacja osi czasu">
        <button type="button" onClick={() => setMode('horizontal')} aria-pressed={horizontal} className={btnBase + (horizontal ? btnOn : btnOff)}>
          <ArrowLeftRight className="w-3.5 h-3.5" /> Poziomo
        </button>
        <button type="button" onClick={() => setMode('vertical')} aria-pressed={!horizontal} className={btnBase + (!horizontal ? btnOn : btnOff)}>
          <ArrowUpDown className="w-3.5 h-3.5" /> Pionowo
        </button>
      </div>
    </div>
  );

  if (!sorted.length && !deadline) {
    return (
      <div>
        {header}
        <p className={'text-xs italic ' + muted}>{emptyText}</p>
      </div>
    );
  }

  // ---------- Widok pionowy: od dołu (najstarsze) do góry (najnowsze) ----------
  if (!horizontal) {
    const reversed = [...entries].reverse();
    return (
      <div>
        {header}
        <p className={'text-[10px] mb-2 ' + muted}>Czas biegnie od dołu do góry — najnowsze zdarzenia są na górze.</p>
        <ol className="relative pl-6">
          <span aria-hidden="true" className={'absolute left-[9px] top-1 bottom-1 w-0.5 ' + axis} />
          {reversed.map((e) => {
            if (e.kind === 'today') {
              return (
                <li key="today" className="relative py-2">
                  <span aria-hidden="true" className={'absolute -left-[21px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full ring-4 ' + accent + (isDarkMode ? ' ring-amber-500/20' : ' ring-indigo-600/20')} />
                  <div className={'border-t border-dashed pt-1 text-[11px] font-bold ' + accentText + (isDarkMode ? ' border-amber-500/40' : ' border-indigo-400')}>
                    Dziś · {fmtDate(todayStr)}
                  </div>
                </li>
              );
            }
            if (e.kind === 'deadline') {
              const tone = e.marker.overdue ? 'text-red-500' : isDarkMode ? 'text-orange-400' : 'text-orange-600';
              return (
                <li key="deadline" className="relative py-2">
                  <span aria-hidden="true" className={'absolute -left-[20px] top-3 w-3.5 h-3.5 rotate-45 ' + (e.marker.overdue ? 'bg-red-500' : 'bg-orange-500')} />
                  <div className={'p-2.5 rounded-lg border ' + card}>
                    <div className={'text-[11px] font-bold ' + tone}>{e.marker.label} · {fmtDate(e.marker.date)}</div>
                    <div className={'text-[10px] ' + muted}>{relativeDays(e.marker.date, todayStr)}</div>
                  </div>
                </li>
              );
            }
            const it = e.item;
            const selected = selectedId === it.id;
            return (
              <li key={it.id} className="relative py-2">
                <span aria-hidden="true" className={'absolute -left-[21px] top-3.5 w-4 h-4 rounded-full ring-4 ' + (it.dotClass || accent + ' ring-transparent')} />
                <button
                  type="button"
                  onClick={() => onSelect && onSelect(it.id)}
                  className={'w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ' + card + (selected ? (isDarkMode ? ' ring-1 ring-amber-500' : ' ring-1 ring-indigo-500') : '')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={'text-[11px] font-bold ' + muted}>{fmtDate(it.date)}</span>
                    <span className={'text-[10px] ' + muted}>{relativeDays(it.date, todayStr)}</span>
                  </div>
                  <div className={'text-xs font-bold mt-0.5 ' + strong}>{it.title}</div>
                  {it.subtitle && <div className={'text-[10px] mt-0.5 ' + muted}>{it.subtitle}</div>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // ---------- Widok poziomy: od lewej do prawej ----------
  const { X, width, ticks, itemX, firstX } = layout;
  const todayX = X(todayT);
  return (
    <div>
      {header}
      <div ref={wrapRef} className="overflow-x-auto pb-2">
        <div className="relative" style={{ width: width, height: 175 }}>
          {/* Miesiące */}
          {ticks.map((tk) => (
            <div key={tk.key} className="absolute top-0" style={{ left: tk.x }}>
              <div className={'text-[10px] font-semibold uppercase -translate-x-1/2 ' + muted}>{tk.label}</div>
              <div className={'w-px h-2 mx-auto mt-0.5 ' + axis} />
            </div>
          ))}
          {/* Oś i postęp do dziś */}
          <div className={'absolute h-0.5 ' + axis} style={{ left: 16, right: 16, top: AXIS_Y }} />
          <div className={'absolute h-1 rounded-full ' + accent} style={{ left: Math.min(firstX, todayX), width: Math.max(todayX - firstX, 0), top: AXIS_Y - 1 }} />
          {/* Dziś */}
          <div className="absolute z-0" style={{ left: todayX, top: 22, height: AXIS_Y - 10 }}>
            <div className={'absolute left-0 top-0 bottom-0 border-l-2 border-dashed ' + (isDarkMode ? 'border-amber-500/60' : 'border-indigo-500')} />
            <div className={'absolute -translate-x-1/2 -top-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-white ' + accent}>Dziś</div>
          </div>
          {/* Termin */}
          {deadline && (
            <div className="absolute flex flex-col items-center w-36 -translate-x-1/2" style={{ left: X(toTime(deadline.date)), top: AXIS_Y - 8 }}>
              <span aria-hidden="true" className={'w-4 h-4 rotate-45 ' + (deadline.overdue ? 'bg-red-500' : 'bg-orange-500')} />
              <div className={'mt-3 text-center text-[11px] font-bold ' + (deadline.overdue ? 'text-red-500' : isDarkMode ? 'text-orange-400' : 'text-orange-600')}>
                {deadline.label}
              </div>
              <div className={'text-[10px] text-center ' + muted}>{fmtDate(deadline.date)} · {relativeDays(deadline.date, todayStr)}</div>
            </div>
          )}
          {/* Zdarzenia */}
          {sorted.map((it, idx) => {
            // Pozycja z układu z minimalnym odstępem — zdarzenia z tego samego dnia nie nakładają się
            const x = itemX[idx];
            const selected = selectedId === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => onSelect && onSelect(it.id)}
                aria-label={it.title + ', ' + fmtDate(it.date)}
                className="absolute z-10 w-36 -translate-x-1/2 flex flex-col items-center text-center cursor-pointer group"
                style={{ left: x, top: AXIS_Y - 46 }}
              >
                <span className={'text-[10px] font-bold mb-2 px-1 rounded relative z-10 ' + (isDarkMode ? 'bg-[#141414] ' : 'bg-white ') + (selected ? accentText : muted)}>{fmtDate(it.date)}</span>
                <span className={'w-4 h-4 rounded-full ring-4 transition-transform ' + (it.dotClass || accent + ' ring-transparent') + (selected ? ' scale-125' : ' group-hover:scale-110')} />
                <span className={'mt-3 text-[11px] font-bold leading-tight line-clamp-2 ' + (selected ? accentText : strong)}>{it.title}</span>
                {it.subtitle && <span className={'text-[10px] mt-0.5 ' + muted}>{it.subtitle}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
