import { expect, it, vi } from 'vitest';
import { NUMBERS, seconds, SPAN } from './commandsDe';
import { STEPS, warmUp } from './warmUp';

it('knows every number word in a span, in a short pattern', () => {
  const whole = new RegExp(`^${SPAN}$`, 'iu');
  for (const [word, n] of Object.entries(NUMBERS)) expect([word, whole.test(`${word} Minuten`), seconds(`${word} Minuten`)]).toEqual([word, true, n * 60]);
  for (const wrong of ['zehnzehn Minuten', 'undzwanzig Minuten', 'einund Minuten', 'keine Minuten']) expect([wrong, whole.test(wrong)]).toEqual([wrong, false]);
  expect(SPAN.length).toBeLessThan(900);
});

it('goes through every rule once, a step at a time, and changes nothing', () => {
  const written: string[] = [];
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: (k: string) => void written.push(k), removeItem: (k: string) => void written.push(k) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
  const waiting: (() => void)[] = [];
  const stop = warmUp((step) => void waiting.push(step));
  let done = 0;
  while (waiting.length) { waiting.shift()?.(); done++; }
  expect(done).toBe(STEPS.length);
  expect(written).toEqual([]);
  stop();
  warmUp((step) => void waiting.push(step))();
  waiting.shift()?.();
  expect(waiting).toEqual([]);
});
