import { enabledNews, NEWS, parseSeen, unseenNews, type NewsItem } from './whats-new';

const news: NewsItem[] = [
  { id: 'family', icon: 'people', enabled: false },
  { id: 'coach-actions', icon: 'sparkles', href: '/coach', enabled: true },
];

describe('whats-new', () => {
  it('viser kun nyheder, der er slået til og ikke set', () => {
    expect(unseenNews([], news).map((n) => n.id)).toEqual(['coach-actions']);
    expect(unseenNews(['coach-actions'], news)).toEqual([]);
  });

  it('enabledNews skjuler nyheder, der ikke er klar', () => {
    expect(enabledNews(news).map((n) => n.id)).toEqual(['coach-actions']);
  });

  it('parseSeen tåler skrald og ukendte id', () => {
    expect(parseSeen(null)).toEqual([]);
    expect(parseSeen('ikke json')).toEqual([]);
    expect(parseSeen('["coach-actions","findes-ikke",3]')).toEqual(['coach-actions']);
  });

  it('alle nyheder har et unikt id', () => {
    expect(new Set(NEWS.map((n) => n.id)).size).toBe(NEWS.length);
  });
});
