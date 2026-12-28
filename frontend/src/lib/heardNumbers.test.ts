import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { intent } from './intent';
import { quick } from './quick';
import { standard } from './slang';
import { tip } from './tips';

beforeEach(() => {
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.11.0', language: 'de-DE' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
});
const NOW = new Date(2026, 11, 28, 14); // a Monday
const does = (said: string) => chain(standard(said), NOW) ?? [intent(standard(said), NOW)];

it.each([
  ['Weck mich um 1/2 7', { action: 'alarm', hour: 6, minute: 30 }], ['Wecker auf 645', { action: 'alarm', hour: 6, minute: 45 }], ['Weck mich um 1830', { action: 'alarm', hour: 18, minute: 30 }],
  ['Timer 1:30 Minuten', { action: 'timer', number: 90 }], ['Timer auf 1 1/2 Stunden', { action: 'timer', number: 5400 }], ['Timer auf fünf', { action: 'timer', number: 300 }],
  ['Helligkeit auf Hälfte', { action: 'brightness', number: 50 }], ['Mach die Lautstärke auf halb', { action: 'volume', number: 50 }], ['Mach die Lautstärke auf die Hälfte', { action: 'volume', number: 50 }],
  ['WhatsApp an Max ich bin da', { action: 'message', kind: 'whatsapp', who: 'Max', text: 'Ich bin da' }], ['Nachricht an Mama bin gleich zuhause', { action: 'message', who: 'Mama' }], ['SMS an Papa ich brauche Geld', { action: 'message', kind: 'sms', who: 'Papa' }],
  ['Schreib Max: "Bin da!"', { action: 'message', who: 'Max', text: expect.stringMatching(/^Bin da/) }], ['Schreib Max „Bin da“', { action: 'message', who: 'Max', text: 'Bin da' }],
  ['Termin nächste Woche Mittwoch 15 Uhr Friseur', { action: 'event', date: '2027-01-06T15:00', text: 'Friseur' }], ['Erinner mich nächste Woche Freitag um 8 an die Mathearbeit', { action: 'remindon', date: '2027-01-08T08:00' }],
])('"%s"', (said, order) => expect(does(said)).toMatchObject([order]));
it.each([['Was ist 10% von 250€', '25'], ['Wie viel ist 20% von 50 €', '10'], ['Was sind 10 Prozent von 250 Euro', '25']])('"%s"', (said, result) => expect(quick(standard(said), true)).toContain(result));
it('keeps signs in messages', () => expect(does('Schreib Max du kriegst 10€ und 5% Rabatt')).toMatchObject([{ text: 'Du kriegst 10€ und 5% Rabatt' }]));
it.each([
  ['Mach ganz leise', { action: 'volume', number: 10 }], ['Ton wieder an', { action: 'volume', number: 50 }], ['Fokus an', { action: 'shortcut', text: 'Nicht stören an' }], ['Mach meine Lieblingsmusik an', { action: 'play' }],
])('"%s"', (said, order) => expect(does(said)).toMatchObject([order]));
it('writes a list for a dish with the AI', () => expect(tip('Schreib mir eine Einkaufsliste für Lasagne')).toBeNull());
it.each([['Ich muss tanken', /tankstelle/i], ['Ich suche ein Restaurant', /restaurant/i], ['Welche Restaurants gibt es hier', /restaurant/i], ['Ich suche eine Apotheke', /apotheke/i]])('finds a place: "%s"', (said, place) => expect(does(said)).toMatchObject([{ action: 'route', text: expect.stringMatching(place) }]));
it('remembers the car', () => expect(standard('Ich habe mein Auto am Bahnhof geparkt')).toBe('Merk dir, mein Auto steht am Bahnhof'));
