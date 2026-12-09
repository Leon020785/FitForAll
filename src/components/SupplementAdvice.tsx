import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { addSupplement, useSupplements } from '@/hooks/useSupplements';
import { tr } from '@/i18n';
import { adviceFor, type AdviceId } from '@/lib/supplement-advice';

/**
 * "Gode råd om vitaminer og kosttilskud" på Mine vitaminer – virker uden AI.
 * Hvert råd kan foldes ud; nogle har en knap, der lægger tilskuddet på listen (intet gemmes uden tryk).
 */
export function SupplementAdvice({ minor }: { minor: boolean }) {
  const t = tr.supplementAdvice;
  const { list } = useSupplements();
  const [open, setOpen] = useState<AdviceId | null>(null);
  const onList = (name: string) => list.some((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase());

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Icon name="sparkles" size={18} />
        <Text style={styles.title} accessibilityRole="header">
          {t.title}
        </Text>
      </View>
      <Text style={styles.intro}>{t.intro}</Text>
      {adviceFor(minor).map((a, i) => {
        const item = t.items[a.id] as (typeof t.items)[AdviceId] & { addName?: string; addAmount?: string };
        const expanded = open === a.id;
        return (
          <View key={a.id} style={[styles.item, i > 0 && styles.divider]}>
            <Pressable
              onPress={() => setOpen(expanded ? null : a.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={styles.head}
            >
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.toggle}>{expanded ? t.hide : t.show}</Text>
            </Pressable>
            {expanded && (
              <View style={styles.body}>
                <Text style={styles.text}>{item.text}</Text>
                <Text style={styles.when}>{item.when}</Text>
                <Text style={styles.source}>{`${t.source}: ${item.source}`}</Text>
                {a.add && item.addName ? (
                  onList(item.addName) ? (
                    <Text style={styles.done}>{t.onList(item.addName)}</Text>
                  ) : (
                    <Button
                      label={t.add(item.addName)}
                      variant="outline"
                      onPress={() => addSupplement({ name: item.addName!, amount: item.addAmount ?? '', time: a.add!.time })}
                    />
                  )
                ) : null}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 17, fontWeight: '700' },
  intro: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  item: { paddingTop: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  itemTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  toggle: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  body: { gap: 8, paddingBottom: spacing.sm },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  when: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.text },
  source: { fontSize: 12, color: colors.textMuted },
  done: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
