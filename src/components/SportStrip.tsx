import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { radius, spacing } from '@/constants/theme';
import { sportsPhotos } from '@/constants/photos';
import { tr } from '@/i18n';
import type { Sport } from '@/lib/sports';

/**
 * Billeder af alle brugerens sportsgrene på I dag – vælger man fx både gym og løb, ses begge.
 * Ét tryk åbner Træning.
 */
export function SportStrip({ sports, ageYears }: { sports: readonly Sport[]; ageYears: number | null }) {
  if (sports.length < 2) return null;
  const items = sportsPhotos(sports, ageYears);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {items.map(({ sport, photo }) => {
        const name = sport ? tr.sports.names[sport] : tr.training.title;
        return (
          <Link key={sport ?? 'none'} href={{ pathname: '/training', params: { view: 'plan' } }} asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={name} style={styles.tile}>
              <Image source={photo.source} contentFit="cover" contentPosition={photo.position} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(21,25,28,0)', 'rgba(21,25,28,0.8)']} style={StyleSheet.absoluteFill} />
              <View style={styles.label}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
              </View>
            </Pressable>
          </Link>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingRight: spacing.sm },
  tile: { width: 150, height: 110, borderRadius: radius.md, overflow: 'hidden' },
  label: { flex: 1, justifyContent: 'flex-end', padding: 10 },
  name: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
