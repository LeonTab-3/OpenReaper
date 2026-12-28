import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { moneyAsked } from './live/money';
import { skyAsked, skySaid } from './live/sky';
import { wants } from './skills';
import { wantsFace } from './skullMoves';
import type { Forecast } from './weather';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const all = (said: string) => chain(said, NOW, false) ?? [intent(said, NOW)];

describe('orders', () => {
  it.each([
    ['Wenn ich zu Hause bin erinner mich an die Blumen', { action: 'remindplace', kind: 'arrive', text: 'Blumen' }],
    ['Wenn ich losgehe, erinner mich an den Schlüssel', { action: 'remindplace', kind: 'leave', text: 'Schlüssel' }],
    ['Countdown 10 Sekunden', { action: 'timer', number: 10 }],
    ['Schick Mama ein Herz', { action: 'message', who: 'Mama', text: '❤️' }],
    ['Sag hallo zu Max', { action: 'message', who: 'Max', text: 'Hallo' }],
    ['Wie komme ich am schnellsten nach Berlin', { action: 'route', text: 'Berlin' }],
    ['Wo kann ich hier Döner essen', { action: 'route', text: 'Döner' }],
    ['Gibt es hier einen Supermarkt', { action: 'route', text: 'Supermarkt' }],
    ['Spiel Musik von Bushido auf Spotify', { action: 'playthis', text: 'Bushido', kind: 'spotify' }],
    ['Mach was Ruhiges an', { action: 'radio', text: 'chillout' }],
    ['Mach lauter die Musik', { action: 'louder' }],
    ['Erkenn das Lied', { action: 'hint' }],
    ['Shuffle an', { action: 'hint' }],
    ['Wie viel Prozent Akku', { action: 'battery' }],
    ['Schreib an alle guten Rutsch', { action: 'hint' }],
    ['Zeig mir ein Bild von einem Lamborghini', { action: 'web', text: 'Lamborghini Bilder' }],
    ['Mach ein TikTok', { action: 'open', text: 'TikTok' }],
  ])('%s', (said, want) => expect(all(said)[0]).toMatchObject(want));
  it('sets two timers', () => expect(all('Stell zwei Timer einen auf 5 und einen auf 10 Minuten').map((c) => c?.number)).toEqual([300, 600]));
  it('keeps two messages apart', () => {
    const [note, letter] = all('Schreib Mama eine Nachricht dass ich krank bin und frag Papa ob er kommt');
    expect(note).toMatchObject({ action: 'hint', text: 'Erst die eine Nachricht. Danach sag: Frag Papa ob er kommt.' });
    expect(letter).toMatchObject({ action: 'message', who: 'Mama', text: 'Ich bin krank' });
    expect(all('Schreib Mama ich komme und bringe Kuchen mit')).toMatchObject([{ who: 'Mama', text: 'Ich komme und bringe Kuchen mit' }]);
  });
});
it('shows its teeth', () => expect(wantsFace('Zeig mir deine Zähne')?.move).toBe('growl'));
it('knows more of the sky', () => {
  const week = <T>(v: T): T[] => Array(7).fill(v);
  const w = { name: 'Köln', region: [], current: { temperature_2m: 4, apparent_temperature: 1, relative_humidity_2m: 80, weather_code: 3, wind_speed_10m: 34 }, daily: { temperature_2m_max: week(6), temperature_2m_min: week(1), precipitation_probability_max: week(10), weather_code: week(3), sunrise: week('2026-12-28T08:31'), sunset: week('2026-12-28T16:30') } } as unknown as Forecast;
  const say = (said: string) => (wants(said)?.kind === 'weather' ? skySaid(w, skyAsked(said, '', NOW), NOW) : null);
  expect(say('Wie stark ist der Wind')).toBe('In Köln weht der Wind gerade mit 34 Kilometern pro Stunde. Ganz schön frisch.');
  expect(say('Wann wird es heute dunkel')).toMatch(/um 16:30 Uhr unter/);
  expect(say('Kann ich heute grillen')).toMatch(/^Trocken bleibt es wohl/);
});
it('tells the rate and the day', () => {
  expect(moneyAsked('Wie ist der Euro Dollar Kurs')).toMatchObject({ kind: 'rate', amount: 1, query: 'EUR/USD' });
  expect(wants('Was mache ich am Samstag')?.kind).toBe('agenda');
});
it('speaks for itself', () => {
  for (const said of ['Kannst du Siri ersetzen', 'Speicherst du was ich sage', 'Was machst du mit meinen Daten', 'Hörst du immer zu', 'Was ist dein Lieblingsfilm', 'Erzähl was über dich']) expect([said, !!instant(said, 'Boss')]).toEqual([said, true]);
});
