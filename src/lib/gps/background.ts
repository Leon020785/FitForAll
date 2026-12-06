import * as Location from 'expo-location';
import { Platform } from 'react-native';

/**
 * GPS i baggrunden (kun iPhone): turen optages videre, når telefonen er låst.
 * Kræver "Altid"-adgang til position. Siger brugeren nej, optager appen kun, mens den er åben.
 * Android: kræver Google Plays særlige godkendelse af baggrundsposition – kommer senere.
 */
export const GPS_TASK = 'fitforall-gps-tour';
export const backgroundGpsSupported = Platform.OS === 'ios';

type Listener = (locations: Location.LocationObject[]) => void;
let listener: Listener | null = null;
const pending: Location.LocationObject[] = [];

function receive(locations: Location.LocationObject[]) {
  if (listener) listener(locations);
  else pending.push(...locations.slice(-500));
}

// Opgaven skal defineres med det samme, når appen starter (også hvis iOS vækker den i baggrunden).
if (backgroundGpsSupported) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
    TaskManager.defineTask<{ locations: Location.LocationObject[] }>(GPS_TASK, async ({ data, error }) => {
      if (error || !data?.locations) return;
      receive(data.locations);
    });
  } catch {
    // Uden TaskManager (fx Expo Go) bruges kun forgrunds-GPS.
  }
}

/** Optageskærmen lytter her. Punkter, der kom ind imens, leveres med det samme. */
export function setGpsListener(l: Listener | null) {
  listener = l;
  if (l && pending.length > 0) l(pending.splice(0));
}

/** Prøv at starte GPS i baggrunden. false = brug forgrunds-GPS i stedet. */
export async function startBackgroundGps(): Promise<boolean> {
  if (!backgroundGpsSupported) return false;
  try {
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (!bg.granted) return false;
    await Location.startLocationUpdatesAsync(GPS_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 2000,
      distanceInterval: 3,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopBackgroundGps(): Promise<void> {
  if (!backgroundGpsSupported) return;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(GPS_TASK)) await Location.stopLocationUpdatesAsync(GPS_TASK);
  } catch {
    // Allerede stoppet.
  }
}
