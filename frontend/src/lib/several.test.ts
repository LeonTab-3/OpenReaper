import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { several, together } from './several';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' }));
const times = (said: string) => several(said, NOW)?.map((c) => `${c.action} ${c.hour}:${c.minute}`);

describe('several alarms', () => {
  it.each([
    ['Stell mir drei Wecker um 6, 6:10 und 6:20', ['alarm 6:0', 'alarm 6:10', 'alarm 6:20']],
    ['Weck mich um sechs und um halb sieben', ['alarm 6:0', 'alarm 6:30']],
    ['Reaper, Wecker um 7 und 7:30', ['alarm 7:0', 'alarm 7:30']],
    ['Stell den Wecker auf 7 Uhr und auf 8 Uhr', ['alarm 7:0', 'alarm 8:0']],
    ['Weck mich morgen um 6 und um 7', ['alarm 6:0', 'alarm 7:0']],
  ])('%s', (said, want) => expect(times(said)).toEqual(want));
  it('keeps the days', () => expect(several('Weck mich werktags um 6 und 6:15', NOW)?.map((c) => c.days)).toEqual([[2, 3, 4, 5, 6], [2, 3, 4, 5, 6]]));
});
it('starts two timers, but one of an hour and a half stays one', () => {
  expect(several('Stell einen Timer auf 10 Minuten und einen auf 20 Minuten', NOW)?.map((c) => c.number)).toEqual([600, 1200]);
  expect(several('Timer auf 1 Stunde und 30 Minuten', NOW)).toBeNull();
});
it('reminds twice of the same', () => {
  const got = several('Erinnere mich morgen früh und morgen Abend an die Tabletten', NOW);
  expect(got?.map((c) => [c.date?.slice(0, 10), c.text])).toEqual([['2026-12-29', got?.[0].text], ['2026-12-29', got?.[0].text]]);
  expect(got?.[0].text).toMatch(/Tabletten/);
  expect(got?.[0].date).not.toBe(got?.[1].date);
});
it('reminds every few hours while you are awake', () => {
  expect(several('Erinnere mich alle zwei Stunden ans Trinken', NOW)?.map((c) => c.hour)).toEqual([8, 10, 12, 14, 16, 18, 20]);
  expect(several('Erinner mich alle 3 Stunden an die Tropfen von 9 bis 18 Uhr', NOW)?.map((c) => [c.hour, c.text])).toEqual([[9, 'die Tropfen'], [12, 'die Tropfen'], [15, 'die Tropfen'], [18, 'die Tropfen']]);
});
it.each(['Weck mich um 6', 'Weck mich um 6 und mach das Licht an', 'Stell den Wecker auf 6 und erinner mich an Milch', 'Erinnere mich morgen an Brot und Milch', 'Erinner mich morgen um 9 an Mama und Papa', 'Weck mich in einer Stunde und 10 Minuten', 'Warum haben wir zwei Wecker und drei Uhren'])('leaves %s alone', (said) => expect(several(said, NOW)).toBeNull());
it('is asked first', () => expect(chain('Weck mich um sechs und um halb sieben', NOW)).toHaveLength(2));
it('says it in one sentence', () => {
  expect(together(['Wecker auf 6:00 Uhr gestellt.', 'Wecker auf 6:10 Uhr gestellt.', 'Wecker auf 6:20 Uhr gestellt.'])).toBe('Wecker auf 6:00, 6:10 und 6:20 Uhr gestellt.');
  expect(together(['Timer läuft: 10 Minuten.', 'Timer läuft: 20 Minuten.'])).toBe('Timer läuft: 10 Minuten und 20 Minuten.');
  expect(together(['Pausiert.', 'Lauter.'])).toBe('Pausiert. Lauter.');
});
