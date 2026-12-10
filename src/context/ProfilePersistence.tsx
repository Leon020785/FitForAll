import * as SecureStore from 'expo-secure-store';
import { useEffect, useState, type ReactNode } from 'react';

import { parseStoredProfile, serializeProfile } from '@/lib/profile-storage';
import { setAiAgeGate } from '@/lib/ai/key-store';
import { parseAge } from '@/lib/age';
import { energyForAge } from '@/constants/color-themes';
import { saveAgeEnergy } from '@/constants/theme';

import { useDetailLevel } from './DetailLevelContext';
import { useProfile } from './ProfileContext';

const STORAGE_KEY = 'profile_v1';

/**
 * Gemmer profilen krypteret på telefonen (iOS Keychain / Android Keystore) og
 * indlæser den ved opstart. Profilen indeholder sundhedsdata, derfor krypteret.
 */
export function ProfilePersistence({ children }: { children: ReactNode }) {
  const { values, setValues, activity, setActivity, diet, setDiet, sports, setSports, eatingTimes, setEatingTimes } = useProfile();
  const { level, setLevel } = useDetailLevel();
  const [loaded, setLoaded] = useState(false);

  // Indlæs én gang ved opstart.
  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((raw) => {
        const stored = parseStoredProfile(raw);
        if (stored) {
          setValues(stored.values);
          setActivity(stored.activity);
          setDiet(stored.diet);
          setLevel(stored.detailLevel);
          setSports(stored.sports);
          setEatingTimes(stored.eatingTimes);
        }
      })
      .catch(() => {
        // Kan profilen ikke læses, starter vi bare med en tom profil.
      })
      .finally(() => setLoaded(true));
    // Tom afhængighedsliste: kører kun én gang ved opstart.
  }, []);

  // Gem ved hver ændring – men først når indlæsningen er færdig,
  // så vi ikke overskriver den gemte profil med en tom.
  useEffect(() => {
    if (!loaded) return;
    SecureStore.setItemAsync(
      STORAGE_KEY,
      serializeProfile({ values, activity, diet, detailLevel: level, sports, eatingTimes }),
    ).catch(() => {
      // Fejl ved gem må ikke vælte appen; næste ændring prøver igen.
    });
  }, [loaded, values, activity, diet, level, sports, eatingTimes]);

  // AI-spærring for børn følger altid profilens alder.
  useEffect(() => {
    setAiAgeGate(parseAge(values.age));
    // Farvetema 'auto': 60+ får rolige farver fra næste start.
    if (loaded) saveAgeEnergy(energyForAge(parseAge(values.age)));
  }, [values.age, loaded]);

  // Vis først appen, når profilen er indlæst (tager typisk få millisekunder).
  return loaded ? <>{children}</> : null;
}
