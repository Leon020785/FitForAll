import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { DietPreferences } from '@/lib/diet';
import type { EatingTimes } from '@/lib/eating-times';
import type { ActivityLevel } from '@/lib/energy';
import type { ProfileFormValues } from '@/lib/profile-validation';
import type { Sport } from '@/lib/sports';

interface ProfileValue {
  values: ProfileFormValues;
  setValues: (values: ProfileFormValues) => void;
  activity: ActivityLevel;
  setActivity: (activity: ActivityLevel) => void;
  diet: DietPreferences;
  setDiet: (diet: DietPreferences) => void;
  sports: Sport[];
  setSports: (sports: Sport[]) => void;
  /** undefined = ikke valgt endnu. */
  eatingTimes: EatingTimes | undefined;
  setEatingTimes: (t: EatingTimes | undefined) => void;
}

const ProfileContext = createContext<ProfileValue | null>(null);

/** Deler brugerens profil, så både forsiden og coachen kan bruge den. Gemmes i Supabase senere. */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<ProfileFormValues>({ sex: null, age: '', height: '', weight: '' });
  const [activity, setActivity] = useState<ActivityLevel>('light');
  const [diet, setDiet] = useState<DietPreferences>({ diet: 'omnivore', excludedFoods: [] });
  const [sports, setSports] = useState<Sport[]>([]);
  const [eatingTimes, setEatingTimes] = useState<EatingTimes | undefined>(undefined);

  const value = useMemo(
    () => ({ values, setValues, activity, setActivity, diet, setDiet, sports, setSports, eatingTimes, setEatingTimes }),
    [values, activity, diet, sports, eatingTimes],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile skal bruges inde i ProfileProvider');
  return value;
}
