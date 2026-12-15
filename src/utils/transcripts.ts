/**
 * S12: Import tekstu z plików — transkrypcje i podsumowania z Plaud oraz inne dokumenty tekstowe.
 * Obsługiwane: TXT, Markdown, SRT, VTT, DOCX, JSON (PDF obsługuje moduł OCR).
 * Plaud nie udostępnia publicznego API — użytkownik eksportuje plik w aplikacji Plaud i wgrywa go tutaj.
 */
import { loadScript } from './cdn';

const MAMMOTH = 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js';

export const TEXT_EXT = /\.(txt|md|markdown|srt|vtt|docx|json)$/i;

export const isTextFile = (name: string, type: string): boolean =>
  TEXT_EXT.test(name) || /^text\//.test(type) || type === 'application/json' || /wordprocessingml/.test(type);

/** Usuwa numery i znaczniki czasu z napisów SRT/VTT, łączy kolejne wypowiedzi tej samej osoby. */
export function subtitlesToText(raw: string): string {
  const lines = raw.replace(/\r/g, '').split('\n');
  const out: string[] = [];
  for (const l of lines) {
    const t = l.trim();
    if (!t || t === 'WEBVTT' || /^\d+$/.test(t) || /-->/.test(t) || /^(NOTE|STYLE|REGION)\b/.test(t)) continue;
    const clean = t.replace(/<[^>]+>/g, '');
    const prev = out[out.length - 1];
    const speaker = (clean.match(/^([^:]{1,40}):\s/) || [])[1];
    const prevSpeaker = prev ? (prev.match(/^([^:]{1,40}):\s/) || [])[1] : undefined;
    if (prev && speaker && speaker === prevSpeaker) out[out.length - 1] = prev + ' ' + clean.slice(speaker.length + 1).trim();
    else if (prev && !speaker && !/[.!?…:]$/.test(prev)) out[out.length - 1] = prev + ' ' + clean;
    else out.push(clean);
  }
  return out.join('\n');
}

function jsonToText(value: unknown): string {
  const parts: string[] = [];
  const walk = (v: unknown, key = '') => {
    if (typeof v === 'string') {
      if (v.trim().length > 1 && !/^(https?:|data:)/.test(v) && !/^(id|uuid|url|type|lang)$/i.test(key)) parts.push(v.trim());
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') Object.entries(v as Record<string, unknown>).forEach(([k, x]) => walk(x, k));
  };
  walk(value);
  return parts.join('\n');
}

export async function readTextFile(file: Blob, name: string): Promise<{ text: string; kind: string }> {
  if (/\.docx$/i.test(name) || /wordprocessingml/.test(file.type)) {
    await loadScript(MAMMOTH);
    const res = await (window as any).mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return { text: String(res.value || '').trim(), kind: 'DOCX' };
  }
  const raw = await file.text();
  if (/\.(srt|vtt)$/i.test(name)) return { text: subtitlesToText(raw), kind: name.toLowerCase().endsWith('.vtt') ? 'VTT' : 'SRT' };
  if (/\.json$/i.test(name) || file.type === 'application/json') {
    try {
      return { text: jsonToText(JSON.parse(raw)), kind: 'JSON' };
    } catch {
      return { text: raw, kind: 'JSON' };
    }
  }
  return { text: raw.replace(/\r/g, '').trim(), kind: /\.(md|markdown)$/i.test(name) ? 'Markdown' : 'TXT' };
}
