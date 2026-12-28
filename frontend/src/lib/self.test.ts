import { beforeEach, expect, it, vi } from 'vitest';

const ran = vi.hoisted(() => [] as { action: string; text?: string }[]);
vi.mock('./commands', async (all) => ({ ...(await all<object>()), runCommand: async (c: { action: string }) => { ran.push(c); return 'ok'; } }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: async () => undefined }));
import { bySelf } from './self';

const self = { boss: 'Boss', last: '', rate: 1, change: () => undefined };
beforeEach(() => {
  ran.length = 0;
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
it('copies a password', async () => {
  const told = await bySelf('Mach mir ein Passwort', self);
  expect(ran).toEqual([{ action: 'copy', text: told?.text, lang: 'de' }]);
});
it('leaves what you copied alone in a game', async () => {
  expect((await bySelf('Galgenmännchen', self))?.aloud).toContain('Buchstaben');
  await bySelf('E wie Emil', self);
  expect(ran).toEqual([]);
});
