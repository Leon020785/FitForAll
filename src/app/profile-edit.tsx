import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

import { ProfileForm } from '@/components/ProfileForm';
import { TdeeCard } from '@/components/TdeeCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { validateProfile } from '@/lib/profile-validation';

/** "Udfyld selv": formularen med live-beregning af ligevægt (US-03a, US-04, US-05). */
export default function ProfileEditScreen() {
  const { values, setValues, activity, setActivity } = useProfile();
  const result = validateProfile(values);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={da.profileEdit.title} back backFallback="/plan" withTabBar={false}>
        <ProfileForm
          values={values}
          onChange={setValues}
          activity={activity}
          onActivityChange={setActivity}
          errors={result.ok ? {} : result.errors}
        />
        {result.ok ? (
          <>
            <TdeeCard body={result.body} activity={activity} />
            <Button label={da.profileEdit.toPlan} onPress={() => router.navigate('/plan')} />
          </>
        ) : (
          <Text style={styles.hint}>{da.profile.fillInHint}</Text>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hint: { fontSize: 15, color: colors.textMuted },
});
