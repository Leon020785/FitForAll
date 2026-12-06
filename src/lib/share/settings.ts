import { getValue, setValue } from '../db';

/** Træner/klient-indstillinger. Gemmes kun på telefonen. */
export interface ShareSettings {
  /** Navnet, der står på planer og rapporter, man sender. */
  myName: string;
  /** Viser "Mine klienter" og træner-værktøjer. */
  isTrainer: boolean;
  /** Fast tilfældigt id, så træneren kan holde styr på rapporter fra samme klient. */
  shareId: string;
  /** Klientens træner: navn og telefonnummer (internationalt, kun cifre) til "Skriv til din træner". */
  trainerName: string;
  trainerPhone: string;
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
      trainerName: typeof o.trainerName === 'string' ? o.trainerName.slice(0, 40) : '',
      trainerPhone: typeof o.trainerPhone === 'string' && /^\d{8,15}$/.test(o.trainerPhone) ? o.trainerPhone : '',
    };
  } catch {
    return { myName: '', isTrainer: false, shareId: newId(), trainerName: '', trainerPhone: '' };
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
