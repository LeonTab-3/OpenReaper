import { afterEach, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn((_command: string, _args: unknown) => Promise.resolve(null)));
vi.mock('@tauri-apps/api/core', () => ({ invoke }));
import { feel, isTouchable } from './feel';

afterEach(() => (vi.unstubAllGlobals(), invoke.mockClear()));
const on = (selectors: string[]) => ({ closest: (list: string) => (list.split(',').some((s) => selectors.includes(s)) ? {} : null) });

it('taps on the iPhone and nowhere else', () => {
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' });
  feel('tap');
  expect(invoke).not.toHaveBeenCalled();
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/1.2.0' });
  feel('hit');
  expect(invoke).toHaveBeenCalledWith('plugin:reapercommand|feel', { hard: true });
});

it('answers a finger on buttons and switches, not on plain text', () => {
  expect(isTouchable(on(['button']))).toBe(true);
  expect(isTouchable(on(['input[type=checkbox]']))).toBe(true);
  expect(isTouchable(on([]))).toBe(false);
  expect(isTouchable(null)).toBe(false);
});
