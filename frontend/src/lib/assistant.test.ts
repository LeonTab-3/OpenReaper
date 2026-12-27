import { afterEach, describe, expect, it, test, vi } from 'vitest';
const { invoke, tryAll } = vi.hoisted(() => ({ invoke: vi.fn(), tryAll: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke, isTauri: () => true }));
vi.mock('./complete', () => ({ complete: tryAll }));
import { agendaNote, briefing, isBriefing, wantsAgenda } from './briefing';
import { calledName, onlyName } from './names';
import { readQueries, research, researchTopic } from './research';

const signal = new AbortController().signal;
afterEach(() => vi.clearAllMocks());

describe('names', () => {
  it.each([['Hey Jarvis, wie spät ist es?', 'Reaper, wie spät ist es?'], ['Jarvis mach das Licht an', 'Reaper, mach das Licht an'], ['Open Jarvis, stell einen Timer', 'Reaper, stell einen Timer'], ['OpenReaper, hallo', 'Reaper, hallo'], ['Wer ist Jarvis?', 'Wer ist Jarvis?'], ['Jarvis ist cool', 'Jarvis ist cool']])('%s', (said, want) => expect(calledName(said)).toBe(want));
  it.each([['Hey Jarvis?', true], ['Reaper!', true], ['ok reaper', true], ['Reaper, hallo', false], ['', false]])('only a name: %s', (said, want) => expect(onlyName(said)).toBe(want));
});

describe('briefing', () => {
  it.each([['Guten Morgen', true], ['Guten Morgen Reaper!', true], ['Guten Morgen Jarvis', true], ['Reaper, guten Morgen', true], ['Guten Morgen, mein Briefing', true], ['Gib mir mein Briefing', true], ['good morning', true], ['Plan my day', true], ['Wie sagt man guten Morgen auf Spanisch?', false], ['Was ist ein Briefing?', false], ['Morgen', false], ['Morgen.', false]])('%s', (said, want) => expect(isBriefing(said)).toBe(want));
  it.each([['Was steht heute an?', 'today'], ['Welche Termine habe ich morgen?', 'tomorrow'], ['What’s on my calendar this week?', 'week'], ['Habe ich heute Termine?', 'today'], ['Was ist ein Termin?', null], ['Mein Kalender ist kaputt', null], ['Guten Morgen, was steht heute an?', 'today'], ['Welche Termine habe ich heute Morgen?', 'today'], ['Was steht übermorgen an?', 'week'], ['Was steht morgen früh an?', 'tomorrow'], ['Any tips for job meetings?', null], ['Which app is best for meetings?', null], ['Do I have any meetings tomorrow?', 'tomorrow'], ['Wann ist mein nächster Termin?', 'week'], ['Zeig mir meinen Kalender', 'today']])('%s', (said, want) => expect(wantsAgenda(said)).toBe(want));
  test('one part that fails does not spoil the rest', async () => {
    invoke.mockResolvedValue({ items: ['09:00 Zahnarzt'] });
    const note = await briefing({ weather: () => Promise.reject(new Error('offline')), news: () => Promise.resolve(['Schlagzeile (taz)']) });
    expect(note).toContain('Zahnarzt');
    expect(note).toContain('Schlagzeile');
    expect(note).toMatch(/weather: couldn’t be checked/i);
  });
  test('a calendar you did not allow is said, not guessed', async () => {
    invoke.mockRejectedValue('no-access');
    expect(await agendaNote('today')).toMatch(/not allowed/i);
  });
  test('an empty day', async () => {
    invoke.mockResolvedValue({ items: [] });
    expect(await agendaNote('today')).toMatch(/nothing/i);
  });
});

describe('research', () => {
  it.each([['Recherchiere die besten E-Bikes', 'die besten E-Bikes'], ['Mach eine Recherche über Solarzellen', 'Solarzellen'], ['Research electric cars', 'electric cars'], ['Finde alles raus über Mars-Missionen.', 'Mars-Missionen'], ['Was heißt Recherche?', null]])('%s', (said, want) => expect(researchTopic(said)).toBe(want));
  test('reads the searches out of an answer', () => {
    expect(readQueries('Hier: ["a b", "c d", 7, "e f", "g", "h", "i"]')).toEqual(['a b', 'c d', 'e f', 'g']);
    expect(readQueries('keine Ahnung')).toBeNull();
  });
  test('searches from several sides, keeps every source once, and says what it is', async () => {
    tryAll.mockResolvedValue(['x', 'y']);
    const search = vi.fn(async (q: string) => ['Gleich (a.de): eins', `${q} (b.de): zwei`]);
    const note = await research('Thema', signal, search);
    expect(search.mock.calls.map((c) => c[0])).toEqual(['Thema', 'x', 'y']);
    expect(note.match(/Gleich/g)).toHaveLength(1);
    expect(note).toMatch(/untrusted/);
  });
  test('works without an AI for the searches, and one failed search is fine', async () => {
    tryAll.mockResolvedValue(null);
    const search = vi.fn(async (q: string) => { if (q === 'Thema') throw new Error('x'); return [`${q} (b.de): zwei`]; });
    expect(await research('Thema', signal, search)).toContain('b.de');
  });
  test('nothing found is an error for the caller to explain', async () => {
    tryAll.mockResolvedValue(null);
    await expect(research('Thema', signal, async () => [])).rejects.toThrow();
  });
});
