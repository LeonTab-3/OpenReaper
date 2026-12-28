import { expect, it } from 'vitest';
import { COARSEST, FIRST, SHARPEST, sharper, START, type Sharpness } from './sharpness';

const after = (from: Sharpness, dt: number, frames: number): Sharpness => Array.from({ length: frames }).reduce<Sharpness>((s) => sharper(s, dt), from);

it('gets finer on a phone that keeps up, up to the limit', () => {
  expect(after(FIRST, 0.033, 100).size).toBeGreaterThan(START);
  expect(after(FIRST, 0.033, 1000).size).toBe(SHARPEST);
});
it('gets coarser on a slow phone, but never below the limit', () => {
  expect(after(FIRST, 0.06, 25).size).toBeLessThan(START);
  expect(after(FIRST, 0.06, 1000).size).toBe(COARSEST);
});
it('does not try again what was too much', () => {
  const tooMuch = after(after(FIRST, 0.033, 100), 0.06, 20);
  expect(after(tooMuch, 0.033, 1000).size).toBe(tooMuch.size);
});
it('ignores the gap after a pause', () => expect(sharper(FIRST, 3)).toBe(FIRST));
