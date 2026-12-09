import { useEffect, useRef } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { colors, radius } from '@/constants/theme';
import type { Track } from '@/lib/gps/track';

interface Props {
  track: Track;
  /** Live-optagelse: kortet følger din seneste position. Ellers zoomes der, så hele ruten ses. */
  follow?: boolean;
  style?: ViewStyle;
  accessibilityLabel: string;
  /** En tidligere tur, der følges: tegnes som en stiplet linje under. */
  ghost?: Track;
}

const toCoords = (seg: Track[number]) => seg.map((p) => ({ latitude: p.lat, longitude: p.lon }));

/** Kort med ruten tegnet. Apple Maps på iPhone, Google Maps på Android. */
export function RouteMap({ track, follow = false, style, accessibilityLabel, ghost }: Props) {
  const ref = useRef<MapView>(null);
  const last = track[track.length - 1]?.[track[track.length - 1].length - 1];
  const all = track.flat();

  // Live: følg den seneste position.
  useEffect(() => {
    if (follow && last) ref.current?.animateCamera({ center: { latitude: last.lat, longitude: last.lon } }, { duration: 400 });
  }, [follow, last]);

  const ghostAll = ghost?.flat() ?? [];
  const fit = () => {
    // Følger man en tur, og er man ikke gået i gang endnu, vises hele den gamle rute.
    const points = follow ? (all.length === 0 ? ghostAll : []) : [...all, ...ghostAll];
    if (points.length < 2) return;
    ref.current?.fitToCoordinates(
      points.map((p) => ({ latitude: p.lat, longitude: p.lon })),
      { edgePadding: { top: 40, right: 40, bottom: 40, left: 40 }, animated: false },
    );
  };

  const first = all[0] ?? ghostAll[0];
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
        {ghost?.map((seg, i) =>
          seg.length > 1 ? (
            <Polyline key={`g${i}`} coordinates={toCoords(seg)} strokeColor="#9AA0A6" strokeWidth={4} lineDashPattern={[8, 6]} />
          ) : null,
        )}
        {/* Hvid kant under ruten, så den kan ses på alle slags kort (veje, parker, vand). */}
        {track.map((seg, i) =>
          seg.length > 1 ? (
            <Polyline key={`o${i}`} coordinates={toCoords(seg)} strokeColor="#FFFFFF" strokeWidth={10} lineCap="round" lineJoin="round" />
          ) : null,
        )}
        {track.map((seg, i) =>
          seg.length > 1 ? (
            <Polyline key={i} coordinates={toCoords(seg)} strokeColor={colors.accent} strokeWidth={6} lineCap="round" lineJoin="round" />
          ) : null,
        )}
        {first && all.length > 0 && (
          <Marker coordinate={{ latitude: all[0].lat, longitude: all[0].lon }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={[styles.dot, styles.start]} />
          </Marker>
        )}
        {!follow && last && all.length > 1 && (
          <Marker coordinate={{ latitude: last.lat, longitude: last.lon }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={[styles.dot, styles.end]} />
          </Marker>
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#FFFFFF' },
  /** Start: grøn. Mål: mørk. */
  start: { backgroundColor: '#1E9E6A' },
  end: { backgroundColor: '#15191C' },
  wrap: { height: 240, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.lavender },
});
