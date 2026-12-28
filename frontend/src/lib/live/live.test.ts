import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', () => ({ invoke }));
vi.mock('../platform', async (get) => ({ ...(await get<object>()), onIos: () => true, onPhone: () => true }));
import { live } from './index';
import { moneyAsked } from './money';
import { sportAsked } from './sport';
import { wikiAsked, wikiSaid } from './wiki';

const NOW = new Date(2026, 11, 28, 15, 0); // Monday
const signal = new AbortController().signal;
const say = async (said: string) => (await live(said, signal, NOW))?.say ?? null;
const HOURS = 7 * 24;
const WEATHER = {
  current: { temperature_2m: 4.4, apparent_temperature: 1, relative_humidity_2m: 80, weather_code: 3, wind_speed_10m: 9 },
  daily: { temperature_2m_max: [6, 7, 8, 9, 10, 11, 12], temperature_2m_min: [1, 2, 3, 4, 5, 6, 7], precipitation_probability_max: [10, 80, 30, 0, 0, 0, 0], weather_code: [3, 63, 0, 0, 0, 0, 0], sunrise: Array(7).fill('2026-12-28T08:31'), sunset: Array(7).fill('2026-12-28T16:30') },
  hourly: { time: [], temperature_2m: Array(HOURS).fill(5), precipitation_probability: Array(HOURS).fill(20), weather_code: Array(HOURS).fill(2) },
};
const team = (shortName: string) => ({ shortName, teamName: `FC ${shortName}` });
const MATCHES = [
  { matchDateTimeUTC: '2026-12-20T14:30:00Z', leagueShortcut: 'bl1', leagueName: '1. Bundesliga', matchIsFinished: true, team1: team('Bayern'), team2: team('Köln'), matchResults: [{ resultTypeID: 1, resultOrderID: 1, pointsTeam1: 1, pointsTeam2: 0 }, { resultTypeID: 2, resultOrderID: 2, pointsTeam1: 3, pointsTeam2: 1 }] },
  { matchDateTimeUTC: '2027-01-09T17:30:00Z', leagueShortcut: 'bl1', leagueName: '1. Bundesliga', matchIsFinished: false, team1: team('Dortmund'), team2: team('Bayern'), matchResults: [] },
  { matchDateTimeUTC: '2027-01-02T17:30:00Z', leagueShortcut: 'bl1', leagueName: 'Frauen Bundesliga', matchIsFinished: false, team1: team('Bayern'), team2: team('Jena'), matchResults: [] },
];
let pages: Record<string, unknown>;
let agenda: string[];

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  pages = { matches: MATCHES, table: [{ teamName: 'FC Bayern', shortName: 'Bayern', points: 40 }, { teamName: 'BVB', shortName: 'Dortmund', points: 35 }], rate: { rates: { EUR: 0.9 } }, coin: { bitcoin: { eur: 90000, eur_24h_change: -1.23 } } };
  agenda = [];
  invoke.mockReset().mockImplementation(async (command: string, args: { kind?: string }) => {
    if (command.endsWith('lookup')) return { page: JSON.stringify(pages[args.kind!]) };
    if (command.endsWith('agenda')) return { items: agenda };
    if (command.endsWith('here')) return { latitude: 50.94, longitude: 6.96, city: 'Köln' };
    return {};
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ json: async () => (url.includes('geocoding') ? { results: [{ latitude: 1, longitude: 2, name: 'Berlin', admin1: 'Berlin', country: 'Deutschland' }] } : url.includes('wikipedia') ? { query: { pages: [{ title: 'Vulkan', extract: 'Ein Vulkan (lateinisch) ist eine Struktur, die entsteht, wenn Magma aufsteigt. Es gibt viele davon.' }] } } : WEATHER) })));
});

