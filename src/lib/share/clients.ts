import { getValue, setValue } from '../db';
import { readReportPayload, type ClientReport } from './report';

/** Trænerens klienter: de seneste rapporter pr. klient. Gemmes kun på trænerens telefon. */
export interface Client {
  clientId: string;
  name: string;
  /** Nyeste først, højst MAX_REPORTS. */
  reports: ClientReport[];
}

const KEY = 'clients';
const MAX_REPORTS = 12;

export function parseClients(raw: string | null): Client[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as Client[];
    if (!Array.isArray(list)) return [];
    return list
      .map((c) => ({
        clientId: String(c.clientId),
        name: String(c.name ?? '–'),
        reports: (Array.isArray(c.reports) ? c.reports : [])
          .map(readReportPayload)
          .filter((r): r is ClientReport => r !== null),
      }))
      .filter((c) => c.reports.length > 0);
  } catch {
    return [];
  }
}

/** Tilføjer en rapport. Samme klient (samme id) samles; samme dag og periode erstattes. */
export function addReport(clients: Client[], report: ClientReport): Client[] {
  const existing = clients.find((c) => c.clientId === report.clientId);
  const others = clients.filter((c) => c.clientId !== report.clientId);
  const reports = [report, ...(existing?.reports ?? []).filter((r) => !(r.createdDate === report.createdDate && r.days === report.days))]
    .sort((a, b) => b.createdDate.localeCompare(a.createdDate))
    .slice(0, MAX_REPORTS);
  return [{ clientId: report.clientId, name: report.name, reports }, ...others];
}

export async function loadClients(): Promise<Client[]> {
  return parseClients(await getValue(KEY).catch(() => null));
}

export async function saveClientReport(report: ClientReport): Promise<void> {
  await setValue(KEY, JSON.stringify(addReport(await loadClients(), report)));
}

export async function removeClient(clientId: string): Promise<void> {
  await setValue(KEY, JSON.stringify((await loadClients()).filter((c) => c.clientId !== clientId)));
}
