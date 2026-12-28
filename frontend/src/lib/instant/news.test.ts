import { beforeEach, expect, it, vi } from 'vitest';
import { phoneNotes } from '../releaseNotes';
import { instant } from './index';
import { news } from './news';

beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
});
it('knows its version and what is new', () => {
  const [latest] = phoneNotes();
  expect(instant('Reaper, welche Version bist du?', 'Boss')?.text).toBe(`Ich bin Version ${latest.version}.`);
  expect(instant('Was ist neu?', 'Boss')?.text).toContain(latest.items[0][0]);
});
it('leaves the news of the world alone', () => expect([news('Was gibt es Neues?'), news('Was ist neu bei Apple?')]).toEqual([null, null]));
it('plays rock, paper, scissors', () => expect(instant('Spiel Schere Stein Papier', 'Boss')?.text).toMatch(/Schere|Stein|Papier/));
