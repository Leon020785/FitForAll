import { Link, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image as RNImage, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ExerciseImages } from '@/components/training/ExerciseImages';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { pickModel, sendChat } from '@/lib/ai/chat';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { getReplyLanguage } from '@/lib/ai/language';
import { setValue } from '@/lib/db';
import { guideKey } from '@/lib/exercises/guide';
import { resolveExercise, videoSearchUrl } from '@/lib/exercises/library';
import { addExerciseToPlan, buildMachineSystemPrompt, parseMachineReply, type MachineResult } from '@/lib/exercises/machine';
import { pickFoodPhoto, type FoodPhoto } from '@/lib/food-photo';
import { useMarkFeature } from '@/hooks/useDiscover';

type Step =
  | { kind: 'start' }
  | { kind: 'thinking'; photoUri?: string }
  | { kind: 'result'; result: MachineResult }
  | { kind: 'message'; text: string };

const t = tr.machine;

/**
 * Tag et billede af en maskine (eller skriv navnet): coachen fortæller, hvad den hedder
 * og hvordan den bruges, og brugeren kan lægge den ind i sit program.
 */
export default function MachineScreen() {
  useMarkFeature('machine');
  const { plan, setPlan } = useTraining();
  const [connection, setConnection] = useState<AiConnection | null | undefined>(undefined);
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const [typing, setTyping] = useState(false);
  const [typedName, setTypedName] = useState('');

  useEffect(() => {
    getAiConnection().then(setConnection);
  }, []);

  const ask = async (text: string, photo?: FoodPhoto) => {
    if (!connection) return;
    setStep({ kind: 'thinking', photoUri: photo?.uri });
    try {
      const model = await pickModel(connection.provider, connection.apiKey);
      const reply = await sendChat(
        connection.provider,
        connection.apiKey,
        model,
        buildMachineSystemPrompt(plan),
        [{ role: 'user', content: text, ...(photo ? { imageBase64: photo.base64 } : {}) }],
        { json: true },
      );
      const parsed = parseMachineReply(reply, plan);
      setStep(parsed.found ? { kind: 'result', result: parsed.result } : { kind: 'message', text: parsed.reply || t.notFound });
    } catch {
      setStep({ kind: 'message', text: t.failed });
    }
  };

  const choosePhoto = async (source: 'camera' | 'library') => {
    const photo = await pickFoodPhoto(source).catch(() => null);
    if (photo === 'denied') setStep({ kind: 'message', text: t.denied });
    else if (photo) ask(t.title, photo);
  };

  if (connection === undefined) {
    return (
      <Screen back backFallback="/training" withTabBar={false} title={t.title}>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  if (connection === null) {
    return (
      <Screen back backFallback="/training" withTabBar={false} title={t.title}>
        <Text style={styles.body}>{t.needAi}</Text>
        <Link href="/ai" asChild>
          <Button label={t.connectAi} variant="dark" />
        </Link>
      </Screen>
    );
  }

  if (step.kind === 'thinking') {
    return (
      <Screen back backFallback="/training" withTabBar={false} title={t.title}>
        {step.photoUri && <RNImage source={{ uri: step.photoUri }} style={styles.preview} accessibilityIgnoresInvertColors />}
        <View style={styles.thinking} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.body}>{t.thinking}</Text>
        </View>
      </Screen>
    );
  }

  if (step.kind === 'result') {
    return (
      <ResultView
        result={step.result}
        onCorrect={(name) => ask(name)}
        onNewPhoto={() => setStep({ kind: 'start' })}
        onAdd={(dayId, exercise) => {
          if (!plan) return;
          setPlan(addExerciseToPlan(plan, dayId, exercise));
        }}
      />
    );
  }

  return (
    <Screen back backFallback="/training" withTabBar={false} title={t.title}>
      <View style={styles.hero}>
        <Svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <Circle cx={12} cy={13} r={3.5} />
        </Svg>
        <Text style={styles.heroText}>{t.hint}</Text>
      </View>

      {step.kind === 'message' && (
        <View style={styles.message} accessibilityLiveRegion="polite">
          <Text style={styles.body}>{step.text}</Text>
        </View>
      )}

      <Button label={t.takePhoto} icon="camera" variant="dark" onPress={() => choosePhoto('camera')} />
      <Button label={t.pickPhoto} variant="outline" onPress={() => choosePhoto('library')} />

      {typing ? (
        <View style={styles.typeCard}>
          <TextInput
            value={typedName}
            onChangeText={setTypedName}
            placeholder={t.namePlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.typeName}
            style={styles.input}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => typedName.trim() && ask(typedName.trim())}
          />
          <Button label={t.find} disabled={!typedName.trim()} onPress={() => ask(typedName.trim())} />
        </View>
      ) : (
        <Pressable onPress={() => setTyping(true)} accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>{t.typeName}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

function ResultView({
  result,
  onCorrect,
  onNewPhoto,
  onAdd,
}: {
  result: MachineResult;
  onCorrect: (name: string) => void;
  onNewPhoto: () => void;
  onAdd: (dayId: string, exercise: { name: string; en?: string; ref?: string; sets: number; reps: string; restSec: number }) => void;
}) {
  const { plan } = useTraining();
  const library = useMemo(() => resolveExercise({ name: result.name, en: result.en }), [result]);
  const [dayId, setDayId] = useState(result.dayId ?? plan?.days[0]?.id ?? null);
  const [sets, setSets] = useState(String(result.sets));
  const [reps, setReps] = useState(result.reps);
  const [correcting, setCorrecting] = useState(false);
  const [correctName, setCorrectName] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const muscles = result.muscles.length > 0 ? result.muscles : (library?.primary ?? []);
  const day = plan?.days.find((d) => d.id === dayId) ?? null;

  // Guiden gemmes, så den samme guide vises, når øvelsen åbnes fra planen bagefter.
  useEffect(() => {
    setValue(guideKey(getReplyLanguage(), library?.id ?? result.name), JSON.stringify(result.guide)).catch(() => undefined);
  }, [library, result]);

  const add = () => {
    if (!day) return;
    const n = Number(sets);
    onAdd(day.id, {
      name: result.name,
      ...(result.en ? { en: result.en } : {}),
      ...(library ? { ref: library.id } : {}),
      sets: Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n) : result.sets,
      reps: reps.trim() || result.reps,
      restSec: result.restSec,
    });
    setAdded(t.added(result.name, day.name));
  };

  return (
    <Screen back backFallback="/training" withTabBar={false} subtitle={t.seenBy} title={result.name}>
      {library && <ExerciseImages id={library.id} name={result.name} height={220} />}

      {muscles.length > 0 && <Text style={styles.muted}>{muscles.map((m) => tr.exercise.muscles[m]).join(' · ')}</Text>}

      {correcting ? (
        <View style={styles.typeCard}>
          <TextInput
            value={correctName}
            onChangeText={setCorrectName}
            placeholder={t.correctPlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.correctPlaceholder}
            style={styles.input}
            autoFocus
          />
          <Button label={t.correct} disabled={!correctName.trim()} onPress={() => onCorrect(correctName.trim())} />
        </View>
      ) : (
        <View style={styles.row}>
          <Button label={t.wrong} variant="outline" style={styles.flex} onPress={() => setCorrecting(true)} />
          <Button label={t.newPhoto} variant="outline" style={styles.flex} onPress={onNewPhoto} />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          {tr.exercise.howTo}
        </Text>
        {result.guide.steps.map((s, i) => (
          <Text key={i} style={styles.body}>
            {i + 1}. {s}
          </Text>
        ))}
        {result.guide.avoid.length > 0 && (
          <Text style={styles.avoid}>
            {tr.exercise.avoid}: {result.guide.avoid.join(' · ')}
          </Text>
        )}
        <Pressable
          onPress={() => Linking.openURL(videoSearchUrl(library?.name ?? (result.en || result.name)))}
          accessibilityRole="link"
          style={styles.link}
        >
          <Text style={styles.linkText}>{'▶\uFE0E '}{t.videoFor(result.name)}</Text>
        </Pressable>
      </View>

      {!plan ? (
        <View style={styles.addCard}>
          <Text style={styles.body}>{t.noPlan}</Text>
          <Link href={{ pathname: '/coach', params: { mode: 'trainingplan' } }} asChild>
            <Button label={t.makePlan} variant="dark" />
          </Link>
        </View>
      ) : added ? (
        <View style={styles.addCard} accessibilityLiveRegion="polite">
          <Text style={styles.cardTitle}>{added}</Text>
          <Button label={t.close} variant="dark" onPress={() => router.replace({ pathname: '/training', params: { view: 'plan' } })} />
        </View>
      ) : (
        <View style={styles.addCard}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            {t.addTo}
          </Text>
          <Text style={styles.label}>{t.chooseDay}</Text>
          <View style={styles.days} accessibilityRole="radiogroup" accessibilityLabel={t.chooseDay}>
            {plan.days.map((d) => (
              <Pressable
                key={d.id}
                onPress={() => setDayId(d.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: d.id === dayId }}
                style={[styles.day, d.id === dayId && styles.dayOn]}
              >
                <Text style={[styles.dayText, d.id === dayId && styles.dayTextOn]}>{d.name}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.label}>{t.sets}</Text>
              <TextInput value={sets} onChangeText={setSets} keyboardType="number-pad" accessibilityLabel={t.sets} style={styles.input} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>{t.reps}</Text>
              <TextInput value={reps} onChangeText={setReps} accessibilityLabel={t.reps} style={styles.input} />
            </View>
          </View>
          <Text style={styles.small}>{t.suggested}</Text>
          <Button label={t.add(result.name, day?.name ?? '')} disabled={!day} onPress={add} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  body: { fontSize: 15, lineHeight: 22 },
  muted: { color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  hero: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', gap: spacing.md },
  heroText: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  message: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md },
  preview: { width: '100%', height: 260, borderRadius: radius.lg },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center', padding: spacing.md },
  typeCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark, textDecorationLine: 'underline' },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  avoid: { fontSize: 13, lineHeight: 19, color: colors.warn },
  addCard: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.card, justifyContent: 'center' },
  dayOn: { backgroundColor: colors.accent },
  dayText: { fontSize: 14, fontWeight: '600' },
  dayTextOn: { color: '#FFFFFF' },
});
