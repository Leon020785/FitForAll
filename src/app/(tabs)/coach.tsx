import { Link, router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { LinkText } from '@/components/LinkText';
import { AiAvatar } from '@/components/AiAvatar';
import { isMinor } from '@/lib/age';
import { useStepBurn } from '@/hooks/useSteps';
import { AiProgress } from '@/components/AiProgress';
import { formatEventDate } from '@/components/EventEditor';
import { mealSlotsSoFar, trainingDaysSoFar, visibleStreamText } from '@/lib/ai/stream-preview';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useFoodLog } from '@/context/FoodLogContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useTraining } from '@/context/TrainingContext';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { ChatError, type ChatErrorCode, type ChatMessage, pickModel, streamChat } from '@/lib/ai/chat';
import { formatRecord } from '@/components/RecordsCard';
import { useRecords } from '@/hooks/useRecords';
import { getValue } from '@/lib/db';
import { parseGoal } from '@/lib/goals';
import { BODY_PHOTO_IN_CHAT, BODY_PHOTO_RULES } from '@/lib/ai/body-photo';
import { buildClientPlanSystemPrompt, buildTrainerMealSystemPrompt, parseTrainerMealReply } from '@/lib/ai/client-plan';
import { storeInLibrary } from '@/lib/share/library';
import type { MealPlan } from '@/lib/meal-plan/types';
import { loadClients } from '@/lib/share/clients';
import type { ClientReport } from '@/lib/share/report';
import { useShareSettings } from '@/hooks/useShareSettings';
import { ClientsSection } from '@/components/ClientsSection';
import { TrainerHub } from '@/components/TrainerHub';
import { Segmented } from '@/components/ui/Segmented';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { changeWater, getWaterToday } from '@/hooks/useWater';
import { getSleepForCoach, saveSleep } from '@/hooks/useSleep';
import { loadSupplements, removeSupplementByName, upsertSupplement, useSupplements } from '@/hooks/useSupplements';
import { addEvent } from '@/hooks/useEvents';
import { eventPrompt, extractEventTags, type EventInput } from '@/lib/events';
import { describeSupplements, extractSupplementTags, findByName, SUPPLEMENT_PROMPT, type SupplementSuggestion } from '@/lib/supplements';
import { splitMinutes } from '@/lib/sleep';
import { formatLiters, waterGoalMl } from '@/lib/water';
import { extractFeatureTag, featurePromptLines, type FeatureId } from '@/lib/discover';
import { openFeature } from '@/components/DiscoverCard';
import { buildFoodLogInstruction, describeFoodLog, parseFoodLogReply } from '@/lib/ai/food-log-chat';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import {
  buildPlanChatInstruction,
  CHAT_PHOTO_NOTE, CHAT_PHOTO_NOTE_ADULT,
  NO_PLAN_EDIT_NOTE,
  PLAN_PHOTO_NOTE,
  parsePlanChatReply,
  type ProfileSuggestion,
} from '@/lib/ai/plan-chat';
import { PROVIDERS } from '@/lib/ai/providers';
import { buildTrainingInstruction, describeRecentTraining, describeTraining, parseTrainingReply } from '@/lib/ai/training-chat';
import { buildReport } from '@/lib/training/report';
import { addDays } from '@/lib/training/calendar';
import { todayKey } from '@/lib/food-log/food-log';
import {
  buildTrainingPlanInstruction,
  describeTrainingPlan,
  parseTrainingPlanReply,
} from '@/lib/ai/training-plan-chat';
import { energyTarget } from '@/lib/energy';
import { sumEntries, type FoodItem } from '@/lib/food-log/food-log';
import { pickFoodPhoto, type FoodPhoto } from '@/lib/food-photo';
import { nextPlanDay, type PlanDay, type TrainingPlan } from '@/lib/training/plan';
import { sumBurned, totalVolume, workoutKcal, type Workout, type WorkoutEntry } from '@/lib/training/training';
import { formatNumber, getNumberLocale, roundKcal } from '@/lib/format';
import { validateProfile, type ProfileFormValues } from '@/lib/profile-validation';
import { useMealEating } from '@/hooks/useMealEating';
import { buildAdjustDayInstruction, mergeAdjustedPlan } from '@/lib/macro-check';
import { addToPlanDay, exerciseSuggestPrompt, extractExerciseTags, type ExerciseSuggestion } from '@/lib/ai/exercise-suggest';
import { addCustomExercise } from '@/lib/training/active';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { applyWorkoutFix, extractWorkoutFixes, workoutFixPrompt, type WorkoutFix } from '@/lib/ai/workout-fix';
import { chatActionsPrompt, extractChatActions } from '@/lib/ai/chat-actions';
import { Icon } from '@/components/ui/Icon';

/** Coach-fanens tre visninger. */
type CoachView = 'ai' | 'trainer' | 'clients';

const t = tr.coach;

/** En besked i chatten med appens egne kort (profilforslag og "plan klar"). */
type UiMessage = ChatMessage & {
  planUpdated?: boolean;
  profileSuggestion?: ProfileSuggestion;
  profileSaved?: boolean;
  eatingTimesSuggestion?: { first: string; last: string };
  eatingTimesSaved?: boolean;
  foodSuggestion?: FoodItem[];
  foodSaved?: boolean;
  trainingSuggestion?: Workout[];
  trainingSaved?: boolean;
  trainingPlanSuggestion?: TrainingPlan;
  trainingPlanSaved?: boolean;
  /** Træner-tilstand: kostplan foreslået af AI'en. */
  mealPlanSuggestion?: MealPlan;
  /** Funktion i appen, som coachen foreslår at åbne ([[open:id]]). */
  feature?: FeatureId;
  /** Vitaminer, som coachen foreslår ([[supplement:…]]). */
  supplementSuggestions?: SupplementSuggestion[];
  supplementsAdded?: string[];
  /** Vitaminer, som coachen foreslår at fjerne ([[supplement-remove:…]]). */
  supplementRemovals?: string[];
  supplementsRemoved?: string[];
  /** Aftaler, som coachen foreslår ([[event:…]]). */
  eventSuggestions?: EventInput[];
  eventsAdded?: number[];
  /** Øvelser, coachen foreslår ([[exercise:…]]), og hvor de er tilføjet. */
  exerciseSuggestions?: ExerciseSuggestion[];
  exercisesAdded?: string[];
  /** Rettelse af en træning ([[workout-fix:…]]). */
  workoutFixes?: WorkoutFix[];
  workoutFixed?: string[];
  /** Handlinger fra den almindelige chat ([[workout-delete:…]], [[water:…]], [[sleep:…]], [[plan-edit:…]]). */
  deleteSuggestions?: string[];
  deleted?: string[];
  waterSuggestion?: number;
  waterAdded?: boolean;
  sleepSuggestion?: number;
  sleepSaved?: boolean;
  planEditSuggestion?: string;
  /** Lokal sti til et madfoto, der blev sendt med (kun til visning). */
  imageUri?: string;
};

const LOG_HREF = { pathname: '/plan', params: { view: 'log' } } as const;
const TRAINING_HREF = { pathname: '/training', params: { view: 'today' } } as const;

/** Forslag i den almindelige chat. Nogle sendes som besked, andre åbner den rette chat. */
const SUGGESTIONS: { key: keyof typeof tr.coach.suggestions; href?: Href }[] = [
  { key: 'improve' },
  { key: 'body', href: { pathname: '/coach', params: { mode: 'body' } } },
  { key: 'dinner' },
  { key: 'logFood', href: { pathname: '/coach', params: { mode: 'log' } } },
  { key: 'warmup' },
  { key: 'notGaining' },
  { key: 'makePlan', href: { pathname: '/coach', params: { mode: 'trainingplan' } } },
];
const CHIP_COLORS = [colors.lavender, colors.mint, colors.peach, colors.rose, colors.card];
const TRAINING_PLAN_HREF = { pathname: '/training', params: { view: 'plan' } } as const;

