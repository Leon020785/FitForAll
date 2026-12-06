import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

const SOURCE = require('../../assets/images/ai-coach.png');

/**
 * AI-træneren (samme figur som app-ikonet). Bruges alle steder, hvor AI'en hjælper,
 * så brugeren altid kan se, hvornår det er AI – og hvornår det er appen selv.
 */
export function AiAvatar({ size = 40 }: { size?: number }) {
  return (
    <Image
      source={SOURCE}
      style={StyleSheet.flatten([styles.img, { width: size, height: size, borderRadius: size / 2 }])}
      contentFit="cover"
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  img: { backgroundColor: '#7C4BD3' },
});
