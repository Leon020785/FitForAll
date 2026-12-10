import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { DetailLevelPicker } from '@/components/DetailLevelPicker';
import { AiAvatar } from '@/components/AiAvatar';
import { isMinor } from '@/lib/age';
import { DiscoverToggle } from '@/components/DiscoverToggle';
import { StepsToggle } from '@/components/StepsCard';
import { DietPreferencesForm } from '@/components/DietPreferencesForm';
import { LanguagePicker } from '@/components/LanguagePicker';
import { parseAge } from '@/lib/age';
import { ColorThemePicker } from '@/components/ColorThemePicker';
import { ThemePicker } from '@/components/ThemePicker';
import { SportPicker } from '@/components/SportPicker';
import { AthleteCard } from '@/components/AthleteCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { WeekCard } from '@/components/WeekCard';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useMonthUsage } from '@/hooks/useMonthUsage';
import { useShareSettings } from '@/hooks/useShareSettings';
import { useStreak } from '@/hooks/useStreak';
import { tr } from '@/i18n';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { PROVIDERS } from '@/lib/ai/providers';
import { EatingTimesPicker } from '@/components/EatingTimesPicker';
import { useMoney } from '@/hooks/useMoney';
import { calculateTdee } from '@/lib/energy';
import { formatNumber, getNumberLocale, roundKcal } from '@/lib/format';
import { todayKey } from '@/lib/food-log/food-log';
import { validateProfile } from '@/lib/profile-validation';
import { computeBadges, type Badge } from '@/lib/streak';
import { addDays } from '@/lib/training/calendar';
import { buildReport } from '@/lib/training/report';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { useIdentity } from '@/hooks/useIdentity';
import { Icon } from '@/components/ui/Icon';
import { showAllNews } from '@/hooks/useWhatsNew';
import { AppleHealthCard } from '@/components/AppleHealthCard';
import { setGuideHidden, useGuide } from '@/hooks/useGuide';
import { versionLabel } from '@/lib/app-version';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

const t = tr.profileScreen;

/** Profil-fanen: dine tal, detaljeniveau, kostform og din AI. */
export default function ProfileTab() {
  const guide = useGuide();
  const { values, activity, diet, setDiet } = useProfile();
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const profile = validateProfile(values);
  const usage = useMonthUsage();
  const money = useMoney();
  const [share, updateShare] = useShareSettings();

  // Opdatér AI-status, hver gang fanen vises (fx efter man har forbundet).
  useFocusEffect(
    useCallback(() => {
      getAiConnection().then(setConnection);
    }, []),
  );

  const { plan, loadRange, revision } = useTraining();
  const streak = useStreak();
  const identity = useIdentity();
  const [badges, setBadges] = useState<Badge[]>(computeBadges({ workoutCount: 0, streak: 0, hasRecord: false }));
  useEffect(() => {
    const today = todayKey();
    const from = addDays(today, -365);
    loadRange(from, today).then((all) => {
      const hasRecord = buildReport(all, null, from, today).progress.some((p) => p.diff > 0);
      setBadges(computeBadges({ workoutCount: all.length, streak, hasRecord }));
    });
  }, [loadRange, revision, streak]);

  return (
    <Screen title={t.title}>
      <View style={styles.hero}>
        <View style={styles.heroHead}>
          <Link href="/profile-identity" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={tr.identity.editA11y} hitSlop={6}>
              <ProfileAvatar identity={identity} size={56} />
              {/* Lille kamera-mærke, så man kan se, at billedet kan ændres. */}
              <View style={styles.avatarBadge}>
                <Icon name="camera" size={12} color="#FFFFFF" />
              </View>
            </Pressable>
          </Link>
          <View style={styles.flex}>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {identity.name.trim() || t.subtitle}
            </Text>
            <Text style={styles.heroSub}>
              {plan ? t.planLine(tr.trainingPlan.goals[plan.goal], plan.daysPerWeek) : tr.profile.activityLine(tr.profile.activityLevels[activity])}
            </Text>
          </View>
          <Link href="/profile-edit" asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={profile.ok ? t.edit : t.fill} style={styles.editButton}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M4 20h4L19 9l-4-4L4 16z" />
              </Svg>
            </Pressable>
          </Link>
        </View>
        {profile.ok ? (
          <View style={styles.heroStats}>
            <HeroStat value={formatNumber(profile.body.weightKg)} label={t.kg} />
            {/* Under 18: intet kaloriemål (se lib/age.ts). */}
            {!isMinor(profile.body.ageYears) && (
              <HeroStat value={formatNumber(roundKcal(calculateTdee(profile.body, activity)))} label={t.tdeeShort} />
            )}
            <HeroStat value={String(streak)} label={t.streakShort} accent />
          </View>
        ) : (
          <>
            <Text style={styles.heroSub}>{t.empty}</Text>
            <Link href="/profile-edit" asChild>
              <Button label={t.fill} variant="light" />
            </Link>
          </>
        )}
      </View>

      <WeekCard />

      <Text style={styles.section} accessibilityRole="header">
        {t.badgesTitle}
      </Text>
      <View style={styles.badges}>
        {badges.map((b, i) => (
          <View
            key={b.id}
            style={styles.badgeCol}
            accessible
            accessibilityLabel={b.earned ? t.badges[b.id] : `${t.badges[b.id]}, ${t.badgeLocked}`}
          >
            <View style={[styles.badge, b.earned ? { backgroundColor: BADGE_COLORS[i] } : styles.badgeLocked]}>
              <BadgeIcon id={b.id} earned={b.earned} />
            </View>
            <Text style={styles.badgeText} numberOfLines={2}>
              {t.badges[b.id]}
            </Text>
          </View>
        ))}
      </View>

      <SportPicker />
      <AthleteCard />
      <LanguagePicker />
      <ThemePicker />
      <ColorThemePicker ageYears={parseAge(values.age)} />
      <DetailLevelPicker />
      <DietPreferencesForm value={diet} onChange={setDiet} />
      <EatingTimesPicker />
      <StepsToggle />
      <DiscoverToggle />

      <View style={styles.aiCard}>
        <AiAvatar size={44} />
        <View style={styles.aiText}>
          <Text style={styles.aiTitle}>{t.yourAi}</Text>
          <Text style={connection ? styles.aiOn : styles.muted}>
            {connection ? t.aiConnected(PROVIDERS[connection.provider].label) : t.aiNotConnected}
          </Text>
          {connection && usage.replies > 0 && (
            <Text style={styles.muted}>{tr.privacy.usageShort(money(usage.usd))}</Text>
          )}
        </View>
        <Link href="/ai" asChild>
          <Button label={connection ? t.change : t.connect} variant="light" />
        </Link>
      </View>

      <Link href="/profile-identity" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.identity.profileRow} style={styles.privacyCard}>
          <ProfileAvatar identity={identity} size={40} />
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.identity.profileRow}</Text>
            <Text style={styles.muted}>{tr.identity.profileHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      <Pressable onPress={showAllNews} accessibilityRole="button" accessibilityLabel={tr.whatsNew.profileRow} style={styles.privacyCard}>
        <View style={styles.iconBox}>
          <Icon name="sparkles" size={22} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.aiTitle}>{tr.whatsNew.profileRow}</Text>
          <Text style={styles.muted}>{tr.whatsNew.profileHint}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Link href="/feedback" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.feedback.title} style={styles.privacyCard}>
          <View style={styles.iconBox}>
            <Icon name="feedback" size={22} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.feedback.title}</Text>
            <Text style={styles.muted}>{tr.feedback.profileHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      <Link href="/vitamins" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.supplements.title} style={styles.privacyCard}>
          <View style={styles.iconBox}>
            <Icon name="pill" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.supplements.title}</Text>
            <Text style={styles.muted}>{tr.supplements.profileHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      <Link href="/reminders" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.reminders.title} style={styles.privacyCard}>
          <View style={styles.iconBox}>
            <Icon name="bell" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.reminders.profileRow}</Text>
            <Text style={styles.muted}>{tr.reminders.profileHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      <Link href={{ pathname: '/coach', params: { view: 'trainer' } }} asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.coachTabs.moved} style={StyleSheet.flatten([styles.privacyCard, styles.coachingCard])}>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.coachTabs.moved}</Text>
            <Text style={styles.muted}>{tr.coachTabs.movedHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>
      {share && (
        <View style={styles.trainerRow}>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.share.iAmTrainer}</Text>
            <Text style={styles.muted}>{tr.share.iAmTrainerHint}</Text>
          </View>
          <ToggleSwitch value={share.isTrainer} onChange={(isTrainer) => updateShare({ isTrainer })} label={tr.share.iAmTrainer} />
        </View>
      )}

      <AppleHealthCard />

      <Link href="/privacy" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.privacy.openButton} style={styles.privacyCard}>
          <View style={styles.iconBox}>
            <Icon name="lock" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>{tr.privacy.openButton}</Text>
            <Text style={styles.muted}>{tr.privacy.openHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      {guide.loaded && guide.hidden && (
        <Button label={tr.profile.showGuide} icon="compass" variant="outline" onPress={() => setGuideHidden(false)} />
      )}

      <Text style={styles.version}>
        {tr.profile.version(versionLabel(Constants.expoConfig?.version, Updates.updateId, Updates.isEmbeddedLaunch))}
      </Text>
    </Screen>
  );
}

