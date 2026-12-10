/**
 * Figuren til en øvelse i appen. Planens øvelser har navnet på brugerens sprog,
 * så vi slår det engelske skabelonnavn op på tværs af alle fire sprog.
 */
import { ar } from '@/i18n/strings/ar';
import { da } from '@/i18n/strings/da';
import { en } from '@/i18n/strings/en';
import { sv } from '@/i18n/strings/sv';
import type { LibraryExercise } from '@/lib/exercises/library';

import { motionFor } from './motion-for';
import type { MotionId } from './poses';

let toId: Map<string, string> | null = null;

/** Skabelonøvelsens id ud fra navnet på et af de fire sprog (fx "Dødløft" → "deadlift"). */
export function templateIdFor(name: string): string | undefined {
  if (!toId) {
    toId = new Map();
    for (const lang of [da, sv, en, ar]) {
      for (const [id, text] of Object.entries(lang.templateText.exercises as Record<string, string>)) {
        toId.set(text.trim().toLowerCase(), id);
      }
    }
  }
  return toId.get(name.trim().toLowerCase());
}

function englishName(name: string): string | undefined {
  const id = templateIdFor(name);
  return id ? (en.templateText.exercises as Record<string, string>)[id] : undefined;
}

export function exerciseMotion(
  e: { name: string; en?: string },
  lib?: LibraryExercise | null,
  sport?: string | null,
): MotionId {
  return motionFor({
    name: e.name,
    en: [lib?.name, e.en, englishName(e.name)].filter(Boolean).join(' '),
    primary: lib?.primary,
    category: lib?.category,
    sport,
  });
}
