/**
 * Genkend en maskine ud fra et foto (eller et navn) med brugerens egen AI,
 * og foreslå hvordan den passer ind i træningsplanen.
 */
import { getReplyLanguage } from '../ai/language';
import { extractJson } from '../meal-plan/parse';
import type { TrainingPlan } from '../training/plan';
import { MUSCLES, type Muscle } from './library';
import { parseGuide, type ExerciseGuide } from './guide';

export interface MachineResult {
  /** Navn på brugerens sprog. */
  name: string;
  /** Almindeligt engelsk navn – til billeder og video. */
  en: string;
  muscles: Muscle[];
  guide: ExerciseGuide;
  /** Id på det pas, coachen foreslår (eller null). */
  dayId: string | null;
  sets: number;
  reps: string;
  restSec: number;
}

export type MachineReply = { found: true; result: MachineResult } | { found: false; reply: string };

export function buildMachineSystemPrompt(plan: TrainingPlan | null): string {
  const language = getReplyLanguage();
  const days = plan
    ? plan.days.map((d) => `${d.id}: ${d.name} (${d.focus}) – ${d.exercises.map((e) => e.name).join(', ')}`).join('\n')
    : 'Brugeren har ingen træningsplan.';
  return [
    'Du er en erfaren personlig træner i et fitnesscenter.',
    'Brugeren viser et billede af en træningsmaskine eller et redskab, eller skriver navnet.',
    'Find ud af, hvilken maskine/øvelse det er. Er du i tvivl, så vælg den mest almindelige øvelse på maskinen.',
    'Kan du ikke se en træningsmaskine, så sig det venligt og bed om et nyt billede.',
    `Skriv alle tekster på ${language}. Kort og sikkert for en almindelig motionist.`,
    'Brugerens træningsplan (id: navn):',
    days,
    'Vælg det pas, øvelsen passer bedst til, og foreslå sæt, gentagelser og pause som i resten af planen.',
    '',
    'Svar KUN med JSON i ét af disse formater:',
    '{"found":true,"name":"Benpres","en":"Leg Press","muscles":["quadriceps","glutes"],"steps":["3–5 korte trin"],"avoid":["2–3 typiske fejl"],"dayId":"legs","sets":3,"reps":"10–12","restSec":90}',
    '{"found":false,"reply":"kort forklaring til brugeren"}',
    `muscles er nogle af: ${MUSCLES.join(', ')}. dayId er et id fra planen eller null.`,
  ].join('\n');
}

export function parseMachineReply(text: string, plan: TrainingPlan | null): MachineReply {
  let raw: unknown;
  try {
    raw = extractJson(text);
  } catch {
    return { found: false, reply: text.trim() };
  }
  if (typeof raw !== 'object' || raw === null) return { found: false, reply: '' };
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '';
  const guide = parseGuide(o);
  if (o.found !== true || !name || !guide) {
    return { found: false, reply: typeof o.reply === 'string' ? o.reply.trim() : '' };
  }
  const dayId = typeof o.dayId === 'string' && plan?.days.some((d) => d.id === o.dayId) ? o.dayId : null;
  const sets = typeof o.sets === 'number' && o.sets >= 1 && o.sets <= 10 ? Math.round(o.sets) : 3;
  const reps =
    typeof o.reps === 'number' ? String(Math.round(o.reps)) : typeof o.reps === 'string' && o.reps.trim() ? o.reps.trim().slice(0, 20) : '10–12';
  const restSec = typeof o.restSec === 'number' && o.restSec >= 0 && o.restSec <= 600 ? Math.round(o.restSec) : 90;
  const muscles = Array.isArray(o.muscles)
    ? o.muscles.filter((m): m is Muscle => (MUSCLES as readonly string[]).includes(m as string)).slice(0, 4)
    : [];
  return {
    found: true,
    result: {
      name,
      en: typeof o.en === 'string' ? o.en.trim().slice(0, 80) : '',
      muscles,
      guide,
      dayId: dayId ?? plan?.days[0]?.id ?? null,
      sets,
      reps,
      restSec,
    },
  };
}

/** Lægger øvelsen til et pas i planen (eller opdaterer den, hvis den allerede er der). */
export function addExerciseToPlan(
  plan: TrainingPlan,
  dayId: string,
  exercise: { name: string; en?: string; ref?: string; sets: number; reps: string; restSec: number },
): TrainingPlan {
  return {
    ...plan,
    days: plan.days.map((d) => {
      if (d.id !== dayId) return d;
      const rest = d.exercises.filter((e) => e.name.trim().toLowerCase() !== exercise.name.trim().toLowerCase());
      return { ...d, exercises: [...rest.slice(0, 14), { ...exercise }] };
    }),
  };
}
