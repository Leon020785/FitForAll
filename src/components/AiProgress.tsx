import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LiveLogo } from '@/components/LiveLogo';

import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/constants/theme';
import { tr } from '@/i18n';

export type AiTask = 'chat' | 'plan' | 'training' | 'recipe' | 'photo' | 'guide' | 'review';

/** Hvilken tekst der vises efter et antal sekunder. Ren funktion, så den kan testes. */
export function aiStage(seconds: number): 'send' | 'read' | 'think' | 'write' | 'slow' {
  if (seconds < 2) return 'send';
  if (seconds < 5) return 'read';
  if (seconds < 9) return 'think';
  if (seconds < 25) return 'write';
  return 'slow';
}

/**
 * Vises, mens brugerens egen AI arbejder: appens levende logo, en tekst der skifter
 * (sender → læser → tænker → skriver) og sekunder, så man kan se, at appen ikke er gået i stå.
 * `label` (fx "Skriver planen: morgenmad …") vinder over de faste tekster.
 */
export function AiProgress({ task, label, bubble = false }: { task: AiTask; label?: string; bubble?: boolean }) {
  const t = tr.aiProgress;
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const stage = aiStage(seconds);
  const text =
    label ||
    (stage === 'read' ? t.read[task] : stage === 'write' ? t.write[task] : stage === 'think' ? t.think : stage === 'slow' ? t.slow : t.send);

  return (
    <View style={[styles.wrap, bubble && styles.bubble]} accessible accessibilityLabel={text} accessibilityLiveRegion="polite">
      <LiveLogo size={36} />
      <View style={styles.flex}>
        <Text style={styles.text}>{text}</Text>
        {seconds >= 5 && <Text style={styles.seconds}>{t.seconds(seconds)}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 6 },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    backgroundColor: colors.card,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  flex: { flexShrink: 1, gap: 2 },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  seconds: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
