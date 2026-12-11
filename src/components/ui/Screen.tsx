import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MIN_TOUCH, radius, spacing, TAB_BAR_SPACE } from '@/constants/theme';

import { tr } from '@/i18n';

import { Text } from './Text';

interface Props {
  title?: string;
  subtitle?: string;
  /** Viser en tilbage-knap (til skærme uden for bundmenuen). */
  back?: boolean;
  /** Hvor tilbage-knappen skal hen, hvis der ikke er en forrige skærm. Standard: forsiden. */
  backFallback?: Href;
  /**
   * Fast mål for tilbage-knappen. Bruges inde i bundmenuen, hvor "tilbage"
   * ellers ville hoppe til forsiden i stedet for den fane, man kom fra.
   */
  backTo?: Href;
  /** Køres lige før tilbage-knappen navigerer, fx for at sætte en GPS-tur på pause. */
  onBack?: () => void;
  /** Ekstra element til højre i toppen, fx et "via ChatGPT"-mærke. */
  right?: ReactNode;
  /** Vises til venstre for titlen, fx appens levende logo. */
  leading?: ReactNode;
  /** false = indholdet styrer selv scroll (fx chat-lister). */
  scroll?: boolean;
  /** Plads i bunden til bundmenuen. */
  withTabBar?: boolean;
  /** Svæver nederst over indholdet og ses altid, også når man ruller (fx pausetimeren). */
  floating?: ReactNode;
  children: ReactNode;
}

/**
 * Fælles ramme for alle skærme: blød baggrund, plads til iPhone-notch øverst
 * og til bundmenuen nederst. Løser "indhold under titellinjen" ét sted.
 */
export function Screen({
  title,
  subtitle,
  back,
  backFallback = '/',
  onBack,
  backTo,
  right,
  leading,
  scroll = true,
  withTabBar = true,
  floating,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const bottom = (withTabBar ? TAB_BAR_SPACE : insets.bottom + spacing.lg) + (floating ? FLOATING_SPACE : 0);

  const header =
    title || back ? (
      <View style={styles.header}>
        {back && (
          <Pressable
            onPress={() => {
              onBack?.();
              if (backTo) router.navigate(backTo);
              else if (router.canGoBack()) router.back();
              else router.replace(backFallback);
            }}
            accessibilityRole="button"
            accessibilityLabel={tr.common.back}
            style={styles.back}
          >
            <Text style={styles.backText}>←</Text>
          </Pressable>
        )}
        {leading}
        <View style={styles.titles}>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          {title && (
            <Text style={back ? styles.titleSub : styles.title} accessibilityRole="header">
              {title}
            </Text>
          )}
        </View>
        {right}
      </View>
    ) : null;

  return (
    <LinearGradient
      colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
      locations={[0, 0.48, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.fill}
    >
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: bottom }]}
          keyboardShouldPersistTaps="handled"
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, { paddingTop: insets.top + spacing.md, paddingBottom: bottom }]}>
          <View style={styles.fixedHeader}>{header}</View>
          {children}
        </View>
      )}
      {floating && (
        <View pointerEvents="box-none" style={[styles.floating, { bottom: (withTabBar ? TAB_BAR_SPACE : insets.bottom) + spacing.sm }]}>
          {floating}
        </View>
      )}
    </LinearGradient>
  );
}

/** Ekstra plads i bunden, så det svævende element ikke dækker det sidste indhold. */
const FLOATING_SPACE = 96;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  floating: { position: 'absolute', left: 16, right: 16 },
  content: { paddingHorizontal: 22, gap: spacing.md },
  fixedHeader: { paddingHorizontal: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  back: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 20, fontWeight: '600' },
  titles: { flex: 1 },
  subtitle: { fontSize: 14, color: colors.textMuted },
  title: { fontSize: 26, fontWeight: '700', lineHeight: 32 },
  // Undersider (med tilbage-knap): lidt mindre, så lange titler som "Del sundhedsdokument" står på én linje.
  titleSub: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
});
