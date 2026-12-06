import { getValue, setValue } from '../db';

/** Træner/klient-indstillinger. Gemmes kun på telefonen. */
export interface ShareSettings {
  /** Navnet, der står på planer og rapporter, man sender. */
  myName: string;
  /** Viser "Mine klienter" og træner-værktøjer. */
  isTrainer: boolean;
  /** Fast tilfældigt id, så træneren kan holde styr på rapporter fra samme klient. */
  shareId: string;
}

const KEY = 'share_settings';

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function parseShareSettings(raw: string | null): ShareSettings {
  try {
    const o = raw ? (JSON.parse(raw) as Partial<ShareSettings>) : {};
    return {
      myName: typeof o.myName === 'string' ? o.myName.slice(0, 40) : '',
      isTrainer: o.isTrainer === true,
      shareId: typeof o.shareId === 'string' && o.shareId.length >= 6 ? o.shareId : newId(),
    };
  } catch {
    return { myName: '', isTrainer: false, shareId: newId() };
  }
}

export async function loadShareSettings(): Promise<ShareSettings> {
  const raw = await getValue(KEY).catch(() => null);
  const s = parseShareSettings(raw);
  if (!raw) await setValue(KEY, JSON.stringify(s)).catch(() => undefined);
  return s;
}

export async function saveShareSettings(s: ShareSettings): Promise<void> {
  await setValue(KEY, JSON.stringify(s));
}
