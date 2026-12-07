import type { ErrorBoundaryProps } from 'expo-router';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AiAvatar } from '@/components/AiAvatar';
import { colors } from '@/constants/theme';
import { tr } from '@/i18n';
import { deviceInfo } from '@/lib/device-info';
import { crashBody, mailtoUrl } from '@/lib/feedback';

/**
 * Venlig fejlskærm i stedet for et nedbrud. Bruger kun simple byggeklodser
 * (ingen providers), så den virker, selv om resten af appen er gået i stå.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = tr.errorScreen;
  const [showDetails, setShowDetails] = useState(false);
  // Går appen ned ved start, ville startskærmen ellers dække fejlskærmen.
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const goHome = () => {
    try {
      router.replace('/');
    } catch {
      // Navigation virker ikke – så prøver vi bare igen.
    }
    void retry();
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <AiAvatar size={72} />
        <Text style={styles.title} accessibilityRole="header">
          {t.title}
        </Text>
        <Text style={styles.text}>{t.text}</Text>

        <Pressable onPress={() => void retry()} accessibilityRole="button" style={[styles.button, styles.primary]}>
          <Text style={[styles.buttonText, styles.primaryText]}>{t.retry}</Text>
        </Pressable>
        <Pressable onPress={goHome} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{t.home}</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            const body = crashBody(error?.message ?? String(error), error?.stack, deviceInfo(), tr.feedback.crashIntro);
            Linking.openURL(mailtoUrl(tr.feedback.subjects.bug, body)).catch(() => undefined);
          }}
          accessibilityRole="button"
          style={styles.button}
        >
          <Text style={styles.buttonText}>{tr.feedback.crashButton}</Text>
        </Pressable>

        <Pressable onPress={() => setShowDetails((v) => !v)} accessibilityRole="button" style={styles.detailsToggle}>
          <Text style={styles.detailsToggleText}>{t.details}</Text>
        </Pressable>
        {showDetails && <Text style={styles.details} selectable>{error?.message ?? String(error)}</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: 8 },
  text: { fontSize: 16, color: colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: 8 },
  button: {
    alignSelf: 'stretch',
    minHeight: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primary: { backgroundColor: '#7C4BD3', borderColor: '#7C4BD3' },
  buttonText: { fontSize: 16, fontWeight: '600', color: colors.text },
  primaryText: { color: '#FFFFFF' },
  detailsToggle: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  detailsToggleText: { fontSize: 13, color: colors.textMuted, textDecorationLine: 'underline' },
  details: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
