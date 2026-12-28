import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { maths } from './instant/maths';
import { stopwatch } from './instant/stopwatch';
import { intent } from './intent';
import { wikiAsked } from './live/wiki';
import { wants } from './skills';
import { wantsShow } from './windows/show';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (said: string) => (chain(said, NOW, false) ?? [intent(said, NOW)])[0];
const says = (said: string) => instant(said, 'Boss')?.text ?? null;

it.each([
  ['Ist 17 eine Primzahl?', 'Ja, 17 ist eine Primzahl.'],
  ['Ist 91 eine Primzahl', 'Nein, 91 ist 7 mal 13.'],
  ['Was ist die Quersumme von 12345', 'Die Quersumme ist 15.'],
  ['Was ist 5 Fakultät', 'Das ist 120.'],
  ['Durchschnitt von 3, 5 und 10', 'Der Durchschnitt ist 6.'],
  ['Runde 3,14159 auf 2 Stellen', 'Gerundet: 3,14.'],
  ['Runde 2,5', 'Gerundet: 3.'],
  ['Wandle 255 in binär um', 'Binär: 11111111.'],
  ['Was ist 2026 in römischen Zahlen', 'Römisch: MMXXVI.'],
  ['Wie schnell ist 100 km/h in Meilen', 'Das sind 62,1 Meilen pro Stunde.'],
])('%s', (said, want) => expect(maths(said)).toBe(want));

it('finds the news, not an encyclopedia', () => {
  for (const said of ['Was sind die Nachrichten', 'Was gibts Neues', 'Lies mir die Nachrichten vor', 'Was steht in den Nachrichten']) {
    expect([said, wikiAsked(said), wants(said)]).toEqual([said, null, { kind: 'news', query: '' }]);
  }
  expect(wants('Was gibts Neues in Köln')).toEqual({ kind: 'news', query: 'Köln' });
  expect(wants('Was gibt es Neues von Apple')).toEqual({ kind: 'news', query: 'Apple' });
  expect(wikiAsked('Erzähl mir was über Napoleon')).toBe('Napoleon');
  expect(wikiAsked('Erzähl mir etwas über die Titanic')).toBe('Titanic');
  expect(wikiAsked('Erzähl mir was über dich')).toBeNull();
});
describe('lists', () => {
  it.each([
    ['Aufgabe Müll rausbringen erledigt', { action: 'tododone', text: 'Müll rausbringen' }],
    ['Ich hab Milch gekauft', { action: 'tododone', text: 'Milch' }],
    ['Aufgabe Müll rausbringen', { action: 'todo', text: 'Müll rausbringen' }],
    ['Mach laut damit ich mein Handy finde', { action: 'volume', number: 100 }],
  ])('%s', (said, want) => expect(first(said)).toMatchObject(want));
});
it('knows your birthday in other words', () => {
  says('Ich habe am 3. Mai 2005 Geburtstag');
  expect(says('In wie vielen Tagen ist mein Geburtstag')).toMatch(/^Am 3\. Mai, noch/);
  expect(says('Wie alt werde ich')).toMatch(/^Am 3\. Mai wirst du \d\d\.$/);
});
it('puts the stopwatch back', () => {
  stopwatch('Starte die Stoppuhr');
  expect(stopwatch('Stell die Stoppuhr auf null')).toMatch(/neu gestartet|Null/);
});
it('is good company', () => {
  for (const said of ['Hallo wie gehts', 'Bist du böse', 'Ich geh schlafen', 'Ich bin wieder da', 'Ich komme gleich wieder', 'Danke Reaper das war gut', 'Bleib wach', 'Hör zu']) expect([said, says(said) !== null]).toEqual([said, true]);
});
it('shows plans in windows', () => {
  for (const said of ['Mach mir einen Trainingsplan', 'Erstell mir eine Tabelle mit den Planeten', 'Schreib mir eine Packliste für den Urlaub']) expect([said, !!wantsShow(said)]).toEqual([said, true]);
  expect(wantsShow('Schreib mir einen Brief')).toBeFalsy();
});
