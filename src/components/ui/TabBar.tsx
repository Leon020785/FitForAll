import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MIN_TOUCH, radius, shadow } from '@/constants/theme';
import { da } from '@/i18n/da';

import { Text } from './Text';

/** Minimal beskrivelse af det, expo-router giver en egen bundmenu. */
interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}

const LABELS: Record<string, string> = {
  index: da.tabs.today,
  plan: da.tabs.plan,
  training: da.tabs.training,
  coach: da.tabs.coach,
  profile: da.tabs.profile,
};

/** Flydende bundmenu: valgt fane er en mørk pille. */
export function TabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) + 4 }]} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const selected = state.index === i;
        return (
          <Pressable
            key={route.key}
            onPress={() => navigateToTab(route.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={StyleSheet.flatten([styles.tab, selected && styles.tabSelected])}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {LABELS[route.name] ?? route.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 4,
    padding: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    ...shadow,
  },
  tab: { flex: 1, minHeight: MIN_TOUCH + 4, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tabSelected: { backgroundColor: colors.ink },
  label: { fontSize: 13, color: colors.textMuted },
  labelSelected: { color: '#FFFFFF', fontWeight: '600' },
});
