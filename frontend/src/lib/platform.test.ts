import { afterEach, expect, it, vi } from 'vitest';

const sent: string[] = [];
vi.mock('@tauri-apps/api/core', () => ({
  Channel: class { onmessage = () => undefined; },
  invoke: async (command: string) => {
    sent.push(command);
    throw new Error('stop here');
  },
}));

import { answer, routes } from './brain';
import { onPhone, loadLink } from './phone';
import { handsNote, handsSaid, recitesHands } from './skills';
import { onAndroid, onIos, phoneWords } from './platform';
import { useVault } from './vault';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ReaperIOS/1.0.7';
const be = (userAgent: string) => {
  vi.stubGlobal('navigator', { userAgent, onLine: true });
  vi.stubGlobal('window', { __TAURI_INTERNALS__: {} });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
};
afterEach(() => (vi.unstubAllGlobals(), sent.splice(0)));

it('the iPhone app is a phone with a key vault', () => {
  be(IPHONE);
  expect([onIos(), onPhone(), useVault()]).toEqual([true, true, true]);
});

it('Safari and Android are not the iPhone app', () => {
  be(IPHONE.replace(/ ReaperIOS.*/, ''));
  expect([onIos(), onPhone()]).toEqual([false, false]);
  be('Mozilla/5.0 (Linux; Android 14)');
  expect([onIos(), onPhone()]).toEqual([false, true]);
});

it('sends every known AI through the app on the iPhone, not through the web page', async () => {
  be(IPHONE);
  const link = { ...loadLink(), openrouter: 'sk-or-test' };
  const ask = [{ role: 'user', content: 'hi' }];
  await expect(answer(routes(link, {}, ask, null, false)[0], ask, null, new AbortController().signal).next()).rejects.toThrow();
  expect(sent).toContain('plugin:reaperbrain|cloud');
});

it('never promises Pilot on the iPhone', () => {
  be(IPHONE);
  expect(handsNote() + handsSaid()).not.toMatch(/crosshair|Pilot can/);
  expect(recitesHands(handsSaid())).toBe(true);
  expect(phoneWords().camera).toMatch(/Settings/);
  expect(phoneWords().camera).not.toMatch(/Android/);
});

it('knows the Android app from a web page on an Android phone', () => {
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
  vi.stubGlobal('window', {});
  expect(onAndroid()).toBe(false);
  vi.stubGlobal('window', { __TAURI_INTERNALS__: {} });
  expect([onAndroid(), onIos()]).toEqual([true, false]);
});
