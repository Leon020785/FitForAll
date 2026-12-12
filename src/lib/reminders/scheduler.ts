// Lint kan ikke følge pakkens `export *`, så AndroidImportance/IosAuthorizationStatus ses fejlagtigt som manglende.
/* eslint-disable import/namespace */
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { parseStoredProfile } from '@/lib/profile-storage';
import { validateProfile } from '@/lib/profile-validation';
import { parseSupplements, SUPPLEMENTS_KEY } from '@/lib/supplements';
import { parseWeekdays } from '@/lib/training/schedule';
import { GLASS_ML, parseWaterMl, waterGoalMl, waterKey } from '@/lib/water';

import { parseSettings, planReminders, toExpoWeekday, type PlannedReminder, type ReminderSettings, type Trigger } from './plan';

/**
 * Lægger påmindelserne ind i telefonen (lokale notifikationer – intet sendes til en server).
 * Alt, appen selv har lagt ind, har id'er der starter med "ffa-", så andet ikke røres.
 */
export const SETTINGS_KEY = 'reminders_v1';
const PREFIX = 'ffa-';
const CHANNEL = 'reminders';

// Vis påmindelser, også når appen er åben.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function loadReminderSettings(): Promise<ReminderSettings> {
  return parseSettings(await getValue(SETTINGS_KEY).catch(() => null));
}

export async function saveReminderSettings(s: ReminderSettings): Promise<void> {
  await setValue(SETTINGS_KEY, JSON.stringify(s)).catch(() => undefined);
  requestReminderSync();
}

const anyOn = (s: ReminderSettings) => s.vitamins || s.water.on || s.training.on || s.meals.on || s.custom.length > 0;

/** Spørger om lov første gang. Giver true, hvis appen må vise påmindelser. */
export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: tr.reminders.channel,
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => undefined);
  }
  const allowed = (p: Notifications.NotificationPermissionsStatus) => {
    const ios = p.ios?.status;
    if (ios !== undefined) {
      return ios === Notifications.IosAuthorizationStatus.AUTHORIZED || ios === Notifications.IosAuthorizationStatus.PROVISIONAL;
    }
    return p.granted;
  };
  const current = await Notifications.getPermissionsAsync();
  if (allowed(current)) return true;
  if (!current.canAskAgain) return false;
  return allowed(await Notifications.requestPermissionsAsync());
}

function toTrigger(t: Trigger): Notifications.NotificationTriggerInput | null {
  const channelId = Platform.OS === 'android' ? CHANNEL : undefined;
  if (t.kind === 'daily') return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, channelId };
  if (t.kind === 'weekly') {
    return { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: toExpoWeekday(t.weekday), hour: t.hour, minute: t.minute, channelId };
  }
  if (t.date.getTime() <= Date.now()) return null;
  return { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.date, channelId };
}

/** Erstatter alle appens påmindelser med den nye liste. */
async function apply(list: PlannedReminder[]): Promise<void> {
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    existing.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const r of list) {
    const trigger = toTrigger(r.trigger);
    if (!trigger) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${r.id}`,
      content: { title: r.title, body: r.body, data: { url: r.url } },
      trigger,
    }).catch(() => undefined);
  }
}

async function readInput() {
  const [settings, suppRaw, daysRaw, planRaw] = await Promise.all([
    loadReminderSettings(),
    getValue(SUPPLEMENTS_KEY).catch(() => null),
    getValue('training_days_v1').catch(() => null),
    getValue('meal_plan').catch(() => null),
  ]);
  const water = parseWaterMl(await getValue(waterKey(todayKey())).catch(() => null));

  let body: { sex: 'male' | 'female'; ageYears: number } | null = null;
  try {
    const stored = parseStoredProfile(SecureStore.getItem('profile_v1'));
    const v = stored ? validateProfile(stored.values) : null;
    if (v?.ok) body = { sex: v.body.sex, ageYears: v.body.ageYears };
  } catch {
    // Uden profil bruges standardmålet for vand.
  }

  let meals: { slot: string; time?: string; dish: string }[] = [];
  try {
    const o = planRaw ? (JSON.parse(planRaw) as { plan?: { meals?: { slot: string; time?: string; options: { name: string }[] }[] }; selected?: Record<number, number> }) : null;
    meals = (o?.plan?.meals ?? []).map((m, i) => ({
      slot: (tr.plan.slots as Record<string, string>)[m.slot] ?? m.slot,
      time: m.time,
      dish: m.options[o?.selected?.[i] ?? 0]?.name ?? m.options[0]?.name ?? '',
    }));
  } catch {
    meals = [];
  }

  const t = tr.reminders;
  return {
    settings,
    now: new Date(),
    vitamins: parseSupplements(suppRaw),
    water: { glassesToday: Math.floor(water / GLASS_ML), goalGlasses: Math.round(waterGoalMl(body) / GLASS_ML) },
    trainingDays: parseWeekdays(daysRaw),
    nextSession: null,
    meals,
    texts: {
      vitaminTitle: t.vitaminTitle,
      vitaminBody: t.vitaminBody,
      waterTitle: t.waterTitle,
      waterToday: t.waterToday,
      waterGeneric: t.waterGeneric,
      trainingTitle: t.trainingTitle,
      trainingBody: t.trainingBody,
      mealTitle: t.mealTitle,
      mealBody: t.mealBody,
      customTitle: t.customTitle,
    },
  };
}

/** Regner påmindelserne ud igen og lægger dem ind. Kaldes ved start og når data ændres. */
export async function syncReminders(): Promise<void> {
  try {
    const input = await readInput();
    if (!anyOn(input.settings)) {
      await apply([]);
      return;
    }
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return;
    await apply(planReminders(input));
  } catch {
    // Påmindelser må aldrig vælte appen.
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** Samler mange ændringer (fx flere glas vand) til én opdatering. */
export function requestReminderSync(): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    syncReminders();
  }, 1500);
}
