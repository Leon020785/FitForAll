import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MIN_TOUCH, radius, shadow } from '@/constants/theme';
import { tr } from '@/i18n';

import { Text } from './Text';

/** Minimal beskrivelse af det, expo-router giver en egen bundmenu. */
interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  /** Faner, der ikke skal vises (fx "Klienter", når man ikke er træner). */
  hidden?: string[];
}

/** Læses ved hver tegning, så navnene skifter med sproget. */
function label(name: string): string {
  const labels: Record<string, string> = {
    index: tr.tabs.today,
    plan: tr.tabs.plan,
    training: tr.tabs.training,
    coach: tr.tabs.coach,
    profile: tr.tabs.profile,
    clients: tr.tabs.clients,
  };
  return labels[name] ?? name;
}

/** Flydende bundmenu: valgt fane er en mørk pille. */
export function TabBar({ state, navigateToTab, hidden = [] }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) + 4 }]} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const selected = state.index === i;
        if (hidden.includes(route.name)) return null;
        return (
          <Pressable
            key={route.key}
            onPress={() => navigateToTab(route.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={StyleSheet.flatten([styles.tab, selected && styles.tabSelected])}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {label(route.name)}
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
  tabSelected: { backgroundColor: colors.accent },
  label: { fontSize: 13, color: colors.textMuted },
  labelSelected: { color: '#FFFFFF', fontWeight: '600' },
});
