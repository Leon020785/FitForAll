import { useEffect, useRef } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { colors, radius } from '@/constants/theme';
import type { Track } from '@/lib/gps/track';

interface Props {
  track: Track;
  /** Live-optagelse: kortet følger din seneste position. Ellers zoomes der, så hele ruten ses. */
  follow?: boolean;
  style?: ViewStyle;
  accessibilityLabel: string;
}

const toCoords = (seg: Track[number]) => seg.map((p) => ({ latitude: p.lat, longitude: p.lon }));

/** Kort med ruten tegnet. Apple Maps på iPhone, Google Maps på Android. */
export function RouteMap({ track, follow = false, style, accessibilityLabel }: Props) {
  const ref = useRef<MapView>(null);
  const last = track[track.length - 1]?.[track[track.length - 1].length - 1];
  const all = track.flat();

  // Live: følg den seneste position.
  useEffect(() => {
    if (follow && last) ref.current?.animateCamera({ center: { latitude: last.lat, longitude: last.lon } }, { duration: 400 });
  }, [follow, last]);

  const fit = () => {
    if (follow || all.length < 2) return;
    ref.current?.fitToCoordinates(
      all.map((p) => ({ latitude: p.lat, longitude: p.lon })),
      { edgePadding: { top: 40, right: 40, bottom: 40, left: 40 }, animated: false },
    );
  };

  const first = all[0];
  return (
    <View style={[styles.wrap, style]} accessible accessibilityLabel={accessibilityLabel}>
      <MapView
        ref={ref}
        style={StyleSheet.absoluteFill}
        showsUserLocation={follow}
        onMapReady={fit}
        initialRegion={
          first
            ? { latitude: first.lat, longitude: first.lon, latitudeDelta: 0.01, longitudeDelta: 0.01 }
            : undefined
        }
      >
        {track.map((seg, i) =>
          seg.length > 1 ? (
            <Polyline key={i} coordinates={toCoords(seg)} strokeColor={colors.accent} strokeWidth={5} />
          ) : null,
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 240, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.lavender },
});
