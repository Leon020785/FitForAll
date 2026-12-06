import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors } from '@/constants/theme';
import { tr } from '@/i18n';
import { EXERCISE_IMAGES_ENABLED, exerciseImage } from '@/lib/exercises/library';

/** Start- og slutbillede af en øvelse med knapper til at skifte mellem dem. */
export function ExerciseImages(props: { id: string; name: string; height?: number }) {
  return EXERCISE_IMAGES_ENABLED ? <ImageSwitcher {...props} /> : null;
}

function ImageSwitcher({ id, name, height = 270 }: { id: string; name: string; height?: number }) {
  const t = tr.exercise;
  const [index, setIndex] = useState<0 | 1>(0);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <View style={[styles.frame, styles.placeholder, { height }]}>
        <Text style={styles.placeholderText}>{t.noImages}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.frame, { height }]}>
      <Image
        source={{ uri: exerciseImage(id, index) }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        cachePolicy="disk"
        onError={() => setFailed(true)}
        accessibilityLabel={t.imageAlt(name, index === 0 ? t.start : t.end)}
      />
      <View style={styles.switch} accessibilityRole="radiogroup" accessibilityLabel={t.imageGroup}>
        {([0, 1] as const).map((i) => (
          <Pressable
            key={i}
            onPress={() => setIndex(i)}
            accessibilityRole="radio"
            accessibilityState={{ checked: index === i }}
            style={[styles.option, index === i && styles.optionOn]}
          >
            <Text style={[styles.optionText, index === i && styles.optionTextOn]}>{i === 0 ? t.start : t.end}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 24, overflow: 'hidden' },
  placeholder: { backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center', padding: 24 },
  placeholderText: { color: colors.textMuted, textAlign: 'center' },
  switch: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(21,25,28,0.72)',
  },
  option: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center' },
  optionOn: { backgroundColor: '#FFFFFF' },
  optionText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  optionTextOn: { color: colors.accentDark },
});
