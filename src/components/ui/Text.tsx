import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { colors, fonts } from '@/constants/theme';

/** Vælger den rigtige Poppins-fil ud fra fontWeight (egne skrifttyper har én fil pr. vægt). */
function familyFor(weight: unknown): string {
  const w = Number(weight === 'bold' ? 700 : weight ?? 400) || 400;
  if (w >= 700) return fonts.bold;
  if (w >= 600) return fonts.semibold;
  if (w >= 500) return fonts.medium;
  return fonts.regular;
}

/**
 * Appens tekst-komponent: som React Natives <Text>, men med Poppins og standardfarve.
 * Brug den i stedet for Text fra react-native.
 */
export function Text({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <RNText
      {...rest}
      style={[{ color: colors.text }, style, { fontFamily: familyFor(flat.fontWeight), fontWeight: undefined }]}
    />
  );
}
