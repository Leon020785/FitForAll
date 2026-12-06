import { useCallback, useEffect, useState } from 'react';

import { loadShareSettings, saveShareSettings, type ShareSettings } from '@/lib/share/settings';

export function useShareSettings(): [ShareSettings | null, (next: Partial<ShareSettings>) => void] {
  const [settings, setSettings] = useState<ShareSettings | null>(null);
  useEffect(() => {
    loadShareSettings().then(setSettings).catch(() => undefined);
  }, []);
  const update = useCallback((next: Partial<ShareSettings>) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...next };
      saveShareSettings(merged).catch(() => undefined);
      return merged;
    });
  }, []);
  return [settings, update];
}
