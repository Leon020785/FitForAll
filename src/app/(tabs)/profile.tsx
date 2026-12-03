import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DetailLevelPicker } from '@/components/DetailLevelPicker';
import { DietPreferencesForm } from '@/components/DietPreferencesForm';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, shadow, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { PROVIDERS } from '@/lib/ai/providers';
import { calculateTdee } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';

const t = tr.profileScreen;

/** Profil-fanen: dine tal, detaljeniveau, kostform og din AI. */
export default function ProfileTab() {
  const { values, activity, diet, setDiet } = useProfile();
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const profile = validateProfile(values);

  // Opdatér AI-status, hver gang fanen vises (fx efter man har forbundet).
  useFocusEffect(
    useCallback(() => {
      getAiConnection().then(setConnection);
    }, []),
  );

  return (
    <Screen title={t.title}>
      <View style={styles.card}>
        {profile.ok ? (
          <>
            <Text style={styles.kcal}>{t.tdee(formatNumber(roundKcal(calculateTdee(profile.body, activity))))}</Text>
            <View style={styles.stats}>
              <Stat value={String(profile.body.ageYears)} label={t.years} />
              <Stat value={formatNumber(profile.body.heightCm)} label={t.cm} />
              <Stat value={formatNumber(profile.body.weightKg)} label={t.kg} />
              <Stat value={tr.profile.activityShort[activity]} label="" />
            </View>
          </>
        ) : (
          <Text style={styles.muted}>{t.empty}</Text>
        )}
        <Link href="/profile-edit" asChild>
          <Button label={profile.ok ? t.edit : t.fill} variant="outline" />
        </Link>
      </View>

      <LanguagePicker />
      <DetailLevelPicker />
      <DietPreferencesForm value={diet} onChange={setDiet} />

      <View style={styles.aiCard}>
        <View style={styles.aiText}>
          <Text style={styles.aiTitle}>{t.yourAi}</Text>
          <Text style={connection ? styles.aiOn : styles.muted}>
            {connection ? t.aiConnected(PROVIDERS[connection.provider].label) : t.aiNotConnected}
          </Text>
        </View>
        <Link href="/ai" asChild>
          <Button label={connection ? t.change : t.connect} variant="light" />
        </Link>
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      {label !== '' && <Text style={styles.statLabel}>{label}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, ...shadow },
  kcal: { fontSize: 16, fontWeight: '600' },
  muted: { fontSize: 14, color: colors.textMuted },
  stats: { flexDirection: 'row', gap: 6 },
  stat: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 15, fontWeight: '600' },
  statLabel: { fontSize: 11, color: colors.textMuted },
  aiCard: {
    backgroundColor: colors.mint,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  aiText: { flex: 1 },
  aiTitle: { fontSize: 15, fontWeight: '600' },
  aiOn: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
});
