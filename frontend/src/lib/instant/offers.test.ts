import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from '../chain';
import { completed } from '../completed';
import { intent } from '../intent';
import { standard } from '../slang';
import { offer, offered } from './offers';

const NOW = new Date(2026, 11, 28, 14); // a Monday
beforeEach(() => {
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.12.0', language: 'de-DE' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
});
const answer = (prev: string, said: string) => {
  const text = standard(completed(said, [{ role: 'user', text: prev }, { role: 'ultron', text: offered(prev) ?? '' }]));
  return chain(text, NOW) ?? [intent(text, NOW)];
};

it.each([
  ['Ich hab am Dienstag um 4 Training', '2026-12-29T16:00', 'Training'], ['Ich habe morgen um 10 einen Arzttermin', '2026-12-29T10:00', 'Arzttermin'], ['Morgen schreibe ich Mathe', '2026-12-29T09:00', 'Mathe'],
  ['Am Freitag ist Party', '2027-01-01T09:00', 'Party'], ['Reaper, am Freitag um 20 Uhr haben wir Weihnachtsfeier.', '2027-01-01T20:00', 'Weihnachtsfeier'],
])('offers to note "%s"', (said, date, text) => {
  expect(offered(said)).toBe('Soll ich das in deinen Kalender eintragen?');
  expect(answer(said, 'Ja bitte')).toMatchObject([{ action: 'event', date, text }]);
});
it('offers the shopping list', () => {
  expect(offered('Die Milch ist leer')).toBe('Soll ich Milch auf die Einkaufsliste setzen?');
  expect(answer('Wir haben keine Eier mehr', 'ja mach')).toMatchObject([{ action: 'todo', text: 'Eier', kind: 'shopping' }]);
});
it('asks when to remind', () => {
  expect(offered('Ich darf nicht vergessen Mama anzurufen')).toContain('Wann soll ich dich daran erinnern?');
  expect(answer('Ich darf nicht vergessen, Mama anzurufen', 'um 5')).toMatchObject([{ action: 'remindat', hour: 17, text: 'Mama anzurufen' }]);
  expect(answer('Ich darf nicht vergessen Mama anzurufen', 'morgen um 9')).toMatchObject([{ action: 'remindon', date: '2026-12-29T09:00' }]);
});
it('takes no for an answer', () => expect(completed('Nein', [{ role: 'user', text: 'Die Milch ist leer' }, { role: 'ultron', text: 'Soll ich Milch auf die Einkaufsliste setzen?' }])).toBe('Vergiss es'));
it.each(['Ich hab morgen keine Zeit', 'Ich hab heute Hunger', 'Der Akku ist leer', 'Morgen ist Montag nicht frei', 'Ich hab Kopfschmerzen', 'Was ist am Freitag', 'Ich habe heute Geburtstag', 'Morgen habe ich Angst'])('stays out of "%s"', (said) => expect(offer(said, NOW)).toBeNull());
