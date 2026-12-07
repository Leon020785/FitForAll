import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors } from '@/constants/theme';
import { avatarUri } from '@/hooks/useIdentity';
import { AVATARS, initials, type Identity } from '@/lib/identity';

/** Brugerens profilbillede: eget foto, valgt avatar, forbogstaver eller et neutralt ikon. */
export function ProfileAvatar({ identity, size = 56 }: { identity: Identity; size?: number }) {
  const box = { width: size, height: size, borderRadius: size * 0.32 };
  const a = identity.avatar;
  if (a.kind === 'photo') {
    return <Image source={{ uri: avatarUri(a.file) }} style={[box, styles.photo]} accessibilityIgnoresInvertColors />;
  }
  if (a.kind === 'icon') {
    const av = AVATARS.find((x) => x.id === a.id);
    if (av) {
      return (
        <View style={[box, styles.center, { backgroundColor: av.bg }]}>
          <Icon name={av.icon} size={size * 0.5} color={av.fg} />
        </View>
      );
    }
  }
  const ini = initials(identity.name);
  return (
    <LinearGradient colors={[colors.ringStart, colors.ringEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[box, styles.center]}>
      {ini ? (
        <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{ini}</Text>
      ) : (
        <Icon name="person" size={size * 0.48} color="#FFFFFF" />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  photo: { backgroundColor: colors.lavender },
  initials: { color: '#FFFFFF', fontWeight: '700' },
});
