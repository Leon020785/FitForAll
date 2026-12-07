import { Link, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ProfileAvatar } from '@/components/ProfileAvatar';
import { ProfileForm } from '@/components/ProfileForm';
import { Icon } from '@/components/ui/Icon';
import { useIdentity } from '@/hooks/useIdentity';
import { isMinor } from '@/lib/age';
import { TdeeCard } from '@/components/TdeeCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { validateProfile } from '@/lib/profile-validation';

/** "Udfyld selv": formularen med live-beregning af ligevægt (US-03a, US-04, US-05). */
export default function ProfileEditScreen() {
  const { values, setValues, activity, setActivity } = useProfile();
  const result = validateProfile(values);
  const identity = useIdentity();
  const [showErrors, setShowErrors] = useState(false);

  // Profilen gemmes allerede ved hver ændring (ProfilePersistence). "Gem" bekræfter og går tilbage –
  // eller viser, hvilke felter der mangler.
  const save = () => {
    if (!result.ok) {
      setShowErrors(true);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.navigate('/profile');
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={tr.profileEdit.title} back backFallback="/plan" withTabBar={false}>
        <Link href="/profile-identity" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={tr.identity.profileRow} style={styles.identityRow}>
            <ProfileAvatar identity={identity} size={48} />
            <View style={styles.flex}>
              <Text style={styles.identityTitle}>{tr.identity.profileRow}</Text>
              <Text style={styles.hint}>{tr.identity.profileHint}</Text>
            </View>
            <Icon name="camera" size={20} />
          </Pressable>
        </Link>
        <ProfileForm
          values={values}
          onChange={setValues}
          activity={activity}
          onActivityChange={setActivity}
          errors={result.ok ? {} : result.errors}
          showAllErrors={showErrors}
        />
        {result.ok ? (
          <>
            {isMinor(result.body.ageYears) ? (
              <Text style={styles.youth}>{tr.youth.noTarget}</Text>
            ) : (
              <TdeeCard body={result.body} activity={activity} />
            )}
            <Button label={tr.profileEdit.save} icon="check" onPress={save} />
            <Button label={tr.profileEdit.toPlan} variant="light" onPress={() => router.navigate('/plan')} />
          </>
        ) : (
          <>
            <Text style={[styles.hint, showErrors && styles.hintError]}>
              {showErrors ? tr.profileEdit.fixFields : tr.profile.fillInHint}
            </Text>
            <Button label={tr.profileEdit.save} icon="check" onPress={save} />
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  youth: { fontSize: 15, lineHeight: 22, color: colors.text, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  fill: { flex: 1 },
  hint: { fontSize: 15, color: colors.textMuted },
  hintError: { color: colors.error, fontWeight: '600' },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  identityTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  flex: { flex: 1 },
});
