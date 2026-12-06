import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import { pickFoodPhoto } from '@/lib/food-photo';
import { deletePhoto, loadPhotos, photoUri, savePhoto, type ProgressPhoto } from '@/lib/progress-photos';
import { loadClients } from '@/lib/share/clients';
import { smsUrl, whatsappUrl } from '@/lib/share/contact';
import { recordSent } from '@/lib/share/history';
import { shareJpeg } from '@/lib/share/photo-share';
import { File } from 'expo-file-system';
import { useMarkFeature } from '@/hooks/useDiscover';

const daysApart = (a: string, b: string) => Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000);

/**
 * Fremskridtsbilleder. owner=mine: mine egne. owner=<klient-id>: billeder fra en klient (træner).
 * focus=<id> åbner et bestemt billede (fx fra historikken).
 */
export default function PhotosScreen() {
  const t = tr.gallery;
  const { owner = 'mine', focus } = useLocalSearchParams<{ owner?: string; focus?: string }>();
  const mine = owner === 'mine';
  useMarkFeature(mine ? 'photos' : null);
  const [settings] = useShareSettings();
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [clientName, setClientName] = useState('');
  const [open, setOpen] = useState<string | null>(focus ?? null);
  const [comparing, setComparing] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const reload = useCallback(() => {
    loadPhotos(owner).then(setPhotos);
    if (!mine) loadClients().then((list) => setClientName(list.find((c) => c.clientId === owner)?.name ?? ''));
  }, [owner, mine]);
  useFocusEffect(reload);

  const add = async (source: 'camera' | 'library') => {
    setMsg(null);
    const photo = await pickFoodPhoto(source);
    if (photo === 'denied') return setMsg(tr.photos.denied);
    if (!photo) return;
    const saved = await savePhoto(owner, photo.base64, todayKey());
    reload();
    setOpen(saved.id);
  };

  const remove = (id: string) =>
    Alert.alert(t.delete, t.deleteConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.remove,
        style: 'destructive',
        onPress: async () => {
          await deletePhoto(owner, id);
          setOpen(null);
          reload();
        },
      },
    ]);

  const shareToTrainer = async (p: ProgressPhoto) => {
    const base64 = await new File(photoUri(p)).base64();
    const result = await shareJpeg(base64, tr.photos.dialogTitle);
    if (result === 'shared') {
      setMsg(tr.photos.sent);
      await recordSent({ kind: 'photo', photoId: p.id });
    }
  };

  const tapPhoto = (id: string) => {
    if (!comparing) return setOpen(id);
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-2)));
  };

  const openPhoto = photos.find((p) => p.id === open) ?? null;
  // Før/efter: ældste til venstre.
  const pair = picked
    .map((id) => photos.find((p) => p.id === id))
    .filter((p): p is ProgressPhoto => !!p)
    .sort((a, b) => a.date.localeCompare(b.date));
  const phone = settings?.trainerPhone ?? '';

  return (
    <Screen
      title={mine ? t.mineTitle : t.clientTitle}
      subtitle={mine ? undefined : clientName}
      back
      backFallback={mine ? { pathname: '/coach', params: { view: 'trainer' } } : { pathname: '/coach', params: { view: 'clients' } }}
      withTabBar={false}
    >
      {mine ? (
        <Button label={t.takeNew} onPress={() => add('camera')} />
      ) : (
        <>
          <Button label={t.addFromClient} onPress={() => add('library')} />
          <Text style={styles.small}>{t.addHint}</Text>
        </>
      )}
      {msg && <Text style={styles.msg}>{msg}</Text>}

      {/* Ét billede åbnet */}
      {openPhoto && !comparing && (
        <View style={styles.viewer}>
          <Image source={{ uri: photoUri(openPhoto) }} style={styles.big} contentFit="contain" accessibilityLabel={openPhoto.date} />
          <Text style={styles.date}>{openPhoto.date}</Text>
          {mine && <Button label={t.share} onPress={() => shareToTrainer(openPhoto)} />}
          {mine && phone !== '' && (
            <View style={styles.row}>
              <Button label={t.openChat} variant="outline" style={styles.flex} onPress={() => Linking.openURL(whatsappUrl(phone))} />
              <Button label="SMS" variant="outline" onPress={() => Linking.openURL(smsUrl(phone))} />
            </View>
          )}
          <View style={styles.row}>
            <Button label={t.close} variant="light" style={styles.flex} onPress={() => setOpen(null)} />
            <Button label={t.delete} variant="danger" style={styles.flex} onPress={() => remove(openPhoto.id)} />
          </View>
        </View>
      )}

      {/* Før/efter */}
      {photos.length >= 2 && (
        <Button
          label={comparing ? t.compareDone : t.compare}
          variant="outline"
          onPress={() => {
            setComparing((c) => !c);
            setPicked([]);
            setOpen(null);
          }}
        />
      )}
      {comparing && pair.length < 2 && <Text style={styles.small}>{t.compareHint}</Text>}
      {comparing && pair.length === 2 && (
        <View style={styles.compare}>
          {pair.map((p, i) => (
            <View key={p.id} style={styles.half}>
              <Image source={{ uri: photoUri(p) }} style={styles.halfImg} contentFit="cover" accessibilityLabel={p.date} />
              <Text style={styles.date}>
                {i === 0 ? t.before : t.after} · {p.date}
              </Text>
            </View>
          ))}
          <Text style={styles.small}>{t.daysBetween(daysApart(pair[0].date, pair[1].date))}</Text>
        </View>
      )}

      {/* Alle billeder */}
      {photos.length === 0 ? (
        <Text style={styles.text}>{t.empty}</Text>
      ) : (
        <>
          <Text style={styles.small}>{t.count(photos.length)}</Text>
          <View style={styles.grid}>
            {photos.map((p) => {
              const selected = picked.includes(p.id) || p.id === open;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => tapPhoto(p.id)}
                  accessibilityRole="button"
                  accessibilityLabel={p.date}
                  accessibilityState={{ selected }}
                  style={StyleSheet.flatten([styles.thumbWrap, selected && styles.thumbOn])}
                >
                  <Image source={{ uri: photoUri(p) }} style={styles.thumb} contentFit="cover" />
                  <Text style={styles.thumbDate}>{p.date.slice(5)}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <Text style={styles.small}>{t.privacy}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  text: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  msg: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  viewer: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm },
  big: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.sm, backgroundColor: colors.lavender },
  date: { fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm },
  compare: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.sm },
  half: { flexBasis: '48%', flexGrow: 1, gap: 4 },
  halfImg: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.sm, backgroundColor: colors.lavender },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumbWrap: { width: '31%', borderRadius: radius.sm, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.accent },
  thumb: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.lavender },
  thumbDate: { fontSize: 11, color: colors.textMuted, textAlign: 'center', paddingVertical: 2 },
});
