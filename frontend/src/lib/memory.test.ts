import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { forgetMemory, memories, memoryCommand } from './memory';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

it('lists what you told it, newest first, and forgets one of them', () => {
  expect(memories()).toEqual([]);
  memoryCommand('Remember that I park on level 3');
  memoryCommand('Remember that my dog is called Rex');
  expect(memories()).toEqual(['my dog is called Rex', 'I park on level 3']);
  forgetMemory('I park on level 3');
  expect(memories()).toEqual(['my dog is called Rex']);
});
