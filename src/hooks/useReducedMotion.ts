import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** true, hvis brugeren har slået "Reducer bevægelse" til i telefonen. Så animerer vi ikke. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}
