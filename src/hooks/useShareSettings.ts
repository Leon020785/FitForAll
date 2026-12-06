import { useCallback, useEffect, useState } from 'react';

import { loadShareSettings, saveShareSettings, type ShareSettings } from '@/lib/share/settings';

/**
 * Træner/klient-indstillinger delt i hele appen: slår man "Jeg er personlig træner" til,
 * dukker fanen "Klienter" op med det samme.
 */
let current: ShareSettings | null = null;
let loading: Promise<ShareSettings> | null = null;
const listeners = new Set<(s: ShareSettings) => void>();

function publish(s: ShareSettings) {
  current = s;
  listeners.forEach((l) => l(s));
}

export function useShareSettings(): [ShareSettings | null, (next: Partial<ShareSettings>) => void] {
  const [settings, setSettings] = useState<ShareSettings | null>(current);
  useEffect(() => {
    listeners.add(setSettings);
    if (!current) {
      loading ??= loadShareSettings();
      loading.then(publish).catch(() => undefined);
    }
    return () => {
      listeners.delete(setSettings);
    };
  }, []);
  const update = useCallback((next: Partial<ShareSettings>) => {
    if (!current) return;
    const merged = { ...current, ...next };
    publish(merged);
    saveShareSettings(merged).catch(() => undefined);
  }, []);
  return [settings, update];
}

/** Efter "Slet alle mine data": glem indstillingerne i hukommelsen, så de læses forfra. */
export function resetShareSettings(): void {
  current = null;
  loading = null;
}
