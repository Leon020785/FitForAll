/**
 * "Sendt til din træner" / "Delt med klienter": hvad der er delt fra appen og hvornår.
 * Kun overblik – indholdet (billeder, dokumenter, beskeder) gemmes aldrig. Ligger kun på telefonen.
 */
import { getValue, setValue } from '../db';
import type { ReportPart } from './report';

export const HISTORY_KINDS = ['report', 'pdf', 'photo', 'health', 'message', 'plan'] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];

export interface HistoryItem {
  id: string;
  kind: HistoryKind;
  date: string;
  time: string;
  /** Rapport/PDF: periode og dele. Besked: kanal. Plan: navne og modtager. */
  days?: number;
  parts?: ReportPart[];
  channel?: 'whatsapp' | 'sms';
  planNames?: string[];
  to?: string;
  /** Fremskridtsbillede gemt i appen – så det kan åbnes fra historikken. */
  photoId?: string;
}

const KEY = 'sent_history';
const MAX = 50;

export function parseHistory(raw: string | null): HistoryItem[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as HistoryItem[];
    return Array.isArray(list)
      ? list.filter((h) => h && typeof h.id === 'string' && HISTORY_KINDS.includes(h.kind) && typeof h.date === 'string').slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function addHistoryItem(list: HistoryItem[], item: Omit<HistoryItem, 'id'>, now: Date = new Date()): HistoryItem[] {
  const id = `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  return [{ ...item, id }, ...list].slice(0, MAX);
}

export async function loadHistory(): Promise<HistoryItem[]> {
  return parseHistory(await getValue(KEY).catch(() => null));
}

/** Tilføjer en linje. Fejl ignoreres – historikken må aldrig stoppe en deling. */
export async function recordSent(item: Omit<HistoryItem, 'id' | 'date' | 'time'>, now: Date = new Date()): Promise<void> {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  try {
    await setValue(KEY, JSON.stringify(addHistoryItem(await loadHistory(), { ...item, date, time }, now)));
  } catch {
    // Ikke kritisk.
  }
}

export async function removeHistoryItem(id: string): Promise<void> {
  await setValue(KEY, JSON.stringify((await loadHistory()).filter((h) => h.id !== id)));
}