const BADGE_COLORS = [colors.lavender, colors.peach, colors.mint, colors.rose];

function BadgeIcon({ id, earned }: { id: Badge['id']; earned: boolean }) {
  const stroke = earned ? colors.text : colors.onInkFaint;
  const props = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (!earned)
    return (
      <Svg {...props}>
        <Rect x={5} y={10} width={14} height={10} rx={2} />
        <Path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </Svg>
    );
  const d = {
    firstWorkout: 'M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12',
    record: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z',
    streak7: 'M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s1 1.5 2 1.5c0-2.5-1-4.5 1-6.5z',
    tenWorkouts: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
  }[id];
  return (
    <Svg {...props}>
      <Path d={d} />
    </Svg>
  );
}

function HeroStat({ value, label, accent = false }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={styles.heroStat}>
      <Text style={[styles.heroStatValue, accent && styles.gold]}>{value}</Text>
      <Text style={styles.heroStatLabel}>{label}</Text>
    </View>
  );
}


const styles = StyleSheet.create({
  iconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  hero: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 18, gap: 14 },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  heroSub: { fontSize: 13, color: colors.onInkMuted },
  editButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.inkButton, alignItems: 'center', justifyContent: 'center' },
  heroStats: { flexDirection: 'row', gap: 8 },
  heroStat: { flex: 1, backgroundColor: colors.inkRaised, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  heroStatValue: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  heroStatLabel: { fontSize: 11, color: colors.onInkFaint },
  gold: { color: colors.gold },
  section: { fontSize: 17, fontWeight: '600' },
  badges: { flexDirection: 'row', gap: 8 },
  badgeCol: { flex: 1, alignItems: 'center', gap: 4 },
  badge: { width: '100%', height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badgeLocked: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong },
  badgeText: { fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  muted: { fontSize: 14, color: colors.textMuted },
  version: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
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
  privacyCard: {
    backgroundColor: colors.lavender,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
  },
  coachingCard: { backgroundColor: colors.mint },
  trainerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  chevron: { fontSize: 24, fontWeight: '600', color: colors.accentDark },
  avatarBadge: { position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
