import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius } from '@/constants/theme';
import { tr } from '@/i18n';
import { useMealName } from '@/hooks/useMealName';
import { formatNumber } from '@/lib/format';
import type { Meal, MealOption, MealSlot } from '@/lib/meal-plan/types';

/** Farve og ikon pr. måltid, så kortene er lette at skelne. */
export const SLOT_STYLE: Record<MealSlot, { bg: string; fg: string }> = {
  breakfast: { bg: colors.lavender, fg: colors.fgViolet },
  lunch: { bg: colors.mint, fg: colors.fgGreen },
  preWorkout: { bg: colors.peach, fg: colors.fgOrange },
  postWorkout: { bg: colors.sky, fg: colors.fgBlue },
  snack: { bg: colors.peach, fg: colors.fgOrange },
  dinner: { bg: colors.rose, fg: colors.fgRose },
};

export function SlotIcon({ slot, size = 20 }: { slot: MealSlot; size?: number }) {
  const fg = SLOT_STYLE[slot].fg;
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: fg, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (slot) {
    case 'breakfast':
      return (
        <Svg {...p}>
          <Circle cx={12} cy={12} r={4} />
          <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </Svg>
      );
    case 'lunch':
      return (
        <Svg {...p}>
          <Path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" />
        </Svg>
      );
    case 'preWorkout':
      return (
        <Svg {...p}>
          <Path d="M13 2L4 14h7l-1 8 9-12h-7z" />
        </Svg>
      );
    case 'postWorkout':
      return (
        <Svg {...p}>
          <Path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12" />
        </Svg>
      );
    case 'snack':
      return (
        <Svg {...p}>
          <Path d="M12 7c-2-2-6-1-6 4 0 4 3 9 6 9s6-5 6-9c0-5-4-6-6-4zM12 7c0-2 1-4 3-4" />
        </Svg>
      );
    default:
      return (
        <Svg {...p}>
          <Path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" />
        </Svg>
      );
  }
}

interface Props {
  index: number;
  meal: Meal;
  option: MealOption;
  eaten: boolean;
  isNext: boolean;
  showProtein: boolean;
  onToggle: () => void;
  /** Skift til næste ret i måltidet. Vises som en knap, når der er flere retter. */
  onSwap?: () => void;
  /** Spiste brugeren noget andet end planen: det spiste og dets kcal. */
  instead?: { names: string; kcal: number };
}

/** Ét måltid på tidslinjen: tid, ikon, ret, kcal, flueben for "spist" og "Byt ret". Tryk åbner detaljer. */
export function MealTimelineRow({ index, meal, option, eaten, isNext, showProtein, onToggle, onSwap, instead }: Props) {
  const t = tr.plan;
  const optionCount = meal.options.length;
  const optionIndex = Math.max(0, meal.options.indexOf(option));
  const style = SLOT_STYLE[meal.slot];
  const name = useMealName()(meal.slot, index, meal.title);
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <Text style={styles.time}>{meal.time ?? ''}</Text>
        <View style={[styles.dot, eaten ? styles.dotDone : isNext ? styles.dotNext : null]} />
      </View>
      <View style={[styles.card, isNext && styles.cardNext, eaten && styles.cardDone]}>
        <View style={styles.top}>
          <Link href={{ pathname: '/meal', params: { index: String(index) } }} asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={`${name}: ${option.name}`} style={styles.main}>
              <View style={[styles.icon, { backgroundColor: style.bg }]}>
                <SlotIcon slot={meal.slot} />
              </View>
              <View style={styles.flex}>
                <View style={styles.slotRow}>
                  <Text style={styles.slot}>{name}</Text>
                  {isNext && (
                    <View style={styles.nextPill}>
                      <Text style={styles.nextText}>{t.nextMeal}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.name, instead && styles.struck]} numberOfLines={2}>
                  {option.name}
                </Text>
                {!instead && (
                  <Text style={styles.meta}>
                    {formatNumber(option.kcal)} kcal{showProtein ? ` · P ${option.proteinG} g` : ''}
                  </Text>
                )}
              </View>
            </Pressable>
          </Link>
          <Pressable
            onPress={onToggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: eaten }}
            accessibilityLabel={eaten ? t.unmarkEaten(option.name) : t.markEaten(option.name)}
            style={[styles.check, eaten && styles.checkDone]}
          >
            {eaten && (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M5 12.5l4.5 4.5L19 7.5" />
              </Svg>
            )}
          </Pressable>
        </View>
        {instead && (
          <View style={styles.instead} accessibilityLabel={`${tr.mealLink.ateInstead}: ${instead.names}, ${instead.kcal} kcal`}>
            <Icon name="swap" size={15} />
            <Text style={styles.insteadText} numberOfLines={2}>
              <Text style={styles.insteadLabel}>{tr.mealLink.ateInstead}: </Text>
              {instead.names} · {formatNumber(instead.kcal)} kcal
            </Text>
          </View>
        )}
        {onSwap && optionCount > 1 && !eaten && (
          <Pressable onPress={onSwap} accessibilityRole="button" accessibilityLabel={t.swapA11y(option.name)} style={styles.swap}>
            <Text style={styles.swapText}>{t.swapButton(optionIndex + 1, optionCount)}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  rail: { width: 44, alignItems: 'center', gap: 4, paddingTop: 16 },
  time: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.card },
  dotDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotNext: { borderColor: colors.ringStart },
  card: { flex: 1, gap: 6, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, borderWidth: 2, borderColor: 'transparent' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swap: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.lavender, justifyContent: 'center' },
  swapText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  cardNext: { borderColor: colors.accent },
  cardDone: { opacity: 0.75 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  slot: { fontSize: 12, color: colors.textMuted },
  nextPill: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999, backgroundColor: colors.accent },
  nextText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  name: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted, fontWeight: '500' },
  instead: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.lavender, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  insteadText: { flex: 1, fontSize: 13, color: colors.text },
  insteadLabel: { fontWeight: '700', color: colors.accentDark },
  meta: { fontSize: 12, color: colors.textMuted },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 14, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: colors.accent, borderColor: colors.accent },
});
