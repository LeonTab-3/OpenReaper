import { expect, it } from 'vitest';
import { completed } from './completed';

const WHEN = 'Um wie viel Uhr? Sag zum Beispiel: Weck mich morgen um 7.';
const LONG = 'Wie lange? Sag zum Beispiel: Timer 8 Minuten für die Nudeln.';
const TOWN = 'Für welche Stadt? Sag zum Beispiel: Ich wohne in Köln. Dann weiß ich es immer.';
const WHAT = 'Woran soll ich dich erinnern, und wann? Sag zum Beispiel: Morgen um 5 an den Müll.';
const WHERE = 'Wohin? Sag einfach den Ort.';
const after = (prev: string, reply: string) => [{ role: 'user', text: prev }, { role: 'ultron', text: reply }];

it.each([
  ['Reaper weck mich morgen', WHEN, 'um 7', 'Weck mich morgen um 7'], ['Weck mich morgen früh bitte', WHEN, 'Halb sieben.', 'Weck mich morgen früh um halb sieben'], ['Stell mir einen Wecker', WHEN, '7 Uhr 30', 'Stell mir einen Wecker um 7 Uhr 30'],
  ['Weck mich', WHEN, 'Morgen um 6', 'Weck mich morgen um 6'], ['Stell einen Timer', LONG, '10 Minuten', 'Timer 10 Minuten'], ['Stell einen Timer', LONG, 'zehn', 'Timer zehn Minuten'], ['Stell einen Timer', LONG, 'eine halbe Stunde bitte', 'Timer eine halbe Stunde'],
  ['Wie wird das Wetter', TOWN, 'Köln', 'Wie wird das Wetter in Köln'], ['Reaper, regnet es morgen?', TOWN, 'in Bad Homburg.', 'Regnet es morgen in Bad Homburg'],
  ['Erinner mich', WHAT, 'Morgen um 5 an den Müll', 'Erinner mich morgen um 5 an den Müll'], ['Navigier mich', WHERE, 'nach Berlin', 'Navigiere nach Berlin'], ['Navigier mich', WHERE, 'Zum Bahnhof', 'Navigiere zum Bahnhof'], ['Bring mich', WHERE, 'Hamburg', 'Navigiere nach Hamburg'],
])('"%s", asked back, "%s" → "%s" means "%s"', (prev, reply, said, whole) => expect(completed(said, after(prev, reply))).toBe(whole));

it('takes the train', () => expect(completed('nach Köln', after('Wann kommt der nächste Bus', 'Wohin willst du? Sag zum Beispiel: Mit der Bahn nach Köln.'))).toBe('Mit der Bahn nach Köln'));

it('leaves every new sentence alone', () => {
  for (const said of ['Mach das Licht an', 'Egal', 'Nein', 'Wie spät ist es?', 'Spiel Musik', 'Vergiss es', 'Danke', 'Stopp']) for (const reply of [WHEN, LONG, TOWN, WHAT, WHERE]) expect(completed(said, after('Weck mich morgen', reply)), `${reply} ${said}`).toBe(said);
});
it('only after his own question', () => {
  expect(completed('um 7', after('Weck mich morgen', 'Wecker steht.'))).toBe('um 7');
  expect(completed('Köln', [])).toBe('Köln');
  expect(completed('Köln', [...after('Wie wird das Wetter', TOWN), ...after('Danke', 'Gern.')])).toBe('Köln');
});
