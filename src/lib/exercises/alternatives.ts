/**
 * Alternative øvelser: andre øvelser, der træner de samme primære muskler –
 * fx lat pulldown → en anden pulldown-maskine eller pull-ups. Bruges, når maskinen
 * er optaget eller ikke findes i centret.
 */
import { allExercises, tokens, type LibraryExercise } from './library';

/** Ord, der siger noget om udstyr eller greb – ikke om selve bevægelsen. */
const NOT_MOVEMENT = new Set(['barbell', 'dumbbell', 'cable', 'machine', 'smith', 'leverage', 'grip', 'wide', 'close', 'medium', 'one', 'arm', 'single', 'alternating', 'seated', 'standing', 'lying', 'incline', 'decline', 'reverse', 'front', 'rear', 'kettlebell', 'band', 'with']);
const movementWords = (name: string) => tokens(name).filter((w) => w.length > 2 && !NOT_MOVEMENT.has(w));

/** Almindeligt udstyr i et fitnesscenter eller derhjemme – vises først. */
const COMMON_EQUIPMENT = ['machine', 'cable', 'body only', 'dumbbell', 'barbell', 'kettlebells'];
const STRENGTH_CATEGORIES = ['strength', 'powerlifting'];
const MAX_PER_EQUIPMENT = 2;

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function alternativesFor(ex: LibraryExercise, max = 6, pool: LibraryExercise[] = allExercises()): LibraryExercise[] {
  if (ex.primary.length === 0) return [];
  const moves = movementWords(ex.name);
  const scored = pool
    .filter((c) => c.id !== ex.id && STRENGTH_CATEGORIES.includes(c.category) && sameSet(c.primary, ex.primary))
    .map((c) => {
      const overlap = c.secondary.filter((m) => ex.secondary.includes(m)).length;
      const extra = c.secondary.filter((m) => !ex.secondary.includes(m)).length;
      const common = COMMON_EQUIPMENT.indexOf(c.equipment);
      // Samme bevægelse (fx "press", "pulldown", "squat") i navnet tæller meget.
      const sameMove = movementWords(c.name).filter((w) => moves.includes(w)).length;
      // Flest fælles hjælpemuskler først, så almindeligt udstyr, og et andet stykke udstyr er en fordel (mere at vælge imellem).
      const score = sameMove * 4 + overlap * 3 - extra + (common >= 0 ? 6 - common : -4) + (c.equipment !== ex.equipment ? 1 : 0);
      return { c, score };
    })
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name));

  // Højst 2 pr. slags udstyr, så listen viser forskellige muligheder.
  const perEquipment = new Map<string, number>();
  const out: LibraryExercise[] = [];
  for (const { c } of scored) {
    const n = perEquipment.get(c.equipment) ?? 0;
    if (n >= MAX_PER_EQUIPMENT) continue;
    perEquipment.set(c.equipment, n + 1);
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}
