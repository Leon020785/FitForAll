import { Platform } from 'react-native';

import type { TourActivityProps } from '@/widgets/TourActivity';

/**
 * Turen på låseskærmen (Live Activity, kun iPhone). Alle kald fejler stille,
 * fx i Expo Go eller hvis brugeren har slået Live Activities fra.
 */
type Instance = { update: (p: TourActivityProps) => Promise<void>; end: (policy?: 'default' | 'immediate', p?: TourActivityProps) => Promise<void> };
type Factory = { start: (p: TourActivityProps, url?: string) => Instance; getInstances: () => Instance[] };

function factory(): Factory | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('@/widgets/TourActivity') as { default: Factory }).default;
  } catch {
    return null;
  }
}

let current: Instance | null = null;

export function startTourActivity(props: TourActivityProps): void {
  const f = factory();
  if (!f) return;
  try {
    // Efter en genstart kan der hænge en gammel; brug den i stedet for at starte en ny.
    current = f.getInstances()[0] ?? f.start(props, 'fitforall://record');
    current.update(props).catch(() => undefined);
  } catch {
    current = null;
  }
}

export function updateTourActivity(props: TourActivityProps): void {
  current?.update(props).catch(() => undefined);
}

export function endTourActivity(): void {
  const f = factory();
  const all = current ? [current] : (f?.getInstances() ?? []);
  current = null;
  all.forEach((a) => a.end('immediate').catch(() => undefined));
}
