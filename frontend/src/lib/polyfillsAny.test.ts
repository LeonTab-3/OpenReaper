import { expect, it } from 'vitest';
import { anySignal } from './polyfills';

it('aborts when one of the signals does, with its reason', () => {
  const [a, b] = [new AbortController(), new AbortController()];
  const both = anySignal([a.signal, b.signal]);
  expect(both.aborted).toBe(false);
  b.abort(new Error('slow'));
  expect(both.aborted).toBe(true);
  expect((both.reason as Error).message).toBe('slow');
});

it('is aborted from the start when a signal already was', () => {
  expect(anySignal([AbortSignal.abort('gone'), new AbortController().signal]).reason).toBe('gone');
});
