import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { wakeAll } from './resting';
import { quickest, type Route } from './brain';

const route = (name: string): Route => ({ name, url: `https://${name}`, key: 'k', body: {} });
type Plan = { after: number; words?: string[]; error?: string };
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done, fail) => {
    const t = setTimeout(done, ms);
    signal.addEventListener('abort', () => (clearTimeout(t), fail(new Error('stopped'))));
  });

async function run(plans: Record<string, Plan>, signal = new AbortController().signal) {
  const seen = { asked: [] as string[], stopped: [] as string[], failed: [] as string[], text: '' };
  const ask = async function* (r: Route, s: AbortSignal) {
    const plan = plans[r.name];
    seen.asked.push(r.name);
    s.addEventListener('abort', () => seen.stopped.push(r.name));
    await wait(plan.after, s);
    if (plan.error) throw new Error(plan.error);
    yield* plan.words ?? [];
  };
  const reading = (async () => {
    for await (const word of quickest(Object.keys(plans).map(route), ask, signal, (r) => seen.failed.push(r.name))) seen.text += word;
  })();
  const over = reading.catch((e: Error) => e);
  await vi.advanceTimersByTimeAsync(60_000);
  return { ...seen, error: await over };
}

const phone = (agent: string) => vi.stubGlobal('navigator', { userAgent: agent });
beforeEach(() => {
  wakeAll();
  vi.useFakeTimers();
  phone('iPhone ReaperIOS/1.2.0');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('asks only one AI when it answers at once', async () => {
  expect(await run({ a: { after: 300, words: ['Hallo ', 'Boss.'] }, b: { after: 10, words: ['no'] } })).toMatchObject({ text: 'Hallo Boss.', asked: ['a'], failed: [] });
});

it('takes the quicker one when the first hesitates, and stops the other', async () => {
  expect(await run({ a: { after: 9000, words: ['late'] }, b: { after: 200, words: ['Schnell.'] } })).toMatchObject({ text: 'Schnell.', asked: ['a', 'b'], stopped: ['a'] });
});

it('goes on at once when one fails or says nothing', async () => {
  expect(await run({ a: { after: 5, error: '429' }, b: { after: 5, words: [] }, c: { after: 5, words: ['Ja.'] } })).toMatchObject({ text: 'Ja.', failed: ['a', 'b'] });
});

it('asks another service before a second model of the same one', async () => {
  const asked: string[] = [];
  const two = ['Groq', 'Groq', 'Google'].map((name, i) => ({ ...route(name), key: `${name}${i}` }) as Route);
  const ask = async function* (r: Route) {
    asked.push('key' in r ? r.key : '');
    throw new Error('429');
  };
  for await (const _ of quickest(two, ask, new AbortController().signal, () => undefined)) break;
  expect(asked).toEqual(['Groq0', 'Google2', 'Groq1']);
});

it('never asks more than two at once', async () => {
  const slow = { after: 9000, words: ['x'] };
  expect((await run({ a: slow, b: slow, c: slow })).asked).toEqual(['a', 'b']);
});

it.each(['Gemma', 'Claude', 'Your AI'])('leaves %s alone until it fails', async (first) => {
  expect(await run({ [first]: { after: 9000, words: ['Meins.'] }, b: { after: 5, words: ['no'] } })).toMatchObject({ text: 'Meins.', asked: [first] });
  expect(await run({ [first]: { after: 9000, error: '500' }, b: { after: 5, words: ['Ja.'] } })).toMatchObject({ text: 'Ja.', asked: [first, 'b'] });
});

it('takes turns on Android, whose plugin answers one question at a time', async () => {
  phone('Android');
  expect(await run({ a: { after: 9000, words: ['Langsam.'] }, b: { after: 5, words: ['no'] } })).toMatchObject({ text: 'Langsam.', asked: ['a'] });
});

it('ends without words when nobody answers', async () => {
  expect(await run({ a: { after: 5, error: '500' }, b: { after: 3000, error: '500' } })).toMatchObject({ text: '', failed: ['a', 'b'], error: undefined });
  expect(await run({})).toMatchObject({ text: '', error: undefined });
});

it('stops everything when you interrupt', async () => {
  const c = new AbortController();
  setTimeout(() => c.abort(), 2000);
  const got = await run({ a: { after: 9000, words: ['x'] }, b: { after: 9000, words: ['y'] } }, c.signal);
  expect(got.text).toBe('');
  expect(new Set(got.stopped)).toEqual(new Set(['a', 'b']));
});
