import { Linking, StyleSheet, type StyleProp, type TextStyle } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors } from '@/constants/theme';
import { splitBold, splitLinks } from '@/lib/links';

/** Tekst, hvor links (fx fra coachen) er understregede og kan trykkes på, og **fed** vises fedt. */
export function LinkText({ text, style, linkStyle }: { text: string; style?: StyleProp<TextStyle>; linkStyle?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {splitLinks(text).map((part, i) =>
        part.kind === 'text' ? (
          splitBold(part.text).map((b, j) =>
            b.bold ? (
              <Text key={`${i}-${j}`} style={styles.bold}>
                {b.text}
              </Text>
            ) : (
              b.text
            ),
          )
        ) : (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() => Linking.openURL(part.url).catch(() => undefined)}
            style={[styles.link, linkStyle]}
            suppressHighlighting={false}
          >
            {part.text}
          </Text>
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  link: { textDecorationLine: 'underline', fontWeight: '600', color: colors.accentDark },
});