describe('weather', () => {
  it.each([
    ['Wie wird das Wetter in Berlin?', 'In Berlin sind es gerade 4 Grad, bedeckt. Heute 1 bis 6 Grad'],
    ['Wie wird das Wetter?', 'In Köln sind es gerade'],
    ['Wie wird das Wetter morgen?', 'In Köln morgen: 2 bis 7 Grad, Regen, 80 Prozent'],
    ['Wie wird das Wetter heute Abend?', 'heute um 20 Uhr: leicht bewölkt, 5 Grad'],
    ['Brauche ich morgen einen Regenschirm?', 'Ja, nimm einen Schirm mit'],
    ['Brauche ich morgen einen Schirm in Berlin?', 'In Berlin morgen 80 Prozent'],
    ['Wann geht heute die Sonne auf?', 'um 8:31 Uhr auf'],
    ['Regnet es heute?', 'Nein, sieht trocken aus'],
    ['Brauche ich eine Jacke?', 'Dicke Jacke'],
    ['Wann geht die Sonne unter?', 'um 16:30 Uhr unter'],
    ['Wie wird das Wetter am Mittwoch?', 'am Mittwoch: 3 bis 8 Grad'],
  ])('%s', async (said, part) => expect(await say(said)).toContain(part));
  it('fills the windows too', async () => expect((await live('Wetter in Berlin', signal, NOW))?.note).toContain('Weather in Berlin'));
});

it('goes on from the question before', async () => {
  await say('Wie wird das Wetter morgen in Berlin');
  expect(await say('Reaper und übermorgen')).toMatch(/Berlin/);
  expect(await say('Und in Berlin?')).toMatch(/Berlin/);
});

describe('sport, money, knowledge', () => {
  it.each([
    ['Wann spielt Bayern?', 'Dortmund gegen Bayern, am Samstag, 9. Januar'],
    ['Wie hat Bayern gespielt?', 'Bayern gegen Köln: 3 zu 1'],
    ['Bundesliga Tabelle', '1. Bayern, 40 Punkte. 2. Dortmund, 35 Punkte.'],
    ['Wer ist Tabellenführer?', 'Bayern, mit 40 Punkten.'],
    ['100 Dollar in Euro', '100 Dollar sind 90 Euro.'],
    ['Wie steht der Bitcoin?', '1 Bitcoin steht bei 90.000 Euro. Seit gestern 1,20 Prozent runter.'],
    ['Was ist ein Vulkan?', 'Ein Vulkan ist eine Struktur'],
  ])('%s', async (said, part) => expect(await say(said)).toContain(part));
  it('asks the right addresses', () => {
    expect(sportAsked('wie hat der BVB gespielt', NOW)).toEqual({ kind: 'last', team: 'Dortmund' });
    expect(sportAsked('tabelle der 2. bundesliga', NOW)).toEqual({ kind: 'table', query: 'bl2/2026' });
    expect(moneyAsked('1.250,50 Euro in Lira')).toMatchObject({ query: 'EUR/TRY', amount: 1250.5 });
  });
  it.each(['Was ist Liebe?', 'Wer ist mein Bruder?', 'Was ist los?', 'Wer hat Hunger?'])('leaves to the AI: %s', (said) => expect(wikiAsked(said.replace('?', ''))).toBeNull());
  it('skips other pages', () => {
    expect(wikiSaid({ query: { pages: [{ title: 'Merkur', extract: 'Merkur steht für vieles, was so heißt.', pageprops: { disambiguation: '' } }] } }, 'Merkur')).toBeNull();
    expect(wikiSaid({}, 'Merkur')).toBeNull();
  });
  it('says so when a page is broken', async () => {
    pages.table = 'maintenance';
    expect(await say('Bundesliga Tabelle')).toContain('nicht nachschauen');
  });
});

describe('calendar', () => {
  it('tells a day and the next one', async () => {
    agenda = ['15:00: Zahnarzt', 'all day: Urlaub'];
    expect(await say('Habe ich am Freitag was vor?')).toBe('Am Freitag, dem 1. Januar: um 15:00 Uhr Zahnarzt, ganztägig Urlaub.');
    expect(invoke).toHaveBeenCalledWith('plugin:reapercommand|agenda', { day: '2027-01-01' });
    agenda = ['2026-12-29 09:05: Sport'];
    expect(await say('Mein nächster Termin')).toBe('Als Nächstes am 29.12. um 9:05 Uhr Sport.');
    agenda = [];
    expect(await say('Habe ich am Samstag Zeit?')).toContain('hast du nichts vor');
  });
});

it.each(['Wie steht der Bitcoin?', 'Wann spielt Bayern?', 'Bundesliga Tabelle', 'Wie wird das Wetter in Berlin?'])('makes nothing up without internet: %s', async (said) => {
  invoke.mockRejectedValue('offline');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  expect(await say(said)).toContain('nicht nachschauen');
});
