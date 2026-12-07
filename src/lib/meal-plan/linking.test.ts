import type { FoodEntry } from '../food-log/food-log';
import { clearReplaced, emptyLinks, linkEntry, mealStatus, parseLinks, replacedEntries, suggestMeal, unlinkedEntries } from './linking';
import type { MealPlan } from './types';

const entry = (id: string, time: string, source: FoodEntry['source'] = 'ai'): FoodEntry => ({
  id, name: id, amount: '', kcal: 300, proteinG: 10, carbsG: 30, fatG: 10, time, source,
});

const plan = {
  targetKcal: 2000,
  meals: [
    { slot: 'breakfast', time: '07:30', options: [] },
    { slot: 'lunch', time: '12:00', options: [] },
    { slot: 'dinner', time: '18:30', options: [] },
  ],
} as unknown as MealPlan;

describe('linking', () => {
  it('status: planlagt, noget andet og åben', () => {
    const entries = [entry('a', '07:40', 'plan'), entry('b', '12:10')];
    let links = emptyLinks(3);
    links = { ...links, eaten: ['a', null, null] };
    links = linkEntry(links, 'b', 1);
    expect(mealStatus(0, links, entries)).toBe('plan');
    expect(mealStatus(1, links, entries)).toBe('other');
    expect(mealStatus(2, links, entries)).toBe('open');
    expect(replacedEntries(1, links, entries).map((e) => e.id)).toEqual(['b']);
  });

  it('slettede linjer tæller ikke', () => {
    const links = linkEntry(emptyLinks(3), 'væk', 1);
    expect(mealStatus(1, links, [])).toBe('open');
  });

  it('ukoblede linjer: ikke fra planen og ikke ekstra', () => {
    const entries = [entry('p', '07:00', 'plan'), entry('x', '10:00'), entry('y', '15:00')];
    const links = linkEntry(emptyLinks(3), 'x', null);
    expect(unlinkedEntries(links, entries).map((e) => e.id)).toEqual(['y']);
  });

  it('foreslår måltidet på samme tid af dagen, ellers det første åbne', () => {
    const entries = [entry('f', '12:30')];
    expect(suggestMeal(entries[0], plan, emptyLinks(3), entries)).toBe(1);
    const late = entry('s', '15:30');
    expect(suggestMeal(late, plan, emptyLinks(3), [late])).toBe(0);
  });

  it('kobling flyttes, og clearReplaced gør det spiste til ekstra', () => {
    let links = linkEntry(emptyLinks(3), 'b', 0);
    links = linkEntry(links, 'b', 2);
    expect(links.replaced).toEqual([[], [], ['b']]);
    links = clearReplaced(links, 2);
    expect(links.replaced[2]).toEqual([]);
    expect(links.extra).toEqual(['b']);
  });

  it('parseLinks afviser forkert antal måltider', () => {
    expect(parseLinks({ eaten: [null], replaced: [[]], extra: [] }, 3)).toEqual(emptyLinks(3));
    expect(parseLinks({ eaten: ['a', null, null], replaced: [[], ['b'], []], extra: ['c'] }, 3).replaced[1]).toEqual(['b']);
  });
});
