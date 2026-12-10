import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/constants/theme';

/**
 * Professionelle ikoner i stedet for emojis: SF Symbols på iPhone, Material Symbols på Android og web.
 * Tilføj nye ikoner her, så hele appen bruger samme sæt. Navnene tjekkes af TypeScript.
 */
const ICONS = {
  bug: { ios: 'ladybug', android: 'bug_report', web: 'bug_report' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  idea: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  trainer: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center', web: 'fitness_center' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  feedback: { ios: 'bubble.left.and.text.bubble.right', android: 'feedback', web: 'feedback' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  mic: { ios: 'mic', android: 'mic', web: 'mic' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  chat: { ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' },
  water: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  sleep: { ios: 'moon.zzz', android: 'bedtime', web: 'bedtime' },
  pill: { ios: 'pills', android: 'medication', web: 'medication' },
  steps: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  compass: { ios: 'safari', android: 'explore', web: 'explore' },
  stretch: { ios: 'figure.cooldown', android: 'self_improvement', web: 'self_improvement' },
  run: { ios: 'figure.run', android: 'directions_run', web: 'directions_run' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  move: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  target: { ios: 'target', android: 'track_changes', web: 'track_changes' },
  trophy: { ios: 'trophy', android: 'emoji_events', web: 'emoji_events' },
  flame: { ios: 'flame', android: 'local_fire_department', web: 'local_fire_department' },
  trend: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up', web: 'trending_up' },
  bolt: { ios: 'bolt', android: 'bolt', web: 'bolt' },
  cart: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
  dumbbell: { ios: 'dumbbell', android: 'fitness_center', web: 'fitness_center' },
  key: { ios: 'key', android: 'key', web: 'key' },
  phone: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  location: { ios: 'location', android: 'location_on', web: 'location_on' },
  shield: { ios: 'checkmark.shield', android: 'shield', web: 'shield' },
  nosign: { ios: 'nosign', android: 'block', web: 'block' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  people: { ios: 'person.3.fill', android: 'groups', web: 'groups' },
  bike: { ios: 'figure.outdoor.cycle', android: 'directions_bike', web: 'directions_bike' },
  swim: { ios: 'figure.pool.swim', android: 'pool', web: 'pool' },
  football: { ios: 'soccerball', android: 'sports_soccer', web: 'sports_soccer' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  photo: { ios: 'photo', android: 'image', web: 'image' },
  recipe: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  star: { ios: 'star', android: 'star_outline', web: 'star_outline' },
  starFill: { ios: 'star.fill', android: 'star', web: 'star' },
  play: { ios: 'play.rectangle', android: 'smart_display', web: 'smart_display' },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = colors.accentDark }: { name: IconName; size?: number; color?: ColorValue }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} accessible={false} />;
}
