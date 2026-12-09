import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { useReducedMotion } from '@/hooks/useReducedMotion';
import { waterMood, type WaterMood } from '@/lib/water';

interface Look {
  body: string;
  shine: string;
  cheeks: string | null;
  mouth: string;
}

/** Fra udtørret (bleg, revnet, hængende) til frisk og glad. */
const LOOKS: Record<WaterMood, Look> = {
  dry: { body: '#D8CDB8', shine: '#EEE6D8', cheeks: null, mouth: 'M30 47 Q36 42 42 47' },
  low: { body: '#9CC6EA', shine: '#CFE4F6', cheeks: null, mouth: 'M30 46 L42 46' },
  good: { body: '#4F9EDB', shine: '#A9D2F2', cheeks: '#F3A6B5', mouth: 'M30 45 Q36 50 42 45' },
  full: { body: '#2F80C9', shine: '#8EC3EE', cheeks: '#F3A6B5', mouth: 'M28 44 Q36 54 44 44 Z' },
};

/**
 * Vand-figuren: en dråbe, der er tør og træt, når man har drukket for lidt,
 * og frisk og glad, når man når målet. Hopper lidt, når man drikker.
 * Er "Reducer bevægelse" slået til, står den stille.
 */
export function WaterBuddy({ progress, size = 72 }: { progress: number; size?: number }) {
  const mood = waterMood(progress);
  const look = LOOKS[mood];
  const reduced = useReducedMotion();
  const bounce = useRef(new Animated.Value(0)).current;
  const prev = useRef(progress);

  useEffect(() => {
    const drank = progress > prev.current;
    prev.current = progress;
    if (!drank || reduced) return;
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(bounce, { toValue: 0, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [progress, reduced, bounce]);

  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const scaleY = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  // Den tørre dråbe hænger lidt sammen (fladere og bredere).
  const squash = mood === 'dry' ? { transform: [{ scaleY: 0.9 }, { scaleX: 1.06 }] } : null;

  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY }, { scaleY }] }]}>
        <View style={[StyleSheet.absoluteFill, squash]}>
          <Svg width={size} height={size} viewBox="0 0 72 72">
            {/* Skygge */}
            <Ellipse cx={36} cy={68} rx={mood === 'dry' ? 16 : 13} ry={3} fill="#000000" opacity={0.08} />
            {/* Dråben */}
            <Path d="M36 4 C36 4 12 30 12 45 A24 24 0 0 0 60 45 C60 30 36 4 36 4 Z" fill={look.body} />
            <Path d="M24 36 Q22 44 25 50" stroke={look.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
            {mood === 'dry' && (
              <G stroke="#B3A68C" strokeWidth={1.6} strokeLinecap="round" fill="none">
                <Path d="M44 26 L47 31 L44 34" />
                <Path d="M18 52 L22 54 L21 58" />
                <Path d="M50 52 L53 50" />
              </G>
            )}
            {/* Øjne */}
            {mood === 'dry' ? (
              <G stroke="#3B3328" strokeWidth={2.4} strokeLinecap="round">
                <Path d="M25 38 L32 38" />
                <Path d="M40 38 L47 38" />
              </G>
            ) : mood === 'low' ? (
              <G fill="#15324D">
                <Ellipse cx={29} cy={38} rx={3} ry={2.2} />
                <Ellipse cx={43} cy={38} rx={3} ry={2.2} />
              </G>
            ) : (
              <G>
                <Circle cx={29} cy={37} r={3.6} fill="#0F2A44" />
                <Circle cx={43} cy={37} r={3.6} fill="#0F2A44" />
                <Circle cx={30.2} cy={35.8} r={1.2} fill="#FFFFFF" />
                <Circle cx={44.2} cy={35.8} r={1.2} fill="#FFFFFF" />
              </G>
            )}
            {look.cheeks && (
              <G fill={look.cheeks} opacity={0.8}>
                <Ellipse cx={22} cy={44} rx={3.4} ry={2.2} />
                <Ellipse cx={50} cy={44} rx={3.4} ry={2.2} />
              </G>
            )}
            {/* Mund (den tørre har tungen ude) */}
            <Path
              d={look.mouth}
              stroke={mood === 'dry' ? '#3B3328' : '#0F2A44'}
              strokeWidth={2.4}
              strokeLinecap="round"
              fill={mood === 'full' ? '#0F2A44' : 'none'}
            />
            {mood === 'dry' && <Path d="M35 46 Q36 52 39 51 Q40 48 38 46 Z" fill="#E58A9A" />}
            {mood === 'full' && (
              <G fill="#F0C36B">
                <Path d="M62 10 L63.5 14 L67.5 15.5 L63.5 17 L62 21 L60.5 17 L56.5 15.5 L60.5 14 Z" />
                <Path d="M10 18 L11 20.5 L13.5 21.5 L11 22.5 L10 25 L9 22.5 L6.5 21.5 L9 20.5 Z" />
              </G>
            )}
          </Svg>
        </View>
      </Animated.View>
    </View>
  );
}
