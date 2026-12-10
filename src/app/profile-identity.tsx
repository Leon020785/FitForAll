import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ProfileAvatar } from '@/components/ProfileAvatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { removeAvatar, setAvatarIcon, setAvatarPhoto, setName, useIdentity } from '@/hooks/useIdentity';
import { tr } from '@/i18n';
import { pickAvatarPhoto } from '@/lib/avatar-photo';
import { AVATARS, MAX_NAME } from '@/lib/identity';

/** "Navn og billede": frivilligt navn, eget foto eller en avatar. Alt bliver på telefonen. */
export default function ProfileIdentityScreen() {
  const t = tr.identity;
  const identity = useIdentity();
  const [message, setMessage] = useState<string | null>(null);

  const pick = async (source: 'camera' | 'library') => {
    setMessage(null);
    try {
      const result = await pickAvatarPhoto(source);
      if (result === 'denied') setMessage(t.denied);
      else if (result) setAvatarPhoto(result);
    } catch {
      setMessage(t.failed);
    }
  };

  const done = () => (router.canGoBack() ? router.back() : router.navigate('/profile'));

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
        <Text style={styles.intro}>{t.intro}</Text>

        <View style={styles.center}>
          <ProfileAvatar identity={identity} size={112} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label} nativeID="name-label">
            {t.name}
          </Text>
          <TextInput
            value={identity.name}
            onChangeText={setName}
            placeholder={t.namePlaceholder}
            placeholderTextColor={colors.textMuted}
            maxLength={MAX_NAME}
            autoCapitalize="words"
            autoCorrect={false}
            textContentType="givenName"
            accessibilityLabelledBy="name-label"
            style={styles.input}
          />
        </View>

        <Text style={styles.label}>{t.picture}</Text>
        <View style={styles.row}>
          <Button label={t.takePhoto} icon="camera" variant="outline" style={styles.flex} onPress={() => pick('camera')} />
          <Button label={t.choosePhoto} icon="photo" variant="outline" style={styles.flex} onPress={() => pick('library')} />
        </View>
        {message && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {message}
          </Text>
        )}

        <Text style={styles.label}>{t.orAvatar}</Text>
        <View style={styles.grid}>
          {AVATARS.map((a, i) => {
            const on = identity.avatar.kind === 'icon' && identity.avatar.id === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAvatarIcon(a.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t.avatarA11y(i + 1)}
                style={[styles.avatar, { backgroundColor: a.bg }, on && styles.avatarOn]}
              >
                <Icon name={a.icon} size={28} color={a.fg} />
              </Pressable>
            );
          })}
        </View>

        {identity.avatar.kind !== 'none' && (
          <Button label={t.remove} icon="trash" variant="light" onPress={removeAvatar} />
        )}
        <Button label={t.done} icon="check" onPress={done} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  intro: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
  center: { alignItems: 'center', paddingVertical: spacing.sm },
  field: { gap: spacing.xs },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  error: { fontSize: 14, color: colors.error },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  avatar: {
    width: 60,
    height: 60,
    minWidth: MIN_TOUCH,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  avatarOn: { borderColor: colors.accent },
});
