import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

/** Hvor mange detaljer brugeren vil se (US-08). Samme data – forskellig dybde. */
export type DetailLevel = 'simple' | 'medium' | 'detailed';

interface DetailLevelValue {
  level: DetailLevel;
  setLevel: (level: DetailLevel) => void;
}

const DetailLevelContext = createContext<DetailLevelValue | null>(null);

/**
 * Deler detaljeniveauet med hele appen. En ændring slår igennem på alle skærme
 * med det samme, fordi alle komponenter læser fra den samme context.
 */
export function DetailLevelProvider({ children }: { children: ReactNode }) {
  const [level, setLevel] = useState<DetailLevel>('simple');
  const value = useMemo(() => ({ level, setLevel }), [level]);
  return <DetailLevelContext.Provider value={value}>{children}</DetailLevelContext.Provider>;
}

export function useDetailLevel(): DetailLevelValue {
  const value = useContext(DetailLevelContext);
  if (!value) throw new Error('useDetailLevel skal bruges inde i DetailLevelProvider');
  return value;
}
