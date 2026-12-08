import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { formatNumber, getNumberLocale } from '@/lib/format';
import { loadRoute, type RouteSummary } from '@/lib/gps/store';
import { formatDuration, formatPace, paceSecPerKm, speedKmh, type Track } from '@/lib/gps/track';
import { DEFAULT_SHARE_FIELDS, routePath, SHARE_FIELDS, type ShareField } from '@/lib/share/route-shape';

const CARD_W = 300;
const ROUTE_H = 170;
const ICON = require('../../assets/images/icon.png');

/**
 * "Vis før deling": brugeren ser billedet, vælger selv hvad der er med, og deler med ét tryk.
 * Intet deles automatisk, og billedet indeholder hverken kort, koordinater eller sundhedsdata.
 */
export default function ShareCardScreen() {
  const t = tr.shareCard;
  const g = tr.gps;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [data, setData] = useState<{ track: Track; summary: RouteSummary } | null | undefined>(undefined);
  const [fields, setFields] = useState(DEFAULT_SHARE_FIELDS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!id) return setData(null);
    loadRoute(id)
      .then(setData)
      .catch(() => setData(null));
  }, [id]);

  if (data === undefined) return <ActivityIndicator style={styles.center} />;
  if (data === null) {
    return (
      <Screen title={t.title} back backFallback="/training" withTabBar={false}>
        <Text style={styles.muted}>{g.noRoute}</Text>
      </Screen>
    );
  }

  const { track, summary: s } = data;
  const ride = s.kind === 'ride';
  const km = new Intl.NumberFormat(getNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(s.distanceM / 1000);
  const stats: { key: ShareField; value: string; label: string }[] = [
    { key: 'distance', value: `${km} ${g.km}`, label: g.distance },
    { key: 'time', value: formatDuration(s.movingSec), label: g.moving },
    ride
      ? { key: 'pace', value: `${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(speedKmh(s.distanceM, s.movingSec))} ${g.kmh}`, label: g.speed }
      : { key: 'pace', value: `${formatPace(paceSecPerKm(s.distanceM, s.movingSec))} ${g.perKm}`, label: g.pace },
    { key: 'kcal', value: s.kcal !== null ? `${formatNumber(s.kcal)}` : '–', label: 'kcal' },
  ];
  const shown = stats.filter((x) => fields[x.key]);
  const path = fields.route ? routePath(track, CARD_W - 2 * spacing.md, ROUTE_H) : '';

  const share = async () => {
    setBusy(true);
    setError(false);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
      const uri = await captureRef(cardRef, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: t.dialogTitle });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen subtitle={t.eyebrow} title={t.title} back backFallback="/training" withTabBar={false}>
      <Text style={styles.muted}>{t.intro}</Text>

      <View style={styles.cardWrap}>
        <View ref={cardRef} collapsable={false} style={styles.card} accessibilityLabel={t.previewA11y}>
          <View style={styles.brand}>
            <Image source={ICON} style={styles.logo} />
            <Text style={styles.brandText}>FitForAll</Text>
          </View>
          <Text style={styles.kind}>{g.workoutName[s.kind]}</Text>
          {fields.date && <Text style={styles.date}>{`${s.date} · ${s.time}`}</Text>}
          {path !== '' && (
            <Svg width={CARD_W - 2 * spacing.md} height={ROUTE_H}>
              <Path d={path} stroke={colors.accent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          )}
          <View style={styles.stats}>
            {shown.map((x) => (
              <View key={x.key} style={styles.stat}>
                <Text style={styles.statValue}>{x.value}</Text>
                <Text style={styles.statLabel}>{x.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Text style={styles.section}>{t.chooseTitle}</Text>
      <View style={styles.list}>
        {SHARE_FIELDS.map((f, i) => (
          <View key={f} style={[styles.row, i > 0 && styles.divider]}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{t.fields[f]}</Text>
              {f === 'route' && <Text style={styles.hint}>{t.routeHint}</Text>}
            </View>
            <ToggleSwitch value={fields[f]} label={t.fields[f]} onChange={(v) => setFields((prev) => ({ ...prev, [f]: v }))} />
          </View>
        ))}
      </View>

      <Button label={t.share} icon="photo" variant="dark" onPress={share} loading={busy} />
      {error && <Text style={styles.error}>{t.error}</Text>}
      <Text style={styles.hint}>{t.privacy}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1 },
  muted: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
  cardWrap: { alignItems: 'center' },
  card: { width: CARD_W, backgroundColor: colors.ink, borderRadius: radius.lg, padding: spacing.md, gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 28, height: 28, borderRadius: 8 },
  brandText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  kind: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', marginTop: 6 },
  date: { color: '#B9BEC4', fontSize: 13 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  stat: { width: '50%', gap: 2 },
  statValue: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  statLabel: { color: '#B9BEC4', fontSize: 12 },
  section: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginTop: spacing.sm },
  list: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#DADFD6' },
  flex: { flex: 1 },
  rowTitle: { fontSize: 15 },
  hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  error: { fontSize: 15, color: colors.error },
});
