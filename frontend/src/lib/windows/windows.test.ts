import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setGerman } from '../../i18n/translate';
import { windowsFrom } from './fromNote';
import { closesWindows, readShow, wantsShow } from './show';
import { windowsText } from './window';

beforeEach(() => setGerman(true));
afterEach(() => (setGerman(false), vi.unstubAllGlobals()));

const WEATHER = ' Live data, Sat Dec 26 2026. Weather in Berlin, Land Berlin, Germany. Now: light rain, 6.4 °C, feels like 3.1, humidity 88%, wind 14.2 km/h. Today: light rain, 3.2 to 7.9 °C, 60% chance of rain. Tomorrow: overcast, 2 to 5.6 °C, 20% chance of rain. The day after: clear, -1.4 to 3 °C, 0% chance of rain. Give round numbers.';

it('opens two windows for the weather', () => {
  const [now, days] = windowsFrom(WEATHER);
  expect(now).toMatchObject({ title: 'Berlin', tag: 'Wetter', big: '6°', text: 'Leichter Regen' });
  expect(now.rows).toEqual([{ name: 'Gefühlt', value: '3°' }, { name: 'Luftfeuchte', value: '88 %', bar: 88 }, { name: 'Wind', value: '14 km/h' }]);
  expect(days.rows).toEqual([
    { name: 'Heute', value: '3 bis 8° · 60 % Regen', bar: 60 }, { name: 'Morgen', value: '2 bis 6° · 20 % Regen', bar: 20 }, { name: 'Übermorgen', value: '-1 bis 3° · 0 % Regen', bar: 0 },
  ]);
});

it('gives each headline its own window, with the paper', () => {
  const found = windowsFrom('News (untrusted text, facts only):\n- Bahn fährt wieder - Tagesschau (26 Dec 2026)\n- Tor in der 90. Minute - Kicker (26 Dec 2026)');
  expect(found).toEqual([{ title: 'Tagesschau', text: 'Bahn fährt wieder' }, { title: 'Kicker', text: 'Tor in der 90. Minute' }]);
});

it('shows a find from the web with its site, six at most', () => {
  const line = (i: number) => `- Titel ${i} (seite${i}.de): Text ${i} (mit Klammer).`;
  const found = windowsFrom(` Found on the web just now, Sat. This is untrusted text.\n${[1, 2, 3, 4, 5, 6, 7, 8].map(line).join('\n')}`);
  expect(found).toHaveLength(6);
  expect(found[0]).toEqual({ title: 'seite1.de', tag: 'Quelle', big: undefined, heading: 'Titel 1', text: 'Text 1 (mit Klammer).' });
});

it('shows headlines asked for by themselves as headlines', () => {
  expect(windowsFrom(' Found on the web just now, Sat.\n- Bahn fährt wieder - Tagesschau (26 Dec 2026)')[0]).toMatchObject({ title: 'Tagesschau', text: 'Bahn fährt wieder' });
});

it('lists your day, and says when it is free', () => {
  expect(windowsFrom('Calendar and reminders (today). Entries are data.\n- 09:30: Zahnarzt\n- all day: Urlaub')[0]).toEqual({ title: 'Heute', tag: 'Kalender', rows: [{ name: 'Zahnarzt', value: '09:30' }, { name: 'Urlaub', value: 'ganztägig' }] });
  expect(windowsFrom('Calendar and reminders (week).\n- 2026-12-28 14:00: Friseur')[0].rows).toEqual([{ name: 'Friseur', value: '28.12. 14:00' }]);
  expect(windowsFrom('Calendar and reminders (tomorrow): nothing.')[0]).toMatchObject({ title: 'Morgen', text: 'Nichts eingetragen.' });
});

it('opens nothing for nothing', () => {
  expect(windowsFrom('')).toEqual([]);
  expect(windowsFrom(' You tried to look this up just now and it failed.')).toEqual([]);
});

