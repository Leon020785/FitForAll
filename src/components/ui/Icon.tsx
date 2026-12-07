import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/constants/theme';

/**
 * Professionelle ikoner i stedet for emojis: SF Symbols på iPhone, Material Symbols på Android.
 * Tilføj nye ikoner her, så hele appen bruger samme sæt.
 */
const ICONS = {
  bug: { ios: 'ladybug', android: 'bug_report', web: 'bug_report' },
  idea: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  trainer: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  feedback: { ios: 'bubble.left.and.text.bubble.right', android: 'feedback', web: 'feedback' },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = colors.accentDark }: { name: IconName; size?: number; color?: ColorValue }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} accessible={false} />;
}
