import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { LiveLogo } from '@/components/LiveLogo';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Kun ved første start af appen – ikke når sproget skifter, og skærmene tegnes forfra. */
let shown = false;

/**
 * Fortsætter iPhonens startskærm (lilla med robotten) med det levende logo i et øjeblik
 * og toner derefter ud. Ligger oven på appen, som imens bliver klar under den.
 */
export function IntroSplash() {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(!shown);
  const [fade] = useState(() => new Animated.Value(1));
  const [grow] = useState(() => new Animated.Value(0.85));

  useEffect(() => {
    if (!visible) return;
    shown = true;
    const anim = Animated.sequence([
      Animated.spring(grow, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.delay(reduced ? 200 : 900),
      Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]);
    anim.start(() => setVisible(false));
    return () => anim.stop();
  }, [visible, reduced, fade, grow]);

  if (!visible) return null;
  return (
    <Animated.View style={[styles.fill, { opacity: fade }]} pointerEvents="none">
      <Animated.View style={{ transform: [{ scale: grow }] }}>
        <LiveLogo size={180} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Samme lilla som den native startskærm (app.json → expo-splash-screen), så overgangen ikke blinker.
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#7C4BD3', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
});