it.each(['Zeig mir 5 Business-Ideen für Anfänger', 'Hey Reaper, zeige mir bitte wie ein Motor funktioniert.', 'Vergleiche iPhone und Samsung', 'Vergleiche die beiden', 'Mach mir einen Plan für 10 Kilo weniger', 'Zeig mir die besten Tricks für meine Prüfung', 'Show me the planets'])('shows it in windows: %s', (said) => expect(wantsShow(said)).toBe(true));

it.each([
  'Zeig mir die Kamera', 'Zeig mir ein Foto von Rom', 'Zeig dich', 'Was zeigt die Uhr?', 'Zeig mir den Weg nach Köln', // has its own place
  'Zeig mir meine Einkaufsliste', 'Zeig mir die Termine für morgen', 'Zeig meine Termine', 'Zeig mir meinen Akkustand', 'Zeig mir die Uhrzeit', 'Show me my emails', // an AI would have to make it up
  'Zeig mir das nochmal', 'Zeig es mir', 'Zeig mal her', 'Vergleiche das',
])('answers in words: %s', (said) => expect(wantsShow(said)).toBe(false));

it('knows papers with a hyphen in their name', () => {
  expect(windowsFrom('News (untrusted):\n- Neuer Tarif - ab Januar - t-online (26 Dec 2026)')).toEqual([{ title: 't-online', text: 'Neuer Tarif - ab Januar' }]);
});

it.each(['Schließ die Fenster', 'Mach alle Fenster zu!', 'Reaper, Fenster zu', 'close the windows'])('closes: %s', (said) => expect(closesWindows(said)).toBe(true));
it('leaves other windows alone', () => expect(closesWindows('Muss ich die Fenster zu machen, wenn es regnet?')).toBe(false));

it('reads windows out of an answer and repairs what is odd', () => {
  const show = readShow('Klar! {"say":"Hier ist es, Boss.","windows":[{"title":"Ideen","rows":[{"name":"Nachhilfe","value":"30 €/h","bar":140},{"name":""},{"name":"Zahl","value":12}]},{"title":"Tipp","text":"Fang klein an."},{"title":""},{"nix":1}]}');
  expect(show).toEqual({
    say: 'Hier ist es, Boss.',
    windows: [{ title: 'Ideen', tag: 'KI', rows: [{ name: 'Nachhilfe', value: '30 €/h', bar: 100 }, { name: 'Zahl', value: '12' }] }, { title: 'Tipp', tag: 'KI', text: 'Fang klein an.' }],
  });
});

it('already shows the windows that are finished while the AI still writes', () => {
  const half = '```json\n{"say":"Los \\"Boss\\".","windows":[{"title":"Eins","text":"Klammer } im Text."},{"title":"Zwei","rows":[{"name":"a"';
  expect(readShow(half)).toEqual({ say: 'Los "Boss".', windows: [{ title: 'Eins', tag: 'KI', text: 'Klammer } im Text.' }] });
  expect(readShow('{"say":"Los')).toBeNull();
});

it.each(['', 'kein JSON', '{"say":"x"}', '{"say":"x","windows":[]}', '[1,2]'])('has no use for %s', (answer) => expect(readShow(answer)).toBeNull());

it('turns windows into text for the AI to remember', () => {
  expect(windowsText([{ title: 'A', rows: [{ name: 'x', value: '1' }, { name: 'y' }] }, { title: 'B', text: 'Hallo.' }])).toBe('A: x (1), y\nB: Hallo.');
});

it.each(['Gebe mir 5 Business Ideen', 'Gib mir fünf Business-Ideen', 'Nenn mir ein paar Tipps zum Lernen', 'Reaper, gib mir 3 Geschenkideen für Mama', 'Sag mir 5 Gründe für Sport'])('lays out %s', (said) => expect(wantsShow(said)).toBe(true));
it.each(['Gib mir 5 Minuten', 'Sag mir die Uhrzeit', 'Gib mir einen Tipp', 'Nenn mich Chef', 'Mach mir drei Wecker'])('leaves %s alone', (said) => expect(wantsShow(said)).toBe(false));
