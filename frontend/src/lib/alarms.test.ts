import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { intent } from './intent';
import { parseCommand } from './commands';
import { facts } from './facts';

const NOW = new Date(2026, 11, 27, 12, 0); // a Sunday
beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.3.3', language: 'de-DE' }));
afterEach(() => vi.unstubAllGlobals());
const said = (text: string) => parseCommand(text, false, NOW) ?? intent(text, NOW);
const alarm = (hour: number, minute: number, more = {}) => ({ action: 'alarm', hour, minute, text: '', ...more });

describe('alarms and timers', () => {
  it.each([
    ['Weck mich um 5 vor 7', alarm(6, 55)], ['Weck mich um zehn nach sechs', alarm(6, 10)], ['Weck mich um fünf nach halb sieben', alarm(6, 35)],
    ['Stell den Wecker auf Viertel nach sechs', alarm(6, 15)], ['Wecker morgen früh um sieben', alarm(7, 0)], ['Weck mich in 8 Stunden', alarm(20, 0)],
    ['Weck mich jeden Tag um 7', alarm(7, 0, { days: [1, 2, 3, 4, 5, 6, 7] })], ['Stell den Wecker werktags auf halb sieben', alarm(6, 30, { days: [2, 3, 4, 5, 6] })],
    ['Weck mich jeden Montag um 6 Uhr', alarm(6, 0, { days: [2] })],
    ['Timer 1 Stunde 30 Minuten', { action: 'timer', number: 5400 }], ['Stell einen Timer für zwei Stunden und zehn Minuten', { action: 'timer', number: 7800 }],
    ['Timer eine Viertelstunde', { action: 'timer', number: 900 }], ['Timer zweieinhalb Stunden', { action: 'timer', number: 9000 }], ['Timer 1,5 Stunden', { action: 'timer', number: 5400 }],
    ['Erinnere mich jeden Tag um 7 an die Tabletten', { action: 'every', hour: 7, minute: 0, days: [1, 2, 3, 4, 5, 6, 7], text: 'die Tabletten' }],
    ['Erinnere mich jeden Freitag um 18 Uhr an den Müll', { action: 'every', hour: 18, minute: 0, days: [6], text: 'den Müll' }],
    ['Erinnere mich heute Abend an den Müll', { action: 'remindon', date: '2026-12-27T19:00', text: 'Müll' }],
  ])('%s', (text, want) => expect(said(text)).toEqual({ ...want, lang: 'de' }));

  it('does not guess a time', () => {
    expect(said('Weck mich um 7 vor der Schule 3')).toBeNull();
    expect(said('Weck mich morgen')).toMatchObject({ action: 'hint' }); // it asks
  });

  it.each([
    ['Lösch den Timer', { action: 'cancel', kind: 'timer' }], ['Mach den Wecker aus', { action: 'cancel', kind: 'alarm' }], ['Stopp den Timer', { action: 'cancel', kind: 'timer' }],
    ['Lösch alle Wecker', { action: 'cancel', kind: 'alarm', number: 1 }], ['Lösch den Wecker um 7 Uhr', { action: 'cancel', kind: 'alarm', hour: 7, minute: 0 }],
    ['Lösch die Erinnerung an die Tabletten', { action: 'cancel', kind: 'reminder', text: 'Tabletten' }], ['Vergiss alle Erinnerungen', { action: 'cancel', kind: 'reminder', number: 1 }],
    ['Wie lange läuft der Timer noch?', { action: 'pending', kind: 'timer' }], ['Welche Wecker sind gestellt?', { action: 'pending', kind: 'alarm' }],
    ['Wann klingelt mein Wecker?', { action: 'pending', kind: 'alarm' }], ['Zeig mir meine Erinnerungen', { action: 'pending', kind: 'reminder' }],
  ])('%s', (text, want) => expect(said(text)).toEqual({ ...want, lang: 'de' }));
});

describe('other sentences that went wrong', () => {
  it.each([
    ['Volle Lautstärke', { action: 'volume', number: 100 }], ['Halbe Lautstärke', { action: 'volume', number: 50 }], ['Bildschirm auf volle Helligkeit', { action: 'brightness', number: 100 }],
    ['Mach das Display ganz dunkel', { action: 'brightness', number: 5 }], ['Such im Internet nach Turnschuhen', { action: 'web', text: 'Turnschuhen' }], ['Google Turnschuhe', { action: 'web', text: 'Turnschuhe' }],
    ['Zeig mir den Weg nach Köln', { action: 'route', text: 'Köln' }], ['Bring mich zum nächsten McDonalds', { action: 'route', text: 'McDonalds' }], ['Wo ist die nächste Tankstelle?', { action: 'route', text: 'Tankstelle' }],
    ['Spiel was von Apache', { action: 'playthis', text: 'Apache' }], ['Spiel Apache 207 auf Spotify', { action: 'playthis', text: 'Apache 207', kind: 'spotify' }],
    ['Öffne YouTube und spiel Apache', { action: 'playthis', text: 'Apache' }], ['Weiter', { action: 'play' }], ['Ruf die 112 an', { action: 'call', text: '112' }],
  ])('%s', (text, want) => expect(said(text)).toEqual({ ...want, lang: 'de' }));
});

describe('facts', () => {
  it.each([
    ['Welches Datum ist morgen?', 'Morgen ist Montag, der 28. Dezember 2026.'], ['Welcher Tag ist übermorgen', 'Übermorgen ist Dienstag, der 29. Dezember 2026.'],
    ['Wie viele Tage bis Silvester?', 'Noch 4 Tage.'], ['Wie viele Tage sind es noch bis Weihnachten', 'Noch 362 Tage.'], ['Wie lange ist es noch bis zum 28. Dezember?', 'Noch 1 Tag.'],
    ['Wie viel sind 5 Kilometer in Meilen', '5 Kilometer sind 3,11 Meilen.'], ['Was sind 100 Fahrenheit in Celsius', '100 Grad Fahrenheit sind 37,78 Grad Celsius.'], ['Wie viel Gramm sind 2 Pfund', '2 Pfund sind 1.000 Gramm.'],
  ])('%s', (text, want) => expect(facts(text, NOW)).toBe(want));

  it('picks a number in between', () => expect(facts('Nenn mir eine Zufallszahl zwischen 3 und 3', NOW)).toBe('3.'));
  it.each(['Wie viele Tage hat ein Jahr', 'Wie viel sind 5 Kilometer in Celsius', 'Was ist Liebe'])('leaves "%s" to the AI', (text) => expect(facts(text, NOW)).toBeNull());
});
