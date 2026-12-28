import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { dayAsked } from './live/days';
import { skyAsked } from './live/sky';
import { quick } from './quick';
import { wants } from './skills';
import { moved, wantsFace } from './skullMoves';
import { standard } from './slang';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (said: string) => { const text = standard(said); return (chain(text, NOW, false) ?? [intent(text, NOW)])[0]; };
const says = (said: string) => instant(standard(said), 'Boss')?.text;

it.each([
  ['Morgen früh um halb sieben wecken bitte', { action: 'alarm', hour: 6, minute: 30 }],
  ['Ich will um 15 Uhr geweckt werden', { action: 'alarm', hour: 15, minute: 0 }],
  ['Lass mich bis 9 schlafen', { action: 'alarm', hour: 9, minute: 0 }],
  ['Ich mach ein Nickerchen 20 Minuten', { action: 'alarm', hour: 14, minute: 20 }],
  ['Welche Erinnerungen hab ich', { action: 'pending', kind: 'reminder' }],
  ['Setz einen Countdown auf 3 Minuten', { action: 'timer', number: 180 }],
  ['Was muss ich noch einkaufen', { action: 'todos', kind: 'shopping' }],
  ['Neue Einkaufsliste', { action: 'todoclear', kind: 'shopping' }],
  ['Zug nach Hamburg', { action: 'route', kind: 'transit', text: 'Hamburg' }],
  ['Wann geht der Zug nach Hamburg', { action: 'route', kind: 'transit', text: 'Hamburg' }],
  ['Flug nach Mallorca', { action: 'web', text: 'Flug nach Mallorca' }],
])('%s', (said, want) => expect(first(said)).toMatchObject(want));

it.each([
  ['Was sind 19 Prozent Mehrwertsteuer von 100', /19/],
  ['Wie viel sind 10 Euro die Stunde im Monat', /1\.733 Euro/],
  ['Wie viele MB hat ein GB', /1\.000/],
  ['Wie viel ist 5 Fuß 11 in Zentimeter', /180 Zentimeter/],
  ['Setz die Kapuze ab', /Kapuze/],
])('%s', (said, want) => expect(says(said)).toMatch(want));

it('answers from what it was told', () => {
  localStorage.setItem('ultron.phone.memory', JSON.stringify(['meine Schuhgröße ist 43', 'dass mein Spind die Nummer 12 hat']));
  expect(says('Was ist meine Schuhgröße')).toBe('Deine Schuhgröße ist 43.');
  expect(says('Was ist meine Blutgruppe')).toBeUndefined();
});
it('knows the place without the time, holidays and a whole week', () => {
  expect(wants('Wetter in Mallorca nächste Woche')).toEqual({ kind: 'weather', query: 'Mallorca' });
  expect(skyAsked('Wie wird das Wetter an Silvester', '', NOW).day.getDate()).toBe(31);
  expect(dayAsked('Zeig mir meine Termine diese Woche', NOW)).toBe('week');
  expect(quick('Wie viel Uhr ist es in Kalifornien', true)).toMatch(/^In Kalifornien/);
});
it('looks where you say', () => {
  expect(wantsFace('Schau nach links')?.move).toBe('left');
  expect(wantsFace('Guck mal nach rechts')?.move).toBe('right');
  expect(wantsFace('Schau nach oben')?.move).toBe('up');
  expect(wantsFace('Schau nach unten')?.move).toBe('down');
  expect(wantsFace('Schau nach dem Wetter')).toBeNull();
  expect([moved('left', 1).yaw > 0, moved('right', 1).yaw < 0, moved('up', 1).pitch < 0]).toEqual([true, true, true]);
});
