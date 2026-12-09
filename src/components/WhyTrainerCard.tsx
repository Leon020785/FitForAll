import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';

const CLIENT_ICONS: IconName[] = ['flame', 'dumbbell', 'recipe', 'trophy'];
const TRAINER_ICONS: IconName[] = ['trainer', 'target', 'chat'];

/**
 * "Hvorfor en træner?": hvad en træner kan gøre for dig – og for trænere: hvordan appen hjælper
 * dem med at få og følge klienter. Kan foldes sammen.
 */
export function WhyTrainerCard({ isTrainer }: { isTrainer: boolean }) {
  const t = tr.whyTrainer;
  const [open, setOpen] = useState(!isTrainer);
  const texts = isTrainer ? t.forTrainers : t.forClients;
  const icons = isTrainer ? TRAINER_ICONS : CLIENT_ICONS;
  const points = texts.map((p, i) => ({ ...p, icon: icons[i] ?? 'sparkles' }));
  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          {isTrainer ? t.titleTrainer : t.titleClient}
        </Text>
        <Text style={styles.toggle}>{open ? t.hide : t.show}</Text>
      </Pressable>
      {open && (
        <>
          <Text style={styles.intro}>{isTrainer ? t.introTrainer : t.introClient}</Text>
          {points.map((p) => (
            <View key={p.title} style={styles.point}>
              <View style={styles.icon}>
                <Icon name={p.icon} size={18} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.pointTitle}>{p.title}</Text>
                <Text style={styles.pointText}>{p.text}</Text>
              </View>
            </View>
          ))}
          {!isTrainer && <Text style={styles.small}>{t.levels}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  title: { flex: 1, fontSize: 17, fontWeight: '700' },
  toggle: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  intro: { fontSize: 15, lineHeight: 22, color: colors.text },
  point: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  pointTitle: { fontSize: 15, fontWeight: '700' },
  pointText: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
