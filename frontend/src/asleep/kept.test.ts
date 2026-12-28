import { beforeEach, expect, it, vi } from 'vitest';
import { packed, unpacked } from './kept';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
it('gives away what the mind needs, and no keys', () => {
  for (const key of ['reaper.home', 'ultron.phone.memory', 'ultron.settings', 'ultron.phone', 'ultron.phone.pckeys', 'ultron.phone.queue', 'ultron.owner']) store.set(key, 'x');
  const { items, talk } = JSON.parse(packed([{ role: 'user', content: 'hi' }]));
  expect(Object.keys(items).sort()).toEqual(['reaper.home', 'ultron.phone', 'ultron.phone.memory', 'ultron.settings']);
  expect(talk).toHaveLength(1);
});
it('takes back what was learnt', () => {
  store.set('reaper.quiz', 'old');
  expect(unpacked(JSON.stringify({ items: { 'reaper.notes': '["Milch"]', 'reaper.quiz': null, 'ultron.settings': '{}', 'evil.key': '1' }, patch: { rate: 1.15 } }))).toEqual({ rate: 1.15 });
  expect([...store]).toEqual([['reaper.notes', '["Milch"]']]);
  expect(unpacked('nonsense')).toEqual({});
});
it('hands an open question over, so a "ja" behind another app still counts', async () => {
  const { answered, awaitAnswer } = await import('../lib/confirm');
  awaitAnswer();
  expect(JSON.parse(packed([])).items['reaper.asked']).toContain('question');
  expect(answered('Ja', true)).toMatchObject({ action: 'confirm', number: 1 });
  expect(answered('Ja', true)).toBeNull();
});