/**
 * Coach-fanen (US-10). Med ?mode=plan spørger coachen ind, udfylder profilen
 * (efter brugerens "Gem") og bygger/ændrer kostplanen (US-03, US-11, US-12).
 * Med ?mode=log fortæller brugeren, hvad de har spist, og gemmer det i "Spist i dag" (US-14).
 */
export default function CoachScreen() {
  const { mode, photo: photoParam, q, send: sendParam, client: clientParam, view: viewParam, adjust } = useLocalSearchParams<{
    mode?: string;
    adjust?: string;
    photo?: string;
    q?: string;
    /** "1" = send q med det samme (fx fra en knap i chatten). */
    send?: string;
    client?: string;
    view?: string;
  }>();
  const planMode = mode === 'plan';
  const logMode = mode === 'log';
  const trainingMode = mode === 'training';
  const trainingPlanMode = mode === 'trainingplan';
  const bodyMode = mode === 'body';
  // Træner-tilstand: AI'en laver en plan til en klient ud fra klientens rapport.
  const clientPlanMode = mode === 'clientplan' || mode === 'trainerplan';
  const trainerMealMode = mode === 'trainermeal';
  const trainerMode = clientPlanMode || trainerMealMode;
  const [shareSettings] = useShareSettings();
  const [clientInfo, setClientInfo] = useState<{ id: string; name: string; report: ClientReport } | null>(null);
  useEffect(() => {
    if (!trainerMode || !clientParam) return setClientInfo(null);
    loadClients().then((list) => {
      const c = list.find((x) => x.clientId === clientParam);
      setClientInfo(c ? { id: c.clientId, name: c.name, report: c.reports[0] } : null);
    });
  }, [trainerMode, clientParam]);
  const { values, setValues, activity, setActivity, diet, setDiet, sports, eatingTimes, setEatingTimes } = useProfile();
  const youngUser = (() => {
    const p = validateProfile(values);
    return p.ok && isMinor(p.body.ageYears);
  })();
  const { level } = useDetailLevel();
  const stepBurn = useStepBurn();
  const { plan, selected, setPlan, adjustPlan } = useMealPlan();
  const { isEaten } = useMealEating();
  // "Tilpas resten af dagen": kun de måltider, der ikke er spist, laves om.
  const adjustMode = mode === 'plan' && adjust === '1' && plan !== null;
  const { entries: foodToday, addItems } = useFoodLog();
  const {
    entries: trainingToday,
    addWorkouts,
    plan: trainingPlan,
    setPlan: setTrainingPlan,
    loadRecentStrength,
    loadRange,
    revision,
    active: activeWorkout,
    updateActive: updateActiveWorkout,
    updateWorkout,
    removeWorkout,
  } = useTraining();
  // De seneste træninger med id – coachen kan foreslå at rette en af dem.
  const fixableRef = useRef<WorkoutEntry[]>([]);
  const normalMode = !planMode && !logMode && !trainingMode && !trainingPlanMode && !bodyMode && !trainerMode;

  // Coach-fanen samler al hjælp: AI-coach, din træner og (for trænere) klienter.
  const [view, setView] = useState<CoachView>('ai');
  useEffect(() => {
    if (viewParam === 'ai' || viewParam === 'trainer' || viewParam === 'clients') setView(viewParam);
  }, [viewParam]);
  const isTrainer = shareSettings?.isTrainer === true;
  const activeView: CoachView = view === 'clients' && !isTrainer ? 'trainer' : view;
  const viewSwitch = (
    <Segmented<CoachView>
      options={[
        { value: 'ai', label: tr.coachTabs.ai },
        { value: 'trainer', label: tr.coachTabs.trainer },
        ...(isTrainer ? [{ value: 'clients' as const, label: tr.coachTabs.clients }] : []),
      ]}
      value={activeView}
      onChange={setView}
    />
  );

  // De sidste 14 dages træning og fremgang – så coachen kender brugeren uden at spørge.
  const [recentText, setRecentText] = useState('');
  const { records } = useRecords();
  const [goalText, setGoalText] = useState('');
  useEffect(() => {
    getValue('weekly_goal')
      .then((raw) => {
        const g = parseGoal(raw);
        setGoalText(g ? `Brugerens ugemål: ${g.target} ${g.kind === 'all' ? 'min træning' : `km ${g.kind}`} om ugen.` : '');
      })
      .catch(() => undefined);
  }, [revision]);
  const recordsText =
    records.length > 0
      ? `Personlige rekorder (GPS): ${records.map((r) => `${tr.records.names[r.key]} ${formatRecord(r)} (${r.date})`).join(', ')}.`
      : '';
  useEffect(() => {
    const to = todayKey();
    const from = addDays(to, -13);
    loadRange(from, to)
      .then((entries) => setRecentText(describeRecentTraining(buildReport(entries, trainingPlan, from, to), sumBurned(entries).kcal)))
      .catch(() => setRecentText(''));
  }, [loadRange, revision, trainingPlan]);

  // Personlig velkomst: dagens pas og hvor mange kcal der mangler.
  const [nextDay, setNextDay] = useState<PlanDay | null>(null);
  useEffect(() => {
    if (trainingPlan) loadRecentStrength().then((h) => setNextDay(nextPlanDay(trainingPlan, h)));
    else setNextDay(null);
  }, [trainingPlan, loadRecentStrength]);
  const welcomeText = (() => {
    const p = validateProfile(values);
    const parts: string[] = [t.welcomeHello];
    if (nextDay) parts.push(t.welcomeTraining(nextDay.name));
    const base = p.ok ? energyTarget(p.body, activity) : null;
    if (base !== null) {
      const target = roundKcal(base + sumBurned(trainingToday).kcal + stepBurn.extraKcal);
      const left = target - sumEntries(foodToday).kcal;
      if (left > 0) parts.push(t.welcomeKcal(formatNumber(roundKcal(left))));
    }
    parts.push(t.welcomeAsk);
    return parts.join(' ');
  })();
  const weightKg = (() => {
    const p = validateProfile(values);
    return p.ok ? p.body.weightKg : null;
  })();

  const [connection, setConnection] = useState<AiConnection | null | undefined>(undefined);
  const [model, setModel] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  /** Streaming: coachens svar indtil nu (chat) eller hvor langt planen er nået (kost/træning). */
  const [streamText, setStreamText] = useState('');
  const [streamProgress, setStreamProgress] = useState('');
  const [error, setError] = useState<ChatErrorCode | null>(null);
  const [showMicHint, setShowMicHint] = useState(false);
  const [photo, setPhoto] = useState<FoodPhoto | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const cameraOpened = useRef(false);
  const listRef = useRef<FlatList<UiMessage>>(null);
  const inputRef = useRef<TextInputInstance>(null);
  // Tal med ét tryk: teksten lægges efter det, der allerede står i feltet.
  const voiceBase = useRef('');
  const voice = useVoiceInput((text) => setInput(voiceBase.current ? `${voiceBase.current} ${text}` : text));

  // Forudfyldt spørgsmål, fx "Hvordan laver jeg bænkpres rigtigt?" fra en øvelses-guide.
  useEffect(() => {
    if (!q) return;
    // Fra en knap i chatten ("Ret kostplanen"): send med det samme, når AI-forbindelsen er klar.
    if (sendParam === '1') {
      if (!connection) return;
      router.setParams({ q: undefined, send: undefined });
      send(q);
      return;
    }
    setInput(q);
    router.setParams({ q: undefined });
    // send ændrer sig ved hver render; vi vil kun reagere på nye parametre og forbindelsen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sendParam, connection]);

  useFocusEffect(
    useCallback(() => {
      getAiConnection().then(setConnection);
    }, []),
  );

  /** Sender en besked. Profil/aktivitet/kost kan gives med, når de lige er gemt (state er ikke opdateret endnu). */
  const send = async (
    text: string,
    override?: { values: ProfileFormValues; activity: typeof activity; diet: typeof diet },
  ) => {
    // Luk tastaturet, så man kan se svaret uden at trykke på skærmen først.
    Keyboard.dismiss();
    const attached = photo;
    const defaultPhotoText = logMode
      ? t.photoDefaultText
      : trainingMode
        ? t.photoDefaultTraining
        : planMode
          ? t.photoDefaultPlan
          : bodyMode
            ? t.photoDefaultBody
            : t.photoDefaultChat;
    const content = text.trim() || (attached ? defaultPhotoText : '');
    if (!content || !connection) return;
    const history: UiMessage[] = [...messages, { role: 'user', content, imageUri: attached?.uri }];
    setMessages(history);
    setInput('');
    setPhoto(null);
    setPhotoMessage(null);
    setSending(true);
    setError(null);

    const v = override?.values ?? values;
    const act = override?.activity ?? activity;
    const dietNow = override?.diet ?? diet;

    try {
      const chosenModel = model ?? (await pickModel(connection.provider, connection.apiKey));
      setModel(chosenModel);

      const profile = validateProfile(v);
      const minor = profile.ok && isMinor(profile.body.ageYears);
      const base = profile.ok ? energyTarget(profile.body, act) : null;
      const targetKcal = base === null ? null : roundKcal(base);
      let system = buildCoachSystemPrompt({
        body: profile.ok ? profile.body : null,
        activity: act,
        diet: dietNow,
        detailLevel: level,
        mealPlan: plan ? { plan, selected } : null,
        sports,
        eatingTimes,
      });
      const supp = await loadSupplements();
      fixableRef.current = await loadRange(addDays(todayKey(), -7), todayKey()).catch(() => []);
      const sleepMin = await getSleepForCoach();
      if (sleepMin !== null) {
        const sm = splitMinutes(sleepMin);
        system += '\n' + tr.sleep.coach(tr.sleep.hm(sm.h, sm.m));
      }
      const waterMl = await getWaterToday();
      if (waterMl > 0) {
        const loc = getNumberLocale();
        system += '\n' + tr.water.coach(formatLiters(waterMl, loc), formatLiters(waterGoalMl(profile.ok ? profile.body : null), loc));
      }
      if (stepBurn.on) system += '\n' + tr.steps.coach(formatNumber(stepBurn.steps), formatNumber(stepBurn.extraKcal));
      if (planMode) {
        system += '\n' + buildPlanChatInstruction(targetKcal, dietNow, minor) + '\n' + PLAN_PHOTO_NOTE;
        if (adjustMode && plan)
          system += '\n' + buildAdjustDayInstruction(plan, selected, plan.meals.map((_, i) => isEaten(i)), sumEntries(foodToday));
      }
      else if (logMode) system += '\n' + buildFoodLogInstruction(foodToday, targetKcal) + '\n' + describeTraining(trainingToday);
      else if (trainingMode) system += '\n' + buildTrainingInstruction(trainingToday, weightKg);
      else if (clientPlanMode) system = buildClientPlanSystemPrompt(clientInfo?.report ?? null, shareSettings?.myName ?? '');
      else if (trainerMealMode) system = buildTrainerMealSystemPrompt(clientInfo?.report ?? null, shareSettings?.myName ?? '');
      // Under 18: ingen kropsbillede-analyse – børnereglerne i coach-prompten gælder.
      else if (bodyMode && !minor)
        system += '\n' + [BODY_PHOTO_RULES, describeTrainingPlan(trainingPlan), recentText].join('\n');
      else if (trainingPlanMode)
        system += '\n' + buildTrainingPlanInstruction(trainingPlan) + '\n' + recentText + '\n' + recordsText + '\n' + CHAT_PHOTO_NOTE;
      else
        system +=
          '\n' + [
            NO_PLAN_EDIT_NOTE,
            describeFoodLog(foodToday),
            describeTraining(trainingToday),
            describeTrainingPlan(trainingPlan),
            recentText,
            recordsText,
            goalText,
            // Voksne må få træningsråd ud fra et billede af sig selv (samme regler som "Råd ud fra et billede af dig").
            minor ? CHAT_PHOTO_NOTE : `${CHAT_PHOTO_NOTE_ADULT}\n${BODY_PHOTO_IN_CHAT}`,
            ...featurePromptLines({ minor, hasAi: true, hasMealPlan: plan !== null }),
            ...(minor ? [] : SUPPLEMENT_PROMPT),
            eventPrompt(todayKey(), tr.calendar.weekdaysLong[(new Date().getDay() + 6) % 7]),
            ...exerciseSuggestPrompt(activeWorkout?.dayName ?? null, trainingPlan?.days.map((d) => d.name) ?? []),
            ...workoutFixPrompt(fixableRef.current),
            ...chatActionsPrompt(plan !== null),
            ...(supp.shareWithAi ? [describeSupplements(supp.list, supp.taken)] : []),
          ].join('\n');

      // Billedet sendes kun med den nye besked – ikke igen ved hver besked (sparer data og tokens).
      const apiMessages: ChatMessage[] = history.map(({ role, content: c }, i) =>
        i === history.length - 1 && attached ? { role, content: c, imageBase64: attached.base64 } : { role, content: c },
      );
      const jsonReply = planMode || trainingPlanMode || trainerMode || logMode || trainingMode;
      const reply = await streamChat(
        connection.provider,
        connection.apiKey,
        chosenModel,
        system,
        apiMessages,
        planMode || trainingPlanMode || trainerMode
          ? { json: true, maxTokens: 6000 }
          : logMode || trainingMode
            ? { json: true, maxTokens: 3000 }
            : {},
        (soFar) => {
          if (!jsonReply) setStreamText(visibleStreamText(soFar));
          else if (planMode || trainerMealMode) {
            const slots = mealSlotsSoFar(soFar);
            if (slots.length > 0) setStreamProgress(t.streamMeals(slots.map((x) => tr.plan.slots[x]).join(', ')));
          } else if (trainingPlanMode || clientPlanMode) {
            const days = trainingDaysSoFar(soFar);
            if (days > 0) setStreamProgress(t.streamDays(days));
          }
        },
      );

      if (planMode) {
        const result = parsePlanChatReply(reply, targetKcal, dietNow);
        if (result.parsed) {
          if (adjustMode && plan) {
            const merged = mergeAdjustedPlan(plan, selected, plan.meals.map((_, i) => isEaten(i)), result.parsed.plan);
            if (merged) adjustPlan(merged);
            else {
              result.parsed = null;
              result.reply = tr.adjustDay.failed;
            }
          } else setPlan(result.parsed.plan);
        }
        setMessages([
          ...history,
          {
            role: 'assistant',
            content: result.reply || (result.parsed ? t.planUpdated : ''),
            planUpdated: result.parsed !== null,
            profileSuggestion: result.profile ?? undefined,
            // Kun hvis tiderne er nye – ellers ingen grund til at spørge.
            eatingTimesSuggestion:
              result.eatingTimes &&
              !(eatingTimes?.mode === 'set' && eatingTimes.first === result.eatingTimes.first && eatingTimes.last === result.eatingTimes.last)
                ? result.eatingTimes
                : undefined,
          },
        ]);
      } else if (logMode) {
        const result = parseFoodLogReply(reply);
        setMessages([
          ...history,
          { role: 'assistant', content: result.reply, foodSuggestion: result.foods ?? undefined },
        ]);
      } else if (trainerMealMode) {
        const result = parseTrainerMealReply(reply);
        setMessages([...history, { role: 'assistant', content: result.reply, mealPlanSuggestion: result.plan ?? undefined }]);
      } else if (trainingPlanMode || clientPlanMode) {
        const result = parseTrainingPlanReply(reply);
        setMessages([
          ...history,
          { role: 'assistant', content: result.reply, trainingPlanSuggestion: result.plan ?? undefined },
        ]);
      } else if (trainingMode) {
        const result = parseTrainingReply(reply);
        setMessages([
          ...history,
          { role: 'assistant', content: result.reply, trainingSuggestion: result.workouts ?? undefined },
        ]);
      } else {
        const result = extractFeatureTag(reply);
        // Under 18 foreslår coachen ikke tilskud – koder fjernes alligevel fra teksten.
        const evs = extractEventTags(result.text);
        const supps = extractSupplementTags(evs.text);
        const exercises = extractExerciseTags(supps.text);
        const fixes = extractWorkoutFixes(exercises.text, fixableRef.current.map((w) => w.id));
        const acts = extractChatActions(fixes.text, fixableRef.current.map((w) => w.id));
        const a = acts.actions;
        setMessages([
          ...history,
          {
            role: 'assistant',
            content: acts.text,
            // Mad og træning vises med de samme kort og "Gem"-knapper som i madlog- og træningslog-chatten.
            foodSuggestion: a.foods.length > 0 ? a.foods : undefined,
            trainingSuggestion: a.workouts.length > 0 ? a.workouts : undefined,
            deleteSuggestions: a.deletes.length > 0 ? a.deletes : undefined,
            waterSuggestion: a.waterMl ?? undefined,
            sleepSuggestion: a.sleepMin ?? undefined,
            planEditSuggestion: a.planEdit ?? undefined,
            workoutFixes: fixes.fixes.length > 0 ? fixes.fixes : undefined,
            exerciseSuggestions: exercises.suggestions.length > 0 ? exercises.suggestions : undefined,
            feature: result.feature ?? undefined,
            supplementSuggestions: !minor && supps.suggestions.length > 0 ? supps.suggestions : undefined,
            supplementRemovals: supps.removals.length > 0 ? supps.removals : undefined,
            eventSuggestions: evs.events.length > 0 ? evs.events : undefined,
          },
        ]);
      }
    } catch (e) {
      setError(e instanceof ChatError ? e.code : 'unknown');
    } finally {
      setStreamText('');
      setStreamProgress('');
      setSending(false);
    }
  };

  /** Brugeren trykker "Gem" på coachens profilforslag. */
  const saveProfile = (index: number, s: ProfileSuggestion) => {
    const newValues: ProfileFormValues = {
      sex: s.sex,
      age: String(s.ageYears),
      height: String(s.heightCm),
      weight: String(s.weightKg),
    };
    // Samme validering som formularen: urealistiske tal gemmes ikke.
    if (!validateProfile(newValues).ok) {
      router.push('/profile-edit');
      return;
    }
    const newDiet = { diet: s.diet, excludedFoods: s.excludedFoods };
    setValues(newValues);
    setActivity(s.activity);
    setDiet(newDiet);
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, profileSaved: true } : m)));
    // Fortsæt samtalen automatisk, så coachen laver planen.
    send(t.profileSavedContinue, { values: newValues, activity: s.activity, diet: newDiet });
  };

  /** Tag eller vælg et madfoto. Det vises over skrivefeltet, indtil beskeden sendes. */
  const choosePhoto = async (source: 'camera' | 'library') => {
    try {
      const result = await pickFoodPhoto(source);
      if (result === 'denied') setPhotoMessage(t.photoDenied);
      else if (result) {
        setPhoto(result);
        setPhotoMessage(null);
      }
    } catch {
      setPhotoMessage(t.photoFailed);
    }
  };

  const askPhotoSource = () =>
    Alert.alert(logMode ? t.photoTitle : t.photoTitleAny, logMode ? `${t.photoTip}\n\n${t.photoNote}` : t.photoNote, [
      { text: t.takePhoto, onPress: () => choosePhoto('camera') },
      { text: t.choosePhoto, onPress: () => choosePhoto('library') },
      { text: t.cancel, style: 'cancel' },
    ]);

  // Kommer man fra "Tag et billede af maden" (kamera) eller "Importér fra dit ur" (billeder),
  // åbner kameraet eller billedvælgeren med det samme (én gang).
  useEffect(() => {
    const source = photoParam === 'camera' ? 'camera' : photoParam === 'library' ? 'library' : null;
    if (!(logMode || trainingMode) || !source || !connection || cameraOpened.current) return;
    cameraOpened.current = true;
    router.setParams({ photo: undefined });
    choosePhoto(source);
    // choosePhoto er stabil nok her; vi vil kun reagere på parametre og forbindelse.
  }, [logMode, trainingMode, photoParam, connection]);

  /** Brugeren trykker "Gem" på coachens madliste. */
  /** Opdater én besked i chatten (fx når en handling er udført). */
  const markMessage = (index: number, fn: (m: UiMessage) => UiMessage) =>
    setMessages((prev) => prev.map((m, i) => (i === index ? fn(m) : m)));

  const saveFoods = (index: number, foods: FoodItem[]) => {
    addItems(foods, 'ai');
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, foodSaved: true } : m)));
  };

  /** Brugeren trykker "Gem" på coachens træningsliste. */
  const saveTraining = (index: number, workouts: Workout[]) => {
    addWorkouts(workouts, weightKg, 'ai');
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, trainingSaved: true } : m)));
  };

  /** Træner-tilstand: gem AI-planen under "Mine planer" og gå til deling med den valgt. */
  const saveForSharing = async (kind: 'training' | 'meal', p: TrainingPlan | MealPlan, name: string) => {
    const id =
      kind === 'training'
        ? await storeInLibrary('training', p as TrainingPlan, name, todayKey(), clientInfo?.name)
        : await storeInLibrary('meal', p as MealPlan, name, todayKey(), clientInfo?.name);
    router.replace({ pathname: '/share-plan', params: { [kind]: id, ...(clientParam ? { client: clientParam } : {}) } });
  };

  /** Brugeren trykker "Gem" på coachens træningsplan. */
  const saveTrainingPlan = (index: number, p: TrainingPlan) => {
    setTrainingPlan(p);
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, trainingPlanSaved: true } : m)));
  };

  const showBack = planMode || logMode || trainingMode || trainingPlanMode || bodyMode || trainerMode;
  const backTo = logMode
    ? LOG_HREF
    : trainingMode
      ? TRAINING_HREF
      : trainingPlanMode
        ? TRAINING_PLAN_HREF
        : bodyMode
          ? '/coach'
          : trainerMode
            ? ({ pathname: '/share-plan', params: clientParam ? { client: clientParam } : {} } as const)
            : '/plan';

  // "Din træner" og "Klienter" virker uden AI – de vises før tjekket af AI-forbindelsen.
  if (normalMode && activeView !== 'ai') {
    return (
      <Screen title={t.title}>
        {viewSwitch}
        {activeView === 'trainer' ? <TrainerHub /> : <ClientsSection />}
      </Screen>
    );
  }

  if (connection === undefined) {
    return <ActivityIndicator style={styles.center} accessibilityLabel={tr.ai.loading} />;
  }

  if (connection === null) {
    return (
      <Screen title={t.title} back={showBack} backTo={backTo}>
        {normalMode && viewSwitch}
        <View style={styles.coachRow}>
          <AiAvatar size={52} />
          <Text style={[styles.emptyText, styles.flex]}>{t.notConnected}</Text>
        </View>
        <Link href="/ai" asChild>
          <Button label={tr.ai.openButton} variant="dark" />
        </Link>
      </Screen>
    );
  }

  const providerLabel = PROVIDERS[connection.provider].label;

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        title={
          planMode
            ? t.planTitle
            : logMode
              ? t.logTitle
              : trainingMode
                ? t.trainingTitle
                : trainingPlanMode
                  ? t.planChatTitle
                  : bodyMode
                    ? t.bodyTitle
                    : clientPlanMode
                      ? clientInfo
                        ? tr.share.aiTitle(clientInfo.name)
                        : tr.share.aiTrainerTitle
                      : trainerMealMode
                        ? tr.share.aiMealTitle
                        : t.title
        }
        // Fra Kostplan eller "Spist i dag" er der en vej tilbage dertil.
        back={showBack}
        backTo={backTo}
        right={<Pill label={t.via(providerLabel)} strong />}
        scroll={false}
      >
        {normalMode && <View style={styles.viewSwitch}>{viewSwitch}</View>}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          // Når tastaturet lukker, bliver listen større – rul igen, så det nyeste svar ses.
          onLayout={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            normalMode ? (
              <View style={styles.messageGroup}>
                <View style={styles.coachHead}>
                  <AiAvatar size={52} />
                  <View style={styles.flex}>
                    <Text style={styles.cardTitle}>{t.title}</Text>
                    <View style={styles.statusRow}>
                      <View style={styles.statusDot} />
                      <Text style={styles.statusText}>
                        {t.ready} · {t.via(providerLabel)}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.bubbleCoach}>
                  <Text style={styles.bubbleText}>{welcomeText}</Text>
                </View>
                <Text style={styles.suggestTitle}>{t.suggestionsTitle}</Text>
                <View style={styles.chips}>
                  {SUGGESTIONS.filter((sug) => !(sug.key === 'body' && youngUser)).map((sug, i) => (
                    <Pressable
                      key={sug.key}
                      onPress={() => (sug.href ? router.push(sug.href) : send(t.suggestions[sug.key]))}
                      accessibilityRole="button"
                      style={[styles.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}
                    >
                      <Text style={styles.chipText}>{t.suggestions[sug.key]}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : bodyMode ? (
              <View style={styles.messageGroup}>
                <View style={styles.bubbleCoach}>
                  <Text style={styles.bubbleText}>{t.bodyWelcome}</Text>
                </View>
                <View style={styles.bodyPrivacy}>
                  <Text style={styles.bodyPrivacyText}>{t.bodyPrivacy}</Text>
                </View>
                <Button label={t.takePhoto} icon="camera" onPress={() => choosePhoto('camera')} />
                <Button label={t.choosePhoto} variant="outline" onPress={() => choosePhoto('library')} />
              </View>
            ) : (
            <View style={styles.bubbleCoach}>
              <Text style={styles.bubbleText}>{planMode
                  ? t.planWelcome
                  : logMode
                    ? t.logWelcome
                    : trainingMode
                      ? t.trainingWelcome
                      : trainingPlanMode
                        ? t.planChatWelcome
                        : clientPlanMode
                          ? clientInfo
                            ? tr.share.aiWelcome(clientInfo.name)
                            : tr.share.aiTrainerWelcome
                          : trainerMealMode
                            ? clientInfo
                              ? tr.share.aiMealWelcomeFor(clientInfo.name)
                              : tr.share.aiMealWelcome
                            : t.welcome}</Text>
            </View>
            )
          }
          renderItem={({ item, index }) => (
            <View style={styles.messageGroup}>
              {item.content !== '' && (
                <View style={item.role === 'user' ? undefined : styles.coachRow}>
                  {/* AI-træneren ved hvert AI-svar, så det altid er tydeligt, hvem der svarer. */}
                  {item.role !== 'user' && <AiAvatar size={30} />}
                  <View style={item.role === 'user' ? styles.bubbleUser : styles.bubbleCoach}>
                    {item.imageUri && (
                      <Image source={{ uri: item.imageUri }} style={styles.bubbleImage} accessibilityLabel={t.photo} />
                    )}
                    <LinkText
                      text={item.content}
                      style={[styles.bubbleText, item.role === 'user' && styles.userText]}
                      linkStyle={item.role === 'user' ? styles.userText : undefined}
                    />
                  </View>
                </View>
              )}

              {item.profileSuggestion && (
                <View style={styles.profileCard}>
                  <Text style={styles.cardTitle}>{item.profileSaved ? t.profileSaved : t.saveProfileQuestion}</Text>
                  <View style={styles.pills}>
                    <Pill label={item.profileSuggestion.sex === 'female' ? tr.profile.female : tr.profile.male} />
                    <Pill label={`${item.profileSuggestion.ageYears} ${tr.profileScreen.years}`} />
                    <Pill label={`${formatNumber(item.profileSuggestion.heightCm)} cm`} />
                    <Pill label={`${formatNumber(item.profileSuggestion.weightKg)} kg`} />
                    <Pill label={tr.profile.activityLevels[item.profileSuggestion.activity]} />
                    <Pill label={tr.diet.types[item.profileSuggestion.diet]} />
                    {item.profileSuggestion.excludedFoods.map((f) => (
                      <Pill key={f} label={`${t.not} ${f}`} />
                    ))}
                  </View>
                  {!item.profileSaved && (
                    <View style={styles.cardButtons}>
                      <Button
                        label={t.save}
                        variant="dark"
                        style={styles.flex}
                        onPress={() => saveProfile(index, item.profileSuggestion!)}
                      />
                      <Button
                        label={t.edit}
                        variant="outline"
                        style={styles.flex}
                        onPress={() => router.push('/profile-edit')}
                      />
                    </View>
                  )}
                </View>
              )}

              {item.supplementSuggestions && (
                <SupplementButtons
                  suggestions={item.supplementSuggestions}
                  done={item.supplementsAdded ?? []}
                  onDone={(names) =>
                    setMessages((prev) =>
                      prev.map((m, i) => (i === index ? { ...m, supplementsAdded: [...(m.supplementsAdded ?? []), ...names] } : m)),
                    )
                  }
                />
              )}

              {item.eventSuggestions?.map((ev, k) =>
                item.eventsAdded?.includes(k) ? (
                  <AddedNote key={`ev-${k}`} text={tr.events.added(ev.title)} />
                ) : (
                  <Button
                    key={`ev-${k}`}
                    label={tr.events.addSuggestion(`${formatEventDate(ev.date)}${ev.time ? ` ${ev.time}` : ''} – ${ev.title}`)}
                    icon="check"
                    variant="outline"
                    onPress={async () => {
                      if (await addEvent(ev, 'coach')) {
                        setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, eventsAdded: [...(m.eventsAdded ?? []), k] } : m)));
                      }
                    }}
                  />
                ),
              )}

              {item.supplementRemovals?.map((name) =>
                item.supplementsRemoved?.includes(name) ? (
                  <AddedNote key={`rm-${name}`} text={tr.supplements.removed(name)} />
                ) : (
                  <Button
                    key={`rm-${name}`}
                    label={tr.supplements.removeSuggestion(name)}
                    icon="close"
                    variant="outline"
                    onPress={async () => {
                      if (await removeSupplementByName(name)) {
                        setMessages((prev) =>
                          prev.map((m, i) => (i === index ? { ...m, supplementsRemoved: [...(m.supplementsRemoved ?? []), name] } : m)),
                        );
                      }
                    }}
                  />
                ),
              )}

              {item.deleteSuggestions?.map((id) => {
                const entry = fixableRef.current.find((w) => w.id === id);
                if (!entry) return null;
                return item.deleted?.includes(id) ? (
                  <AddedNote key={id} text={tr.chatActions.deleted(entry.name)} />
                ) : (
                  <Button
                    key={id}
                    label={tr.chatActions.deleteWorkout(entry.name, entry.date, entry.minutes)}
                    icon="close"
                    variant="outline"
                    onPress={async () => {
                      await removeWorkout(id);
                      markMessage(index, (m) => ({ ...m, deleted: [...(m.deleted ?? []), id] }));
                    }}
                  />
                );
              })}

              {item.waterSuggestion !== undefined &&
                (item.waterAdded ? (
                  <AddedNote text={tr.chatActions.waterAdded(formatLiters(item.waterSuggestion, getNumberLocale()))} />
                ) : (
                  <Button
                    label={tr.chatActions.addWater(formatLiters(item.waterSuggestion, getNumberLocale()))}
                    icon="water"
                    variant="outline"
                    onPress={async () => {
                      await changeWater(item.waterSuggestion!);
                      markMessage(index, (m) => ({ ...m, waterAdded: true }));
                    }}
                  />
                ))}

              {item.sleepSuggestion !== undefined &&
                (() => {
                  const sm = splitMinutes(item.sleepSuggestion);
                  const hm = tr.sleep.hm(sm.h, sm.m);
                  return item.sleepSaved ? (
                    <AddedNote text={tr.chatActions.sleepSaved(hm)} />
                  ) : (
                    <Button
                      label={tr.chatActions.saveSleep(hm)}
                      icon="sleep"
                      variant="outline"
                      onPress={async () => {
                        await saveSleep(item.sleepSuggestion!, 'manual');
                        markMessage(index, (m) => ({ ...m, sleepSaved: true }));
                      }}
                    />
                  );
                })()}

              {item.planEditSuggestion && (
                <Button
                  label={tr.chatActions.editPlan}
                  icon="edit"
                  variant="outline"
                  onPress={() => router.push({ pathname: '/coach', params: { mode: 'plan', q: item.planEditSuggestion, send: '1' } })}
                />
              )}

              {item.workoutFixes?.map((fix) => {
                const entry = fixableRef.current.find((w) => w.id === fix.id);
                if (!entry) return null;
                return item.workoutFixed?.includes(fix.id) ? (
                  <AddedNote key={fix.id} text={tr.workoutFix.done(entry.name, fix.minutes)} />
                ) : (
                  <Button
                    key={fix.id}
                    label={tr.workoutFix.button(entry.name, entry.minutes, fix.minutes)}
                    variant="outline"
                    onPress={async () => {
                      await updateWorkout(applyWorkoutFix(entry, fix.minutes));
                      setMessages((prev) =>
                        prev.map((m, i) => (i === index ? { ...m, workoutFixed: [...(m.workoutFixed ?? []), fix.id] } : m)),
                      );
                    }}
                  />
                );
              })}

              {item.exerciseSuggestions?.map((sug) => {
                const markAdded = (key: string) =>
                  setMessages((prev) =>
                    prev.map((m, i) => (i === index ? { ...m, exercisesAdded: [...(m.exercisesAdded ?? []), key] } : m)),
                  );
                const label = `${sug.name} (${sug.sets}×${sug.reps})`;
                const added = item.exercisesAdded?.filter((k) => k.startsWith(`${sug.name}@`)) ?? [];
                return (
                  <View key={sug.name} style={styles.exerciseBox}>
                    <View style={styles.addedRow}>
                      <Icon name="dumbbell" size={16} />
                      <Text style={styles.exerciseTitle}>{label}</Text>
                    </View>
                    {added.map((k) => (
                      <AddedNote key={k} text={tr.addExercise.added(k.split('@')[1])} />
                    ))}
                    {activeWorkout && !added.includes(`${sug.name}@${activeWorkout.dayName}`) && (
                      <Button
                        label={tr.addExercise.toActive(activeWorkout.dayName)}
                        variant="outline"
                        onPress={() => {
                          updateActiveWorkout((w) => addCustomExercise(w, { name: sug.name, timed: false, sets: sug.sets, reps: sug.reps }) ?? w);
                          markAdded(`${sug.name}@${activeWorkout.dayName}`);
                        }}
                      />
                    )}
                    {trainingPlan && (
                      <>
                        <Text style={styles.exerciseHint}>{tr.addExercise.toPlan}</Text>
                        <View style={styles.exerciseChips}>
                          {trainingPlan.days
                            .filter((d) => !added.includes(`${sug.name}@${d.name}`))
                            .map((d) => (
                              <Pressable
                                key={d.id}
                                onPress={() => {
                                  setTrainingPlan(addToPlanDay(trainingPlan, d.id, sug));
                                  markAdded(`${sug.name}@${d.name}`);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel={tr.addExercise.toDayA11y(sug.name, d.name)}
                                style={styles.exerciseChip}
                              >
                                <Text style={styles.exerciseChipText}>+ {d.name}</Text>
                              </Pressable>
                            ))}
                        </View>
                      </>
                    )}
                  </View>
                );
              })}

              {item.feature && (
                <Button
                  label={tr.discover.open(tr.discover.items[item.feature].title)}
                  variant="outline"
                  onPress={() => openFeature(item.feature!)}
                />
              )}

              {item.eatingTimesSuggestion && (
                <View style={styles.profileCard}>
                  {item.eatingTimesSaved ? (
                    <Text style={styles.cardTitle}>{tr.eatingTimes.saved}</Text>
                  ) : (
                    <Button
                      label={tr.eatingTimes.save(item.eatingTimesSuggestion.first, item.eatingTimesSuggestion.last)}
                      variant="dark"
                      onPress={() => {
                        setEatingTimes({ mode: 'set', ...item.eatingTimesSuggestion! });
                        setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, eatingTimesSaved: true } : m)));
                      }}
                    />
                  )}
                </View>
              )}

              {item.foodSuggestion && (
                <FoodCard
                  foods={item.foodSuggestion}
                  saved={item.foodSaved === true}
                  detailed={level === 'detailed'}
                  showProtein={level !== 'simple'}
                  onSave={() => saveFoods(index, item.foodSuggestion!)}
                  onEdit={() => inputRef.current?.focus()}
                />
              )}

              {item.trainingSuggestion && (
                <TrainingCard
                  workouts={item.trainingSuggestion}
                  weightKg={weightKg}
                  saved={item.trainingSaved === true}
                  showVolume={level !== 'simple'}
                  onSave={() => saveTraining(index, item.trainingSuggestion!)}
                  onEdit={() => inputRef.current?.focus()}
                />
              )}

              {item.trainingPlanSuggestion && (
                <TrainingPlanCard
                  plan={item.trainingPlanSuggestion}
                  saved={item.trainingPlanSaved === true}
                  onSave={() =>
                    clientPlanMode
                      ? saveForSharing('training', item.trainingPlanSuggestion!, item.trainingPlanSuggestion!.name)
                      : saveTrainingPlan(index, item.trainingPlanSuggestion!)
                  }
                  shareLabel={clientPlanMode ? tr.share.saveAndShare : undefined}
                  onEdit={() => inputRef.current?.focus()}
                />
              )}

              {item.mealPlanSuggestion && (
                <TrainerMealCard
                  plan={item.mealPlanSuggestion}
                  onSave={() => saveForSharing('meal', item.mealPlanSuggestion!, `${tr.share.includeMeal} ${item.mealPlanSuggestion!.targetKcal} kcal`)}
                  onEdit={() => inputRef.current?.focus()}
                />
              )}

              {item.planUpdated && (
                <Link href="/plan" asChild>
                  <Pressable accessibilityRole="button" style={styles.planCard}>
                    <Text style={styles.cardTitle}>{t.planReady}</Text>
                    <Text style={styles.planLink}>{t.seePlan} →</Text>
                  </Pressable>
                </Link>
              )}
            </View>
          )}
          ListFooterComponent={
            <>
              {sending && streamText !== '' ? (
                <View style={styles.bubbleCoach} accessibilityLiveRegion="polite">
                  <Text style={styles.bubbleText}>{streamText}</Text>
                </View>
              ) : sending ? (
                <AiProgress
                  bubble
                  task={planMode || adjustMode || trainerMealMode ? 'plan' : trainingPlanMode || clientPlanMode ? 'training' : photo ? 'photo' : 'chat'}
                  label={streamProgress || undefined}
                />
              ) : null}
              {error && (
                <Text style={styles.error} accessibilityLiveRegion="polite">
                  {t.errors[error]}
                </Text>
              )}
            </>
          }
        />

        {showMicHint && !voice.available && <Text style={styles.micHint}>{t.micHint}</Text>}
        {voice.listening && (
          <Text style={styles.micHint} accessibilityLiveRegion="polite">
            {tr.voice.listening}
          </Text>
        )}
        {voice.error && (
          <Text style={styles.micHint} accessibilityLiveRegion="polite">
            {voice.error}
          </Text>
        )}
        {photoMessage && (
          <Text style={styles.micHint} accessibilityLiveRegion="polite">
            {photoMessage}
          </Text>
        )}
        {photo && (
          <View style={styles.preview}>
            <Image source={{ uri: photo.uri }} style={styles.previewImage} accessibilityLabel={t.photo} />
            <Text style={[styles.micHint, styles.flex]}>{t.photoNote}</Text>
            <Pressable
              onPress={() => setPhoto(null)}
              accessibilityRole="button"
              accessibilityLabel={t.removePhoto}
              style={styles.previewRemove}
            >
              <Icon name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        )}
        {photo && logMode && (
          // Billedet alene giver ofte et skævt skøn (skjult olie, mayo, portionsstørrelse).
          // En kort beskrivelse gør det meget mere præcist – knapperne gør det hurtigt at skrive.
          <View style={styles.photoTip}>
            <Text style={styles.photoTipText}>{t.photoTip}</Text>
            <View style={styles.photoChips}>
              {t.photoChips.map((chip) => (
                <Pressable
                  key={chip}
                  onPress={() => {
                    setInput((cur) => (cur.trim() === '' ? chip : `${cur.trim().replace(/,$/, '')}, ${chip}`));
                    inputRef.current?.focus();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.photoChipA11y(chip)}
                  style={styles.photoChip}
                >
                  <Text style={styles.photoChipText}>+ {chip}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View style={styles.inputBar}>
          <Pressable
            onPress={askPhotoSource}
            accessibilityRole="button"
            accessibilityLabel={logMode ? t.photoTitle : t.photoTitleAny}
            style={styles.photoButton}
          >
            <Icon name="camera" size={22} color={colors.accentDark} />
          </Pressable>
          <TextInput
            ref={inputRef}
            value={input}
            onChangeText={setInput}
            placeholder={photo && logMode ? t.photoDescribe : t.placeholder}
            placeholderTextColor={colors.textMuted}
            multiline
            // Enter sender beskeden (i stedet for en ny linje) og lukker tastaturet.
            returnKeyType="send"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => {
              if (!sending && (input.trim() !== '' || photo)) send(input);
            }}
            accessibilityLabel={t.placeholder}
            style={styles.input}
          />
          {voice.listening || (input.trim() === '' && !photo) ? (
            <Pressable
              onPress={() => {
                if (voice.available) {
                  if (!voice.listening) voiceBase.current = input.trim();
                  voice.toggle();
                  return;
                }
                // Uden talegenkendelse (fx Expo Go): brug tastaturets mikrofon.
                setShowMicHint(true);
                inputRef.current?.focus();
              }}
              accessibilityRole="button"
              accessibilityLabel={voice.listening ? tr.voice.stop : voice.available ? tr.voice.start : t.speak}
              accessibilityState={{ busy: voice.listening }}
              style={StyleSheet.flatten([styles.roundButton, voice.listening && styles.micOn])}
            >
              <Icon name={voice.listening ? 'stop' : 'mic'} size={22} color="#FFFFFF" />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => send(input)}
              disabled={sending}
              accessibilityRole="button"
              accessibilityLabel={t.send}
              style={StyleSheet.flatten([styles.roundButton, sending && styles.disabled])}
            >
              <Text style={styles.roundButtonText}>↑</Text>
            </Pressable>
          )}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** Coachens madliste som kort: brugeren bekræfter med "Gem", før noget logges. */
function FoodCard({
  foods,
  saved,
  detailed,
  showProtein,
  onSave,
  onEdit,
}: {
  foods: FoodItem[];
  saved: boolean;
  detailed: boolean;
  showProtein: boolean;
  onSave: () => void;
  onEdit: () => void;
}) {
  const total = sumEntries(foods);
  return (
    <View style={styles.foodCard}>
      <Text style={styles.cardTitle}>{saved ? t.foodSaved : t.saveFoodQuestion}</Text>
      {foods.map((f, i) => (
        <View key={`${f.name}-${i}`} style={styles.foodRow}>
          <View style={styles.flex}>
            <Text style={styles.foodName}>{f.name}</Text>
            {f.amount !== '' && <Text style={styles.foodMeta}>{f.amount}</Text>}
            {detailed && (
              <Text style={styles.foodMeta}>{tr.foodLog.macros(f.proteinG, f.carbsG, f.fatG)}</Text>
            )}
          </View>
          <Text style={styles.foodKcal}>{formatNumber(f.kcal)} kcal</Text>
        </View>
      ))}
      <Text style={styles.foodTotal}>{t.total(formatNumber(total.kcal))}</Text>
      {showProtein && (
        <Text style={styles.foodMeta}>
          {detailed ? tr.foodLog.macros(total.proteinG, total.carbsG, total.fatG) : tr.foodLog.protein(total.proteinG)}
        </Text>
      )}
      {saved ? (
        <Link href={LOG_HREF} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.planLink}>{t.seeFoodLog} →</Text>
          </Pressable>
        </Link>
      ) : (
        <>
          <View style={styles.cardButtons}>
            <Button label={t.save} variant="dark" style={styles.flex} onPress={onSave} />
            <Button label={t.edit} variant="outline" style={styles.flex} onPress={onEdit} />
          </View>
          <Text style={styles.foodMeta}>{t.editFoodHint}</Text>
        </>
      )}
    </View>
  );
}

/** Coachens træningsliste som kort: brugeren bekræfter med "Gem". */
function TrainingCard({
  workouts,
  weightKg,
  saved,
  showVolume,
  onSave,
  onEdit,
}: {
  workouts: Workout[];
  weightKg: number | null;
  saved: boolean;
  showVolume: boolean;
  onSave: () => void;
  onEdit: () => void;
}) {
  const kcalOf = (w: Workout) => (weightKg === null ? null : workoutKcal(w.met, weightKg, w.minutes));
  const total = workouts.reduce((sum, w) => sum + (kcalOf(w) ?? 0), 0);
  return (
    <View style={styles.foodCard}>
      <Text style={styles.cardTitle}>{saved ? t.trainingSaved : t.saveTrainingQuestion}</Text>
      {workouts.map((w, i) => {
        const kcal = kcalOf(w);
        const volume = totalVolume(w.exercises);
        return (
          <View key={`${w.name}-${i}`} style={styles.foodRow}>
            <View style={styles.flex}>
              <Text style={styles.foodName}>{w.name}</Text>
              <Text style={styles.foodMeta}>{tr.training.minutes(w.minutes)}</Text>
              {w.exercises.map((x) => (
                <Text key={x.name} style={styles.foodMeta}>
                  • {x.name}
                  {x.sets.length > 0 ? `: ${x.sets.map((s) => `${s.reps}×${formatNumber(s.kg)} kg`).join(', ')}` : ''}
                </Text>
              ))}
              {showVolume && volume > 0 && (
                <Text style={styles.foodMeta}>{tr.training.volume(formatNumber(volume))}</Text>
              )}
            </View>
            {kcal !== null && <Text style={styles.foodKcal}>{formatNumber(kcal)} kcal</Text>}
          </View>
        );
      })}
      {weightKg !== null ? (
        <Text style={styles.foodTotal}>{t.burnedTotal(formatNumber(total))}</Text>
      ) : (
        <Text style={styles.foodMeta}>{tr.training.noWeight}</Text>
      )}
      {saved ? (
        <Link href={TRAINING_HREF} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.planLink}>{t.seeTraining} →</Text>
          </Pressable>
        </Link>
      ) : (
        <>
          <View style={styles.cardButtons}>
            <Button label={t.save} variant="dark" style={styles.flex} onPress={onSave} />
            <Button label={t.edit} variant="outline" style={styles.flex} onPress={onEdit} />
          </View>
          <Text style={styles.foodMeta}>{t.editTrainingHint}</Text>
        </>
      )}
    </View>
  );
}

/** Coachens træningsplan som kort: pas, øvelser og sæt – brugeren gemmer med "Gem". */
/** Kostplan fra AI'en til træneren: måltider og valgmuligheder + "Gem og del". */
function TrainerMealCard({ plan, onSave, onEdit }: { plan: MealPlan; onSave: () => void; onEdit: () => void }) {
  return (
    <View style={styles.foodCard}>
      <Text style={styles.cardTitle}>{tr.share.mealPreview(plan.meals.length, plan.targetKcal)}</Text>
      {plan.meals.map((m, i) => (
        <View key={m.slot + i} style={styles.planDay}>
          <Text style={styles.foodName}>
            {tr.plan.slots[m.slot]}
            {m.time ? ` · ${m.time}` : ''}
          </Text>
          {m.options.map((o) => (
            <Text key={o.name} style={styles.foodMeta}>
              • {o.name} – {o.kcal} kcal · P {o.proteinG} g
            </Text>
          ))}
        </View>
      ))}
      <View style={styles.cardButtons}>
        <Button label={tr.share.saveAndShare} variant="dark" style={styles.flex} onPress={onSave} />
        <Button label={t.edit} variant="outline" style={styles.flex} onPress={onEdit} />
      </View>
      <Text style={styles.foodMeta}>{t.editPlanHint}</Text>
    </View>
  );
}

function TrainingPlanCard({
  plan,
  saved,
  onSave,
  onEdit,
  shareLabel,
}: {
  plan: TrainingPlan;
  saved: boolean;
  onSave: () => void;
  onEdit: () => void;
  /** Træner-tilstand: knappen deler planen med klienten i stedet for at gemme den. */
  shareLabel?: string;
}) {
  const tp = tr.trainingPlan;
  return (
    <View style={styles.foodCard}>
      <Text style={styles.cardTitle}>{shareLabel ? plan.name : saved ? t.planSaved : t.savePlanQuestion}</Text>
      <Text style={styles.foodName}>{plan.name}</Text>
      <View style={styles.pills}>
        <Pill label={tp.levels[plan.level]} />
        <Pill label={tp.goals[plan.goal]} />
        <Pill label={tp.perWeek(plan.daysPerWeek)} />
      </View>
      {plan.days.map((d) => (
        <View key={d.id} style={styles.planDay}>
          <Text style={styles.foodName}>{d.name}</Text>
          {d.exercises.map((e) => (
            <Text key={e.name} style={styles.foodMeta}>
              • {e.name}: {e.sets} × {e.reps}
            </Text>
          ))}
        </View>
      ))}
      {plan.notes !== '' && <Text style={styles.foodMeta}>{plan.notes}</Text>}
      {saved ? (
        <Link href={TRAINING_PLAN_HREF} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.planLink}>{t.seeTrainingPlan} →</Text>
          </Pressable>
        </Link>
      ) : (
        <>
          <View style={styles.cardButtons}>
            <Button label={shareLabel ?? t.save} variant="dark" style={styles.flex} onPress={onSave} />
            <Button label={t.edit} variant="outline" style={styles.flex} onPress={onEdit} />
          </View>
          <Text style={styles.foodMeta}>{t.editPlanHint}</Text>
        </>
      )}
    </View>
  );
}

/** Grøn bekræftelse med flueben-ikon, fx "Tilføjet til din vitaminliste". */
function AddedNote({ text }: { text: string }) {
  return (
    <View style={styles.addedRow}>
      <Icon name="check" size={15} color={colors.success} />
      <Text style={styles.addedText}>{text}</Text>
    </View>
  );
}

/** Coachens vitamin-forslag: "Tilføj"/"Opdatér" pr. vitamin og "Tilføj alle", når der er flere. */
function SupplementButtons({
  suggestions,
  done,
  onDone,
}: {
  suggestions: SupplementSuggestion[];
  done: string[];
  onDone: (names: string[]) => void;
}) {
  const t = tr.supplements;
  const { list } = useSupplements();
  const open = suggestions.filter((s) => !done.includes(s.name));
  const describe = (s: SupplementSuggestion) =>
    [s.name, [s.amount, s.clock ? t.atClock(s.clock) : t.times[s.time].toLowerCase()].filter(Boolean).join(', ')].join(' – ');

  const apply = async (items: SupplementSuggestion[]) => {
    const names: string[] = [];
    for (const s of items) if (await upsertSupplement(s, 'coach')) names.push(s.name);
    if (names.length > 0) onDone(names);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {suggestions.map((s) =>
        done.includes(s.name) ? (
          <AddedNote key={s.name} text={t.saved(s.name)} />
        ) : (
          <Button
            key={s.name}
            label={findByName(list, s.name) ? t.update(describe(s)) : t.addSuggestion(describe(s))}
            variant="outline"
            onPress={() => apply([s])}
          />
        ),
      )}
      {open.length >= 2 && <Button label={t.addAll(open.length)} icon="check" onPress={() => apply(open)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  viewSwitch: { paddingBottom: spacing.sm },
  bodyPrivacy: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md },
  bodyPrivacyText: { fontSize: 13, lineHeight: 20, color: colors.text },
  fill: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, backgroundColor: colors.background },
  emptyText: { fontSize: 16, lineHeight: 24, color: colors.textMuted },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  messageGroup: { gap: spacing.sm },
  bubbleUser: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    backgroundColor: colors.accent,
    borderRadius: 20,
    borderBottomRightRadius: 6,
    padding: 12,
  },
  coachRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  exerciseBox: { gap: 6, backgroundColor: colors.card, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: colors.border },
  exerciseTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  exerciseHint: { fontSize: 12, color: colors.textMuted },
  exerciseChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  exerciseChip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.lavender, justifyContent: 'center' },
  exerciseChipText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  addedText: { fontSize: 14, fontWeight: '600', color: colors.success, paddingVertical: 6 },
  bubbleCoach: {
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '86%',
    backgroundColor: colors.card,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    padding: 12,
  },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF' },
  profileCard: {
    alignSelf: 'flex-start',
    width: '92%',
    backgroundColor: colors.lavender,
    borderRadius: radius.md,
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cardButtons: { flexDirection: 'row', gap: spacing.sm },
  planCard: {
    alignSelf: 'flex-start',
    width: '92%',
    backgroundColor: colors.mint,
    borderRadius: radius.md,
    padding: 14,
    gap: 2,
  },
  foodCard: {
    alignSelf: 'flex-start',
    width: '92%',
    backgroundColor: colors.mint,
    borderRadius: radius.md,
    padding: 14,
    gap: 8,
  },
  planDay: { backgroundColor: colors.card, borderRadius: radius.sm, padding: 10, gap: 2 },
  foodRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  foodName: { fontSize: 15, fontWeight: '600' },
  foodMeta: { fontSize: 13, color: colors.textMuted },
  foodKcal: { fontSize: 15, fontWeight: '600' },
  foodTotal: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  coachHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ringEnd },
  statusText: { fontSize: 13, color: colors.accentDark },
  suggestTitle: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '500' },
  planLink: { fontSize: 15, fontWeight: '600', color: colors.accentDark },
  error: { fontSize: 15, color: colors.error, marginTop: spacing.sm },
  micOn: { backgroundColor: '#D9534F' },
  micHint: { fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingHorizontal: spacing.lg },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: 24,
    ...shadow,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    paddingHorizontal: 10,
    paddingTop: 13,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
  },
  bubbleImage: { width: 200, height: 200, borderRadius: 14, marginBottom: 8 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
  },
  previewImage: { width: 56, height: 56, borderRadius: 12 },
  photoTip: { marginHorizontal: spacing.md, padding: 12, gap: spacing.sm, borderRadius: radius.md, backgroundColor: colors.accentTint },
  photoTipText: { fontSize: 14, lineHeight: 20, color: colors.text },
  photoChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  photoChip: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.card, justifyContent: 'center' },
  photoChipText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  previewRemove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  photoButton: {
    width: MIN_TOUCH + 8,
    height: MIN_TOUCH + 8,
    borderRadius: 18,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundButton: {
    width: MIN_TOUCH + 8,
    height: MIN_TOUCH + 8,
    borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundButtonText: { fontSize: 20, color: '#FFFFFF', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  addedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
