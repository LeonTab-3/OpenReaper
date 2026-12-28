import { beforeEach, describe, expect, it, vi } from 'vitest';
import { again } from './again';
import { chain } from './chain';
import { instant } from './instant';
import { bedtime } from './instant/bedtime';
import { phrases } from './instant/phrases';
import { solve } from './instant/solve';
import { intent } from './intent';
import { wants } from './skills';

const NOW = new Date(2026, 11, 28, 22, 30);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (said: string) => (chain(said, NOW, false) ?? [intent(said, NOW)]).map((c) => c && (({ lang: _lang, ...rest }) => rest)(c));

describe('orders', () => {
  it.each([
    ['Füge Milch und Eier zur Einkaufsliste hinzu', [{ action: 'todo', text: 'Milch und Eier', kind: 'shopping' }]],
    ['Füg Brot zu meiner Einkaufsliste hinzu', [{ action: 'todo', text: 'Brot', kind: 'shopping' }]],
    ['Setz Käse auf meine Einkaufsliste', [{ action: 'todo', text: 'Käse', kind: 'shopping' }]],
    ['Ergänze Butter auf der Einkaufsliste', [{ action: 'todo', text: 'Butter', kind: 'shopping' }]],
    ['Verschieb den Wecker auf 7', [{ action: 'shift', kind: 'alarm', hour: 7, minute: 0 }]],
    ['Verschiebe meinen Wecker auf 7 Uhr 30', [{ action: 'shift', kind: 'alarm', hour: 7, minute: 30 }]],
    ['Änder den Wecker von 6 auf 6:45', [{ action: 'shift', kind: 'alarm', hour: 6, minute: 45 }]],
    ['Taschenlampe an für 10 Sekunden', [{ action: 'torch', number: 1, text: '10' }]],
    ['Mach das Licht für eine Minute an', [{ action: 'torch', number: 1, text: '60' }]],
    ['Mach Musik zum Lernen an', [{ action: 'radio', text: 'lofi' }]],
    ['Spiel Musik zum Sport', [{ action: 'radio', text: 'workout' }]],
  ])('%s', (said, want) => expect(first(said)).toEqual(want));
  it.each(['Schreib allen aus der Familie dass ich später komme', 'Lösch den Kontakt Max', 'Schick allen meinen Freunden frohes Neues'])('says what is not possible: %s', (said) => expect(first(said)?.[0]?.action).toBe('hint'));
  it('still sets a new alarm', () => expect(first('Stell den Wecker auf 7')[0]).toMatchObject({ action: 'alarm', hour: 7 }));
});
it('knows the words for a trip', () => {
  expect(phrases('Was heißt danke auf Spanisch?')).toBe('Danke heißt auf Spanisch: Gracias.');
  expect(phrases('Übersetze guten Morgen auf Türkisch')).toBe('Guten Morgen heißt auf Türkisch: Günaydın.');
  expect(phrases('Reaper, wie sagt man bitte auf Italienisch')).toBe('Bitte heißt auf Italienisch: Per favore.');
  expect(phrases('Wo ist die Toilette auf Französisch')).toMatch(/Où sont les toilettes \?$/);
  expect(phrases('Was heißt Weltschmerz auf Englisch')).toBeNull();
  expect(instant('Was heißt ich liebe dich auf Polnisch', '')?.text).toMatch(/Kocham cię/);
});
it('works out the night', () => {
  expect(bedtime('Wann muss ich ins Bett wenn ich um 6 aufstehen will')).toBe('Für acht Stunden um 22:00 Uhr. Spätestens um 0:00 Uhr, dann sind es noch sechs.');
  expect(bedtime('Wie lange kann ich noch schlafen wenn ich um 6 aufstehen muss', NOW)).toBe('Ab jetzt sind es 7 Stunden und 30 Minuten.');
  expect(bedtime('Wie lange schlafe ich wenn ich um 1 Uhr aufstehe', NOW)).toMatch(/2 Stunden und 30 Minuten\. Das ist knapp/);
  expect(bedtime('Wann muss ich los')).toBeNull();
});
it('celebrates', () => expect(instant('Ich hab heute Geburtstag', 'Boss')?.text).toMatch(/Alles Gute/));
it('solves for x', () => {
  expect(solve('Was ist 3x plus 5 gleich 20')).toBe('x ist 5.');
  expect(solve('Löse 2x - 4 = x + 1')).toBe('x ist 5.');
  expect(solve('4x = 10')).toBe('x ist 2,5.');
  expect(solve('x + 7 = 3')).toBe('x ist minus 4.');
  expect(solve('2x = 2x + 1')).toBe('Dafür gibt es kein x.');
  for (const other of ['Max ist gleich da', 'Was ist Xbox', 'x hoch 2 = 9', 'Was ist 3 plus 5']) expect(solve(other)).toBeNull();
});
it('helps in the kitchen and the shop', () => {
  expect(instant('Wie lange muss ein Ei kochen', '')?.text).toMatch(/hart zehn/);
  expect(instant('Wie lange braucht der Zug', '')).toBeNull();
  expect(instant('Wie viel sind 30 Prozent Rabatt auf 80 Euro', '')?.text).toBe('Du sparst 24 Euro und zahlst 56 Euro.');
  expect(instant('80 Euro minus 25 Prozent', '')?.text).toBe('Du sparst 20 Euro und zahlst 60 Euro.');
});
it('finds the way on foot, the WLAN and the plain search', () => {
  expect(first('Zeig mir den Weg zum Bahnhof zu Fuß')).toEqual([{ action: 'route', text: 'Bahnhof', kind: 'walk' }]);
  expect(first('Bin ich im WLAN')).toEqual([{ action: 'status' }]);
  expect(wants('Such bei Google nach Sneakern')).toEqual({ kind: 'web', query: 'Sneakern' });
  expect(again('Lies das nochmal vor', [{ role: 'ultron', text: 'Hallo.' }])).toBe('Hallo.');
});
