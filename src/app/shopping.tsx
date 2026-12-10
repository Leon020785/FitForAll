import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { buildShoppingList, CATEGORIES, type ShoppingItem } from '@/lib/meal-plan/ingredients';
import { useMarkFeature } from '@/hooks/useDiscover';

const CHECKED_KEY = 'shopping_checked';

/** Indkøbsliste lavet ud fra de valgte retter i dagens kostplan. */
export default function ShoppingScreen() {
  useMarkFeature('shopping');
  const { plan, selected } = useMealPlan();
  const t = tr.shopping;
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const items = useMemo<ShoppingItem[]>(() => {
    if (!plan) return [];
    const ingredients = plan.meals.flatMap((m, i) => (m.options[selected[i] ?? 0] ?? m.options[0]).ingredients);
    return buildShoppingList(ingredients);
  }, [plan, selected]);

  // Afkrydsninger gemmes, så listen husker kurven, hvis man forlader skærmen.
  useEffect(() => {
    getValue(CHECKED_KEY)
      .then((raw) => {
        const keys: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(keys)) setChecked(new Set(keys.filter((k): k is string => typeof k === 'string')));
      })
      .catch(() => undefined);
  }, []);

  const toggle = (key: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setValue(CHECKED_KEY, JSON.stringify([...next])).catch(() => undefined);
      return next;
    });
  };

  const asText = () =>
    [
      t.title,
      ...CATEGORIES.flatMap((c) => {
        const rows = items.filter((it) => it.category === c);
        return rows.length ? ['', t.categories[c], ...rows.map((it) => `- ${it.name}${it.amount ? ` ${it.amount}` : ''}`)] : [];
      }),
    ].join('\n');

  const copy = async () => {
    await Clipboard.setStringAsync(asText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (items.length === 0) {
    return (
      <Screen title={t.title} back backFallback="/plan" withTabBar={false}>
        <Text style={styles.muted}>{t.empty}</Text>
      </Screen>
    );
  }

  const done = items.filter((it) => checked.has(it.key)).length;

  return (
    <Screen title={t.title} subtitle={t.subtitle(done, items.length)} back backFallback="/plan" withTabBar={false}>
      {CATEGORIES.map((c) => {
        const rows = items.filter((it) => it.category === c);
        if (rows.length === 0) return null;
        return (
          <View key={c} style={styles.group}>
            <Text style={styles.category}>{t.categories[c]}</Text>
            <View style={styles.card}>
              {rows.map((it, k) => {
                const on = checked.has(it.key);
                return (
                  <Pressable
                    key={it.key}
                    onPress={() => toggle(it.key)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${it.name}${it.amount ? `, ${it.amount}` : ''}`}
                    style={[styles.row, k > 0 && styles.divider]}
                  >
                    <View style={[styles.box, on && styles.boxOn]}>
                      {on && (
                        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M5 12.5l4.5 4.5L19 7.5" />
                        </Svg>
                      )}
                    </View>
                    <Text style={[styles.name, on && styles.struck]}>{it.name}</Text>
                    {it.amount ? <Text style={[styles.amount, on && styles.struck]}>{it.amount}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}

      <View style={styles.actions}>
        <Button label={t.share} variant="dark" onPress={() => Share.share({ message: asText() })} style={styles.flex} />
        <Button label={copied ? t.copied : t.copy} variant="outline" onPress={copy} style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  muted: { color: colors.textMuted },
  group: { marginTop: spacing.md },
  category: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.textMuted, marginBottom: spacing.sm },
  card: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH + 4, paddingVertical: 8 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  name: { flex: 1, fontSize: 15 },
  amount: { fontSize: 15, fontWeight: '600' },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
});
