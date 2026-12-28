import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { completed } from './completed';
import { intent } from './intent';
import { standard } from './slang';

beforeEach(() => {
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.11.0', language: 'de-DE' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
});
const after = (prev: string, reply = 'Läuft.') => [{ role: 'user', text: prev }, { role: 'ultron', text: reply }];
const NOW = new Date(2026, 11, 28, 14);
const does = (said: string, prev: string) => orders(standard(completed(said, after(prev))));
const orders = (text: string) => chain(text, NOW) ?? [intent(text, NOW)];

it.each(['Mach 15 draus', 'Doch lieber 15 Minuten', 'Nein 15 Minuten', 'Lieber 15'])('changes the timer: "%s"', (said) =>
  expect(does(said, 'Reaper, stell einen Timer auf 10 Minuten')).toMatchObject([{ action: 'cancel', kind: 'timer' }, { action: 'timer', number: 900 }]));
it.each(['Doch lieber um 8', 'Nein um 8', 'Mach 8 draus', 'Lieber um 8 Uhr', 'Ne doch um acht'])('changes the alarm: "%s"', (said) =>
  expect(does(said, 'Weck mich morgen um 7')).toMatchObject([{ action: 'cancel', kind: 'alarm', hour: 7, minute: 0 }, { action: 'alarm', hour: 8, minute: 0 }]));
it.each([['Rückgängig', 'Weck mich um 7', { action: 'cancel', kind: 'alarm', hour: 7 }], ['Lösch den wieder', 'Weck mich um 7', { action: 'cancel', kind: 'alarm', hour: 7 }], ['Doch nicht', 'Timer 5 Minuten', { action: 'cancel', kind: 'timer' }]])('takes back: "%s"', (said, prev, order) =>
  expect(does(said, prev)).toMatchObject([order]));
it.each([['plus 10', 'Was ist 25 plus 10'], ['Und mal 2', 'Was ist 25 mal 2'], ['geteilt durch 5', 'Was ist 25 geteilt durch 5']])('goes on counting: "%s"', (said, whole) => expect(completed(said, after('Was ist 5 mal 5', 'Das ist 25.'))).toBe(whole));
it('leaves the rest alone', () => {
  for (const said of ['Rückgängig', 'Mach 15 draus', 'Doch lieber um 8', 'plus 10', 'Doch nicht']) expect(completed(said, after('Erzähl einen Witz', 'Beide tot.')), said).toBe(said);
  for (const said of ['Danke', 'Nein', 'Weck mich um 9', 'Timer 3 Minuten', 'Was ist 7 mal 7']) expect(completed(said, after('Weck mich um 7')), said).toBe(said);
});
it('"Lösch den Wecker wieder" is an order', () => expect(orders(standard('Lösch den Wecker wieder'))).toMatchObject([{ action: 'cancel', kind: 'alarm' }]));
it('deletes first, then sets the new one', () => {
  expect(orders('Lösch den Timer und stell einen Timer auf 5 Minuten')).toMatchObject([{ action: 'cancel' }, { action: 'timer', number: 300 }]);
  expect(orders('Lösch den Wecker um 7 und weck mich um 8')).toMatchObject([{ action: 'cancel', hour: 7 }, { action: 'alarm', hour: 8 }]);
});
it('remembers the order through several short answers', () => {
  const log = [...after('Weck mich morgen', 'Um wie viel Uhr? Sag zum Beispiel: Weck mich morgen um 7.'), ...after('um halb 7')];
  expect(orders(standard(completed('Doch lieber um 8', log)))).toMatchObject([{ action: 'cancel', hour: 6, minute: 30 }, { action: 'alarm', hour: 8 }]);
  expect(orders(standard(completed('Rückgängig', [...log, ...after('Doch lieber um 8')])))).toMatchObject([{ action: 'cancel', kind: 'alarm', hour: 8 }]);
});
it.each([['Lösch den Timer und stell einen neuen auf 5 Minuten', { action: 'timer', number: 300 }], ['Mach den Wecker aus und stell einen neuen auf 8', { action: 'alarm', hour: 8 }]])('"%s"', (said, order) =>
  expect(orders(standard(said))).toMatchObject([{ action: 'cancel' }, order]));
