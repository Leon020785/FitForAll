import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { radius } from '@/constants/theme';
import type { Photo } from '@/constants/photos';

/** Stort foto øverst i en del af appen, så man straks kan se, hvor man er (fx Træner eller Klient). */
export function SectionHero({ photo, eyebrow, title }: { photo: Photo; eyebrow: string; title: string }) {
  return (
    <View style={styles.hero} accessible accessibilityRole="header" accessibilityLabel={`${eyebrow}. ${title}`}>
      <Image source={photo.source} contentFit="cover" contentPosition={photo.position} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(21,25,28,0)', 'rgba(21,25,28,0.85)']} style={StyleSheet.absoluteFill} />
      <View style={styles.text}>
        <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 190, borderRadius: radius.lg, overflow: 'hidden' },
  text: { flex: 1, justifyContent: 'flex-end', padding: 18, gap: 4 },
  eyebrow: { color: '#E6E0F7', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
});
