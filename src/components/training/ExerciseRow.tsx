import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius } from '@/constants/theme';
import { tr } from '@/i18n';
import { EXERCISE_IMAGES_ENABLED, exerciseImage, resolveExercise } from '@/lib/exercises/library';
import { GROUP_COLORS, muscleGroup } from '@/lib/exercises/muscle-group';
import type { PlanExercise } from '@/lib/training/plan';

/**
 * Én øvelse i planen. Hele rækken er en knap med teksten "Se guide", så det er
 * tydeligt, at man kan trykke på den.
 */
export function ExerciseRow({ dayId, index, exercise, meta }: { dayId: string; index: number; exercise: PlanExercise; meta: string }) {
  const t = tr.exercise;
  const library = useMemo(() => resolveExercise(exercise), [exercise]);
  const group = useMemo(() => muscleGroup(exercise, library), [exercise, library]);
  return (
    <Link href={{ pathname: '/exercise', params: { day: dayId, index: String(index) } }} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t.guideA11y(exercise.name)}. ${group ? `${tr.muscleGroups[group]}. ` : ''}${meta}`} style={styles.row}>
        {library && EXERCISE_IMAGES_ENABLED ? (
          <Image source={{ uri: exerciseImage(library.id, 0) }} style={styles.thumb} contentFit="cover" cachePolicy="disk" />
        ) : group ? (
          // Muskelgruppen i farve (fx "Bryst" i lilla), så man hurtigt kan se, hvad øvelsen træner.
          <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: GROUP_COLORS[group].bg }]}>
            <Text style={[styles.group, { color: GROUP_COLORS[group].fg }]} numberOfLines={1} adjustsFontSizeToFit>
              {tr.muscleGroups[group]}
            </Text>
          </View>
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={colors.fgBlue} strokeWidth={2} strokeLinecap="round">
              <Path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12" />
            </Svg>
          </View>
        )}
        <View style={styles.flex}>
          <Text style={styles.name}>{exercise.name}</Text>
          <Text style={styles.meta}>{meta}</Text>
          {exercise.note && <Text style={styles.note}>{exercise.note}</Text>}
        </View>
        <View style={styles.guide}>
          <Text style={styles.guideText}>{t.seeGuide}</Text>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9 6l6 6-6 6" />
          </Svg>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 10,
    minHeight: MIN_TOUCH + 20,
  },
  thumb: { width: 60, height: 60, borderRadius: 14 },
  thumbEmpty: { backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '600' },
  group: { fontSize: 13, fontWeight: '700', paddingHorizontal: 4 },
  meta: { fontSize: 13, color: colors.textMuted },
  note: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
  guide: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  guideText: { fontSize: 13, fontWeight: '600', color: colors.accent },
});
