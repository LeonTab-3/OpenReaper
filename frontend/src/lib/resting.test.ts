import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { failed, rested, wakeAll } from './resting';

const groq = { name: 'Groq', key: 'k1', url: 'https://g', body: { model: 'a' } };
const groq2 = { name: 'Groq', key: 'k1', url: 'https://g', body: { model: 'b' } };
const google = { name: 'Google', key: 'k2', url: 'https://x', body: { model: 'c' } };
beforeEach(() => vi.useFakeTimers());
afterEach(() => { wakeAll(); vi.useRealTimers(); });

it('asks one whose limit is used up last, for a minute', () => {
  failed(groq, new Error('429'));
  expect(rested([groq, groq2, google])).toEqual([groq2, google, groq]);
  vi.advanceTimersByTime(61_000);
  expect(rested([groq, groq2, google])).toEqual([groq, groq2, google]);
});
it('leaves a model that is gone alone for an hour', () => {
  failed(groq, new Error('404'));
  vi.advanceTimersByTime(30 * 60_000);
  expect(rested([groq, google])).toEqual([google, groq]);
});
it('tries again after a hiccup of the network or a new key', () => {
  failed(groq, new Error('Load failed'));
  expect(rested([groq, google])).toEqual([groq, google]);
  failed(groq, new Error('401'));
  const fresh = { ...groq, key: 'new' };
  expect(rested([fresh, google])).toEqual([fresh, google]);
});
it('never drops anyone, and leaves the own AI in its place', () => {
  failed({ name: 'Gemma' }, new Error('429'));
  expect(rested([{ name: 'Gemma' }, google])).toEqual([{ name: 'Gemma' }, google]);
});
