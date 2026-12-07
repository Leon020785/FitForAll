import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { LinkText } from '@/components/LinkText';
import { ProgressCard } from '@/components/ProgressCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { formatDuration, formatPace, paceSecPerKm } from '@/lib/gps/track';
import { formatNumber, getNumberLocale } from '@/lib/format';
import { RECORD_KEYS, type RecordKey } from '@/lib/gps/records';
import { deleteClientPhotos } from '@/lib/progress-photos';
import { loadClients, removeClient, type Client } from '@/lib/share/clients';
import { pickModel, sendChat } from '@/lib/ai/chat';
import { buildProgressReviewPrompt } from '@/lib/ai/client-plan';
import { getAiConnection } from '@/lib/ai/key-store';
import { useShareSettings } from '@/hooks/useShareSettings';
import { compareReports } from '@/lib/share/progress';
import type { ClientReport } from '@/lib/share/report';
import { Icon } from '@/components/ui/Icon';

const km = (m: number) => new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(m / 1000);

/** Én klient: rapportens dele i sektioner – træning, alle sportsgrene, ture, rekorder, krop, mad og ugemål. */
export default function ClientScreen() {
  const t = tr.share;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [client, setClient] = useState<Client | null | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const [settings] = useShareSettings();
  const [review, setReview] = useState<{ key: string; text: string } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    loadClients().then((list) => setClient(list.find((c) => c.clientId === id) ?? null));
  }, [id]);

  if (client === undefined) return null;
  if (client === null) {
    return (
      <Screen title={t.clientsTitle} back backFallback={{ pathname: '/coach', params: { view: 'clients' } }} withTabBar={false}>
        <Text style={styles.text}>{t.errors.invalid}</Text>
      </Screen>
    );
  }

  const r: ClientReport = client.reports[Math.min(index, client.reports.length - 1)];
  // Udvikling: den valgte rapport sammenlignet med den forrige (ældre) rapport.
  const prev: ClientReport | undefined = client.reports[Math.min(index, client.reports.length - 1) + 1];
  const progressRows = prev ? compareReports(prev, r) : null;
  const reviewKey = `${client.clientId}:${r.createdDate}:${prev?.createdDate ?? ''}`;

  /** AI'en vurderer udviklingen mellem de to rapporter. */
  const runReview = async () => {
    if (!prev || !progressRows) return;
    setReviewError(null);
    const connection = await getAiConnection();
    if (!connection) return setReviewError(tr.progress.aiNoConnection);
    setReviewing(true);
    try {
      const model = await pickModel(connection.provider, connection.apiKey);
      const text = await sendChat(
        connection.provider,
        connection.apiKey,
        model,
        buildProgressReviewPrompt(prev, r, progressRows, settings?.myName ?? ''),
        [{ role: 'user', content: tr.progress.aiReview }],
        { maxTokens: 1200 },
      );
      setReview({ key: reviewKey, text: text.trim() });
    } catch {
      setReviewError(tr.progress.aiError);
    } finally {
      setReviewing(false);
    }
  };

  const remove = () =>
    Alert.alert(t.removeClient, t.removeClientConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.remove,
        style: 'destructive',
        onPress: async () => {
          await removeClient(client.clientId);
          await deleteClientPhotos(client.clientId);
          router.back();
        },
      },
    ]);

  return (
    <Screen subtitle={t.reportFrom(r.name, r.days, r.createdDate)} title={client.name} back backFallback={{ pathname: '/coach', params: { view: 'clients' } }} withTabBar={false}>
      <Link href={{ pathname: '/share-plan', params: { client: client.clientId } }} asChild>
        <Button label={t.shareWith(client.name)} />
      </Link>
      <Link href={{ pathname: '/coach', params: { mode: 'trainerplan', client: client.clientId } }} asChild>
        <Button label={t.makePlanAi(client.name)} variant="outline" />
      </Link>

      {client.reports.length > 1 && (
        <View style={styles.history}>
          <Text style={styles.small}>{t.previous}</Text>
          <View style={styles.chips}>
            {client.reports.map((rep, i) => (
              <Pressable
                key={rep.createdDate + rep.days}
                onPress={() => setIndex(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: i === index }}
                style={[styles.chip, i === index && styles.chipOn]}
              >
                <Text style={[styles.chipText, i === index && styles.chipTextOn]}>{rep.createdDate}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <ProgressCard rows={progressRows} previousDate={prev?.createdDate ?? null} />
      {progressRows && (
        <View style={styles.review}>
          {review?.key === reviewKey ? (
            <LinkText text={review.text} style={styles.text} />
          ) : reviewing ? (
            <View style={styles.reviewing}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.small}>{tr.progress.aiReviewing}</Text>
            </View>
          ) : (
            <Button label={tr.progress.aiReview} onPress={runReview} />
          )}
          {reviewError && <Text style={styles.reviewError}>{reviewError}</Text>}
          {review?.key === reviewKey && (
            <Link href={{ pathname: '/coach', params: { mode: 'trainerplan', client: client.clientId } }} asChild>
              <Button label={tr.progress.aiAsk} variant="outline" />
            </Link>
          )}
        </View>
      )}

      <Section title={t.sections.overview} shown={!!r.activity}>
        {r.activity && (
          <>
            <Text style={styles.big}>{t.clientLine(r.activity.sessions, r.activity.minutes, Math.round(r.activity.kcal))}</Text>
            <Text style={styles.text}>
              {r.activity.activeDays}/{r.days} {t.days}
            </Text>
            {r.sports && r.sports.length > 0 && <Text style={styles.small}>{r.sports.map((s) => tr.sports.names[s]).join(' · ')}</Text>}
            <Text style={styles.sub}>{t.sections.bySport}</Text>
            {Object.entries(r.activity.byType).map(([type, minutes]) => (
              <Bar key={type} label={t.typeNames[type as keyof typeof t.typeNames] ?? type} value={minutes} max={r.activity!.minutes} unit="min" />
            ))}
          </>
        )}
      </Section>

      <Section title={t.sections.goal} shown={!!r.goal}>
        {r.goal && (
          <Bar
            label={`${tr.goal.kinds[r.goal.kind as keyof typeof tr.goal.kinds] ?? r.goal.kind}`}
            value={r.goal.done}
            max={r.goal.target}
            unit={r.goal.kind === 'all' ? 'min' : 'km'}
            showOf
          />
        )}
      </Section>

      <Section title={t.sections.training} shown={!!r.training}>
        {r.training?.planName && <Text style={styles.small}>{r.training.planName}</Text>}
        {r.training?.workouts.length === 0 && <Text style={styles.small}>{t.none}</Text>}
        {r.training?.workouts.map((w, i) => (
          <View key={w.date + w.name + i} style={styles.row}>
            <Text style={styles.rowTitle}>
              {w.date.slice(5)} · {w.name}
            </Text>
            <Text style={styles.small}>
              {w.minutes} min{w.kcal ? ` · ${formatNumber(w.kcal)} kcal` : ''}
            </Text>
            {w.exercises?.map((e) => (
              <Text key={e.name} style={styles.small}>
                • {e.name}: {e.sets.map(([reps, kg]) => `${reps}×${formatNumber(kg)}`).join(', ')}
              </Text>
            ))}
          </View>
        ))}
      </Section>

      <Section title={t.sections.trips} shown={!!r.trips}>
        {r.trips?.list.length === 0 && <Text style={styles.small}>{t.none}</Text>}
        {r.trips?.list.map((trip, i) => (
          <View key={trip.date + i} style={styles.row}>
            <Text style={styles.rowTitle}>
              {trip.date.slice(5)} · {tr.gps.kinds[trip.kind]} · {km(trip.distanceM)} km
            </Text>
            <Text style={styles.small}>
              {formatDuration(trip.movingSec)}
              {trip.kind !== 'ride' ? ` · ${formatPace(paceSecPerKm(trip.distanceM, trip.movingSec))} /km` : ''}
              {trip.climbM > 0 ? ` · ↑ ${trip.climbM} m` : ''}
            </Text>
          </View>
        ))}
        {r.trips && r.trips.records.length > 0 && (
          <>
            <Text style={styles.sub}>{t.sections.records}</Text>
            {r.trips.records.map((rec) => (
              <Text key={rec.key} style={styles.text}>
                {RECORD_KEYS.includes(rec.key as RecordKey) ? tr.records.names[rec.key as RecordKey] : rec.key}:{' '}
                {rec.unit === 'seconds' ? formatDuration(rec.value) : rec.key === 'mostClimb' ? `${rec.value} m` : `${km(rec.value)} km`}
              </Text>
            ))}
          </>
        )}
      </Section>

      <Section title={t.sections.body} shown={!!r.body}>
        {r.body && (
          <Text style={styles.text}>
            {t.weight}: {formatNumber(r.body.weightKg)} kg · {t.age}: {r.body.ageYears} · {t.height}: {r.body.heightCm} cm
          </Text>
        )}
      </Section>

      <Section title={t.sections.food} shown={!!r.food}>
        {r.food?.perDay.length === 0 && <Text style={styles.small}>{t.none}</Text>}
        {r.food?.perDay.map((d) => (
          <Text key={d.date} style={styles.text}>
            {d.date.slice(5)}: {formatNumber(d.kcal)} kcal · protein {d.proteinG} g
          </Text>
        ))}
      </Section>

      <Text style={styles.small}>
        {tr.photos.title}: {tr.photos.trainerHint}
      </Text>

      <Button
        label={tr.gallery.clientTitle}
        variant="outline"
        onPress={() => router.push({ pathname: '/photos', params: { owner: client.clientId } })}
      />

      <Pressable onPress={remove} accessibilityRole="button" style={styles.remove}>
        <Text style={styles.removeText}>{t.removeClient}</Text>
      </Pressable>
    </Screen>
  );
}

function Section({ title, shown, children }: { title: string; shown: boolean; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {shown ? children : <Text style={styles.small}>{tr.share.notShared}</Text>}
    </View>
  );
}

function Bar({ label, value, max, unit, showOf = false }: { label: string; value: number; max: number; unit: string; showOf?: boolean }) {
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <View style={styles.barRow} accessible accessibilityLabel={`${label}: ${value} ${unit}`}>
      <View style={styles.barHead}>
        <Text style={styles.text}>{label}</Text>
        <Text style={styles.rowTitle}>
          {formatNumber(Math.round(value * 10) / 10)}
          {showOf ? ` / ${formatNumber(max)}` : ''} {unit}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  review: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  reviewing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  reviewError: { fontSize: 14, fontWeight: '600', color: colors.error },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  big: { fontSize: 18, fontWeight: '700', color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  sub: { fontSize: 13, fontWeight: '700', color: colors.accentDark, marginTop: spacing.sm },
  section: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  row: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  barRow: { gap: 4 },
  barHead: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.accent },
  history: { gap: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  remove: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 14, fontWeight: '600', color: colors.error },
});
