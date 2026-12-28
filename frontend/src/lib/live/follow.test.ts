import { beforeEach, expect, it, vi } from 'vitest';
import { wants } from '../skills';
import { followed, talkedAbout, weatherTopic } from './follow';
import { moneyAsked } from './money';
import { sportAsked } from './sport';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => void vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' }));
it('leaves a sentence alone when nothing was asked before', () => expect(followed('Und morgen', NOW)).toBe('Und morgen'));
it('goes on with the weather', () => {
  talkedAbout(weatherTopic('Wie wird das Wetter morgen in Köln', 'Köln'), NOW);
  expect(followed('Und übermorgen', NOW)).toBe('Wie wird das Wetter übermorgen in Köln');
  expect(followed('Und in Hamburg', NOW)).toBe('Wie wird das Wetter morgen in Hamburg');
  expect(wants(followed('Und in Hamburg', NOW))).toEqual({ kind: 'weather', query: 'Hamburg' });
  expect(followed('Mach das Licht an', NOW)).toBe('Mach das Licht an');
  expect(followed('Und morgen', new Date(NOW.getTime() + 200_000))).toBe('Und morgen');
});
it('goes on with your day, football and coins', () => {
  talkedAbout({ kind: 'agenda' }, NOW);
  expect(wants(followed('Und morgen', NOW))?.kind).toBe('agenda');
  talkedAbout({ kind: 'next' }, NOW);
  expect(sportAsked(followed('Und Bayern', NOW), NOW)).toEqual({ kind: 'next', team: 'Bayern' });
  talkedAbout({ kind: 'last' }, NOW);
  expect(sportAsked(followed('Und der BVB', NOW), NOW)).toEqual({ kind: 'last', team: 'Dortmund' });
  talkedAbout({ kind: 'coin' }, NOW);
  expect(moneyAsked(followed('Und Ethereum', NOW))).toMatchObject({ kind: 'coin', query: 'ethereum' });
});
