import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { loadHistory, removeHistoryItem, type HistoryItem, type HistoryKind } from '@/lib/share/history';

/** Historik over det, der er delt fra appen. Klient: rapporter, billeder m.m. Træner: planer. */
export function SentHistory({ kinds, title }: { kinds: HistoryKind[]; title: string }) {
  const t = tr.sentHistory;
  const [items, setItems] = useState<HistoryItem[]>([]);
  const reload = useCallback(() => {
    loadHistory().then((list) => setItems(list.filter((h) => kinds.includes(h.kind))));
    // kinds er en fast liste fra kalderen.
  }, []);
  useFocusEffect(reload);

  const remove = (id: string) =>
    Alert.alert(t.remove, t.removeConfirm, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: () => removeHistoryItem(id).then(reload) },
    ]);

  const detail = (h: HistoryItem): string => {
    const bits: string[] = [];
    if (h.days) bits.push(t.daysLine(h.days));
    if (h.parts?.length) bits.push(h.parts.map((p) => tr.share.parts[p]).join(', '));
    if (h.channel) bits.push(h.channel === 'sms' ? 'SMS' : 'WhatsApp');
    if (h.planNames?.length) bits.push(h.planNames.join(' + '));
    if (h.to) bits.push(t.toLine(h.to));
    return bits.join(' · ');
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {items.length === 0 && <Text style={styles.small}>{t.empty}</Text>}
      {items.map((h) => (
        <Pressable
          key={h.id}
          onLongPress={() => remove(h.id)}
          accessibilityHint={t.remove}
          style={styles.row}
        >
          <View style={styles.flex}>
            <Text style={styles.kind}>{t.kinds[h.kind]}</Text>
            <Text style={styles.small}>
              {h.date} · {h.time}
              {detail(h) ? ` · ${detail(h)}` : ''}
            </Text>
          </View>
          {h.kind === 'photo' && h.photoId && (
            <Pressable
              onPress={() => router.push({ pathname: '/photos', params: { owner: 'mine', focus: h.photoId } })}
              accessibilityRole="button"
              style={styles.again}
            >
              <Text style={styles.againText}>{tr.gallery.open}</Text>
            </Pressable>
          )}
          {h.kind === 'report' && (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/share-report', params: { days: String(h.days ?? 7), parts: (h.parts ?? []).join(',') } })
              }
              accessibilityRole="button"
              style={styles.again}
            >
              <Text style={styles.againText}>{t.sendAgain}</Text>
            </Pressable>
          )}
        </Pressable>
      ))}
      {items.length > 0 && <Text style={styles.small}>{t.note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border, minHeight: MIN_TOUCH },
  flex: { flex: 1, gap: 2 },
  kind: { fontSize: 15, fontWeight: '600', color: colors.text },
  small: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
  again: { minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.lavender, justifyContent: 'center' },
  againText: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
});
