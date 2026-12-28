import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { completed } from './completed';
import { toldMe } from './instant/toldMe';
import { intent } from './intent';
import { keepKin } from './memory';
import { standard } from './slang';

const NOW = new Date(2026, 11, 28, 14);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.12.0', language: 'de-DE' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
});
const does = (said: string, prev: string, reply = 'Okay.') => {
  const text = standard(completed(said, [{ role: 'user', text: prev }, { role: 'ultron', text: reply }]));
  return chain(text, NOW) ?? [intent(text, NOW)];
};

it('moves the appointment', () => expect(does('Doch um 11', 'Termin morgen um 10 Zahnarzt')).toMatchObject([{ action: 'eventmove', text: 'Zahnarzt', kind: 'time' }]));
it('"um 5" is the afternoon', () => expect(does('Doch um 5', 'Termin morgen um 10 Zahnarzt')).toMatchObject([{ action: 'eventmove', date: expect.stringContaining('T17:00') }]));
it('takes the appointment back', () => expect(does('Rückgängig', 'Termin morgen um 10 Zahnarzt')).toMatchObject([{ action: 'eventdrop', text: 'Zahnarzt' }]));
it('changes the reminder', () => expect(does('Doch lieber um 6', 'Erinner mich um 5 an den Müll')).toMatchObject([{ action: 'cancel', kind: 'reminder', text: 'Müll' }, { action: 'remindat', hour: 18, text: 'den Müll' }]));
it('changes tomorrow’s reminder', () => expect(does('Nein um 9', 'Erinner mich morgen um 8 Uhr an die Miete')).toMatchObject([{ action: 'cancel', text: 'Miete' }, { action: 'remindon', date: '2026-12-29T09:00' }]));
it('takes the reminder back', () => expect(does('Doch nicht', 'Erinner mich um 5 an den Müll')).toMatchObject([{ action: 'cancel', kind: 'reminder', text: 'Müll' }]));
it('changes a message that waits', () => expect(does('Mach 6 draus', 'Schreib Lisa ich komme um 5', 'An Lisa: Ich komme um 5. Abschicken?')).toMatchObject([{ action: 'message', who: 'Lisa', text: 'Ich komme um 6' }]));
it('never sends a second one', () => expect(completed('Mach 6 draus', [{ role: 'user', text: 'Schreib Lisa ich komme um 5' }, { role: 'ultron', text: 'Ist raus.' }])).toBe('Mach 6 draus'));
it.each([['Erinner mich um 5 an den Müll', 17], ['Erinner mich um 5 Uhr an den Müll', 5], ['Erinner mich um 7 an die Tabletten', 7], ['Erinner mich um 5:30 an den Müll', 5]])('"%s" at %i', (said, hour) =>
  expect(chain(said, NOW) ?? [intent(said, NOW)]).toMatchObject([{ action: 'remindat', hour }]));
it('knows who your sister is', () => {
  keepKin('Schwester', 'Anna');
  keepKin('Schwester', 'Lisa');
  keepKin('Boss', 'Max');
  expect(toldMe('Wie heißt meine Schwester')).toBe('Du hast mir gesagt: Meine Schwester heißt Lisa.');
  expect(toldMe('Wer ist mein Boss')).toBeNull();
});
it.each([
  ['Lieber Rammstein', 'Spiel Musik von Eminem', { action: 'playthis', text: 'Rammstein' }], ['Nein, doch lieber Peter Fox', 'Spiel Eminem', { action: 'playthis', text: 'Peter Fox' }],
  ['Doch nach Köln', 'Navigier nach Berlin', { action: 'route', text: 'Köln' }], ['Streich Milch wieder', 'Setz Milch auf die Einkaufsliste', { action: 'tododone', text: 'Milch' }],
  ['Mach es wieder aus', 'Mach das Licht an', { action: 'torch', number: 0 }], ['Noch 5 Minuten dazu', 'Stell einen Timer auf 5 Minuten', { action: 'shift', kind: 'timer', number: 300 }],
])('"%s" after "%s"', (said, prev, order) => expect(does(said, prev)).toMatchObject([order]));
it.each([['Lieber nicht', 'Spiel Eminem'], ['Doch schön', 'Navigier nach Berlin'], ['Streich Brot wieder', 'Setz Milch auf die Einkaufsliste'], ['Lieber Max', 'Erzähl einen Witz']])('leaves "%s" alone after "%s"', (said, prev) =>
  expect(completed(said, [{ role: 'user', text: prev }, { role: 'ultron', text: 'Okay.' }])).toBe(said));
