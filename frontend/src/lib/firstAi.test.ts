import { expect, it } from 'vitest';
import { routes } from './brain';
import { firstAi, readyAis, switchAi, switchOwn, wantsAi, wantsOwn, withFirst } from './firstAi';
import { loadLink } from './phone';

const GROQ = `gsk_${'a'.repeat(40)}`;
const link = { ...loadLink(), groq: GROQ, nvidia: `nvapi-${'b'.repeat(40)}`, gemmaFirst: true };
const names = (l: typeof link) => [...new Set(routes(l, {}, [], null, true).map((r) => r.name))];

it.each([
  ['Wechsel auf Groq', 'groq'], ['Reaper, wechsle zu Grok', 'groq'], ['Benutze Groq', 'groq'], ['Schalte auf Groq um', 'groq'], ['Nimm die Google KI', 'google'],
  ['Nimm deine eigene KI', 'own'], ['Wechsel zu Gemma', 'own'], ['use Groq', 'groq'], ['Benutze ab jetzt', null], ['Wechsel auf Deutsch', null], ['Öffne Google', null], ['Nimm den Bus', null],
])('%s → %s', (said, want) => expect(wantsAi(said)).toBe(want));

it('puts the chosen one in front, and the others stay behind it', () => {
  expect(names(link)[0]).toBe('Gemma');
  expect(names(withFirst(link, 'groq'))).toEqual(['Groq', 'NVIDIA', 'Gemma']);
  expect(names(withFirst(link, 'nvidia'))).toEqual(['NVIDIA', 'Groq', 'Gemma']);
  expect(names(withFirst(withFirst(link, 'groq'), 'own'))[0]).toBe('Gemma');
});
it('switches one back on that was off, and a paid one off', () => {
  const got = withFirst({ ...link, off: ['groq'], paid: 'claude' }, 'groq');
  expect([got.off, got.paid]).toEqual([[], '']);
});
it('says who is first now', () => {
  expect([firstAi(link, {}, true), firstAi(withFirst(link, 'nvidia'), {}, true), firstAi({ ...link, gemmaFirst: false }, {}, true)]).toEqual(['own', 'nvidia', 'groq']);
  expect(readyAis({ ...link, nvidia: '' }, {}, true)).toEqual(['own', 'groq']);
});
it('asks for the key when there is none', () => {
  expect(switchAi('google', link, {}, true, true)).toEqual({ said: expect.stringMatching(/Schlüssel/) });
  expect(switchAi('own', link, {}, false, true).link).toBeUndefined();
  expect(switchAi('groq', link, {}, true, true)).toMatchObject({ said: 'Okay, ab jetzt antwortet Groq zuerst.', link: { gemmaFirst: false, first: 'groq' } });
});

it.each([['Schalte deine eigene KI aus', false], ['Reaper, mach die eigene KI an', true], ['eigene KI abschalten', false], ['Turn off your own AI', false], ['Schalte das Licht aus', null], ['Mach die Musik aus', null]])('own AI: %s → %s', (said, want) => expect(wantsOwn(said)).toBe(want));
it('switched off it never answers, not even as the last one', () => {
  const off = switchOwn(false, link, {}, true, true);
  expect(off.said).toBe('Meine eigene KI ist aus.');
  expect(names(off.link as typeof link)).toEqual(['Groq', 'NVIDIA']);
  expect(firstAi(off.link as typeof link, {}, true)).toBe('groq');
  expect(names(withFirst(off.link as typeof link, 'own'))[0]).toBe('Gemma');
});
it('warns when nothing else could answer', () => {
  const bare = { ...link, groq: '', nvidia: '' };
  expect(switchOwn(false, bare, {}, true, true).said).toMatch(/nur Befehle/);
  expect(switchOwn(true, bare, {}, true, true).link?.ownOff).toBe(false);
  expect(switchOwn(true, bare, {}, false, true).link).toBeUndefined();
});
