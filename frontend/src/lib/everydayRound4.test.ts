import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alsoTo, forgetLetter, wrote } from './alsoTo';
import type { Command } from './commands';
import { chain } from './chain';
import { instant } from './instant';
import { moon, moonAge } from './instant/moon';
import { riddle } from './instant/riddle';
import { intent } from './intent';
import { quick } from './quick';

const NOW = new Date(2026, 11, 28, 14, 0); // a Monday
beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  forgetLetter();
});
const first = (said: string) => chain(said, NOW)?.map(({ lang: _lang, ...rest }) => rest);

describe('one more reader', () => {
  const letter: Command = { action: 'message', kind: 'whatsapp', who: 'Mama', text: 'Ich komme später', lang: 'de' };
  it.each([['Und Papa auch', 'Papa'], ['Schreib das auch Papa', 'Papa'], ['Schick das auch an Lisa', 'Lisa'], ['Das Gleiche an Max', 'Max']])('%s', (said, who) => {
    expect(alsoTo(said)).toBeNull();
    wrote(letter);
    expect(alsoTo(said)).toEqual({ ...letter, who });
    expect(first(said)?.[0]).toMatchObject({ who, text: 'Ich komme später' });
  });
  it('is only for a while, and only for people', () => {
    wrote(letter, 0);
    expect(alsoTo('Und Papa auch', 11 * 60_000)).toBeNull();
    wrote(letter);
    expect([alsoTo('Ich auch'), alsoTo('Mach das Licht auch aus')]).toEqual([null, null]);
  });
});
it('knows the moon', () => {
  expect(moonAge(new Date(Date.UTC(2025, 0, 29, 12, 36)))).toSatisfy((d: number) => d < 0.7 || d > 28.8); // new moon
  expect(Math.abs(moonAge(new Date(Date.UTC(2025, 2, 14, 6, 55))) - 14.77)).toBeLessThan(0.8); // full moon
  expect(moon('Ist heute Vollmond?', NOW)).toMatch(/Vollmond/);
  expect(moon('Welche Mondphase ist heute?', NOW)).toMatch(/^Gerade: /);
});
it('asks a riddle and knows the answer', () => {
  expect(riddle('Gib mir ein Rätsel', () => 0)).toMatch(/Zähne/);
  expect(riddle('Wie wird das Wetter')).toBeNull();
  expect(riddle('Ein Kamm')).toMatch(/^Richtig/);
  expect(riddle('Ein Kamm')).toBeNull();
  riddle('Rätsel', () => 0);
  expect(riddle('Ich gebe auf')).toBe('Ein Kamm.');
});
it('keeps what you tell about others and yourself', () => {
  expect(instant('Wann hat Mama Geburtstag', '')).toBeNull(); // the address book knows
  instant('Mama hat am 4. April Geburtstag', '');
  expect(instant('Wann hat Mama Geburtstag', '')?.text).toMatch(/^Mama hat am 4\. April Geburtstag/);
  instant('Mein Auto hat das Kennzeichen B AB 123', '');
  expect(instant('Was ist mein Kennzeichen', '')?.text).toBe('B AB 123.');
  expect(instant('Ich bin Vegetarier', '')?.text).toMatch(/gemerkt/i);
});
describe('orders', () => {
  it.each([
    ['Sag mir in 10 Minuten Bescheid', [{ action: 'timer', number: 600, text: '' }]],
    ['Sag mir um 5 Bescheid dass ich los muss', [{ action: 'remindon', date: '2026-12-28T17:00', text: 'Du musst los' }]],
    ['Speicher Max Nummer 01701234567', [{ action: 'addcontact', who: 'Max', text: '01701234567' }]],
    ['Zeig mir meine Kontakte', [{ action: 'open', text: 'Kontakte' }]],
  ])('%s', (said, want) => expect(first(said) ?? [intent(said, NOW)].map((c) => c && (({ lang: _lang, ...rest }) => rest)(c))).toEqual(want));
  it('asks how long', () => expect(first('Stell einen Nudel Timer')?.[0].text).toMatch(/Wie lange/));
});
it('says the date of a day, and lets it go', () => {
  expect(quick('Egal', true)).toBe('Okay.');
  expect(instant('Welches Datum ist nächsten Freitag', '')?.text).toMatch(/Freitag, der 1\. Januar|Freitag, der 8\. Januar/);
});
